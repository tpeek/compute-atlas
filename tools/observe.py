import json, re, time, subprocess, sys, html
from pathlib import Path
from urllib.robotparser import RobotFileParser
from urllib.parse import urljoin
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
def now(): return datetime.now(timezone.utc).isoformat(timespec='seconds')
def request(url):
    for delay in (0,3):
        time.sleep(delay)
        r=subprocess.run(['curl','-sS','--max-time','14','-A','ComputeAtlas/1.0 (+https://github.com/tpeek/compute-atlas)','-w','%{http_code}',url],capture_output=True)
        if not r.returncode:
            code=r.stdout[-3:]
            if code==b'200': return r.stdout[:-3].decode(errors='replace')
            if code==b'404' and url.endswith('/robots.txt'): return ''
            if code.startswith(b'4'): break
    raise ValueError('HTTP or network failure '+str(r.stdout[-3:]))
def fetch(url):
    policy=RobotFileParser()
    policy.parse(request(urljoin(url,'/robots.txt')).splitlines())
    if not policy.can_fetch('ComputeAtlas',url): raise ValueError('robots')
    time.sleep(max(2,policy.crawl_delay('ComputeAtlas') or 0))
    return request(url)
def parse(body):
    cells=[html.unescape(re.sub('<[^>]+>','',s)).strip().lower() for s in re.findall(r'<td\b[^>]*>([^<]*)</td>',body,re.I|re.S)]
    data={}
    for key,labels in dict(ready=['tasks ready to send','results ready to send'],running=['tasks in progress','results in progress'],validation=['workunits waiting for validation'],assimilation=['workunits waiting for assimilation'],users=['users with recent credit'],hosts=['hosts with recent credit']).items():
        for i,c in enumerate(cells[:-1]):
            if c in labels and re.fullmatch(r'\d{1,3}(,\d{3})+|\d+',cells[i+1]):
                data[key]=int(cells[i+1].replace(',',''))
                break
    if not {'ready','running'}<=data.keys(): raise ValueError('unrecognized queue')
    credits=[int(cells[i+1].replace(',','')) for i,c in enumerate(cells[:-1]) if c=='with recent credit' and cells[i+1].replace(',','').isdigit()]
    if len(credits)==2 and body.lower().find('users')<body.lower().find('computers'): data.update(users=credits[0],hosts=credits[1])
    for i,c in enumerate(cells[:-1]):
        if c in ('current gigaflops','current teraflops') and re.fullmatch(r'[0-9,.]+',cells[i+1]):
            data['gflops']=float(cells[i+1].replace(',',''))*(1000 if 'tera' in c else 1)
    stamp=re.search('Task data as of ([^<]+) UTC',body)
    if stamp: data['observed']=datetime.strptime(stamp[1],'%d %b %Y, %H:%M:%S').replace(tzinfo=timezone.utc).isoformat()
    return data
def observe(p):
    url=p['url']+'server_status.php'
    try:
        body=fetch(url)
        if 'debug' in sys.argv: Path('../../work/'+p['id']).write_text(body)
        return p['id'],dict(parse(body),url=url,time=now())
    except Exception as e: return p['id'],str(e)
if __name__=='__main__':
    from networks import daily
    registry=json.load(open('public/projects.json'))
    f=Path('public/history.json')
    history=json.loads(f.read_text()) if f.exists() else []
    results=dict(ThreadPoolExecutor(6).map(observe,[p for p in registry if p.get('monitor')]))
    print(results)
    networks=daily(history,fetch,now)
    if not any(isinstance(v,dict) for v in results.values()) and not any('error' not in n for n in networks.values()): sys.exit('no valid observations')
    row=dict(time=now(),results=results,networks=networks)
    if "gimps" in networks:
        from networks import prime_graph, PRIME_GRAPH
        try:
            time.sleep(3)
            days=prime_graph(fetch(PRIME_GRAPH))
            # Keep full checkpoints within the rolling log even after the seed ages out.
            checkpoint=any(len(h.get("primeDays",{})) >= 175 for h in history[-336:])
            row["primeDays"]={k:days[k] for k in sorted(days)[-7:]} if checkpoint else days
        except Exception as error:
            row["primeError"]=type(error).__name__
            print("PrimeNet daily archive", type(error).__name__)
    history.append(row)
    f.write_text(json.dumps(history[-2160:]))
