#!/usr/bin/env python3
"""Local malicious archives: verify Python extraction semantics used by setup_cloud, without running it."""
import io
from pathlib import Path
import tarfile
import tempfile
import zipfile

with tempfile.TemporaryDirectory(prefix='genshin-archive-audit-') as temporary:
    base = Path(temporary)
    for name, link in [('../escape', None), ('link', '/tmp/outside-audit')]:
        archive = base/'test.tar'
        with tarfile.open(archive, 'w') as tar:
            entry = tarfile.TarInfo(name)
            if link:
                entry.type = tarfile.SYMTYPE
                entry.linkname = link
                tar.addfile(entry)
            else:
                entry.size = 7
                tar.addfile(entry, io.BytesIO(b'fixture'))
        try:
            with tarfile.open(archive) as tar:
                tar.extractall(base/'tar-output', filter='data')
            raise AssertionError('unsafe TAR accepted')
        except tarfile.FilterError:
            print('PASS tar data filter rejects', name)
    archive = base/'test.zip'
    with zipfile.ZipFile(archive, 'w') as z:
        z.writestr('../escape', 'fixture')
        z.writestr('/absolute', 'fixture')
    with zipfile.ZipFile(archive) as z:
        z.extractall(base/'zip-output')
    assert not (base/'escape').exists()
    assert (base/'zip-output/escape').read_text() == 'fixture'
    assert (base/'zip-output/absolute').read_text() == 'fixture'
    print('PASS zip extraction normalizes traversal and absolute paths inside destination')
print('3 checks passed; setup_cloud.py was not executed; archive size exhaustion is not tested')
