// A report is current only when its source and retrieval timestamps agree.
export function freshReport(report, now = Date.now()) {
  if (
    !report ||
    !Number.isSafeInteger(report.ready) ||
    report.ready < 0 ||
    !Number.isSafeInteger(report.running) ||
    report.running < 0
  )
    return false
  const retrieved = Date.parse(report.time)
  const observed = Date.parse(report.observed || report.time)
  return observed <= retrieved && retrieved <= now && now - observed < 3 * 3600000
}

export function series(history, id, key, network, days, now = Date.now()) {
  const cutoff = now - days * 86400000
  const unique = new Map()
  let attempts = 0,
    failures = 0
  for (const h of history) {
    const d = (network ? h.networks : h.results)?.[id]
    if (!d) continue
    const retrieval = Date.parse(d.time || h.time)
    if (retrieval < cutoff || retrieval > now) continue
    attempts++
    if (typeof d === 'string' || d.error) {
      failures++
      continue
    }
    const time = Date.parse(d.observed || d.time)
    if (time >= cutoff && time <= now && Number.isFinite(d[key])) unique.set(time, d[key])
  }
  const points = [...unique].sort(([a], [b]) => a - b)
  const initial = points[0]?.[1],
    last = points.at(-1)?.[1]
  const change = points.length >= 2 && initial > 0 ? (100 * (last - initial)) / initial : null
  const available = key === 'ready' && points.length ? points.filter(([, v]) => v > 0).length : null
  const daily = new Map()
  for (const point of points) daily.set(new Date(point[0]).toISOString().slice(0, 10), point)
  return {
    points,
    attempts,
    failures,
    change,
    available,
    display: days === 1 ? points : [...daily.values()],
  }
}

// Compare adjacent windows on matching source hours, never by collection count.
export function pairedQueues(history, hours) {
  const hour = 3600000
  const end = Math.floor(Date.parse(history.at(-1)?.time) / hour)
  const start = end - hours * 2
  const projects = new Map()
  for (const run of history) {
    for (const [id, check] of Object.entries(run.results || {})) {
      if (!Number.isSafeInteger(check?.ready) || check.ready < 0 || check.error) continue
      const retrieved = Date.parse(check.time)
      const time = Date.parse(check.observed || check.time)
      const slot = Math.floor(time / hour)
      if (!(slot >= start && slot < end && retrieved >= time && retrieved - time < 3 * hour))
        continue
      if (!projects.has(id)) projects.set(id, new Map())
      const slots = projects.get(id)
      const old = slots.get(slot)
      if (!old || time > old.time || (time === old.time && retrieved > old.retrieved))
        slots.set(slot, { time, retrieved, ready: check.ready })
    }
  }
  const rows = new Map()
  for (const [id, slots] of projects) {
    let count = 0,
      before = 0,
      after = 0
    for (const [slot, reading] of slots) {
      const next = slots.get(slot + hours)
      if (slot >= end - hours || !next) continue
      count++
      before += reading.ready
      after += next.ready
    }
    if (count)
      rows.set(id, {
        count,
        before: before / count,
        after: after / count,
        change: before ? ((after - before) * 100) / before : null,
      })
  }
  return { start: start * hour, middle: (end - hours) * hour, end: end * hour, rows }
}
