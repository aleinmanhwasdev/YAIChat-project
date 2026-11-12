#!/usr/bin/env python3
"""Compile selected native sources against explicitly fake Android dependencies."""
from pathlib import Path
import subprocess
import tempfile

root = Path(__file__).resolve().parents[2]
jdk = Path('/workspace/toolchains/jdk/jdk-21.0.13+9/bin')
json_jars = list(Path('/workspace/.gradle/caches/modules-2/files-2.1/org.json/json/20260814').glob('*/*.jar'))
assert len(json_jars) == 1, 'Expected cached org.json test dependency'
production = root / 'android/app/src/main/java/dev/genshinchat/personal'
sources = list((root / 'tests/security/native').rglob('*.java'))
sources += [production / (name + '.java') for name in ['GeminiClient', 'GeminiProtocol', 'PrivateJsonStore', 'CredentialFormat', 'DiagnosticSession']]
with tempfile.TemporaryDirectory(prefix='genshin-audit-jvm-') as output:
    subprocess.run([str(jdk/'javac'), '-cp', str(json_jars[0]), '-d', output, *map(str, sources)], check=True)
    subprocess.run([str(jdk/'java'), '-cp', output + ':' + str(json_jars[0]), 'dev.genshinchat.personal.SecurityHarness'], check=True)
