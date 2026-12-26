import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog, summarize, total, relatedLesson, findItem, loadProgress } from './progress.js'
test('course contents have valid unique IDs, answers and lesson links', () => {
  for (const [kind, items] of Object.entries(catalog)) {
    assert.equal(items.length, new Set(items.map((x) => x.id)).size)
    for (const item of items) {
      if (kind === 'quizzes') {
        assert.ok(findItem('lessons', item.lessonId))
        for (const q of item.questions) assert.ok(q.options[q.correctAnswer])
      } else if (kind === 'scenarios') assert.equal(item.options.filter((o) => o.correct).length, 1)
      else assert.ok(item.content.every(block=>block.text||block.items||block.heading))
    }
  }
})
test('retries affect accuracy but never double-count progress', () => {
  const quiz = { kind: 'quizzes', id: catalog.quizzes[0].id, max: 3, score: 3 }
  const failed = { ...quiz, score: 1 }
  assert.equal(summarize([]).accuracy, null)
  assert.equal(summarize([failed]).done, 0)
  assert.equal(summarize([failed]).target.id, quiz.id)
  assert.equal(summarize([failed, quiz, quiz]).done, 1)
  assert.equal(summarize([failed, quiz]).accuracy, 67)
  const rows = Object.entries(catalog).flatMap(([kind, items]) =>
    items.map(({ id }) => ({ kind, id, max: 1, score: 1 })),
  )
  assert.equal(summarize(rows).done, total)
  assert.equal(summarize(rows).percent, 100)
  assert.equal(summarize(rows).target, undefined)
})
test('untrusted browser records cannot earn progress', (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const valid = { kind: 'lessons', id: catalog.lessons[0].id, time: 123, score: 0, max: 0 }
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () =>
        JSON.stringify([
          valid,
          null,
          { ...valid, kind: 'constructor' },
          { ...valid, score: 5 },
          { ...valid, id: 'invalid' },
        ]),
    },
  })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  })
  assert.deepEqual(loadProgress(), [])
  assert.deepEqual(loadProgress('alice'), [valid])
})
test('findings select related Academy material', () => {
  for (const [id, expected] of [
    ['disguise', 'fake-websites'],
    ['wallet', 'otp-digital-wallet'],
    ['sender', 'suspicious-emails'],
    ['short', 'suspicious-links'],
  ]) {
    const link = relatedLesson({ type: 'url', findings: [{ id }] })
    assert.equal(link, expected)
    assert.ok(findItem('lessons', link))
  }
})
