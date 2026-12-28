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
