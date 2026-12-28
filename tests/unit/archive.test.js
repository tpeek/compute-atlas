import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buckets } from '../../public/archive.js'
test('rollups count observed dates and explicit zeros only', () => {
  const data = { '2025-04-01': 100, '2025-04-03': 0, '2025-05-01': 8, '2026-01-01': 12 }
  assert.deepEqual(buckets(data, '2025'), [
    { label: '2025-04', total: 100, count: 2 },
    { label: '2025-05', total: 8, count: 1 },
  ])
  assert.equal(buckets(data)[0].total, 108)
})
