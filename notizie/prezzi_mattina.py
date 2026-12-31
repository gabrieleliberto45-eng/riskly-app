import json,urllib.request,datetime as d
from zoneinfo import ZoneInfo
from concurrent.futures import ThreadPoolExecutor as T
I=ZoneInfo('Europe/Rome');O=d.datetime.now(I).replace(minute=0,second=0,microsecond=0);N=(O-d.timedelta(days=1)).replace(hour=23,minute=30);Y=N.replace(hour=0,minute=0)
def f(s):
  try:
    x=json.load(urllib.request.urlopen(urllib.request.Request(f'https://query1.finance.yahoo.com/v8/finance/chart/{s}?interval=30m&range=1mo'+('&includePrePost=true' if '=F' in s else ''),headers={'User-Agent':'Mozilla/5.0'})))['chart']['result'][0];q=x['indicators']['quote'][0]
    b=[(d.datetime.fromtimestamp(t,I),h,l,c) for t,h,l,c in zip(x['timestamp'],q['high'],q['low'],q['close']) if c]
    n=[z for z in b if z[0]>=N];o=[z for z in b if Y<=z[0]<N]
    m=lambda v:(round(max(z[1] for z in v),2),round(min(z[2] for z in v),2),round(v[-1][3],2)) if v else None
    return s,x['meta']['regularMarketPrice'],'ieri max/min/ult',m(o),'notte',m(n),[(z[0].strftime('%d %H:%M'),round(z[3],2)) for z in b][-8:]
  except (KeyError,OSError) as e: return s,'non disponibile',repr(e)
for r in T(8).map(f,('GC=F','DX-Y.NYB','%5ETNX','%5EFVX','ZN=F','BZ=F','CL=F','ES=F','NQ=F','%5EGSPC','%5EIXIC','%5EDJI','%5EVIX','EURUSD=X')): print(*r)
a=O.strftime('%Y-%m-%d');b=(O+d.timedelta(days=1)).strftime('%Y-%m-%d');i=(O-d.timedelta(days=1)).strftime('%Y-%m-%d')
for e in json.load(urllib.request.urlopen(urllib.request.Request(f'https://economic-calendar.tradingview.com/events?from={i}T00:00:00Z&to={b}T23:59:00Z&countries=US,EU',headers={'User-Agent':'Mozilla/5.0','Origin':'https://www.tradingview.com'})))['result']:
    if e['importance']>=0 and 'Bill' not in e['title']: print(e['date'][5:16],e['country'],e['importance'],e['title'],e.get('actual'),e.get('forecast'),e.get('previous'))
