import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from './progress.js'
import messages from '../messages.json' with { type: 'json' }
import lessons from './lessonTranslations.json' with { type: 'json' }

test('Nepali translations cover the Academy catalog, challenges and answers', () => {
  const check = (text) => {
    assert.ok(messages[text]?.trim(), text)
  }
  for (const item of Object.values(catalog).flat()) {
    check(item.title)
    if (item.description) check(item.description)
  }
  for (const item of catalog.lessons) {
    const copy = lessons[item.id]
    assert.ok(copy.content.length && copy.takeaways.length)
  }
  for (const quiz of catalog.quizzes) {
    for (const q of quiz.questions) {
      check(q.question)
      q.options.forEach(check)
      check(q.explanation)
    }
  }
  for (const item of catalog.scenarios) {
    check(item.context)
    for (const option of item.options) {
      check(option.text)
      check(option.feedback)
    }
  }
})
