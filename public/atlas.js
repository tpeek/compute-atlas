import { dailyReport, comparison } from './daily.js'
import { buildsFor, processor, typeNames, macNames, shortlist } from './hardware.js'
import { annualArchive, archiveInfo, buckets, sourceChart } from './archive.js'
import { series, freshReport } from './series.js'
import { foldingMeasures, foldingSeries, foldingPlatformPanel } from './folding-platforms.js'
import { noticeLine, needsContent, setupNeeds } from './needs.js'
import {
  readProfile,
  scoreLabel,
  rankByValue,
  matchesValue,
  valueFilters,
  valueFilterOptions,
  valueSortOptions,
  valueContent,
  detailContent,
  setupValue,
  setupDetail,
} from './impact.js'
const query = new URLSearchParams(location.search)
const full = ['Historical Trends', 'Compute Needs'].includes(query.get('view')) || query.has('id')
async function loadJSON(name) {
  const response = await fetch(name + '.json')
  if (!response.ok) throw new Error('Unable to load ' + name)
  return response.json()
}
function getPreference(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function setPreference(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Controls remain usable for this visit.
  }
}
const [projects, historyLog, icons] = await Promise.all([
  loadJSON('projects'),
  loadJSON(full ? 'history' : 'recent')
    .then((data) => (Array.isArray(data) ? data : []))
    .catch(() => []),
  loadJSON('icons'),
])
const $ = (s) => document.querySelector(s),
  icon = (k) => icons[k],
  num = (x) => (x == null ? '—' : x.toLocaleString('en-US')),
  fmt = (t) => new Date(t).toUTCString().slice(5, 22) + ' UTC',
  age = (t) => (Date.now() - Date.parse(t)) / 36e5
const pages = [
  'Overview',
  'Projects',
  'Live Status',
  'Compute Needs',
  'Scientific Impact',
  'Historical Trends',
  'Achievements',
  'News',
  'Find My Project',
  'Project Archive',
  'Data & Methodology',
]
const symbols =
  'layout-dashboard folders activity cpu microscope chart-no-axes-combined trophy newspaper compass archive database'.split(
    ' ',
  )
const params = query,
  project = projects.find((p) => p.id === params.get('id')),
  page = project ? 1 : Math.max(0, pages.indexOf(params.get('view')))
const link = (i, label = pages[i]) => `<a href="?view=${encodeURIComponent(pages[i])}">${label}</a>`
const latest = historyLog.at(-1),
  groups = {}
for (const p of projects) {
  p.samples = historyLog.map((h) => h.results[p.id]).filter((x) => x?.time)
  p.last = p.samples.at(-1)
  p.data = freshReport(p.last) ? p.last : null
  groups[p.category] = (groups[p.category] || 0) + 1
}
const observed = projects.filter((p) => p.data),
  ready = observed.filter((p) => p.data.ready > 0).sort((a, b) => b.data.ready - a.data.ready)
const total = (k) => (observed.length ? num(observed.reduce((a, p) => a + p.data[k], 0)) : '—')
const categories = Object.entries(groups).sort((a, b) => b[1] - a[1])
const colors = [
  '#5263e9',
  '#16ac9a',
  '#f2a847',
  '#9480ed',
  '#529fea',
  '#ed7890',
  '#80b958',
  '#95a2b5',
  '#a25394',
  '#18839b',
  '#df7640',
  '#6e8942',
  '#ad728e',
]
const dot = (c) =>
  `<svg width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="5" fill="${c}"/></svg>`
const entry = (p) => `<a href="?id=${p.id}">${p.name}</a>`
$('nav').innerHTML =
  `<a class="brand" href="./">${icon('orbit')} Compute Atlas</a>` +
  pages
    .map(
      (v, i) =>
        (['Observatory', '', '', '', 'Research', '', '', '', 'Participate', 'Resources', ''][i]
          ? `<small>${['Observatory', '', '', '', 'Research', '', '', '', 'Participate', 'Resources'][i]}</small>`
          : '') +
        `<a href="?view=${encodeURIComponent(v)}" ${i === page ? 'aria-current="page"' : ''}>${icon(symbols[i])}${v}</a>`,
    )
    .join('') +
  '<a class="repo" href="https://github.com/tpeek/compute-atlas">GitHub ' +
  icon('arrow-up-right') +
  '</a>'
$('header').innerHTML =
  `<button id="menu" aria-label="Navigation">${icon('menu')}</button><span>Volunteer Computing Observatory</span><div class="spacer"></div><span class="stamp">${icon('clock')} ${latest ? (age(latest.time) > 3 ? 'Stale · ' : '') + fmt(latest.time) : 'Observation data unavailable'}</span><button id="theme" aria-label="Switch color theme"></button>`
