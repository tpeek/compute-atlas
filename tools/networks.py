"""Public network statistics. Each adapter preserves its source's measurement window."""
import json
import re
from datetime import datetime, timezone


def folding(body):
    columns, *rows = json.loads(body)
    if columns != ["OS", "AMD GPUs", "NVidia GPUs", "CPUs", "CPU cores", "TFLOPS", "x86 TFLOPS"]:
        raise ValueError("unexpected OS statistics columns")
    names = set()
    for row in rows:
        if len(row) != len(columns) or not row[0] or row[0] in names or row[0].lower() == "total":
            raise ValueError("invalid platform breakdown")
        names.add(row[0])
        if any(type(n) is not int or n < 0 for n in row[1:5]):
            raise ValueError("invalid device count")
    if not rows:
        raise ValueError("missing platforms")
    values = {key: sum(row[i] for row in rows)
              for i, key in enumerate(("amd", "nvidia", "cpus", "cores"), 1)}
    if not sum(values.values()):
        raise ValueError("empty activity")
    return values


def gimps(body):
    text = " ".join(re.sub(r"<[^>]+>|&nbsp;", " ", body).split())
    stamp = re.search(r"PrimeNet Activity Summary (\d{4}-\d\d-\d\d \d\d:\d\d) UTC", text)
    counts = re.search(r"Recently Active and Work Done Resource 24 hours 7 days 30 days "
                       r"user IDs (\d+) (\d+) (\d+) computers (\d+) (\d+) (\d+) "
                       r"work units (\d+) (\d+) (\d+)\b", text)
    if not counts or not stamp:
        raise ValueError("unrecognized PrimeNet report")
    data = list(map(int, counts.groups()))
    if not sum(data) or any(data[i:i+3] != sorted(data[i:i+3]) for i in (0,3,6)):
        raise ValueError("inconsistent activity windows")
    observed = datetime.strptime(stamp[1], "%Y-%m-%d %H:%M").replace(tzinfo=timezone.utc)
    return dict(observed=observed.isoformat(), accounts=data[1], computers=data[4], work=data[7])


def leela(body):
    match = re.search(r"<h6>\s*(\d+) users? in the last day ha(?:ve|s) played (\d+) games?\s*</h6>", body)
    if not match or int(match[1]) == 0 and int(match[2]) > 0:
        raise ValueError("unrecognized training activity")
    return dict(players=int(match[1]), games=int(match[2]))


SOURCES = {
    "leelachesszero": ("https://training.lczero.org/", leela),
    "folding": ("https://api.foldingathome.org/os?days=7", folding),
    "gimps": ("https://www.mersenne.org/PrimeNet/", gimps),
}


def daily(history, fetch, now):
    results = {}
    for key, (url, parse) in SOURCES.items():
        last = next((h.get("networks", {}).get(key) for h in reversed(history)
                     if key in h.get("networks", {})), None)
        if last and last["time"][:10] == now()[:10]:
            continue
        try:
            data = parse(fetch(url))
        except Exception as error:
            print(key, type(error).__name__)
            data = {"error": "No valid response"}
        results[key] = dict(data, time=now(), url=url)
    return results
