const windows = [
  { days: 1, source: 'folding1' },
  { days: 7, source: 'folding' },
  { days: 50, source: 'folding50' },
]
const metrics = {
  macCpus: 'macOS CPUs',
  macCores: 'macOS CPU cores',
  linuxCpus: 'Linux CPUs',
  windowsCpus: 'Windows CPUs',
  otherCpus: 'Other reported CPUs',
}
const metricEntries = windows.flatMap(({ days, source }) =>
  Object.entries(metrics).map(([key, label]) => [
    'folding' + days + '-' + key,
    { key, source, label: label + ' · ' + days + '-day activity' },
  ]),
)
export const foldingSeries = Object.fromEntries(metricEntries)
export const foldingMeasures = Object.fromEntries(
  metricEntries.map(([id, metric]) => [id, metric.label]),
)
const number = (value) => (Number.isFinite(value) ? value.toLocaleString('en-US') : '—')
const format = (stamp) => new Date(stamp).toUTCString().slice(5, 22) + ' UTC'

export function foldingPlatformPanel(history, now = Date.now()) {
  const reports = windows.map(({ days, source }) => {
    const checks = history.map((run) => run.networks?.[source]).filter(Boolean)
    // Older seven-day observations contain totals but no platform breakdown.
    const sample = checks
      .filter((report) => !report.error && Object.hasOwn(report, 'otherCpus'))
      .at(-1)
    return { days, sample, failed: Boolean(checks.at(-1)?.error) }
  })
  return `<section id="folding-platforms"><h2>Folding@home CPU activity by operating system</h2>
<p>Each report counts CPUs and cores active within its own preceding time window. The source groups Mac computers together and gives no Apple silicon versus Intel split. Counts describe reported activity; they do not establish hardware eligibility or available assignments.</p>
<div class="scroll" tabindex="0" role="region" aria-label="Folding CPU activity by window"><table><thead><tr><th scope="col">Metric</th>${reports.map((r) => '<th scope="col">' + r.days + (r.days === 1 ? ' day' : ' days') + '</th>').join('')}</tr></thead><tbody>
${Object.entries({ ...metrics, cpus: 'All reported CPUs', cores: 'All reported CPU cores' })
  .map(
    ([key, label]) =>
      `<tr><th scope="row">${label}</th>${reports.map((r) => '<td>' + number(r.sample?.[key]) + '</td>').join('')}</tr>`,
  )
  .join('')}
<tr><th scope="row">Report</th>${reports.map(({ days, sample, failed }) => `<td>${failed ? 'Latest check failed · ' : ''}${sample ? ((now - Date.parse(sample.time)) / 36e5 > 36 ? 'Stale · ' : '') + format(sample.time) : 'Awaiting report'}<br><a href="https://api.foldingathome.org/os?days=${days}">Source ↗</a></td>`).join('')}</tr></tbody></table></div>
<footer>Overlapping windows are never summed. Windows combines the Windows and Win64 rows. A dash means no reported value. <a href="?view=Historical+Trends&amp;project=folding">Explore historical platform metrics →</a></footer></section>`
}