$('#menu').onclick = () => document.body.classList.toggle('open')
function theme(dark) {
  document.body.classList.toggle('dark', dark)
  $('#theme').innerHTML = icon(dark ? 'sun' : 'moon')
}
theme(
  getPreference('theme')
    ? getPreference('theme') === 'dark'
    : matchMedia('(prefers-color-scheme:dark)').matches,
)
$('#theme').onclick = () => {
  theme(!document.body.classList.contains('dark'))
  setPreference('theme', document.body.classList.contains('dark') ? 'dark' : 'light')
}
function cards() {
  return (
    '<div class="cards">' +
    [
      [
        'Projects tracked',
        projects.length,
        'Across ' + categories.length + ' research fields',
        'layers',
      ],
      ['Work available', ready.length, 'Of ' + observed.length + ' fresh readings', 'activity'],
      ['Tasks ready', total('ready'), 'Waiting to be sent', 'boxes'],
      ['In progress', total('running'), 'Tasks on volunteer devices', 'cpu'],
    ]
      .map(
        ([t, n, h, i]) =>
          `<section><div class="row">${t}<i>${icon(i)}</i></div><strong>${n}</strong>${h}</section>`,
      )
      .join('') +
    '</div>'
  )
}
function charts() {
  let offset = 0
  return `<div class="charts"><section><h2>Research fields</h2><div class="mix"><div class="ring"><svg viewBox="0 0 110 110" aria-hidden="true">${categories
    .map(([, n], i) => {
      let size = (100 * n) / projects.length
      offset += size
      return `<circle cx="55" cy="55" r="46" pathLength="100" fill="none" stroke-width="14" stroke="${colors[i % colors.length]}" stroke-dasharray="${size - 0.55} 100" stroke-dashoffset="${size - offset}" transform="rotate(-90 55 55)"/>`
    })
    .join(
      '',
    )}</svg><div><strong>${projects.length}</strong>Projects</div></div><div class="legend">${categories.map(([c, n], i) => `<div>${dot(colors[i % colors.length])}${c}<b>${n}</b></div>`).join('')}</div></div></section>
<section><div class="row"><h2>Largest work queues</h2>${link(2, 'View all →')}</div><p>Tasks ready to send</p>${
    ready
      .slice(0, 6)
      .map(
        (p) =>
          `<div class="bar">${entry(p)}<svg width="100%" height="10" aria-hidden="true"><rect width="100%" height="10" rx="4" fill="var(--track)"/><rect width="${(100 * p.data.ready) / ready[0].data.ready}%" height="10" rx="4" fill="#5969eb"/></svg><b>${num(p.data.ready)}</b></div>`,
      )
      .join('') || 'No fresh positive readings.'
  }</section></div>`
}
const status = (p) =>
  p.data ? (p.data.ready ? 'Available' : 'Empty') : p.last ? 'Stale' : p.state || 'Unknown'
function buildDetails(p, builds, showMac = false) {
  if (!builds.length) return ''
  const label =
    builds.length === 1
      ? builds[0].name + ' · ' + builds[0].version
      : builds.length + ' reviewed Mac builds'
  return `<details class="builds"><summary>${label}</summary><ul>${builds.map((b) => `<li>${showMac ? macNames[b.mac] + ' · ' : ''}${b.name} · ${b.version}${b.minimum ? ' · macOS ' + b.minimum + '+' : ''}${b.memoryGB ? ' · ' + b.memoryGB + ' GB listed RAM' : ''} · ${b.runtime || 'No Docker or VirtualBox listed'}</li>`).join('')}</ul><a href="${p.applications.url}">Application source ↗</a>${p.applications.requirementsSource ? ' · <a href="' + p.applications.requirementsSource + '">Requirements source ↗</a>' : ''} · Checked ${p.applications.reviewed}</details>`
}
function table(list, hardware = false, system = '', setup = 'all', valueProfile = null) {
  return `<div class="scroll" tabindex="0" role="region" aria-label="Project activity"><table><thead><tr>${['Project', 'Research field', 'Work / status', 'Tasks ready', 'In progress', 'Hosts¹'].map((t) => '<th>' + t + '</th>').join('')}</tr></thead><tbody>${list.map((p) => `<tr><td>${entry(p)}${Object.hasOwn(macNames, system) ? buildDetails(p, buildsFor(p, system, setup)) : ''}${hardware ? '<div class="hardware">' + typeNames[processor(p)] + '</div>' : ''}${valueProfile ? '<div>Value · ' + scoreLabel(p, valueProfile) + '</div>' + noticeLine(p) : ''}</td><td>${dot(colors[categories.findIndex(([c]) => c === p.category) % colors.length])} ${p.category}</td><td><span class="pill ${p.data?.ready ? 'yes' : ''}">● ${status(p)}</span></td><td>${num(p.data?.ready)}</td><td>${num(p.data?.running)}</td><td>${num(p.data?.hosts)}</td></tr>`).join('')}</tbody></table></div><footer>¹ Computers with recent credit. A dash indicates unavailable data. ${list.length} projects shown.</footer>`
}
const opts = (a) => a.map((v) => `<option>${v}</option>`).join('')
const filter = `<div class="filters"><input type="search" placeholder="Search projects" aria-label="Search projects"><select id="platform" aria-label="Computing platform"><option value="">All platforms</option>${opts([...new Set(projects.map((p) => p.platform))])}</select><select id="field" aria-label="Research field"><option value="">All fields</option>${opts(categories.map(([c]) => c))}</select><select id="processor" aria-label="Processor support"><option value="">All processors</option>${Object.entries(
  typeNames,
)
  .map(([k, t]) => '<option value="' + k + '">' + t + '</option>')
  .join(
    '',
  )}</select><select id="state" aria-label="Work status"><option value="">All statuses</option>${opts([...new Set(projects.map(status))])}</select><select id="min-value" aria-label="Value filter">${valueFilterOptions}</select><select id="sort" aria-label="Sort by">${opts(['Name', 'Tasks ready', 'In progress', 'Hosts'])}${valueSortOptions}</select></div>`
