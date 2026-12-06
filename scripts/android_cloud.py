#!/usr/bin/env python3
"""Run the normal Gradle wrapper with the cloud session's proxy and CA trust."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
TOOLS = Path('/workspace/toolchains')

def build_process_environment(source=None):
    """Remove known unrelated personal/app secrets, retaining cloud proxy/CA/guard configuration.

    This is a focused denylist, not a claim to recognize arbitrary secret variable names.
    Build in an environment without personal credentials even with this filter.
    """
    blocked = {'GOOGLE_API_KEY', 'GEMINI_API_KEY', 'GITHUB_TOKEN', 'GH_TOKEN', 'NPM_TOKEN',
               'NODE_AUTH_TOKEN', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'AWS_SESSION_TOKEN',
               'AZURE_CLIENT_SECRET', 'GOOGLE_APPLICATION_CREDENTIALS'}
    prefixes = ('GEMINI_', 'OPENAI_', 'XAI_', 'GROK_', 'ANTHROPIC_', 'GENSHIN_SIGNING_')
    source = os.environ if source is None else source
    return {name: value for name, value in source.items()
            if name not in blocked and not name.startswith(prefixes)}

def environment():
    result = build_process_environment()
    jdk = TOOLS / 'jdk/jdk-21.0.13+9'
    if not (jdk / 'bin/javac').is_file():
        raise SystemExit('Missing JDK 21. Run python scripts/setup_cloud.py first.')
    result.update(JAVA_HOME=str(jdk), ANDROID_HOME=str(TOOLS / 'android-sdk'),
                  ANDROID_USER_HOME=str(TOOLS / 'android-user'), GRADLE_USER_HOME='/workspace/.gradle',
                  PNPM_HOME=str(TOOLS / 'pnpm'))
    result['PATH'] = str(jdk / 'bin') + os.pathsep + result['PATH']
    trust = TOOLS / 'cacerts'
    if not trust.exists():
        shutil.copyfile(jdk / 'lib/security/cacerts', trust)
    certificate = next((result[name] for name in ['CODEX_PROXY_CERT', 'NODE_EXTRA_CA_CERTS', 'SSL_CERT_FILE']
                        if name in result and Path(result[name]).is_file()), None)
    if certificate:
        keytool = str(jdk / 'bin/keytool')
        common = ['-keystore', str(trust), '-storepass', 'changeit']
        subprocess.run([keytool, '-delete', '-alias', 'cloud-session-ca', *common], capture_output=True, env=result)
        subprocess.run([keytool, '-importcert', '-noprompt', '-alias', 'cloud-session-ca', '-file', certificate, *common], check=True, capture_output=True, env=result)
    options = [f'-Djavax.net.ssl.trustStore={trust}', '-Djavax.net.ssl.trustStorePassword=changeit',
               f'-Duser.home={TOOLS}/java-home', f'-Djava.util.prefs.userRoot={TOOLS}/java-prefs']
    proxy = urlsplit(result.get('HTTPS_PROXY', ''))
    if proxy.hostname:
        for scheme in ['http','https']:
            options.extend([f'-D{scheme}.proxyHost={proxy.hostname}', f'-D{scheme}.proxyPort={proxy.port or 80}'])
        options.append('-Dhttp.nonProxyHosts=localhost|127.*|[::1]')
    # Only the build JVM uses this truststore. No certificates or proxy settings ship in the APK.
    result['JAVA_TOOL_OPTIONS'] = ' '.join(options)
    return result

if __name__ == '__main__':
    args = sys.argv[1:] or [':app:assembleDebug', ':app:testDebugUnitTest', ':app:lintDebug']
    local = ROOT / 'android/local.properties'
    if not local.exists():
        local.write_text(f'sdk.dir={TOOLS}/android-sdk\n')
    sys.exit(subprocess.call(['./gradlew', *args, '--max-workers=2', '--console=plain', '--no-daemon'], cwd=ROOT/'android', env=environment()))
