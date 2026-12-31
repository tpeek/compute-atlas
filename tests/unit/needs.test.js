import { test } from 'node:test'
import assert from 'node:assert/strict'
import { queueWindow, workNotices } from '../../public/needs.js'
import { readFileSync } from 'node:fs'

const now = Date.UTC(2026, 11, 31, 12)
const time = (hours) => new Date(now - hours * 3600000).toISOString()
const row = (hours, ready, observed = hours) => ({
  time: time(hours),
  results: { x: { time: time(hours), observed: time(observed), ready, running: 2 } },
})
test('queue coverage deduplicates repeated source stamps, counts zero, errors and exclusions', () => {
  const history = [
    row(200, 20),
    row(26, 7),
    row(3, 10),
    row(2.5, 12, 3),
    row(2, 0),
    row(1.5, 5, 6),
    { time: time(1), results: { x: 'timeout' } },
    row(0.5, 1, 0),
  ]
  assert.deepEqual(queueWindow(history, 'x', 7, now), {
    attempts: 7,
    failures: 1,
    excluded: 2,
    samples: 3,
    positive: 2,
    sampledDays: 2,
  })
  assert.equal(queueWindow(history, 'x', 30, now).samples, 4)
  assert.equal(queueWindow(history, 'unmonitored', 7, now).attempts, 0)
})
test('dated reports identify directory projects and contain primary HTTPS links', () => {
  const registry = JSON.parse(readFileSync('public/projects.json'))
  for (const [id, notice] of Object.entries(workNotices)) {
    assert.ok(registry.some((p) => p.id === id))
    assert.match(notice.date, /^\d{4}-\d\d(-\d\d)?$/)
    assert.match(notice.source, /^https:\/\//)
    assert.ok(notice.kind && notice.note)
  }
})