const events = [
  [
    2026,
    'amicablenumbers',
    'The completed search up to 10²¹ found 4,810,863 twenty-one-digit amicable numbers, of which 4,661,814 were found by BOINC volunteers. A new search up to 10²² was announced in November.',
    'https://sech.me/boinc/Amicable/old_news.php',
  ],
  [
    2024,
    'gimps',
    'Cloud GPUs helped identify the Mersenne prime 2¹³⁶²⁷⁹⁸⁴¹ − 1.',
    'https://www.mersenne.org/?new=true',
  ],
  [
    2021,
    'folding',
    'Simulations revealed how the SARS-CoV-2 spike opens and exposed hidden binding pockets.',
    'https://pubmed.ncbi.nlm.nih.gov/34031561/',
    '10.1038/s41557-021-00707-0',
  ],
  [
    2020,
    'seti',
    'Volunteer work distribution paused for analysis.',
    projects.find((p) => p.id === 'seti').evidence.pause.url,
  ],
  [
    2014,
    'ogr27',
    'Volunteers completed a five-year search for optimal rulers.',
    'https://www.distributed.net/News',
  ],
  [
    2010,
    'einsteinhome',
    'Volunteers discovered pulsar J2007+2722 in Arecibo radio data.',
    'https://pubmed.ncbi.nlm.nih.gov/20705813/',
    '10.1126/science.1195253',
  ],
  [
    2010,
    'cashome',
    'IHEP reported 2,550 registered users at the time of its October 2010 operations announcement.',
    'https://www.ihep.cas.cn/xwdt2022/gnxw/hotnews/2010/202105/t20210518_6019403.html',
  ],
  [
    2009,
    'dockinghome',
    'The University of Delaware reported more than 6,000 volunteers contributing computer time to molecular docking research.',
    'https://www1.udel.edu/udaily/2009/jun/showcases060809.html',
  ],
  [
    2008,
    'ogr25',
    'The exhaustive search confirmed the optimal 25-mark ruler.',
    'https://www.distributed.net/News',
  ],
  [
    2006,
    'malariacontrolproject',
    'CERN reported that an initial test with 500 volunteers provided processing time equivalent to about 150 years on one computer before the public launch.',
    'https://home.cern/putting-your-computer-to-work-to-fight-against-malaria-in-africa/',
  ],
  [
    2005,
    'climatepredictionnet',
    'Volunteers ran thousands of climate simulations to study how model assumptions affect the warming expected from doubling atmospheric carbon dioxide.',
    'https://www.nature.com/articles/nature03301',
    '10.1038/nature03301',
  ],
]
function feed(list) {
  return list
    .map(
      ([year, id, t, u, doi]) =>
        `<section><h2>${year} · ${entry(projects.find((p) => p.id === id))}</h2><p>${t}</p><a href="${u}">Read source ↗</a>${doi ? ' · <a href="https://doi.org/' + doi + '">DOI ' + doi + ' ↗</a>' : ''}</section>`,
    )
    .join('')
}

const queueMetrics = {
  ready: 'Tasks ready',
  running: 'Tasks in progress',
  users: 'Accounts with recent credit',
  hosts: 'Hosts with recent credit',
  gflops: 'Reported GFLOPS',
  validation: 'Awaiting validation',
  assimilation: 'Awaiting assimilation',
}
const archives =
  page === 5 || Boolean(project && archiveInfo[project.id])
    ? await fetch('archives.json')
        .then((r) => r.json())
        .catch(() => ({}))
    : {}
if (page === 5 || project?.id === 'ripeatlas') {
  try {
    const probes = await (await fetch('probes.json')).json()
    archives.ripeatlas = { ...probes, values: probes.countries.cc_nl }
  } catch {
    // Leave the other project charts usable when this download fails.
  }
}
const archiveId = Object.keys(archiveInfo).find((k) => k === params.get('archive'))
function archiveLink(p) {
  return '<a href="?view=Historical+Trends&amp;archive=' + p.id + '">' + p.name + '</a>'
}
const primeMetrics = { tflops: 'Estimated TFLOP/s', newUsers: 'New user accounts' }
const primeDates =
  page === 5 || project?.id === 'gimps'
    ? await loadJSON('primenet')
        .then((data) => data.days || {})
        .catch(() => ({}))
    : {}
