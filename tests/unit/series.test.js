import test from 'node:test'
import assert from 'node:assert/strict'
import { series, pairedQueues, freshReport } from '../../public/series.js'
const now = Date.UTC(2026, 11, 28, 18)
const t = (h) => new Date(now - h * 3600000).toISOString()
const sample = (hours, ready) => ({
  time: t(hours),
  results: { x: { time: t(hours), observed: t(Math.ceil(hours)), ready } },
})
test('duplicate reports, errors, zeros and future observations', () => {
  const s = series(
    [
      sample(25, 20),
      sample(3, 10),
      sample(2.8, 10),
      { time: t(2), results: { x: 'error' } },
      sample(1, 0),
      sample(-1, 9),
    ],
    'x',
    'ready',
    false,
    1,
    now,
  )
  assert.equal(s.available, 1)
  assert.equal(s.points.length, 2)
  assert.equal(s.change, -100)
  assert.equal(s.failures, 1)
  assert.equal(s.attempts, 4)
})
test('daily history keeps the final reading and no percent from zero', () => {
  const s = series([sample(25, 0), sample(2, 7), sample(1, 9)], 'x', 'ready', false, 7, now)
  assert.equal(s.change, null)
  assert.deepEqual(
    s.display.map((p) => p[1]),
    [0, 9],
  )
  assert.equal(series([], 'x', 'ready', false, 7, now).available, null)
})
test('independent reports exclude missing fields', () => {
  const s = series(
    [
      { networks: { x: { time: t(1), cores: 4 } } },
      { networks: { x: { time: t(0), error: 'missing' } } },
    ],
    'x',
    'cores',
    true,
    7,
    now,
  )
  assert.equal(s.points.length, 1)
  assert.equal(s.failures, 1)
})

test('queue changes use the newest source reading per matched hour', () => {
  const raw = (h, v) => ({ time: t(h), results: { x: { time: t(h), ready: v } } })
  const { rows, start, middle, end } = pairedQueues(
    [raw(4, 500), raw(3.2, 10), raw(3.8, 35), raw(1.2, 15), raw(0.7, 800), raw(0, 7)],
    2,
  )
  assert.deepEqual(rows.get('x'), { before: 10, after: 15, change: 50, count: 1 })
  assert.equal(start, Date.parse(t(4)))
  assert.equal(middle, Date.parse(t(2)))
  assert.equal(end, now)
})
test('empty baselines, stale reports and future source clocks', () => {
  const a = sample(2, 0)
  const b = sample(1, 3)
  assert.equal(pairedQueues([a, b, { time: t(0) }], 1).rows.get('x').change, null)
  b.results.x.observed = t(0.5)
  assert.equal(pairedQueues([a, b, { time: t(0) }], 1).rows.size, 0)
  b.results.x.observed = t(1)
  a.results.x.time = t(-1)
  assert.equal(pairedQueues([a, b, { time: t(0) }], 1).rows.size, 0)
})
test('pairing weights each hour once, including explicit zeros', () => {
  const { rows } = pairedQueues(
    [sample(4, 10), sample(3, 30), sample(2, 0), sample(1, 10), { time: t(0) }],
    2,
  )
  assert.deepEqual(rows.get('x'), { before: 20, after: 5, change: -75, count: 2 })
})

test('current queues exclude future source clocks and invalid or stale reports', () => {
  const good = { time: t(1), observed: t(2), ready: 0, running: 20 }
  assert.equal(freshReport(good, now), true)
  assert.equal(freshReport({ ...good, observed: t(0.5) }, now), false)
  assert.equal(freshReport({ ...good, time: t(-1) }, now), false)
  assert.equal(freshReport({ ...good, observed: t(3) }, now), false)
  assert.equal(freshReport({ ...good, ready: -1 }, now), false)
  assert.equal(freshReport({ ...good, observed: 'invalid' }, now), false)
})
