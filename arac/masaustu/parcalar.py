# parça listesi doğrudan pakete konan dosyadan çıkarılır (yayinla.py ile aynı bölme kuralı)
import json,hashlib
html=open('app/index.html','rb').read();par=[];b=bytearray()
for l in html.splitlines(keepends=True):
    b+=l
    if len(b)>4_000_000 or len(b)>200_000 and hashlib.md5(l).digest()[0]<24:par.append(bytes(b));b=bytearray()
if b:par.append(bytes(b))
json.dump([[hashlib.sha256(p).hexdigest(),len(p)] for p in par],open('app/parcalar.json','w'));print(len(par),sum(map(len,par))==len(html))
