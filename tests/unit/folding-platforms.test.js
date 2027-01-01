import { test } from 'node:test'
import assert from 'node:assert/strict'
import { foldingSeries, foldingPlatformPanel } from '../../public/folding-platforms.js'
const now = Date.UTC(2027, 0, 1)
const time = new Date(now).toISOString()
test('Folding historical metric selectors preserve the source window', () => {
  assert.deepEqual(foldingSeries['folding1-macCpus'], {
    key: 'macCpus',
    source: 'folding1',
    label: 'macOS CPUs · 1-day activity',
  })
  assert.equal(foldingSeries['folding7-macCpus'].source, 'folding')
  assert.equal(foldingSeries['folding50-macCpus'].source, 'folding50')
})
test('platform report hides legacy totals and retains source-specific failures', () => {
  const history = [
    {
      networks: {
        folding: { time, cpus: 99 },
        folding1: { time, macCpus: 5, cpus: 10, otherCpus: 0 },
      },
    },
    { networks: { folding1: { time, error: 'unavailable' } } },
  ]
  const html = foldingPlatformPanel(history, now)
  assert.match(html, /macOS CPUs<\/th><td>5<\/td><td>—<\/td><td>—<\/td>/)
  assert.match(html, /Latest check failed/)
  assert.match(html, /Awaiting report/)
  assert.doesNotMatch(html, /<td>99<\/td>/)
})
