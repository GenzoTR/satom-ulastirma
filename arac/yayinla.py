#!/usr/bin/env python3
"""Yeni sürümü yayına hazırlar:  python3 arac/yayinla.py ders.html "Bu sürümde neler değişti"
HTML dosyasını parçalara böler (değişmeyen parçalar aynı kalır, bilgisayarlar yalnız değişeni indirir)
ve surum.json dosyasını yazar. Sonra git add/commit/push yapılır."""
import sys,re,json,gzip,hashlib,datetime,pathlib
kok=pathlib.Path(__file__).resolve().parent.parent;P=kok/'parca';P.mkdir(exist_ok=True)
html=pathlib.Path(sys.argv[1]).read_bytes();notu=sys.argv[2] if len(sys.argv)>2 else ''
J=kok/'surum.json';eski=json.loads(J.read_text('utf-8')) if J.exists() else {'surum':0,'parcalar':[]}
m=re.search(rb'<meta name="satom-surum" content="(\d+)">',html[:4000])
if not m:sys.exit('HTML içinde satom-surum bilgisi yok')
n=int(m[1])
e=re.search(rb'<meta name="satom-etiket" content="(\d+\.\d+\.\d+)">',html[:4000])
if not e:sys.exit('HTML içinde satom-etiket (1.0.0 düzeninde sürüm) yok')
e=e[1].decode()
if eski.get('etiket') and tuple(map(int,e.split('.')))<=tuple(map(int,eski['etiket'].split('.'))):sys.exit(f"Sürüm {e}, yayındaki {eski['etiket']} sürümünden büyük olmalı")
if n<=eski['surum']:sys.exit(f"Sürüm {n}, yayındaki {eski['surum']} sürümünden büyük olmalı")
if b'function giris()' not in html or not html.rstrip().endswith(b'</html>'):sys.exit('HTML eksik görünüyor')
# içerik temelli bölme: sınırlar satırın özetine bağlıdır, araya satır eklenince öbür parçalar bozulmaz
par=[];b=bytearray()
for l in html.splitlines(keepends=True):
    b+=l
    if len(b)>4_000_000 or len(b)>200_000 and hashlib.md5(l).digest()[0]<24:par.append(bytes(b));b=bytearray()
if b:par.append(bytes(b))
L=[];top=0
for p in par:
    h=hashlib.sha256(p).hexdigest();f=P/f'{h}.gz'
    if not f.exists():f.write_bytes(gzip.compress(p,9,mtime=0));top+=f.stat().st_size
    L.append(h)
tut=set(L)|set(eski['parcalar'])   # bir önceki sürümün parçaları da kalır
for f in P.glob('*.gz'):
    if f.stem not in tut:f.unlink()
J.write_text(json.dumps({'surum':n,'etiket':e,'tarih':datetime.date.today().isoformat(),'not':f'Sürüm {e}: {notu}','boyut':len(html),'sha256':hashlib.sha256(html).hexdigest(),'parcalar':L},ensure_ascii=False,indent=1),'utf-8')
print(f'Sürüm {e} (iç sayaç {n}): {len(L)} parça, yeni yüklenecek {top/1e6:.1f} MB')
