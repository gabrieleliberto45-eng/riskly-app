# prezzi per l'aggiornamento delle 18
import json,urllib.request,datetime as d
from zoneinfo import ZoneInfo
from concurrent.futures import ThreadPoolExecutor as T
I=ZoneInfo('Europe/Rome');O=d.datetime.now(I)
g=lambda u:json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'})))
u='https://www.okx.com/api/v5/market/index-candles?instId=XAU-USD&bar=5m&limit=100'
a=g(u)['data'];a+=g(u+'&after='+a[-1][0])['data']
a=sorted([(d.datetime.fromtimestamp(int(x[0])/1000,I),*map(float,x[1:5])) for x in a]);a=[x for x in a if x[0]>=O.replace(hour=10,minute=45,second=0,microsecond=0)]
for i in range(0,len(a),6): b=a[i:i+6]; print(b[0][0].strftime('%H:%M'),max(x[2] for x in b),min(x[3] for x in b),b[-1][4])
for n,x in (('max',max(a,key=lambda x:x[2])),('min',min(a,key=lambda x:x[3])),('ora',a[-1])): print(n,x[0].strftime('%H:%M'),x[1:])
def f(s):
  try:
    x=g(f'https://query1.finance.yahoo.com/v8/finance/chart/{s}?interval=30m&range=1mo')['chart']['result'][0];q=x['indicators']['quote'][0]
    b=[(d.datetime.fromtimestamp(t,I),round(c,3)) for t,c in zip(x['timestamp'],q['close']) if c]
    return s,x['meta']['regularMarketPrice'],'ieri',[z[1] for z in b if z[0].date()<O.date()][-1:],[(z[0].strftime('%H:%M'),z[1]) for z in b if z[0].date()==O.date()][-14:]
  except (KeyError,OSError) as e: return s,'non disponibile, riprovare',repr(e)
for r in T(8).map(f,('GC=F','NQ=F','DX-Y.NYB','CL=F','%5ETNX','ZN=F','%5EGSPC','%5EIXIC','%5EVIX')): print(*r)