for (const row of historyLog) Object.assign(primeDates, row.primeDays)
const dailyHistory = Object.entries(primeDates).map(([date, data]) => ({
  networks: { gimps: { time: date + 'T00:00:00Z', ...data } },
}))
function measures(p) {
  if (archiveInfo[p.id])
    return {
      ...(p.id === 'gimps' ? primeMetrics : {}),
      ...(networkMetrics[p.id] || (p.monitor ? queueMetrics : {})),
      ...(p.id === 'folding' ? foldingMeasures : {}),
      archive: archiveInfo[p.id][0] + ' · archive',
    }
  return networkMetrics[p.id] || queueMetrics
}
function trend(p, days = 7, key = 'ready') {
  const independent = Boolean(networkMetrics[p.id])
  const label = measures(p)[key]
  const daily = key in primeMetrics
  const timeLabel = (t) => (daily ? new Date(t).toISOString().slice(0, 10) : fmt(t))
  const now = daily ? Math.floor(Date.now() / 86400000) * 86400000 : Date.now()
  const foldingMetric = p.id === 'folding' ? foldingSeries[key] : undefined
  const { display, points, attempts, failures, change, available } = series(
    daily ? dailyHistory : historyLog,
    foldingMetric?.source || p.id,
    foldingMetric?.key || key,
    independent,
    days,
    now,
  )
  const max = Math.max(1, ...display.map(([, v]) => v))
  const pct = change === null ? '—' : change.toFixed(1) + '%'
  const title = independent ? 'Network history' : 'Queue history'
  const availability =
    available === null
      ? ''
      : ` · Positive queues · ${available} of ${points.length} (${((available * 100) / points.length).toFixed(1)}%)`
  const chart = display
    .map(([t, v]) => {
      const x = 8 + 584 * (1 - (now - t) / (days * 86400000)),
        y = 132 - (120 * v) / max
      return `<g><title>${timeLabel(t)} · ${num(v)}</title><line x1="${x}" x2="${x}" y1="132" y2="${y}" stroke="var(--brand)" stroke-width="4"/><circle cx="${x}" cy="${y}" r="3.5" fill="var(--brand)"/></g>`
    })
    .join('')
  return `<section><div class="row"><h2>${title} · ${label}</h2>${page === 5 ? entry(p) : '<a href="?view=Historical+Trends&amp;project=' + p.id + '">Explore trends →</a>'}</div>
<p>Distinct readings · ${points.length}${daily ? ' · <a href="https://www.mersenne.org/primenet/graphs.php">PrimeNet daily reports ↗</a> · <a href="primenet.json">Original data</a>' : ` &nbsp; Failed checks · ${failures} of ${attempts}`}${availability}</p>
${
  display.length
    ? `<div class="row"><span>Last value <b>${num(points.at(-1)[1])}</b></span><span>First to last <b>${pct}</b></span></div>
${
  display.length > 1
    ? `<svg class="history" viewBox="0 0 600 144" role="img" aria-label="${label} over ${days} days. Values listed below."><path d="M8 12 H592 M8 72 H592 M8 132 H592" stroke="var(--line)"/>${chart}</svg>
<div class="row"><span>${fmt(now - days * 86400000)}</span><span>${fmt(now)}</span></div>
<p>${days === 1 ? 'Distinct observations' : 'Last reading per UTC day'} · peak shown ${num(Math.max(...display.map((x) => x[1])))}. Gaps indicate missing coverage. Percentages use all distinct readings, not elapsed time.</p>
`
    : '<p>Only one time point to show. The chart will appear when a second is available.</p>'
}
<div class="scroll readings" tabindex="0" role="region" aria-label="Historical readings"><table><thead><tr><th>Observation or retrieval</th><th>${label}</th></tr></thead><tbody>${display
        .reverse()
        .map(([t, v]) => `<tr><td>${timeLabel(t)}</td><td>${num(v)}</td></tr>`)
        .join('')}</tbody></table></div>`
    : 'No measurements in this window.'
}</section>`
}
const eventNames = {
  development: 'Development milestone',
  start: 'Reported launch',
  testing: 'Testing milestone',
  registration: 'Registration milestone',
  operations: 'Operations milestone',
  pause: 'Distribution pause',
  dispatchEnd: 'New task distribution ended',
  end: 'Reported end',
}
function recordDates(p) {
  return Object.entries(eventNames)
    .map(([k, label]) => {
      const evidence = p.evidence?.[k]
      if (evidence)
        return `<p>${label} · ${evidence.date} · <a href="${evidence.url}">Primary source ↗</a><br>${evidence.note}</p>`
      return p[k]
        ? `<p>${label} · ${p[k]} · <a href="${p.dateSource || p.source}">Provisional date ↗</a></p>`
        : ''
    })
    .join('')
}
function evidenceIndex() {
  const rows = projects
    .flatMap((p) => Object.entries(p.evidence || {}).map(([key, e]) => ({ p, key, ...e })))
    .sort((a, b) => b.date.localeCompare(a.date))
  return `<section><h2>Primary records · ${rows.length} events</h2><p>Dates retain the precision of the source. Development, testing, registration, operations and distribution changes are separate events. Only reported launches and endings contribute to the annual register.</p><div class="scroll" tabindex="0" role="region" aria-label="Primary records"><table><thead><tr><th>Date</th><th>Project</th><th>Event</th></tr></thead><tbody>${rows.map((e) => `<tr><td>${e.date}</td><td>${entry(e.p)}</td><td><a href="${e.url}">${eventNames[e.key]} ↗</a></td></tr>`).join('')}</tbody></table></div></section>`
}

function chronology(source = 'all') {
  let confirmed = 0,
    provisional = 0
  const years = new Map()
  for (const p of projects)
    for (const k of ['start', 'end']) {
      if (!p[k]) continue
      const primary = Boolean(p.evidence?.[k])
      if (primary) confirmed++
      else provisional++
      if ((source === 'primary' && !primary) || (source === 'provisional' && primary)) continue
      if (!years.has(p[k])) years.set(p[k], { start: [], end: [] })
      years.get(p[k])[k].push(p)
    }
  return `<p role="status">Showing ${source === 'primary' ? confirmed : source === 'provisional' ? provisional : confirmed + provisional} events · ${years.size} years</p>
<div class="scroll" tabindex="0" role="region" aria-label="Annual milestones"><table><thead><tr><th>Year</th><th>Launches</th><th>Endings</th></tr></thead><tbody>${[
    ...years,
  ]
    .sort(([a], [b]) => b - a)
    .map(
      ([y, row]) =>
        `<tr><td>${y}</td>${[row.start, row.end].map((group) => `<td>${group.length ? '<b>' + group.length + '</b> · ' + group.map(entry).join(', ') : '—'}</td>`).join('')}</tr>`,
    )
    .join('')}</tbody></table></div>`
}
const networkMetrics = {
  sheepit: {
    clients: 'Connected render clients',
    activeProjects: 'Active projects',
    remainingFrames: 'Frames remaining',
    processingFrames: 'Processing frames',
    framesPerHour: 'Reported frames per hour',
    totalFrames: 'Total rendered frames',
    totalProjects: 'Total computed projects',
  },
  katago: {
    uploaders: 'Distinct uploaders',
    rows: 'Training data rows',
    trainingGames: 'Training games',
    ratingGames: 'Rating games',
  },
  grantnet: { machines: 'Active machines', threads: 'Threads', mnps: 'Million nodes per second' },
  leelachesszero: { players: 'Active user accounts', games: 'Games played' },
  folding: { cpus: 'CPUs', cores: 'CPU cores', amd: 'AMD GPUs', nvidia: 'NVIDIA GPUs' },
  gimps: {
    accounts: 'Active user IDs',
    computers: 'Active computers',
    work: 'Work units completed',
  },
}
function networkPanel(p) {
  const checks = historyLog.map((h) => h.networks?.[p.id]).filter(Boolean)
  const d = checks.filter((x) => !x.error).at(-1)
  return `<section><h2>${entry(p)} · ${['grantnet', 'sheepit'].includes(p.id) ? 'Snapshot' : ['leelachesszero', 'katago'].includes(p.id) ? 'Last day' : '7-day activity'}</h2>
 <p>${checks.at(-1)?.error ? 'Latest daily check failed. ' : ''}${!d ? 'Awaiting a valid daily report.' : age(d.observed || d.time) > 36 ? 'Stale report' : 'Latest daily report'}</p>
 ${
   d
     ? Object.entries(networkMetrics[p.id])
         .map(([k, label]) => `<div class="row">${label}<b>${num(d[k])}</b></div>`)
         .join('') +
       `<footer>${d.observed ? 'Observed ' + fmt(d.observed) + ' · ' : ''}Retrieved ${fmt(d.time)} · <a href="${d.url}">Source ↗</a>${p.id === 'folding' ? ' · <a href="?id=folding#folding-platforms">CPU platform activity →</a>' : ''}</footer>`
     : ''
 }</section>`
}
function independent() {
  return (
    '<div class="charts">' +
    projects
      .filter((p) => networkMetrics[p.id])
      .map(networkPanel)
      .join('') +
    '</div>'
  )
}

