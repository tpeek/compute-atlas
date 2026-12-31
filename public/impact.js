export const goals = {
  health: { name: 'Health and disease research', priority: 5 },
  biomedical: { name: 'Biomedical foundations', priority: 4 },
  applied: { name: 'Environment, safety and engineering', priority: 4 },
  tools: { name: 'Public tools and infrastructure', priority: 3 },
  discovery: { name: 'Fundamental scientific discovery', priority: 2 },
  creative: { name: 'Creative work and games', priority: 1 },
}
const categoryGoals = {
  'Health & medicine': 'health',
  Biology: 'biomedical',
  Climate: 'applied',
  'Earth science': 'applied',
  Engineering: 'applied',
  'Computer science': 'tools',
  Mathematics: 'discovery',
  'Astronomy & space': 'discovery',
  'Particle physics': 'discovery',
  'Physical sciences': 'discovery',
  'Artificial intelligence': 'discovery',
  'Computer graphics': 'creative',
}
const reviewed = {
  denishome: {
    goal: 'health',
    note: 'Cardiac electrophysiology simulations support research into heart function and disease.',
    source: 'https://denis.usj.es/denisathome/about.php',
    evidence: ['Peer-reviewed simulation methods', 'https://doi.org/10.1371/journal.pone.0205568'],
  },
  folding: {
    goal: 'health',
    note: 'Studies molecular mechanisms of disease, including cancer, infections and neurological conditions.',
    source: 'https://foldingathome.org/diseases/?lng=en-GB',
  },
  sidockhome: {
    goal: 'health',
    note: 'Screens candidate molecules for drug discovery.',
    source: 'https://www.sidock.si/sidock/',
  },
  rosettahome: {
    goal: 'health',
    note: 'Current project descriptions include small molecule screening and peptide design for biomedical research.',
    source: 'https://boinc.bakerlab.org/rosetta/',
  },
  worldcommunitygrid: {
    goal: 'health',
    note: 'Hosts health and sustainability campaigns, including cancer and infectious disease research',
    source: 'https://www.worldcommunitygrid.org/about/about.s',
    evidence: [
      'Cancer research progress report',
      'https://www.worldcommunitygrid.org/about_us/article.s?articleId=724',
    ],
  },
  gimps: {
    goal: 'discovery',
    note: 'Searches for Mersenne prime numbers and verifies mathematical records',
    source: 'https://www.mersenne.org/',
  },
  climatepredictionnet: {
    goal: 'applied',
    note: 'Climate simulations investigate future conditions and extreme weather.',
    source: 'https://climateprediction.net/',
  },
}
// These estimates use the directory descriptions until individually reviewed.
const exceptions = {
  kesslerhome: 'applied',
  orbithome: 'applied',
  fishtest: 'creative',
  leelachesszero: 'creative',
  minecrafthome: 'creative',
  chess960home: 'creative',
  katago: 'creative',
  grantnet: 'creative',
  leelazero: 'creative',
  gerasimhome: 'discovery',
  distributeddatamining: 'discovery',
  mindmodelinghome: 'discovery',
}
export function assessment(project) {
  const review = reviewed[project.id]
  return {
    goal: review?.goal || exceptions[project.id] || categoryGoals[project.category] || null,
    note: review?.note || project.summary,
    evidence: review?.evidence,
    source: review?.source || project.source,
    reviewed: Boolean(review),
  }
}
const valid = (n) => Number.isInteger(n) && n >= 0 && n <= 5
export function normalizeProfile(raw) {
  const priorities = Object.fromEntries(
    Object.entries(goals).map(([key, goal]) => [
      key,
      valid(raw?.priorities?.[key]) ? raw.priorities[key] : goal.priority,
    ]),
  )
  const ratings = Object.fromEntries(
    Object.entries(raw?.ratings || {}).filter(
      ([key, score]) => /^[a-z0-9]+$/.test(key) && valid(score),
    ),
  )
  return { priorities, ratings }
}
export function readProfile() {
  try {
    return normalizeProfile(JSON.parse(localStorage.getItem('atlas.impact.v1')))
  } catch {
    return normalizeProfile(null)
  }
}
function save(profile) {
  try {
    localStorage.setItem('atlas.impact.v1', JSON.stringify(profile))
    return true
  } catch {
    return false
  }
}
export function score(project, profile) {
  if (Object.hasOwn(profile.ratings, project.id)) return profile.ratings[project.id]
  const goal = assessment(project).goal
  return goal ? profile.priorities[goal] : null
}
export function rankByValue(projects, profile, ascending = false) {
  return [...projects].sort((a, b) => {
    const left = score(a, profile)
    const right = score(b, profile)
    if (left === null) return right === null ? 0 : 1
    if (right === null) return -1
    return ascending ? left - right : right - left
  })
}

