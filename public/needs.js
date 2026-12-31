import { freshReport } from './series.js'
import { readProfile, scoreLabel, rankByValue } from './impact.js'

// Reviewed primary-source notices. Publication dates are retained even when
// a project's current work has changed. A notice never establishes live need.
export const workNotices = {
  amicablenumbers: {
    date: '2026-11-21',
    kind: 'New search announced',
    note: 'The project announced that a faster exhaustive search would begin December 1 after completing the earlier search in April. CPU tasks require 3.5 GB RAM according to the announcement.',
    source: 'https://sech.me/boinc/Amicable/old_news.php',
  },
  denishome: {
    date: '2026-03-19',
    kind: 'Reported pause',
    note: 'The project lead reported a break in research operations because of staffing and administrative responsibilities. Some simulations remained pending.',
    source: 'https://denis.usj.es/denisathome/old_news.php',
  },
  sidockhome: {
    date: '2026-07-20',
    kind: 'Reported restart',
    note: 'The project administrator announced restoration after extended maintenance and said existing BOINC participants might need to detach and reattach.',
    source: 'https://sidock.si/sidock/forum_thread.php?id=328&postid=2660',
  },
  boinccentral: {
    date: '2026-03-24',
    kind: 'Researcher recruitment',
    note: 'The team reported two completed campaigns and invited researchers with new projects to use the platform.',
    source: 'https://boinc.berkeley.edu/central/old_news.php',
  },
  gimps: {
    date: '2026-09-04',
    kind: 'Volunteer appeal',
    note: 'Following verification of the 51st Mersenne prime, the team invited contributors to help verify results toward the next milestone.',
    source: 'https://www.mersenne.org/',
  },
  rosettahome: {
    date: '2025-03-04',
    kind: 'Research update',
    note: 'The team described its focus on designing small molecules and peptides and reported progress with virtual screening.',
    source: 'https://boinc.bakerlab.org/rosetta/forum_thread.php?id=15898&postid=112169',
  },
  worldcommunitygrid: {
    date: '2026-06',
    kind: 'Research update',
    note: 'The Mapping Cancer Markers team reported more than 2.89 billion returned results as of April 2026 and described work on high-scoring genes associated with lung cancer.',
    source: 'https://worldcommunitygrid.org/about_us/article.s?articleId=829',
  },
}

export function queueWindow(history, id, days, now = Date.now()) {
  const cutoff = now - days * 86400000
  const values = new Map()
  let attempts = 0
  let failures = 0
  let excluded = 0
  for (const run of history) {
    const report = run.results?.[id]
    if (report === undefined) continue
    const retrieved = Date.parse(report?.time || run.time)
    if (!(retrieved >= cutoff && retrieved <= now)) continue
    attempts++
    if (typeof report !== 'object' || !report || report.error) {
      failures++
      continue
    }
    const observed = Date.parse(report.observed || report.time)
    if (!freshReport(report, retrieved) || observed < cutoff) {
      excluded++
      continue
    }
    const previous = values.get(observed)
    if (!previous || previous.retrieved <= retrieved)
      values.set(observed, { retrieved, ready: report.ready })
  }
  const samples = values.size
  const positive = [...values.values()].filter((reading) => reading.ready > 0).length
  const sampledDays = new Set(
    [...values.keys()].map((stamp) => new Date(stamp).toISOString().slice(0, 10)),
  ).size
  return { attempts, failures, excluded, samples, positive, sampledDays }
}

export function noticeLine(project, expanded = false) {
  const notice = workNotices[project.id]
  if (!notice) return ''
  const date = notice.date
  return expanded
    ? `<section><h2>Reported computing and project status</h2><p><b>${notice.kind}</b> · ${date}</p><p>${notice.note}</p><p><a href="${notice.source}">Project announcement ↗</a> · <a href="?view=Compute+Needs">Compute needs</a></p><footer>Reviewed December 31, 2026. Check current applicability with the project.</footer></section>`
    : `<div class="hardware"><a href="?view=Compute+Needs&amp;notice=${project.id}">${notice.kind} · ${date}</a></div>`
}

