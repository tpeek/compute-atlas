"""Backfill from primary publications and refresh independently of queue telemetry."""
import html
import json
import re
import unicodedata
from collections import Counter
from decimal import Decimal
from datetime import date, datetime, timezone, timedelta
from pathlib import Path

if __package__:
    from .references import update_index
    from .networks import SHEEPIT_DASHBOARD
else:
    from references import update_index
    from networks import SHEEPIT_DASHBOARD


def grid(body):
    text = ' '.join(re.sub('<[^>]*>', ' ', body).split())
    if 'Results returned' not in text:
        raise ValueError('missing header')
    data = {}
    for day, value in re.findall(r'(\d+/\d+/\d{4}) \d+:\d+:\d+:\d+:\d+ [\d,]+ ([\d,]+)', text):
        key = datetime.strptime(day, '%m/%d/%Y').date().isoformat()
        if key in data or not re.fullmatch(r'\d+|\d{1,3}(,\d{3})+', value):
            raise ValueError('invalid or duplicate WCG result count')
        data[key] = int(value.replace(',', ''))
    return data


def publications(body):
    titles = {}
    for year, section in re.findall(r'class="papers-year__title">(\d{4})</h3>(.*?)</section>', body, re.S):
        for raw in re.findall(r'class="papers__title"[^>]*>(.*?)</a>', section, re.S):
            title = html.unescape(re.sub('<[^>]*>', '', raw))
            key = ''.join(c for c in unicodedata.normalize('NFKC',title).casefold() if c.isalnum())
            if key:
                titles[key] = min(titles.get(key,year), year)
    return dict(Counter(titles.values()))


def kata(body):
    models = {}
    for row in json.loads(body):
        name = row['name']
        if not name.startswith(('kata1-', 'kata-')) or name in models:
            raise ValueError('unexpected model ID')
        stamp = datetime.fromisoformat(row['created_at'].replace('Z','+00:00'))
        if stamp.tzinfo is None:
            raise ValueError('missing offset')
        models[name] = stamp.astimezone(timezone.utc).date().isoformat()
    return dict(Counter(models.values()))


def leela_models(body):
    models = {}
    for tr in re.findall('<tr>(.*?)</tr>',body,re.S):
        cells = re.findall('<td>(.*?)</td>',tr,re.S)
        if len(cells)!=9 or not cells[0].isdigit():
            continue
        stamp = datetime.strptime(html.unescape(cells[7]),'%Y-%m-%d %H:%M:%S %z')
        if cells[0] in models:
            raise ValueError('duplicate network')
        models[cells[0]] = stamp.astimezone(timezone.utc).date().isoformat()
    return models


def leela(body):
    models = leela_models(body)
    if not models:
        return {}
    boundary = min(models.values())
    return dict(Counter(d for d in models.values() if d>boundary))


def discoveries(body):
    entries = re.findall(r'class="bold">(\d{4}-\d\d-\d\d)</span>[^<]*?discovered the (\d+)\w+ known Mersenne prime', body)
    ranks = sorted(int(rank) for _, rank in entries)
    if not ranks or ranks != list(range(35, 35 + len(entries))):
        raise ValueError('missing or duplicate GIMPS discovery')
    return dict(Counter(date.fromisoformat(day).isoformat() for day, _ in entries))


def restore(seed, stored):
    # Preserve observations while allowing new series to ship on push.
    return {key: stored.get(key, record) for key, record in seed.items()}


ANNUAL = {'folding', 'climatepredictionnet'}


def climate(body):
    years = {}
    for year, section in re.findall(r'accordion-head">([0-9]{4})</a>(.*?)</div>', body, re.S):
        # One citation per paragraph. A title can span multiple strong tags.
        paragraphs = re.findall(r'<p>(.*?)</p>', section, re.S)
        if (year in years or not paragraphs or section.count('<p') != len(paragraphs)
                or any(not re.match(r'\s*<strong>[^<]+', p) for p in paragraphs)):
            raise ValueError('unrecognized climate bibliography')
        years[year] = len(paragraphs)
    if not years:
        raise ValueError('missing bibliography')
    return years


