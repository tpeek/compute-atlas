import { test } from 'node:test'
import assert from 'node:assert/strict'
import { estimate } from '../../public/energy.js'

const group = { count: 2, watts: 20, hours: 12 }
test('power combines groups with independent schedules and a shared price', () => {
  const plan = { price: 0.25, groups: [group, { count: 1, watts: 10, hours: 24 }] }
  const totals = estimate(plan)
  assert.equal(totals.energy.toFixed(2), '21.60')
  assert.equal(totals.month.toFixed(2), '5.40')
  assert.equal(totals.year.toFixed(2), '65.70')
  assert.equal(estimate({ ...plan, price: 0 }).month, 0)
})
test('rejects malformed saved plans and invalid readings without treating blanks as zero', () => {
  for (const invalid of [
    null,
    {},
    { price: 0, groups: [] },
    { price: -1, groups: [group] },
    { price: Infinity, groups: [group] },
  ])
    assert.equal(estimate(invalid), null)
  for (const patch of [
    { count: 0 },
    { count: 1.2 },
    { watts: -1 },
    { hours: 24.1 },
    { hours: NaN },
    { watts: null },
    { watts: 1e308 },
  ])
    assert.equal(estimate({ price: 0.1, groups: [{ ...group, ...patch }] }), null)
})