export function needsContent() {
  return `<section id="needs"><h2>Compute Need Index · Unrated</h2><p>Compare documented project updates with recent BOINC work availability. A verified current shortage requires a dated request, evidence that additional resources can be used, and sustained work. The queue measures below describe sampled availability. Project value is your personal rating.</p>
<div class="filters"><label>Queue history <select id="needs-period"><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></label><label>Project evidence <select id="needs-filter"><option value="all">Monitored or documented</option><option value="notices">Dated reports</option><option value="appeals">Volunteer appeals</option><option value="queues">Monitored BOINC queues</option></select></label><label>Sort by <select id="needs-sort"><option value="value">Project value</option><option value="availability">Positive reading share</option><option value="name">Name</option></select></label></div>
<p id="needs-status" role="status"></p><div class="scroll" tabindex="0" role="region" aria-label="Computing needs evidence"><table><thead><tr><th scope="col">Project &amp; dated evidence</th><th scope="col">Value</th><th scope="col">Ready now</th><th scope="col">Sampled availability</th><th scope="col">Failed / attempted</th><th scope="col">Excluded readings</th></tr></thead><tbody></tbody></table></div><footer>Repeated source observations count once. Failed or stale readings are excluded from positive shares. Dates and counts reflect source coverage. Independent networks and unmonitored projects have no comparable task queue.</footer></section>`
}
const number = (n) => (n == null ? '—' : n.toLocaleString('en-US'))
const share = (record) =>
  record.samples
    ? record.positive +
      ' of ' +
      record.samples +
      ' (' +
      ((100 * record.positive) / record.samples).toFixed(1) +
      '%)'
    : '—'
export function setupNeeds(root, projects, history, params) {
  const filter = root.querySelector('#needs-filter')
  const period = root.querySelector('#needs-period')
  const sort = root.querySelector('#needs-sort')
  const body = root.querySelector('tbody')
  const profile = readProfile()
  const selected = projects.find((p) => p.id === params.get('notice') && workNotices[p.id])
  if (selected) filter.value = 'notices'
  function draw() {
    const window = Number(period.value)
    const summaries = new Map(
      projects.filter((p) => p.monitor).map((p) => [p.id, queueWindow(history, p.id, window)]),
    )
    const list = projects.filter((p) => {
      const notice = workNotices[p.id]
      if (filter.value === 'notices') return Boolean(notice)
      if (filter.value === 'appeals') return notice?.kind === 'Volunteer appeal'
      if (filter.value === 'queues') return p.monitor
      return p.monitor || notice
    })
    let ordered = rankByValue(list, profile)
    if (sort.value === 'name') ordered = list.sort((a, b) => a.name.localeCompare(b.name))
    if (sort.value === 'availability') {
      const rate = (p) => {
        const row = summaries.get(p.id)
        return row?.samples ? row.positive / row.samples : -1
      }
      ordered.sort((a, b) => rate(b) - rate(a))
    }
    body.innerHTML = ordered
      .map((p) => {
        const notice = workNotices[p.id]
        const row = summaries.get(p.id)
        const report = notice
          ? '<details' +
            (selected === p ? ' open' : '') +
            '><summary>' +
            notice.kind +
            ' · ' +
            notice.date +
            '</summary><p>' +
            notice.note +
            '</p><a href="' +
            notice.source +
            '">Source ↗</a></details>'
          : '<div class="hardware">No dated report catalogued</div>'
        return `<tr id="need-${p.id}"><th scope="row"><a href="?id=${p.id}">${p.name}</a>${report}</th><td>${scoreLabel(p, profile)}</td><td>${number(p.data?.ready)}</td><td>${row ? share(row) + '<div>' + number(row.sampledDays) + ' sampled days</div>' : '—'}</td><td>${row?.attempts ? row.failures + ' / ' + row.attempts : '—'}</td><td>${number(row?.excluded)}</td></tr>`
      })
      .join('')
    root.querySelector('#needs-status').textContent =
      ordered.length +
      ' projects · ' +
      window +
      '-day rolling window. Current compute shortages remain unverified.'
  }
  root.addEventListener('change', draw)
  draw()
  if (selected) root.querySelector('#need-' + selected.id)?.scrollIntoView({ block: 'center' })
}
