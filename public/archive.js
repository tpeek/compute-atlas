export const annualArchive = (id) => ['folding', 'climatepredictionnet'].includes(id)
export const archiveInfo = {
  sheepit: [
    'Reported render time (months)',
    'SheepIt reports accumulated rendering time for each date. The archive sums reported tenths of a render-month and excludes the retrieval date because it may be partial. Source dates have no specified time zone. Gaps are unknown.',
  ],
  ripeatlas: [
    'Connected probes by country',
    'RIPEstat reports connected probes in three selected countries. Counts include network infrastructure and do not measure individual volunteers, CPU capacity or global coverage.',
  ],
  leelazero: [
    'Go training network uploads',
    'Final Leela Zero index, including the initial network. Each numbered upload counts once on the calendar date shown by the server. The source gives no time zone. These are model records, not games.',
  ],
  climatepredictionnet: [
    'Climate bibliography entries',
    'One entry per citation in Oxford’s annual lists, including posters and background research before the September 2003 public launch. Counts may include repeated works and do not measure volunteer activity.',
  ],
  gimps: [
    'Mersenne prime discoveries',
    'Discovery dates reported by GIMPS since its first find in 1996. Only dates with discoveries appear. These counts do not measure computing activity.',
  ],
  worldcommunitygrid: [
    'Results returned',
    'Public launch onward. A result is a returned computation, not necessarily a unique scientific task. Dates absent from the report are excluded.',
  ],
  folding: [
    'Distinct publication titles',
    'Counts the project bibliography, including related research. Repeated normalized titles count once under their earliest listed year. This is not a count of verified discoveries.',
  ],
  katago: [
    'Training network records',
    'Creation dates of distinct named entries in the kata1 rating archive, including the initial model. Counts describe listed models, not training games.',
  ],
  leelachesszero: [
    'Chess network records',
    'Distinct numbered networks by UTC date in the project index. Only dates with listed networks contribute.',
  ],
}
const format = (n) => n.toLocaleString('en-US')
const sourceUrls = {
  sheepit: 'https://api.sheepit-renderfarm.com/api/v9/stats/dashboard',
  leelazero: 'https://zero.sjeng.org/',
  climatepredictionnet: 'https://climateprediction.net/publications',
  gimps: 'https://www.mersenne.org/various/history.php',
  worldcommunitygrid:
    'https://www.worldcommunitygrid.org/stat/viewGlobalHistory.do?numRecordsPerPage=365',
  folding: 'https://www.foldingathome.org/science/papers',
  katago: 'https://katagotraining.org/api/networks-for-elo/?run__name=kata1',
  leelachesszero: 'https://training.lczero.org/networks/?show_all=1',
}
export function buckets(values, year = '') {
  const groups = new Map()
  for (const [day, value] of Object.entries(values)) {
    if (
      !day.startsWith(year) ||
      !/^\d{4}(-\d{2}-\d{2})?$/.test(day) ||
      !Number.isSafeInteger(value) ||
      value < 0
    )
      continue
    const label = day.slice(0, year ? 7 : 4)
    const r = groups.get(label) || { label, total: 0, count: 0 }
    r.total += value
    r.count++
    groups.set(label, r)
  }
  return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label))
}
export function sourceChart(id, record, year) {
  const [name, note] = archiveInfo[id]
  if (!record) return '<section>Archive unavailable. Try again later.</section>'
  const rows = buckets(record.values, year)
  if (!rows.length) return '<section>No source records in this period.</section>'
  if (id === 'ripeatlas') return probeTable(record, year, name, note)
  const peak = Math.max(1, ...rows.map((r) => r.total))
  const sum = rows.reduce((a, r) => a + r.total, 0)
  const totalLabel = (value) => format(id === 'sheepit' ? value / 10 : value)
  const count = rows.reduce((a, r) => a + r.count, 0)
  const annual = annualArchive(id)
  const dates = Object.keys(record.values)
    .filter((day) => /^\d{4}(-\d{2}-\d{2})?$/.test(day))
    .sort()
  const grid = id === 'worldcommunitygrid'
  const first = year ? [dates[0], year + '-01-01'].sort().at(-1) : dates[0]
  const last = year ? [dates.at(-1), year + '-12-31'].sort()[0] : dates.at(-1)
  const missing = grid
    ? 1 + Math.round((Date.parse(last) - Date.parse(first)) / 86400000) - count
    : 0
  const gap = grid ? format(missing) + ' unreported days in this range. ' : ''
  const stale =
    Date.now() - Date.parse(record.retrieved) > (annual || id === 'gimps' ? 8 : 2) * 86400000

  return `<section><div class="row"><h2>${name}</h2><a href="${sourceUrls[id]}">Primary source ↗</a></div>
<p>${note}</p><div class="row"><b>${totalLabel(sum)} total · ${format(count)} reported ${annual ? 'years' : 'dates'}</b><a href="archives.json" download>Download JSON</a></div>
<p>Range · ${first} to ${last}. ${gap}Partial periods are included. Missing dates are unknown.</p>
<div class="scroll readings" tabindex="0" role="region" aria-label="Reported totals"><table><thead><tr><th>${year ? 'Month' : 'Year'}</th><th>Total</th><th aria-label="Relative to highest total"></th>${annual ? '' : '<th>Days listed</th>'}</tr></thead><tbody>${rows
    .reverse()
    .map(
      (r) =>
        `<tr><td>${r.label}</td><td>${totalLabel(r.total)}</td><td><svg width="150" height="12" aria-hidden="true"><rect width="${(150 * r.total) / peak}" height="12" rx="3" fill="var(--brand)"/></svg></td>${annual ? '' : '<td>' + r.count + '</td>'}</tr>`,
    )
    .join('')}</tbody></table></div>
<footer>${record.closed ? 'Final snapshot. ' : record.failed ? 'Last refresh failed. ' : stale ? 'Stale archive. ' : ''}Retrieved ${new Date(record.retrieved).toUTCString()} · <a href="?view=Historical+Trends&amp;archive=${id}${year ? '&amp;year=' + Number(year) : ''}">Link to this view</a></footer></section>`
}

