"""Retain latest attempt and latest success per endpoint for lightweight views."""
import json
from pathlib import Path


def compact(history):
    keep = {len(history) - 1}
    seen = set()
    for i in reversed(range(len(history))):
        for group in ('networks', 'results'):
            for key, value in history[i].get(group, {}).items():
                if (key, group) not in seen:
                    keep.add(i)
                    seen.add((key, group))
                if isinstance(value, dict) and not value.get('error') and (group,key,'ok') not in seen:
                    keep.add(i)
                    seen.add((group,key,'ok'))
    return [history[i] for i in sorted(keep)]


if __name__ == '__main__':
    history = json.loads(Path('public/history.json').read_text())
    Path('public/recent.json').write_text(json.dumps(compact(history)))
