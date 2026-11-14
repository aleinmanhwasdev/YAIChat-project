#!/usr/bin/env python3
"""Inspect the Hydrogen debug APK locally; does not install it or contact any service."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter

root = Path(__file__).resolve().parents[2]
apk = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2]).resolve()
out.mkdir(parents=True, exist_ok=True)
sdk = Path(os.environ.get('ANDROID_HOME', '/workspace/toolchains/android-sdk'))
tools = sorted(p for p in (sdk / 'build-tools').iterdir() if (p / 'aapt').is_file())[-1]
package = 'dev.genshinchat.personal.hydrogen'


def dump(name, *args):
    value = subprocess.check_output([str(tools / 'aapt'), 'dump', *args], text=True)
    (out / name).write_text(value)
    return value


metadata = dump('apk-metadata.txt', 'badging', str(apk))
manifest = dump('apk-manifest.txt', 'xmltree', str(apk), 'AndroidManifest.xml')
resources = dump('apk-resources.txt', '--values', 'resources', str(apk))
assert f"package: name='{package}'" in metadata
assert "versionCode='6'" in metadata and "versionName='0.0.1-hydrogen-diagnostico.6-debug'" in metadata
assert "application-label:'Genshin Chat Hydrogen Diagnóstico'" in metadata
assert "sdkVersion:'24'" in metadata and "targetSdkVersion:'36'" in metadata
assert re.search(r'android:debuggable[^\n]*=\(type 0x12\)0xffffffff', manifest)
assert 'dev.genshinchat.personal.MainActivity' in manifest
for flag in ['allowBackup', 'fullBackupContent', 'usesCleartextTraffic']:
    assert re.search(r'android:' + flag + r'[^\n]*=\(type 0x12\)0x0\b', manifest), flag
permissions = set(re.findall(r'E: uses-permission[^\n]*\n\s+A: android:name[^=]*="([^"]+)"', manifest))
assert permissions == {'android.permission.INTERNET', package + '.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'}


def resource_path(name, attribute):
    match = re.search(r'resource (0x[0-9a-f]+)[^\n]*:xml/' + name + r':[^\n]*\n\s+\(string(?:8|16)?\) "([^"]+)"', resources)
    assert match, name
    assert re.search(r'android:' + attribute + r'[^\n]*=@' + match[1] + r'\b', manifest)
    return match[2]


backup = dump('apk-backup.txt', 'xmltree', str(apk), resource_path('data_extraction_rules', 'dataExtractionRules'))
network = dump('apk-network.txt', 'xmltree', str(apk), resource_path('network_security_config', 'networkSecurityConfig'))
domains = {'root', 'file', 'database', 'sharedpref', 'device_root', 'device_file', 'device_database', 'device_sharedpref', 'external'}
assert Counter(re.findall(r'A: domain="([^"]+)"', backup)) == Counter({d: 2 for d in domains})
assert len(re.findall(r'A: path="\."', backup)) == 18
assert 'A: cleartextTrafficPermitted=(type 0x12)0x0' in network
assert 'A: src="system"' in network and 'A: src="user"' not in network
assert {x.tag for x in ET.parse(root / 'android/app/src/main/res/xml/data_extraction_rules.xml').getroot()} == {'cloud-backup', 'device-transfer'}

compared = 0
with zipfile.ZipFile(apk) as archive:
    assert archive.testzip() is None
    config = json.loads(archive.read('assets/capacitor.config.json'))
    assert config['loggingBehavior'] == 'none'
    assert config['android']['webContentsDebuggingEnabled'] is False
    assert config['android']['allowMixedContent'] is False
    assert config['android']['minWebViewVersion'] == 111
    assert config['server']['errorPath'] == 'unsupported.html'
    assert 'url' not in config['server'] and not config['server'].get('allowNavigation')
    html = archive.read('assets/public/index.html').decode()
    assert "connect-src 'self';" in html and 'ws://' not in html and 'wss://' not in html
    for name in archive.namelist():
        if name.startswith('assets/public/') and not name.endswith('/'):
            if name in {'assets/public/cordova.js', 'assets/public/cordova_plugins.js'}:
                assert archive.read(name) == b''
                continue
            local = root / 'dist' / name.removeprefix('assets/public/')
            assert local.is_file() and local.read_bytes() == archive.read(name), name
            compared += 1
        if name.endswith(('.dex', '.json', '.js', '.html', '.xml', '.txt')):
            data = archive.read(name)
            for pattern in [rb'AIza[0-9A-Za-z_-]{35}', rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----']:
                assert not re.search(pattern, data), f'Secret pattern found in {name}; value suppressed'
        assert not name.endswith(('.keystore', '.jks', '.p12', '.enc', '.map'))
    dex = b''.join(archive.read(n) for n in archive.namelist() if n.endswith('.dex'))
    assert b'gemini-4-hydrogen' in dex and b'DIAGNOSTIC_PREREQUISITE' in dex

signature = subprocess.check_output([str(tools / 'apksigner'), 'verify', '--verbose', '--print-certs', str(apk)], text=True)
(out / 'apk-signature.txt').write_text(signature)
assert 'Verified using v2 scheme (APK Signature Scheme v2): true' in signature
assert 'CN=Android Debug' in signature
subprocess.run([str(tools / 'zipalign'), '-c', '-p', '4', str(apk)], check=True)
result = {
    'package': package, 'version': '0.0.1-hydrogen-diagnostico.6-debug', 'versionCode': 6,
    'bytes': apk.stat().st_size, 'sha256': hashlib.sha256(apk.read_bytes()).hexdigest(),
    'signed': True, 'signature': 'Android Debug, APK v2', 'debuggable': True,
    'certificate_sha256': re.search(r'Signer #1 certificate SHA-256 digest: ([0-9a-f]+)', signature).group(1),
    'webview_debugging': False, 'web_assets_compared': compared, 'backup_exclusions': 18,
    'permissions': sorted(permissions), 'minSdk': 24, 'targetSdk': 36, 'minWebView': 111,
    'limitations': ['No Android runtime, real Keystore, device TLS or authenticated Gemini validation.',
                    'Known-pattern scanning is not proof that every possible secret is absent.'],
}
(out / 'apk-inspection.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result, indent=2))
