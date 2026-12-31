import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  assessment,
  normalizeProfile,
  score,
  rankByValue,
  matchesValue,
} from '../../public/impact.js'

const math = { id: 'gimps', category: 'Mathematics' }
const heart = { id: 'denishome', category: 'Health & medicine' }
const general = { id: 'boinccentral', category: 'Multidisciplinary' }
const rosetta = { id: 'rosettahome', category: 'Biology' }

test('health is the default goal priority and mixed goals are unrated', () => {
  const profile = normalizeProfile(null)
  assert.equal(score(heart, profile), 5)
  assert.equal(score(math, profile), 2)
  assert.equal(score(rosetta, profile), 5)
  assert.equal(score(general, profile), null)
  assert.equal(assessment(heart).reviewed, true)
  assert.deepEqual(rankByValue([general, math, heart, rosetta], profile), [
    heart,
    rosetta,
    math,
    general,
  ])
})

test('valid goal preferences and individual zero ratings take precedence, malformed values do not', () => {
  const profile = normalizeProfile({
    priorities: { health: 0, discovery: 5, biomedical: -2 },
    ratings: { denishome: 4, gimps: 0, boinccentral: 3, rosettahome: '5' },
  })
  assert.equal(score(heart, profile), 4)
  assert.equal(score(math, profile), 0)
  assert.equal(score(general, profile), 3)
  assert.equal(score(rosetta, profile), 0)
  assert.equal(profile.priorities.biomedical, 4)
  assert.deepEqual(rankByValue([math, general, heart], profile), [heart, general, math])
})

test('minimum values include individual ratings and keep unrated projects distinct', () => {
  const profile = normalizeProfile({ ratings: { gimps: 0, rosettahome: 4 } })
  assert.equal(matchesValue(heart, profile, '5'), true)
  assert.equal(matchesValue(rosetta, profile, '5'), false)
  assert.equal(matchesValue(rosetta, profile, '4'), true)
  assert.equal(matchesValue(math, profile, '0'), true)
  assert.equal(matchesValue(general, profile, '0'), false)
  assert.equal(matchesValue(general, profile, 'unrated'), true)
  assert.equal(matchesValue(math, profile, 'unrated'), false)
  assert.equal(matchesValue(general, profile, ''), true)
  assert.deepEqual(rankByValue([general, heart, math, rosetta], profile, true), [
    math,
    rosetta,
    heart,
    general,
  ])
})
