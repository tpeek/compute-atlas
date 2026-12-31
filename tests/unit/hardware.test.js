import { test } from 'node:test'
import assert from 'node:assert/strict'
import { processor, shortlist } from '../../public/hardware.js'
const base = {
  hardware: { cpu: true, gpu: false, mac: ['apple'] },
  systems: ['Mac OS'],
  data: { ready: 5 },
}
const mixed = { ...base, hardware: { ...base.hardware, gpu: true }, data: { ready: 5000 } }
test('CPU preference beats a larger mixed queue, strict excludes mixed', () => {
  const rows = [mixed, base]
  assert.deepEqual(shortlist(rows, 'apple', '', 'prefer').available, [base])
  assert.deepEqual(shortlist(rows, 'apple', '', 'prefer').alternatives, [mixed])
  assert.deepEqual(shortlist(rows, 'apple', '', 'only').alternatives, [])
  assert.deepEqual(shortlist(rows, 'apple', '', 'any').available, [mixed, base])
})
test('missing evidence never implies CPU-only or native Mac support', () => {
  assert.equal(processor({ hardware: { cpu: true } }), 'unknown')
  assert.equal(processor({}), 'unknown')
  const rows = [{ systems: ['Mac OS'], data: { ready: 5 } }, base]
  assert.equal(shortlist(rows, 'intel', '', 'prefer').available.length, 0)
  assert.equal(shortlist(rows, 'Mac OS', '', 'only').available.length, 1)
})
test('empty and stale CPU queues stay separate from recommendations', () => {
  const rows = [
    { ...base, state: 'Archived' },
    { ...base, data: null },
    { ...base, data: { ready: 0 } },
  ]
  const list = shortlist(rows, 'apple', '', 'only')
  assert.equal(list.available.length, 0)
  assert.equal(list.waiting.length, 2)
})
test('Mac program filters require architecture-specific evidence and handle mixed runtimes', () => {
  const docker = {
    ...base,
    applications: { builds: [{ mac: 'apple', runtime: 'Docker' }, { mac: 'intel' }] },
  }
  const both = {
    ...base,
    applications: { builds: [{ mac: 'apple', runtime: 'VirtualBox' }, { mac: 'apple' }] },
  }
  const rows = [base, docker, both]
  assert.deepEqual(shortlist(rows, 'apple', '', 'only', 'reviewed').available, [docker, both])
  assert.deepEqual(shortlist(rows, 'apple', '', 'only', 'standard').available, [both])
  assert.deepEqual(shortlist(rows, 'Mac OS', '', 'only', 'standard').available, rows)
})

test('compatible projects remain discoverable when there is no confirmed queue', () => {
  const cpu = { ...base, data: null }
  const other = { ...mixed, data: null }
  const rows = [cpu, other, { ...mixed, state: 'Archived' }]
  assert.deepEqual(shortlist(rows, 'apple', '', 'any').waiting, [cpu, other])
  assert.deepEqual(shortlist(rows, 'apple', '', 'prefer').waiting, [cpu])
  assert.deepEqual(shortlist(rows, 'apple', '', 'prefer').otherWaiting, [other])
  assert.deepEqual(shortlist(rows, 'apple', '', 'only').otherWaiting, [])
})
