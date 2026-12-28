export function processor(p) {
  const h = p.hardware
  if (!h || typeof h.cpu !== 'boolean' || typeof h.gpu !== 'boolean') return 'unknown'
  if (h.cpu) return h.gpu ? 'mixed' : 'cpu'
  return h.gpu ? 'gpu' : 'unknown'
}
export const typeNames = {
  cpu: 'CPU only listed',
  mixed: 'CPU + GPU',
  gpu: 'GPU only listed',
  unknown: 'Support unknown',
}
export const macNames = { apple: 'Mac · Apple silicon', intel: 'Mac · Intel 64-bit' }
export function matchesSystem(p, system) {
  if (Object.hasOwn(macNames, system)) return p.hardware?.mac?.includes(system) === true
  return p.systems.includes(system)
}
export function shortlist(projects, system, interest, mode) {
  const available = [],
    waiting = [],
    alternatives = []
  for (const p of projects) {
    if (
      ['Archived', 'Completed', 'Paused'].includes(p.state) ||
      !matchesSystem(p, system) ||
      (interest && p.category !== interest)
    )
      continue
    const cpu = processor(p) === 'cpu'
    if (mode === 'only' && !cpu) continue
    if (!p.data?.ready) {
      if (cpu && mode !== 'any') waiting.push(p)
      continue
    }
    if (mode === 'prefer' && !cpu) alternatives.push(p)
    else available.push(p)
  }
  const sort = (a, b) => b.data.ready - a.data.ready
  return { available: available.sort(sort), waiting, alternatives: alternatives.sort(sort) }
}
