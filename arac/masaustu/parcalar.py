import json,gzip
R='../satom-ulastirma/';j=json.load(open(R+'surum.json'));json.dump([[h,len(gzip.open(R+f'parca/{h}.gz').read())] for h in j['parcalar']],open('app/parcalar.json','w'))