export const valueFilters = ['', '5', '4', '3', '2', '1', '0', 'unrated']
export const valueFilterOptions = [
  '<option value="">All values</option>',
  ...[5, 4, 3, 2, 1, 0].map(
    (n) =>
      '<option value="' + n + '">' + (n === 5 ? '5 / 5 only' : n + ' / 5 or higher') + '</option>',
  ),
  '<option value="unrated">Unrated only</option>',
].join('')
export const valueSortOptions =
  '<option value="value">Value: highest first</option><option value="value-asc">Value: lowest first</option>'

export function matchesValue(project, profile, filter) {
  if (!filter || !valueFilters.includes(filter)) return true
  const value = score(project, profile)
  if (filter === 'unrated') return value === null
  return value !== null && value >= Number(filter)
}
export function scoreLabel(project, profile) {
  const value = score(project, profile)
  return value === null ? 'Unrated' : value + ' / 5'
}
const options = (selected) =>
  Array.from(
    { length: 6 },
    (_, n) =>
      '<option value="' + n + '"' + (selected === n ? ' selected' : '') + '>' + n + '</option>',
  ).join('')
function ratingSelect(project, profile) {
  return `<select data-rating="${project.id}" aria-label="Personal rating for ${project.name}"><option value="">Use goal priority</option>${options(profile.ratings[project.id])}</select>`
}
function ratingNote(project, profile) {
  return Object.hasOwn(profile.ratings, project.id) ? 'Personal rating' : 'Goal priority'
}
function evidenceLink(project, findings) {
  const result = findings.find((f) => f[1] === project.id)
  const evidence = assessment(project).evidence
  if (evidence) return '<a href="' + evidence[1] + '">' + evidence[0] + ' ↗</a>'
  if (result)
    return (
      '<a href="' +
      result[3] +
      '">Catalogued ' +
      (result[4] ? 'research finding' : 'event') +
      ' ↗</a>'
    )
  return 'No finding catalogued'
}
export function detailContent(project, profile, findings) {
  const a = assessment(project)
  return `<section id="project-value"><h2>Project value</h2><p><b data-score>${scoreLabel(project, profile)}</b> · <span data-rating-note>${ratingNote(project, profile)}</span></p><p>${a.goal ? goals[a.goal].name : 'Mixed or unspecified goals'} · ${a.reviewed ? 'Reviewed project purpose' : 'Directory-based estimate'}</p><p>${a.note.replace(/\.$/, '')}. <a href="${a.source}">Purpose source ↗</a></p><p>Evidence · ${evidenceLink(project, findings)}</p><label>Your rating ${ratingSelect(project, profile)}</label><p role="status">Your preferences stay in this browser.</p><a href="?view=Scientific+Impact#value">Change goal priorities</a></section>`
}
export function valueContent() {
  return `<section id="value"><div class="row"><h2>Project value</h2><a href="#findings">Research findings ↓</a></div><p>Set each goal from 0 (lowest priority) to 5 (highest), or rate individual projects. These preferences guide the finder. Evidence links document selected outcomes and methods. Ratings do not estimate the likelihood of success or benefit per hour of computing.</p><div class="filters" id="goal-priorities"></div><button id="reset-priorities" type="button">Reset goal priorities</button><p role="status" id="value-status">Preferences stay in this browser.</p><div class="filters"><label>Search projects<input id="value-search" type="search" placeholder="Project or goal"></label><label>Value filter<select id="value-filter">${valueFilterOptions}</select></label><label>Sort by<select id="value-sort">${valueSortOptions}<option value="name">Name</option></select></label><label>Lifecycle<select id="value-lifecycle"><option value="current">Current or unknown</option><option value="all">All projects</option></select></label></div><p id="value-count" role="status"></p><div class="scroll" tabindex="0" role="region" aria-label="Project value ratings"><table><thead><tr><th scope="col">Project &amp; goal</th><th scope="col">Your value</th><th scope="col">Personal rating</th><th scope="col">Evidence</th></tr></thead><tbody id="value-rows"></tbody></table></div></section>`
}
export function setupValue(root, projects, findings) {
  const profile = readProfile()
  const controls = root.querySelector('#goal-priorities')
  const search = root.querySelector('#value-search')
  const lifecycle = root.querySelector('#value-lifecycle')
  const filter = root.querySelector('#value-filter')
  const sort = root.querySelector('#value-sort')
  const rows = root.querySelector('#value-rows')
  const status = root.querySelector('#value-status')
  function drawPriorities() {
    controls.innerHTML = Object.entries(goals)
      .map(
        ([key, goal]) =>
          `<label>${goal.name}<select data-goal="${key}">${options(profile.priorities[key])}</select></label>`,
      )
      .join('')
  }
  function drawRows() {
    const term = search.value.trim().toLowerCase()
    const visible = projects.filter((p) => {
      const a = assessment(p)
      return (
        (lifecycle.value === 'all' || !['Archived', 'Completed', 'Paused'].includes(p.state)) &&
        matchesValue(p, profile, filter.value) &&
        [p.name, goals[a.goal]?.name, p.category].join(' ').toLowerCase().includes(term)
      )
    })
    const ordered =
      sort.value === 'name'
        ? visible.sort((a, b) => a.name.localeCompare(b.name))
        : rankByValue(visible, profile, sort.value === 'value-asc')
    rows.innerHTML = ordered
      .map((p) => {
        const a = assessment(p)
        return `<tr><th scope="row"><a href="?id=${p.id}">${p.name}</a><div>${a.goal ? goals[a.goal].name : 'Mixed or unspecified goals'}</div><small>${a.reviewed ? 'Reviewed purpose' : 'Directory-based estimate'} · <a href="${a.source}">Source ↗</a></small></th><td><b>${scoreLabel(p, profile)}</b><div>${ratingNote(p, profile)}</div></td><td>${ratingSelect(p, profile)}</td><td>${evidenceLink(p, findings)}</td></tr>`
      })
      .join('')
    root.querySelector('#value-count').textContent = visible.length + ' projects shown'
  }
  function persist() {
    status.textContent = save(profile)
      ? 'Saved in this browser.'
      : 'Browser storage unavailable. Changes last until reload.'
  }
  root.addEventListener('change', (event) => {
    const { goal, rating } = event.target.dataset
    if (goal) profile.priorities[goal] = Number(event.target.value)
    if (rating) {
      if (event.target.value === '') delete profile.ratings[rating]
      else profile.ratings[rating] = Number(event.target.value)
    }
    if (goal || rating) persist()
    if (goal || rating || [lifecycle, filter, sort].includes(event.target)) drawRows()
    if (rating) {
      const select = rows.querySelector('[data-rating="' + rating + '"]')
      ;(select || filter).focus()
    }
  })
  search.addEventListener('input', drawRows)
  root.querySelector('#reset-priorities').onclick = () => {
    profile.priorities = normalizeProfile(null).priorities
    drawPriorities()
    persist()
    drawRows()
  }
  drawPriorities()
  drawRows()
}
export function setupDetail(root, project) {
  const profile = readProfile()
  root.querySelector('select').addEventListener('change', (event) => {
    if (event.target.value === '') delete profile.ratings[project.id]
    else profile.ratings[project.id] = Number(event.target.value)
    root.querySelector('[data-score]').textContent = scoreLabel(project, profile)
    root.querySelector('[data-rating-note]').textContent = ratingNote(project, profile)
    root.querySelector('[role=status]').textContent = save(profile)
      ? 'Rating saved in this browser.'
      : 'Browser storage unavailable.'
  })
}