def leela_zero(body):
    """The closed Go server lists networks 0 through 287, including its seed."""
    if '2021-02-15 Server shut down' not in body or '<th>Upload Date</th>' not in body:
        raise ValueError('missing final Go network index')
    entries = re.findall(r'<tr><td>(\d+)</td><td>([^<]+)</td><td><a href="/networks/', body)
    if sorted(int(rank) for rank, _ in entries) != list(range(288)):
        raise ValueError('incomplete or duplicate Go network index')
    days = [datetime.strptime(t, '%Y-%m-%d %H:%M').date().isoformat() for _, t in entries]
    if min(days) != '2017-11-10' or max(days) != '2021-02-15':
        raise ValueError('unexpected date range')
    return dict(sorted(Counter(days).items()))


def sheepit_render_time(body):
    """Store exact tenths of reported render-months for each source date."""
    data = {}
    for row in json.loads(body, parse_float=Decimal)["rendered_months_per_day"]:
        day = row["date"]
        months = row["months"]
        if (date.fromisoformat(day).isoformat() != day or day in data
                or type(months) not in (int, Decimal)
                or not Decimal(months).is_finite() or months < 0):
            raise ValueError("invalid daily rendering report")
        tenths = months * 10
        if tenths != int(tenths):
            raise ValueError("unexpected rendering precision")
        data[day] = int(tenths)
    if not data:
        raise ValueError("missing rendering dates")
    return data


SOURCES = {
    "sheepit": (SHEEPIT_DASHBOARD, sheepit_render_time),
    'leelazero': ('https://zero.sjeng.org/', leela_zero),
    'climatepredictionnet': ('https://climateprediction.net/publications', climate),
    'gimps': ('https://www.mersenne.org/various/history.php', discoveries),
    'worldcommunitygrid': ('https://www.worldcommunitygrid.org/stat/viewGlobalHistory.do?numRecordsPerPage=365', grid),
    'katago': ('https://katagotraining.org/api/networks-for-elo/?run__name=kata1', kata),
    'folding': ('https://www.foldingathome.org/science/papers', publications),
    'leelachesszero': ('https://training.lczero.org/networks/?show_all=1', leela)
}


def merge(key, previous, data, stamp):
    annual = key in ANNUAL
    rows = {day:n for day,n in data.items() if annual or day<stamp[:10]}
    if not rows or any(type(n) is not int or n<0 for n in rows.values()):
        raise ValueError('missing or invalid values')
    old = previous['values']
    if annual or key in ('katago','gimps'):
        if sum(rows.values()) < .95*sum(old.values()) or not set(old).issubset(rows):
            raise ValueError('incomplete collection')
    elif max(rows)<max(old) or len(rows)<5:
        raise ValueError('stale or truncated collection')
    return {**previous,'values':dict(sorted((old|rows).items())),'retrieved':stamp,'failed':False}


def refresh(archive, fetch, now, index=None):
    for key,(url,parse) in SOURCES.items():
        if key == 'leelazero':
            continue  # Closed server. Keep the reviewed final snapshot.
        item=archive[key]
        last=datetime.fromisoformat(item.get('attempt',item['retrieved']))
        if 'attempt' in item and now-last < timedelta(hours=168 if key in ANNUAL or key == 'gimps' else 24):
            continue
        item['attempt']=now.isoformat()
        try:
            body=fetch(url)
            data=parse(body)
            archive[key]=merge(key,item,data,datetime.now(timezone.utc).isoformat())
            if index is not None and key in ANNUAL:
                try:
                    update_index(index,key,body,archive[key]['retrieved'])
                except Exception as error:
                    index[key]['failed']=True
                    print(key, 'citation index', type(error).__name__)
            print(key,len(data),'archive rows')
        except Exception as error:
            print(key,type(error).__name__)
            item['failed']=True
            if index is not None and key in ANNUAL:
                index[key]['failed']=True


if __name__=='__main__':
    from observe import fetch
    path=Path('public/archives.json')
    archive=json.loads(path.read_text())
    refs=Path('public/citations.json')
    index=json.loads(refs.read_text())
    refresh(archive,fetch,datetime.now(timezone.utc),index)
    refs.write_text(json.dumps(index,separators=(',',':')))
    path.write_text(json.dumps(archive,separators=(',',':')))
