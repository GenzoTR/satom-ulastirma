#!/usr/bin/env python3
"""Yayındaki ders dosyasını parçalardan birleştirir:  python3 arac/birlestir.py ders.html"""
import sys,json,gzip,hashlib,pathlib
k=pathlib.Path(__file__).resolve().parent.parent;j=json.loads((k/'surum.json').read_text('utf-8'))
b=b''.join(gzip.decompress((k/'parca'/f'{h}.gz').read_bytes()) for h in j['parcalar'])
assert hashlib.sha256(b).hexdigest()==j['sha256'];pathlib.Path(sys.argv[1]).write_bytes(b);print('Sürüm',j['surum'],len(b))
