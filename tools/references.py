"""Bibliography identifiers from the two reviewed project indexes."""
import html
import re


def title(raw):
    return ' '.join(html.unescape(re.sub(r'<[^>]*>', '', raw)).split())


def identifiers(key, body):
    found = {}

    def add(kind, identifier, year, label):
        label = title(label)
        if not label:
            return
        token = kind, identifier.casefold()
        if token not in found or year < found[token]['year']:
            found[token] = dict(kind=kind, id=identifier, year=year, title=label)

    if key == 'folding':
        for year, block in re.findall(r'papers-year__title">(\d{4})</h3>(.*?)</section>', body, re.S):
            for url, label in re.findall(r'papers__title" href="([^"]+)"[^>]*>(.*?)</a>', block, re.S):
                pmid = re.fullmatch(r'https://pubmed\.ncbi\.nlm\.nih\.gov/([1-9]\d{0,8})/?', url)
                doi = re.fullmatch(r'https://doi\.org/(10\.\d{4,9}/[a-zA-Z0-9._/-]+)', url)
                if pmid:
                    add('PMID', pmid[1], year, label)
                elif doi:
                    add('DOI', doi[1], year, label)
    elif key == 'climatepredictionnet':
        for year, block in re.findall(r'accordion-head">(\d{4})</a>(.*?)</div>', body, re.S):
            for entry in re.findall(r'<p>(.*?)</p>', block, re.S):
                label = re.match(r'\s*((?:<strong>.*?</strong>\s*)+)', entry, re.S)
                ids = {s.rstrip('.,').removesuffix('/meta').lower()
                       for s in re.findall(r'\b10\.\d{4,9}/[^\s"<]+', entry)}
                if label and len(ids) == 1:
                    doi = ids.pop()
                    if re.fullmatch(r'10\.\d{4,9}/[a-z0-9._/-]+', doi):
                        add('DOI', doi, year, label[1])
    return sorted(found.values(), key=lambda r: (-int(r['year']), r['title'].casefold()))


def update_index(index, key, body, stamp):
    rows = identifiers(key, body)
    previous = index[key]
    if not rows or len(rows) < len(previous['records']) * .95:
        raise ValueError('incomplete bibliography index')
    index[key] = dict(source=previous['source'], retrieved=stamp, failed=False, records=rows)
