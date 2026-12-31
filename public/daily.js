import { pairedQueues } from './series.js'

function share(top, total) {
  return total ? top + ' of ' + total + ' (' + ((100 * top) / total).toFixed(1) + '%)' : '—'
}

export function dailyReport(root, months, projects) {
  const select = root.querySelector('#report-month')
  const date = root.querySelector('#report-day')
  const status = root.querySelector('[role=status]')
  const download = root.querySelector('a')
  const scroll = root.querySelector('.scroll')
  const body = root.querySelector('tbody')
  let data = {}
  let request = 0
  for (const month of months) select.add(new Option(month, month))
  function draw() {
    const rows = data[date.value]
    body.replaceChildren()
    for (const project of projects) {
      const record = rows?.[project.id]
      if (!record) continue
      const row = body.insertRow()
      const heading = document.createElement('th')
      heading.scope = 'row'
      const link = document.createElement('a')
      link.href = project.monitor
        ? '?view=Historical+Trends&project=' + project.id
        : '?id=' + project.id
      link.textContent = project.name
      heading.append(link)
      row.append(heading)
      for (const value of [
        share(record.positive, record.samples),
        record.low,
        record.peak,
        record.last,
        share(record.failed, record.checks),
        record.excluded,
      ]) {
        row.insertCell().textContent = value == null ? '—' : value.toLocaleString('en-US')
      }
    }
    scroll.hidden = !body.rows.length
    status.textContent = body.rows.length
      ? date.value + ' · ' + body.rows.length + ' projects checked'
      : 'No queue checks for this month.'
  }
  async function load() {
    const current = ++request
    const month = months[select.selectedIndex]
    if (!month) return
    const url = 'daily/' + month + '.json'
    scroll.hidden = download.hidden = date.disabled = true
    date.replaceChildren()
    status.textContent = 'Loading daily report…'
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error()
      const next = await response.json()
      if (current !== request) return
      data = next
      for (const day of Object.keys(data).sort().reverse()) {
        if (day.startsWith(month + '-') && /^\d{4}-\d\d-\d\d$/.test(day))
          date.add(new Option(day, day))
      }
      date.disabled = !date.length
      download.href = url
      download.hidden = false
      draw()
    } catch {
      if (current === request)
        status.textContent = 'Daily report unavailable. Raw observations are linked below.'
    }
  }
  date.onchange = draw
  select.onchange = load
  root.hidden = false
  load()
}

export function comparison(root, history, projects) {
  const select = root.querySelector('select')
  const body = root.querySelector('tbody')
  const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
  const label = (time) => new Date(time).toISOString().slice(0, 13).replace('T', ' ') + ':00'
  function draw() {
    const hours = Number(select.value)
    const { start, middle, end, rows } = pairedQueues(history, hours)
    if (!Number.isFinite(end)) {
      root.querySelector('.scroll').hidden = true
      root.querySelector('[role=status]').textContent = 'No observation history available.'
      return
    }
    root.querySelector('.dates').textContent =
      'UTC · ' +
      label(start) +
      ' to ' +
      label(middle) +
      ' vs. ' +
      label(middle) +
      ' to ' +
      label(end)
    body.replaceChildren()
    for (const project of projects) {
      const pair = rows.get(project.id)
      if (!pair) continue
      const row = body.insertRow()
      const name = document.createElement('th')
      name.scope = 'row'
      name.textContent = project.name
      row.append(name)
      row.insertCell().textContent = pair.count + ' of ' + number.format(hours)
      row.insertCell().textContent = number.format(pair.before)
      row.insertCell().textContent = number.format(pair.after)
      row.insertCell().textContent =
        pair.change === null ? '—' : (pair.change > 0 ? '+' : '') + pair.change.toFixed(1) + '%'
    }
    root.querySelector('.scroll').hidden = !body.rows.length
    root.querySelector('[role=status]').textContent = body.rows.length
      ? body.rows.length +
        (body.rows.length === 1 ? ' project has' : ' projects have') +
        ' matching hours. Only matched readings contribute to both averages.'
      : 'No matching hours in these windows. Try a shorter period or check back after more reports arrive.'
  }
  select.onchange = draw
  draw()
}