function hardwareNote(p) {
  const h = p.hardware
  if (!h) return '<p>Processor support unknown.</p>'
  const builds = h.mac.map((code) => macNames[code]).join(', ')
  return `<p><b>${typeNames[processor(p)]}</b> · <a href="${h.source || p.source}">Hardware source ↗</a> · Checked ${h.checked}<br>${builds ? 'CPU builds · ' + builds + '. ' : ''}${h.note || ''}</p>`
}
const preferences = ['any', 'prefer', 'only']
const platforms = [...new Set(projects.flatMap((p) => p.systems))]
const finderOptions = `<div class="filters"><label>Platform<select id="system"><option value="apple">Mac · Apple silicon</option><option value="intel">Mac · Intel 64-bit</option>${opts(platforms)}</select></label>
<label>Project preference<select id="priority"><option value="prefer">Prefer CPU-only projects</option><option value="only">CPU only · hide alternatives</option><option value="any">All compatible projects</option></select></label>
<label id="setup-label" hidden>Mac application<select id="setup"><option value="all">All listed builds</option><option value="reviewed">Reviewed builds only</option><option value="standard">No Docker or VirtualBox listed</option></select></label>
<label>Rank results<select id="rank">${valueSortOptions}<option value="queue">Work queue</option></select></label><label>Value filter<select id="min-value">${valueFilterOptions}</select></label><label>Research field<select id="interest"><option value="">Any field</option>${opts(Object.keys(groups))}</select></label></div>
<p id="explanation">CPU only means a CPU application is listed and no GPU application is listed on any platform. Project queues can include work for other devices.</p>
<a id="finder-link">Link to these settings</a> · <a href="?view=Scientific+Impact#value">Set project value priorities</a><div id="matches"></div>`
function initialFinder() {
  const system = $('#system'),
    priority = $('#priority'),
    interest = $('#interest')
  const get = (k) => params.get(k) ?? getPreference('atlas.' + k)
  const chosen = get('system')
  system.value = [...Object.keys(macNames), ...platforms].includes(chosen) ? chosen : platforms[0]
  const saved = get('priority')
  priority.value = preferences.includes(saved)
    ? saved
    : system.value.includes('GPU')
      ? 'any'
      : 'prefer'
  if (Object.hasOwn(groups, get('interest'))) interest.value = get('interest')
  const setup = $('#setup')
  const rank = $('#rank')
  const minValue = $('#min-value')
  if (['value', 'value-asc', 'queue'].includes(get('rank'))) rank.value = get('rank')
  if (valueFilters.includes(get('min-value'))) minValue.value = get('min-value')
  if (['reviewed', 'standard'].includes(get('setup'))) setup.value = get('setup')
  for (const control of [system, priority, interest, setup, rank, minValue])
    control.addEventListener('change', () => {
      for (const el of [system, priority, interest, setup, rank, minValue])
        setPreference('atlas.' + el.id, el.value)
      showMatches()
      history.replaceState(null, '', $('#finder-link').href)
    })
}
function showMatches() {
  const system = $('#system').value,
    interest = $('#interest').value
  const mac = Object.hasOwn(macNames, system)
  $('#setup-label').hidden = !mac
  const setup = mac ? $('#setup').value : 'all'
  const gpu = system.includes('GPU')
  const control = $('#priority')
  control.disabled = gpu
  const priority = gpu ? 'any' : control.value
  const rank = $('#rank').value
  const profile = readProfile()
  const minValue = $('#min-value').value
  const settings = new URLSearchParams({ view: pages[8], system, priority, interest, setup, rank })
  settings.set('min-value', minValue)
  $('#finder-link').href = '?' + settings
  $('#explanation').textContent = gpu
    ? 'Choose an operating system to prioritize CPU-only projects. GPU support varies by platform.'
    : 'CPU only means a CPU build is listed and no GPU build is listed on any platform. A positive project queue does not guarantee tasks for your device.'
  if (mac)
    $('#explanation').textContent +=
      ' Expand a reviewed build for its source and requirements. Runtime filters use only reviewed applications. Listed versions do not guarantee current work or compatibility with your macOS release.'
  const eligible = projects.filter((p) => matchesValue(p, profile, minValue))
  const groups = shortlist(eligible, system, interest, priority, setup)
  function block(title, rows, empty) {
    return `<h3>${title} · ${rows.length}</h3>${rows.length ? table(rank === 'queue' ? rows : rankByValue(rows, profile, rank === 'value-asc'), true, system, setup, profile) : '<p>' + empty + '</p>'}`
  }
  $('#explanation').textContent +=
    ' Value filters and sorting use your local priorities within each hardware and work group.'
  const specific = priority !== 'any'
  let content = block(
    specific ? 'CPU only · work reported' : 'Work reported',
    groups.available,
    specific
      ? 'No CPU-only match has a fresh positive queue.'
      : 'No matching project has a fresh positive queue.',
  )
  if ([...groups.available, ...groups.waiting].some((p) => p.id === 'boinccentral'))
    content +=
      '<p>BOINC Central’s Universal Docker app requires Docker. Check image compatibility before joining.</p>'
  if (groups.waiting.length)
    content += block(
      specific ? 'CPU only · no confirmed work' : 'Compatible projects · no confirmed work',
      groups.waiting,
    )
  if (groups.alternatives.length) content += block('Other projects with work', groups.alternatives)
  if (groups.otherWaiting.length)
    content += block('Other compatible projects · no confirmed work', groups.otherWaiting)
  if (
    minValue &&
    !groups.available.length &&
    !groups.waiting.length &&
    !groups.alternatives.length &&
    !groups.otherWaiting.length
  )
    content += '<p>No eligible projects meet the selected value filter.</p>'
  $('#matches').innerHTML = content
}

