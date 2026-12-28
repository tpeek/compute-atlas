"""Derive queue coverage by UTC run day from the retained collection months."""
from collections import defaultdict
from datetime import timedelta
import json
from pathlib import Path

if __package__:
    from .months import instant, write
else:
    from months import instant, write


def summary(rows):
    days = defaultdict(dict)
    for row in sorted(rows, key=instant):
        day = instant(row).date().isoformat()
        for project, result in row['results'].items():
            counts = days[day].setdefault(project, dict(checks=0, failed=0, excluded=0, values={}))
            counts['checks'] += 1
            if not isinstance(result, dict) or 'error' in result:
                counts['failed'] += 1
                continue
            ready = result.get('ready')
            try:
                retrieved = instant(result)
                observed = instant({'time': result.get('observed') or result['time']})
            except (KeyError, ValueError, TypeError, AttributeError):
                counts['excluded'] += 1
                continue
            if (type(ready) is not int or ready < 0 or
                    not timedelta(0) <= retrieved - observed < timedelta(hours=3)):
                counts['excluded'] += 1
                continue
            counts['values'][observed] = ready
    for projects in days.values():
        for counts in projects.values():
            values = counts.pop('values')
            counts.update(samples=len(values), positive=sum(v > 0 for v in values.values()),
                          low=min(values.values(), default=None), peak=max(values.values(), default=None),
                          last=values[max(values)] if values else None)
    return days


if __name__ == '__main__':
    root = Path('public/daily')
    root.mkdir(exist_ok=True)
    for path in Path('public/months').glob('????-??.json'):
        write(root / path.name, summary(json.loads(path.read_text())))
