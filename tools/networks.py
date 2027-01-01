"""Public network statistics. Each adapter preserves its source's measurement window."""
import json
import math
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
    # Aggregate only the published OS rows. Missing platforms remain unknown.
    groups = {"windows": {"win64", "windows"}, "linux": {"linux"}, "mac": {"macosx"}}
    known = set().union(*groups.values())
    for platform, aliases in groups.items():
        matching = [row for row in rows if row[0].casefold() in aliases]
        if matching:
            values[platform + "Cpus"] = sum(row[3] for row in matching)
            values[platform + "Cores"] = sum(row[4] for row in matching)
    other = [row for row in rows if row[0].casefold() not in known]
    values["otherCpus"] = sum(row[3] for row in other)
    values["otherCores"] = sum(row[4] for row in other)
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


def katago(body):
    text = ' '.join(re.sub('<[^>]+>', ' ', body).split())
    match = re.search(r'In the last 24h, ([\d,]+) distinct users have uploaded ([\d,]+) rows of training data, ([\d,]+) new training games, and ([\d,]+) new rating games\.', text)
    if not match or 'This run is named kata1' not in text:
        raise ValueError("unknown training run")
    values = []
    for s in match.groups():
        if not re.fullmatch(r'\d+|\d{1,3}(,\d{3})+', s):
            raise ValueError("invalid grouping")
        values.append(int(s.replace(',', '')))
    if not values[0] and any(values[1:]):
        raise ValueError("uploads without users")
    return dict(zip(('uploaders','rows','trainingGames','ratingGames'),values))


def openbench(body):
    text = ' '.join(re.sub(r'<[^>]+>', ' ', body).split())
    match = re.search(r'Active\s*:\s*(\d+) Machines? / (\d+) Threads? / (\d+(?:\.\d+)?) MNPS\b', text)
    if not match or 'OpenBench Testing Framework' not in text:
        raise ValueError("missing worker summary")
    machines, threads, rate = int(match[1]), int(match[2]), float(match[3])
    if threads < machines or (not machines and (threads or rate)) or not rate < float('inf'):
        raise ValueError("inconsistent worker summary")
    return dict(machines=machines,threads=threads,mnps=rate)


def sheepit(body):
    """Read the public SheepIt dashboard, excluding undated history arrays."""
    report = json.loads(body)
    metrics = {
        "remainingFrames": report["frames_remaining"]["value"],
        "activeProjects": report["active_projects"]["value"],
        "clients": report["connected_clients"]["value"],
        "processingFrames": report["processing_frames"]["value"],
        "totalFrames": report["total_frames_rendered"],
        "totalProjects": report["total_projects"],
    }
    if any(type(value) is not int or value < 0 for value in metrics.values()):
        raise ValueError("invalid dashboard counts")
    rate = report["frames_per_hour"]
    if type(rate) not in (int, float) or not math.isfinite(rate) or rate < 0:
        raise ValueError("invalid rendering rate")
    return dict(metrics, framesPerHour=rate)


SHEEPIT_DASHBOARD = "https://api.sheepit-renderfarm.com/api/v9/stats/dashboard"


SOURCES = {
    "sheepit": (SHEEPIT_DASHBOARD, sheepit),
    "katago": ("https://katagotraining.org/", katago),
    "grantnet": ("https://chess.grantnet.us/index/", openbench),
    "leelachesszero": ("https://training.lczero.org/", leela),
    "folding": ("https://api.foldingathome.org/os?days=7", folding),
    "folding1": ("https://api.foldingathome.org/os?days=1", folding),
    "folding50": ("https://api.foldingathome.org/os?days=50", folding),
    "gimps": ("https://www.mersenne.org/PrimeNet/", gimps),
}


def daily(history, fetch, now):
    results = {}
    for key, (url, parse) in SOURCES.items():
        last = next((h.get("networks", {}).get(key) for h in reversed(history)
                     if key in h.get("networks", {})), None)
        # Refresh the seven-day report once if a same-day legacy record has
        # totals only. Failed checks still respect the daily request limit.
        legacy_folding = key == "folding" and last and not last.get("error") and "otherCpus" not in last
        if last and last["time"][:10] == now()[:10] and not legacy_folding:
            continue
        try:
            data = parse(fetch(url))
        except Exception as error:
            print(key, type(error).__name__)
            data = {"error": "No valid response"}
        results[key] = dict(data, time=now(), url=url)
    return results


PRIME_GRAPH = "https://www.mersenne.org/primenet/graphs.php"


def prime_graph(body):
    if "New accounts per day" not in body or "Compute power (TFLOP/s)" not in body:
        raise ValueError("missing chart labels")
    dates = {}
    for text in re.findall(r"<title>(.*?)</title>", body, re.S):
        parts = text.splitlines()
        if len(parts) < 2:
            continue
        metric = {"TFLOP/s": "tflops", "Users": "newUsers"}.get(parts[1].partition(":")[0])
        if not metric:
            continue
        day = datetime.strptime(parts[0], "%Y-%m-%d").date().isoformat()
        amount = parts[1].partition(":")[2].strip()
        if not re.fullmatch(r"\d+|\d{1,3}(,\d{3})+", amount) or metric in dates.setdefault(day, {}):
            raise ValueError("invalid daily value")
        dates[day][metric] = int(amount.replace(",", ""))
    if not dates or any(len(row)!=2 for row in dates.values()):
        raise ValueError("incomplete daily data")
    return dates