function frameHistory(p) {
  return `<section id="frames"><h2>Rendered frames</h2><p>Selected cumulative milestones from SheepIt announcements. Dates link to the original reports. Gaps between reports tell us nothing about daily output.</p>
  <div class="scroll" tabindex="0" role="region" aria-label="Rendering history"><table><thead><tr><th scope="col">Announcement</th><th scope="col">Total frames</th></tr></thead><tbody>
  ${p.milestones.map((m) => `<tr><th scope="row"><a href="${m.url}">${m.date} ↗</a></th><td>${m.frames.toLocaleString('en-US')}</td></tr>`).join('')}
  </tbody></table></div></section>`
}

function detail(p) {
  let d = p.last
  return `<section><h2>${p.category} · ${p.platform}</h2><p>${p.summary}.<br>${p.sponsor || ''}</p><p>Lifecycle · ${p.state || 'Unknown'}<br>Listed support · ${p.systems.join(', ') || 'Unknown'}</p>${hardwareNote(p)}${buildDetails(p, p.applications?.builds || [], true)}${p.id === 'worldcommunitygrid' ? '<p>Campaigns include <a href="https://www.worldcommunitygrid.org/about_us/article.s?articleId=711">Help Stop TB</a> and <a href="https://worldcommunitygrid.org/research/cep2/researchers.s">Clean Energy Project 2</a>.</p>' : ''}<a href="${p.source}">Registry source ↗</a>${p.url ? ' · <a href="' + p.url + '">Project website ↗</a>' : ''}${recordDates(p)}${archiveInfo[p.id] ? '<p>Historical records · ' + archiveLink(p) + '</p>' : ''}${!p.state && p.platform === 'BOINC' ? '<p>To participate, <a href="https://boinc.berkeley.edu/download.php">install BOINC</a>, choose Add project and confirm current requirements on the project website.</p>' : ''}</section>
${detailContent(p, readProfile(), events)}${noticeLine(p, true)}${p.milestones ? networkPanel(p) + trend(p, 30, 'clients') + sourceChart(p.id, archives[p.id], '') + frameHistory(p) : archiveInfo[p.id] && !p.monitor && !networkMetrics[p.id] ? sourceChart(p.id, archives[p.id], '') : networkMetrics[p.id] ? networkPanel(p) + trend(p, 30, p.id === 'folding' ? 'cpus' : Object.keys(measures(p))[0]) + (p.id === 'folding' ? foldingPlatformPanel(historyLog) : '') : p.monitor ? `<section><h2>Work status · ${status(p)}</h2>${d ? `<p>${d.observed ? 'Task data ' + fmt(d.observed) + ' · ' : ''}Retrieved ${fmt(d.time)}</p>${['Tasks ready', 'In progress', 'Accounts with recent credit', 'Hosts with recent credit', 'Reported GFLOPS (estimate)', 'Work units awaiting validation', 'Work units awaiting assimilation'].map((t, i) => `<div class="row">${t}<b>${num(d[['ready', 'running', 'users', 'hosts', 'gflops', 'validation', 'assimilation'][i]])}</b></div>`).join('')}<a href="${d.url}">Server report ↗</a>` : 'No validated sample.'}${typeof latest?.results?.[p.id] === 'string' ? '<p>Latest check unsuccessful. Service availability unknown.</p>' : ''}</section>${trend(p)}` : '<section><h2>Observations</h2><p>Automated work telemetry is not available for this project.</p></section>'}${feed(events.filter((e) => e[1] === p.id))}`
}
const directory = `<section>${filter}<div id="rows"></div></section>`
const finder = `<section><h2>Hardware & interests</h2>${finderOptions}</section><section id="power"><h2>Electricity estimate</h2>
<p>Group computers that run the same schedule. For watts, enter the extra wall power per computer while running volunteer tasks compared with its usual idle state.</p>
<div class="machines"></div>
<div class="filters"><button type="button" id="add-power">Add computer group</button><label>Price / kWh<input id="price" type="number" min="0" step="any"></label></div>
<output></output>
<p>Estimates assume a fixed price and the same schedule every day. Saving keeps these values in this browser only. Shared Finder links omit them.</p>
<div class="filters"><button type="button" id="save-power">Save plan</button><button type="button" id="forget-power">Forget saved plan</button></div>
<p role="status"></p></section>`
const intro = [
  'A snapshot of volunteer computing worldwide.',
  'Browse documented projects across platforms.',
  'Independent network reports refresh daily. Queue totals below cover BOINC only.',
  'Ready tasks show immediate opportunity. Sustained need requires more evidence.',
  'Set your project priorities and explore published research results.',
  'Explore project activity, research output and computing history.',
  'Selected discoveries and completed searches.',
  'Curated project announcements and research reports.',
  'Find projects with work for your hardware.',
  'Historical listings include suspended and completed work. Archived means listed as inactive by a secondary source.',
  'Coverage, definitions and downloadable observations.',
]
const title = project?.name || pages[page]
document.title = title + ' · Compute Atlas'
$('main').innerHTML =
  `<div class="heading"><div><h1>${title}</h1>${project ? link(1, '← All projects') : '<p>' + intro[page] + '</p>'}</div>${!page ? link(8, icon('compass') + ' Find my project') : ''}</div>` +
  (project
    ? detail(project)
    : [
        cards() +
          charts() +
          `<section class="panel"><div class="row"><h2>Project activity</h2>${link(1, 'All projects →')}</div>${table([...observed].sort((a, b) => b.data.running - a.data.running).slice(0, 6))}</section>`,
        directory,
        independent() + cards() + directory,
        needsContent(),
        valueContent() +
          '<h2 id="findings">Selected research findings</h2>' +
          feed(events.filter((e) => e[4])) +
          `<section id="library"><h2>Project bibliographies</h2>
<p>Search references listed by <a href="https://www.foldingathome.org/science/papers">Folding@home</a> and <a href="https://climateprediction.net/publications">Climateprediction.net</a>. These lists include background research. A listing alone does not establish that volunteers contributed to the study.</p>
<div class="library-controls" hidden><div class="filters">
<label>Title or identifier<input type="search" placeholder="Search title, DOI or PMID"></label>
<label>Bibliography<select id="library-project"><option value="">All projects</option></select></label>
<label>Listed year<select id="library-year"><option value="">All years</option></select></label>
</div></div>
<p role="status">Loading references…</p><ol></ol>
<div class="library-pages" hidden><div class="filters"><button id="library-back">Previous</button><button id="library-next">Next</button><a href="citations.json" download>Download references (JSON)</a></div></div>
<footer></footer></section>`,
        `<section><h2>Historical data</h2><p>Source archives · <a href="?id=sheepit#frames">SheepIt milestones</a> · ${projects
          .filter((p) => archiveInfo[p.id])
          .map(archiveLink)
          .join(' · ')}</p><div class="filters"><label>Project <select id="which">${projects
          .filter((p) => p.monitor || networkMetrics[p.id] || archiveInfo[p.id])
          .map(
            (p) =>
              '<option value="' +
              p.id +
              '" ' +
              (p.id === (archiveId || params.get('project') || 'gimps') ? 'selected' : '') +
              '>' +
              p.name +
              '</option>',
          )
          .join(
            '',
          )}</select></label><label>Metric <select id="metric"></select></label><label>Time range <select id="days"><option value="1">24 hours</option><option value="7">7 days</option><option value="30" selected>30 days</option><option value="90">90 days</option><option value="180">180 days</option></select></label><label id="period" hidden>Year <select id="year"></select></label></div></section><div id="plot"></div><section id="comparison">
<div class="row"><h2>Queue changes</h2><label>Compare periods <select><option value="1">1 hour</option><option value="6">6 hours</option><option value="24">1 day</option><option value="168">7 days</option><option value="720">30 days</option></select></label></div>
<p>Average tasks ready in two consecutive periods ending at the last full hour of the rolling log. Each hour uses the latest eligible reading and must have a counterpart in the other period.</p>
<p class="dates"></p><p role="status"></p>
<div class="scroll" tabindex="0" role="region" aria-label="Queue changes by project" hidden>
<table><thead><tr><th>Project</th><th>Matched hours</th><th>Earlier average</th><th>Later average</th><th>Change</th></tr></thead><tbody></tbody></table></div>
<p>Missing hours are skipped. A dash means the earlier average was zero. These samples measure queue size, not processing speed.</p>
</section><section id="daily-report" hidden>
<h2>Daily queue report</h2>
<p>Compare BOINC projects by UTC collection day. Work available counts distinct readings with tasks ready. It estimates neither hours of availability nor device compatibility.</p>
<div class="filters"><label>Report month <select id="report-month"></select></label><label>Collection day <select id="report-day"></select></label><a download hidden>Download month (JSON)</a></div>
<p role="status"></p>
<div class="scroll" tabindex="0" role="region" aria-label="Daily queue readings" hidden>
<table><thead><tr><th>Project</th><th>Work available</th><th>Min ready</th><th>Peak ready</th><th>Last ready</th><th>Failed checks</th><th>Excluded checks</th></tr></thead><tbody></tbody></table></div>
<p>Failed checks count against all attempts. Excluded checks had invalid values, future timestamps or data at least three hours old. Repeated timestamps count once per day. A dash means no usable reading.</p>
</section><section><h2>Observation downloads</h2><p>All projects by UTC collection month, including failed checks. Months can be partial. <a href="history.json" download>Latest 2,160 runs or fewer (JSON)</a></p><div id="months" class="filters">Loading monthly files…</div></section>${evidenceIndex()}<section id="milestones"><h2>Reported launches and endings</h2>
<p>Each date has its own source. A project can have a confirmed launch and a provisional end. Missing dates prevent a reliable count of active projects. Select a project to review its sources.</p>
<label>Date source <select id="date-source"><option value="all">All dates</option><option value="primary">Primary sources</option><option value="provisional">Provisional dates</option></select></label>
<div id="register">${chronology()}</div></section>`,
        feed(events.filter((e) => e[1] !== 'seti')),
        feed(events),
        finder,
        directory,
        `<section><h2>Coverage</h2><p>${projects.length} selected records, including ${projects.filter((p) => p.monitor).length} monitored BOINC endpoints and ${Object.keys(networkMetrics).length} independent projects. ${observed.length} have readings under three hours old. This is a partial census. Campaigns and applications stay with their parent. Primary records link to project or institutional evidence for a specific event. Other dates from community directories remain provisional. Archived records may resume. The BOINC directory indicates listed support, not current activity.</p><p>Ready counts tasks available for dispatch, not remaining science. In progress counts dispatched tasks. Accounts and hosts may overlap. Unique volunteers and comparable global throughput are unknown. A failed check does not prove an outage.</p><p>Independent network activity uses separate source windows of one day (Leela and KataGo) or seven days (GIMPS and Folding@home). Folding@home also reports CPU platform counts over separate one- and fifty-day windows. Grantnet and SheepIt report snapshots at retrieval. Numbers from different networks are never added. Automated server reports have moderate confidence. Stale readings are excluded from totals. Project pages retain the last successful sample. Dates use UTC.</p><a href="projects.json">Directory JSON</a> · <a href="history.json">Observation log JSON</a> · <a href="https://github.com/tpeek/compute-atlas/issues/new">Submit a correction ↗</a></section>`,
      ][page])
