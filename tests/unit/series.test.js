import test from 'node:test'
import assert from 'node:assert/strict'
import { series } from '../../public/series.js'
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
