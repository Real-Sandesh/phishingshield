import { test } from 'node:test'
import assert from 'node:assert/strict'
import { platforms, scenarios, scenarioIds, assess, addresses, chooseScenario } from './scenarios.js'
import messages from '../messages.json' with { type: 'json' }
test('Every suspicious address is reserved and every scenario has a Nepali explanation', () => {
  for (const platform of Object.keys(platforms)) {
    for (const id of scenarioIds) {
      const { known, shown } = addresses(platform, id)
      assert.equal(known, 'https://www.' + platform + '.com/')
      if (!scenarios[id].routine) assert.match(new URL(shown).hostname, /\.test$/)
      assert.equal(assess(id, 'routine'), known === shown)
      assert.equal(assess(id, 'reported'), known !== shown)
      assert.equal(assess(id, 'stopped'), null)
      for (const text of [
        platforms[platform].label,
        scenarios[id].label,
        scenarios[id].text,
        ...scenarios[id].flags,
      ])
        assert.ok(messages[text], text)
    }
  }
})
test('Mixed rounds change scenarios and fixed rounds can be repeated', () => {
  for (const id of scenarioIds) {
    assert.notEqual(chooseScenario('mixed', id), id)
    assert.equal(chooseScenario(id, id), id)
  }
})

import { advance } from './machines.js'
test('The two VM exercise accepts only scripted events and stops after a decision', () => {
  let run = { step: 'waiting', events: [] }
  assert.equal(advance(run, 'submit', 0), run)
  for (const action of ['paste', 'open', 'fill', 'submit']) run = advance(run, action, 1)
  assert.equal(run.step, 'submitted')
  assert.equal(run.events.length, 4)
  assert.equal(advance(run, 'submit', 2), run)
  assert.equal(advance(run, 'report', 2), run)
  assert.deepEqual(Object.keys(run.events[3]), ['step', 'time'])
})