function update() {
  if ($('#rows')) {
    const profile = readProfile()
    const list = projects.filter(
      (p) =>
        (page !== 2 || p.monitor) &&
        (page !== 9 || ['Archived', 'Completed', 'Paused'].includes(p.state)) &&
        (!$('#platform').value || p.platform === $('#platform').value) &&
        (!$('#processor').value || processor(p) === $('#processor').value) &&
        (!$('#field').value || p.category === $('#field').value) &&
        (!$('#state').value || status(p) === $('#state').value) &&
        matchesValue(p, profile, $('#min-value').value) &&
        [p.name, p.summary, p.platform, p.sponsor]
          .join(' ')
          .toLowerCase()
          .includes($('input').value.toLowerCase()),
    )
    const sort = $('#sort').value
    const k = { 'Tasks ready': 'ready', 'In progress': 'running', Hosts: 'hosts' }[sort]
    const ordered = ['value', 'value-asc'].includes(sort)
      ? rankByValue(list, profile, sort === 'value-asc')
      : list.sort((a, b) =>
          k ? (b.data?.[k] ?? -1) - (a.data?.[k] ?? -1) : a.name.localeCompare(b.name),
        )
    $('#rows').innerHTML = table(ordered, true, '', 'all', profile)
  }
  if ($('#plot')) {
    const p = projects.find((p) => p.id === $('#which').value)
    const metric = $('#metric')
    const years = buckets(archives[p.id]?.values || {})
      .map((r) => r.label)
      .reverse()
    if (metric.dataset.id !== p.id) {
      metric.dataset.id = p.id
      metric.innerHTML = Object.entries(measures(p))
        .map(([k, t]) => '<option value="' + k + '">' + t + '</option>')
        .join('')
      if (archiveId === p.id) metric.value = 'archive'
      $('#year').replaceChildren(
        new Option('All years', ''),
        ...years.map((year) => new Option(year, year)),
      )
      if (p.id === archiveId) $('#year').selectedIndex = years.indexOf(params.get('year')) + 1
    }
    $('#days').parentElement.hidden = metric.value === 'archive'
    $('#period').hidden = metric.value !== 'archive' || annualArchive(p.id)
    if (metric.value === 'archive') {
      $('#plot').innerHTML = sourceChart(
        p.id,
        archives[p.id],
        $('#period').hidden ? '' : years[$('#year').selectedIndex - 1] || '',
      )
      return
    }
    const long = $('#days option[value="180"]')
    long.disabled = !(metric.value in primeMetrics)
    if (long.disabled && long.selected) $('#days').value = '90'
    $('#plot').innerHTML = trend(p, Number($('#days').value), metric.value)
  }
}
if ($('#matches')) {
  initialFinder()
  showMatches()
  const { powerPlanner } = await import('./energy.js')
  powerPlanner($('#power'))
}
if ($('#rows') && valueFilters.includes(params.get('min-value')))
  $('#min-value').value = params.get('min-value')
