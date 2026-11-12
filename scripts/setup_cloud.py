#!/usr/bin/env python3
"""Reproducible cloud prerequisites. No app credentials or remote Git operations."""
import hashlib
import os
from pathlib import Path
import subprocess
import tarfile
import zipfile
from android_cloud import build_process_environment

ROOT = Path(__file__).resolve().parents[1]
TOOLS = Path('/workspace/toolchains')
TOOLS.mkdir(parents=True, exist_ok=True)

def run(command, **kwargs):
    kwargs.setdefault('env', build_process_environment())
    subprocess.run(command, check=True, **kwargs)

def fetch(url, target):
    run(['curl', '-fLsS', '--retry', '2', '--max-time', '240', url, '-o', str(target)])

def setup():
    jdk = TOOLS/'jdk/jdk-21.0.13+9'
    if not (jdk/'bin/javac').exists():
        archive, checksum = TOOLS/'jdk21.tar.gz', TOOLS/'jdk21.sha256'
        url = 'https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.13%2B9/OpenJDK21U-jdk_x64_linux_hotspot_21.0.13_9.tar.gz'
        fetch(url, archive); fetch(url+'.sha256.txt', checksum)
        expected = checksum.read_text().split()[0]
        if len(expected) != 64 or hashlib.sha256(archive.read_bytes()).hexdigest() != expected:
            raise SystemExit('Official JDK SHA-256 verification failed.')
        with tarfile.open(archive) as tar:
            tar.extractall(TOOLS/'jdk', filter='data')
    sdk = TOOLS/'android-sdk'
    android = sdk/'cmdline-tools/latest/bin/android'
    if not android.exists():
        archive = TOOLS/'commandlinetools.zip'
        fetch('https://dl.google.com/android/repository/commandlinetools-linux-16111833_latest.zip', archive)
        # Official repository2-3.xml checksum, verified during implementation.
        if hashlib.sha1(archive.read_bytes()).hexdigest() != 'e025545c62a8e64c7559119566a569fb1dec5f60':
            raise SystemExit('Official Android SDK artifact verification failed.')
        with zipfile.ZipFile(archive) as z:
            z.extractall(sdk/'cmdline-tools')
        (sdk/'cmdline-tools/cmdline-tools').rename(sdk/'cmdline-tools/latest')
        for binary in (sdk/'cmdline-tools/latest/bin').iterdir():
            binary.chmod(0o755)
    from android_cloud import environment
    env = environment()
    for package, marker in [('platforms;android-36','platforms/android-36/package.xml'),
                            ('build-tools;35.0.0','build-tools/35.0.0/package.xml'),
                            ('platform-tools','platform-tools/package.xml')]:
        if not (sdk/marker).exists():
            run([str(android), '--no-metrics', f'--sdk={sdk}', 'sdk', 'install', package], env=env)
    run(['pnpm','install','--frozen-lockfile','--store-dir','/workspace/.pnpm-store','--cache-dir','/workspace/.pnpm-cache'], cwd=ROOT, env=env)
    run(['pnpm','build'], cwd=ROOT, env=env)
    run(['pnpm','exec','cap','sync','android'], cwd=ROOT, env=env)
    print('Cloud prerequisites installed. Build: python scripts/android_cloud.py')

if __name__ == '__main__':
    setup()
