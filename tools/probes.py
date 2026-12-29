"""RIPEstat aggregate probe coverage. No individual probe data is requested."""
from datetime import date, datetime, timezone, timedelta
import json
from pathlib import Path

CODES = ('cc_nl', 'cc_us', 'cc_jp')
SOURCE = 'https://stat.ripe.net/data/atlas-probe-deployment/data.json?resource=' + ','.join(CODES)


def parse(body, today):
    payload = json.loads(body)
    if payload['status'] != 'ok' or payload['data_call_name'] != 'atlas-probe-deployment':
        raise ValueError('not a deployment report')
    result = {}
    for group in payload['data']['deployments']:
        key = group['resource']
        if key not in CODES or key in result:
            raise ValueError('unexpected country')
        values = {}
        for item in group['deployment']:
            day = item['date']
            n = item['statuses']['connected']
            if (day in values or type(n) is not int or n < 0 or
                    date.fromisoformat(day).isoformat() != day or date.fromisoformat(day) > today):
                raise ValueError('invalid deployment row')
            values[day] = n
        if not values:
            raise ValueError('empty country series')
        result[key] = dict(sorted(values.items()))
    if set(result) != set(CODES) or any(result[k].keys() != result[CODES[0]].keys() for k in CODES):
        raise ValueError('inconsistent country coverage')
    return result


def refresh(previous, fetch, now):
    if 'attempt' in previous and now - datetime.fromisoformat(previous['attempt']) < timedelta(days=7):
        return previous
    stamp = now.isoformat()
    try:
        data = parse(fetch(SOURCE), now.date())
        for key, old in previous.get('countries', {}).items():
            if not old.keys() <= data[key].keys():
                raise ValueError('truncated historical response')
        return dict(countries=data, source=SOURCE, retrieved=stamp, attempt=stamp, failed=False)
    except Exception as error:
        if not previous:
            raise
        print('RIPEstat', type(error).__name__)
        return dict(previous, failed=True, attempt=stamp)


if __name__ == '__main__':
    from observe import fetch
    path = Path('public/probes.json')
    current = json.loads(path.read_text())
    updated = refresh(current, fetch, datetime.now(timezone.utc))
    path.write_text(json.dumps(updated, separators=(',', ':')))