if ($('#rows') && ['value', 'value-asc'].includes(params.get('sort')))
  $('#sort').value = params.get('sort')
if ($('#processor') && Object.hasOwn(typeNames, params.get('processor')))
  $('#processor').value = params.get('processor')
if ($('#needs')) setupNeeds($('#needs'), projects, historyLog, params)
if ($('#value')) setupValue($('#value'), projects, events)
if ($('#project-value')) setupDetail($('#project-value'), project)
if ($('#library')) {
  const { bibliography } = await import('./bibliography.js')
  await bibliography($('#library'))
}
const dateSource = $('#date-source')
if (dateSource)
  dateSource.onchange = () => {
    $('#register').innerHTML = chronology(dateSource.value)
  }
document.oninput = update
update()

if ($('#comparison')) comparison($('#comparison'), historyLog, projects)
const months = $('#months')
if (months) {
  try {
    const index = await (await fetch('months/index.json')).json()
    const links = []
    const availableMonths = []
    for (const [month, count] of Object.entries(index).sort().reverse()) {
      if (!/^\d{4}-(0[1-9]|1[012])$/.test(month) || !Number.isSafeInteger(count) || count < 1)
        continue
      const link = document.createElement('a')
      availableMonths.push(month)
      link.href = 'months/' + month + '.json'
      link.download = month + '.json'
      link.textContent = month + ' · ' + num(count) + (count === 1 ? ' run' : ' runs') + ' (JSON)'
      links.push(link)
    }
    if (!links.length) throw new Error('No monthly records')
    months.replaceChildren(...links)
    dailyReport($('#daily-report'), availableMonths, projects)
  } catch {
    months.textContent = 'Monthly files unavailable. Use the rolling log above.'
  }
}
