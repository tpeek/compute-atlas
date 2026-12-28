"""Persist complete collection runs in UTC months independently of the rolling log."""
import json
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path


def instant(row):
    stamp = datetime.fromisoformat(row['time'].replace('Z', '+00:00'))
    if stamp.tzinfo is None:
        raise ValueError('missing collection offset')
    return stamp.astimezone(timezone.utc)


def write(path, data):
    path.write_text(json.dumps(data, separators=(',', ':'), allow_nan=False) + '\n')


def partition(root, history):
    root.mkdir(exist_ok=True)
    groups = defaultdict(list)
    for row in history:
        groups[instant(row).strftime('%Y-%m')].append(row)
    index = {}
    for month in sorted(set(groups) | {p.stem for p in root.glob('????-??.json')}):
        path = root / (month + '.json')
        rows = json.loads(path.read_text()) if path.exists() else []
        unique = {}
        for row in rows + groups[month]:
            stamp = instant(row)
            if stamp.strftime('%Y-%m') != month:
                raise ValueError('misfiled collection')
            if unique.setdefault(stamp, row) != row:
                raise ValueError('conflicting runs at the same instant')
        ordered = [unique[key] for key in sorted(unique)]
        if not ordered:
            raise ValueError('empty archive month')
        if rows != ordered:
            write(path, ordered)
        index[month] = len(ordered)
    write(root / 'index.json', index)


if __name__ == '__main__':
    partition(Path('public/months'), json.loads(Path('public/history.json').read_text()))
