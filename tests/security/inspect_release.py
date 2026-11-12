#!/usr/bin/env python3
"""Inspect the actual unsigned release APK locally. No installation or signing is performed."""
from collections import Counter
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile

root = Path(__file__).resolve().parents[2]
apk = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2]).resolve()
out.mkdir(parents=True, exist_ok=True)
build_tools = Path(os.environ.get('ANDROID_HOME', '/workspace/toolchains/android-sdk'))/'build-tools/36.0.0'

def dump(name, *args):
    text = subprocess.check_output([str(build_tools/'aapt'), 'dump', *args], text=True)
    (out/name).write_text(text)
    return text

manifest = dump('release-manifest.txt', 'xmltree', str(apk), 'AndroidManifest.xml')
# AGP optimizes resource paths in release builds; resolve their actual names from the table.
resources = dump('release-resource-values.txt', '--values', 'resources', str(apk))

def resource_path(name, attribute):
    match = re.search(r'resource (0x[0-9a-f]+)[^\n]*:xml/'+name+r':[^\n]*\n\s+\(string(?:8|16)?\) "([^"]+)"', resources)
    assert match, name
    assert re.search(r'android:'+attribute+r'[^\n]*=@'+match[1]+r'\b', manifest)
    return match[2]

backup = dump('release-backup-rules.txt', 'xmltree', str(apk), resource_path('data_extraction_rules', 'dataExtractionRules'))
network = dump('release-network-policy.txt', 'xmltree', str(apk), resource_path('network_security_config', 'networkSecurityConfig'))
metadata = dump('release-metadata.txt', 'badging', str(apk))
assert 'android:debuggable' not in manifest or re.search(r'android:debuggable[^\n]*=\(type 0x12\)0x0\b', manifest)
for flag in ['allowBackup', 'fullBackupContent', 'usesCleartextTraffic']:
    assert re.search(r'android:'+flag+r'[^\n]*=\(type 0x12\)0x0\b', manifest), flag
assert 'versionCode=\'3\'' in metadata and "versionName='0.0.1-seguridad.3'" in metadata
assert "sdkVersion:'24'" in metadata and "targetSdkVersion:'36'" in metadata
permissions = set(re.findall(r'E: uses-permission[^\n]*\n\s+A: android:name[^=]*="([^"]+)"', manifest))
assert permissions == {'android.permission.INTERNET', 'dev.genshinchat.personal.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'}, permissions

domains = {'root', 'file', 'database', 'sharedpref', 'device_root', 'device_file', 'device_database', 'device_sharedpref', 'external'}
source = ET.parse(root/'android/app/src/main/res/xml/data_extraction_rules.xml').getroot()
assert {section.tag for section in source} == {'cloud-backup', 'device-transfer'}
for section in source:
    assert {e.attrib['domain'] for e in section} == domains
    assert all(e.tag == 'exclude' and e.attrib['path'] == '.' for e in section)
assert Counter(re.findall(r'A: domain="([^"]+)"', backup)) == Counter({domain:2 for domain in domains})
assert len(re.findall(r'A: path="\."', backup)) == 18
assert 'E: cloud-backup' in backup and 'E: device-transfer' in backup
assert 'A: cleartextTrafficPermitted=(type 0x12)0x0' in network
assert 'A: src="system"' in network and 'A: src="user"' not in network

with zipfile.ZipFile(apk) as archive:
    assert archive.testzip() is None
    names = archive.namelist()
    config = json.loads(archive.read('assets/capacitor.config.json'))
    assert config['loggingBehavior'] == 'none'
    assert config['android']['webContentsDebuggingEnabled'] is False
    assert config['android']['allowMixedContent'] is False
    assert config['android']['minWebViewVersion'] == 111
    assert config['server']['errorPath'] == 'unsupported.html'
    assert 'url' not in config['server'] and not config['server'].get('allowNavigation')
    html = archive.read('assets/public/index.html').decode()
    assert "connect-src 'self';" in html and 'ws://' not in html and 'wss://' not in html
    assert b'Vamos a preparar tu rinc' in archive.read('assets/public/unsupported.html')
    compared = 0
    for name in names:
        if name.startswith('assets/public/') and not name.endswith('/'):
            local = root/'dist'/name.removeprefix('assets/public/')
            if name in {'assets/public/cordova.js', 'assets/public/cordova_plugins.js'}:
                assert archive.read(name) == b'', 'Unexpected Cordova plugin bootstrap'
                continue
            assert local.is_file() and local.read_bytes() == archive.read(name), name
            compared += 1
    secret_patterns = [rb'AIza[0-9A-Za-z_-]{35}', rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----']
    for name in names:
        if name.endswith(('.dex', '.json', '.js', '.html', '.xml', '.txt')):
            assert not any(re.search(pattern, archive.read(name)) for pattern in secret_patterns), f'Secret pattern in {name}; values suppressed'
    assert not any(name.endswith(('.keystore', '.jks', '.p12', '.enc', '.map')) for name in names)
    (out/'release-capacitor.json').write_text(json.dumps(config, indent=2)+'\n')

signature = subprocess.run([str(build_tools/'apksigner'), 'verify', '--verbose', '--print-certs', str(apk)], capture_output=True, text=True)
(out/'release-signature.txt').write_text(signature.stdout+signature.stderr)
assert signature.returncode != 0, 'Unexpected signature: review before delivery'
alignment = subprocess.run([str(build_tools/'zipalign'), '-c', '-p', '4', str(apk)], capture_output=True, text=True)
(out/'release-alignment.txt').write_text(alignment.stdout+alignment.stderr)
assert alignment.returncode == 0
result = {'apk':str(apk),'bytes':apk.stat().st_size,'sha256':hashlib.sha256(apk.read_bytes()).hexdigest(),
          'variant':'release','debuggable':False,'signed':False,'installable':False,'compared_web_assets':compared,
          'backup_domains_per_transport':sorted(domains),'min_sdk':24,'target_sdk':36,'min_webview':111,
          'no_websocket_exception':True,'permissions':sorted(permissions),
          'limitations':['No Android runtime, backup/transfer or Keystore tests were executed by this inspection.',
                         'Secret pattern scans are not proof that all possible secrets are absent.']}
(out/'release-inspection.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
