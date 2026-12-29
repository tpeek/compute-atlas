const sources = { folding: 'Folding@home', climatepredictionnet: 'Climateprediction.net' }
const pageSize = 10

function destination(record) {
  if (record.kind === 'PMID' && /^[1-9]\d{0,8}$/.test(record.id))
    return 'https://pubmed.ncbi.nlm.nih.gov/' + record.id + '/'
  if (record.kind === 'DOI' && /^10\.\d{4,9}\/[a-zA-Z0-9._/-]+$/.test(record.id))
    return 'https://doi.org/' + record.id
  return null
}

export async function bibliography(root) {
  const find = (selector) => root.querySelector(selector)
  const report = find('[role=status]')
  const list = find('ol')
  const search = find('input')
  const project = find('#library-project')
  const year = find('#library-year')
  const next = find('#library-next')
  const back = find('#library-back')
  let offset = 0
  try {
    const response = await fetch('citations.json')
    if (!response.ok) throw new Error()
    const data = await response.json()
    const records = []
    const dates = []
    for (const [key, name] of Object.entries(sources)) {
      const source = data[key]
      if (!source?.records?.length) {
        dates.push(name + ' unavailable')
        continue
      }
      project.add(new Option(name, key))
      const stale = Date.now() - Date.parse(source.retrieved) > 8 * 86400000
      dates.push(
        name +
          ' · ' +
          source.retrieved.slice(0, 10) +
          (source.failed ? ' (last refresh failed)' : stale ? ' (stale)' : ''),
      )
      for (const item of source.records) {
        const url = destination(item)
        if (url) records.push({ ...item, key, url, name })
      }
    }
    if (!records.length) throw new Error()
    records.sort((a, b) => b.year.localeCompare(a.year) || a.title.localeCompare(b.title))
    for (const y of new Set(records.map((r) => r.year))) year.add(new Option(y, y))
    find('footer').textContent = 'Retrieved · ' + dates.join(' · ')
    function draw() {
      const term = search.value.trim().toLowerCase()
      const matches = records.filter(
        (r) =>
          (!project.value || project.value === r.key) &&
          (!year.value || year.value === r.year) &&
          (r.title + ' ' + r.kind + ' ' + r.id).toLowerCase().includes(term),
      )
      const end = Math.min(matches.length, offset + pageSize)
      report.textContent = end
        ? offset + 1 + '–' + end + ' of ' + matches.length + ' references'
        : 'No matches. Try another title, identifier or year.'
      list.replaceChildren()
      list.start = offset + 1
      for (const record of matches.slice(offset, end)) {
        const row = document.createElement('li')
        const link = document.createElement('a')
        link.href = record.url
        link.textContent = record.title
        const detail = document.createElement('div')
        detail.textContent = [record.year, record.name, record.kind + ' ' + record.id].join(' · ')
        row.append(link, detail)
        list.append(row)
      }
      back.disabled = offset === 0
      next.disabled = end === matches.length
    }
    find('.filters').oninput = () => {
      offset = 0
      draw()
    }
    back.onclick = () => {
      offset -= pageSize
      draw()
    }
    next.onclick = () => {
      offset += pageSize
      draw()
    }
    draw()
    find('.library-controls').hidden = false
    find('.library-pages').hidden = false
  } catch {
    report.textContent =
      'Reference index unavailable. The reviewed results above are still available.'
  }
}