function probeTable(record, year, name, note) {
  const series = ['cc_jp', 'cc_nl', 'cc_us'].map((k) => buckets(record.countries[k], year))
  const dates = Object.keys(record.values)
    .filter((k) => /^\d{4}-\d\d-\d\d$/.test(k) && k.startsWith(year))
    .sort()
  const first = dates[0],
    last = dates.at(-1)
  const missing = 1 + Math.round((Date.parse(last) - Date.parse(first)) / 86400000) - dates.length
  const average = (r) => (r.total / r.count).toLocaleString('en-US', { maximumFractionDigits: 1 })
  const rows = series[0].map(
    ({ label, count }, i) =>
      `<tr><td>${label}</td>${series.map((s) => '<td>' + average(s[i]) + '</td>').join('')}<td>${count}</td></tr>`,
  )
  return `<section><div class="row"><h2>${name}</h2><a href="https://stat.ripe.net/docs/data-api/api-endpoints/atlas-probe-deployment">RIPE NCC source ↗</a></div>
  <p>${note}</p>
  <p>Mean connected probes on reported dates · ${first} to ${last}. ${format(dates.length)} dates reported and ${format(missing)} missing within this range. Partial periods are included. Gaps can bias averages.</p>
  <div class="scroll readings" tabindex="0" role="region" aria-label="Average connected probes"><table><thead><tr><th>${year ? 'Month' : 'Year'}</th><th>Japan</th><th>Netherlands</th><th>United States</th><th>Days listed</th></tr></thead><tbody>${rows.reverse().join('')}</tbody></table></div>
  <footer>${record.failed ? 'Last refresh failed. ' : Date.now() - Date.parse(record.retrieved) > 8 * 86400000 ? 'Stale archive. ' : ''}Retrieved ${new Date(record.retrieved).toUTCString()} · <a href="probes.json" download>Download JSON</a> · <a href="?view=Historical+Trends&amp;archive=ripeatlas${year ? '&amp;year=' + Number(year) : ''}">Link to this view</a></footer></section>`
}
