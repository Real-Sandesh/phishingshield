import { lessons } from './data/lessons.js'
import { quizzes } from './data/quizzes.js'
import { scenarios } from './data/scenarios.js'

export const progressKey = (owner) => owner && 'phishingshield.academy.v1.' + owner
export const catalog = { lessons, quizzes, scenarios }
export const names = { lessons: 'Lesson', quizzes: 'Quiz', scenarios: 'Scenario' }
export const total = Object.values(catalog).flat().length
export function findItem(kind, id) {
  return Object.hasOwn(catalog, kind) && catalog[kind].find((item) => item.id === id)
}
export function loadProgress(owner) {
  if (!owner) return []
  try {
    const raw = JSON.parse(localStorage.getItem(progressKey(owner)))
    if (!Array.isArray(raw)) return []
    return raw
      .filter((row) => {
        if (
          !row ||
          typeof row.kind !== 'string' ||
          !Number.isSafeInteger(row.time) ||
          row.time <= 0 ||
          row.time > 8640000000000000
        )
          return false
        const item = findItem(row.kind, row.id)
        if (!item) return false
        const max = item.questions?.length ?? (row.kind === 'lessons' ? 0 : 1)
        return Number.isInteger(row.score) && row.score >= 0 && row.score <= max && row.max === max
      })
      .map(({ kind, id, time, score, max }) => ({ kind, id, time, score, max }))
  } catch {
    return []
  }
}
export function summarize(rows) {
  const passed = new Set(rows.filter((r) => r.score === r.max).map((r) => r.kind + '/' + r.id))
  const complete = (kind, id) => passed.has(kind + '/' + id)
  const counts = Object.fromEntries(
    Object.entries(catalog).map(([kind, items]) => [
      kind,
      items.filter((item) => complete(kind, item.id)).length,
    ]),
  )
  const quizzesTaken = rows.filter((r) => r.kind === 'quizzes')
  const accuracy = quizzesTaken.length
    ? Math.round(
        (100 * quizzesTaken.reduce((n, r) => n + r.score, 0)) /
          quizzesTaken.reduce((n, r) => n + r.max, 0),
      )
    : null
  const remaining = Object.entries(catalog).flatMap(([kind, items]) =>
    items.filter((item) => !complete(kind, item.id)).map((item) => ({ kind, ...item })),
  )
  const retry = remaining.find((item) => rows.some((r) => r.kind === item.kind && r.id === item.id))
  const target = retry || remaining[0]
  return {
    complete,
    counts,
    accuracy,
    done: passed.size,
    target,
    percent: Math.round((100 * passed.size) / total),
  }
}
export function relatedLesson({ type, findings }) {
  const has = (...ids) => findings.some((f) => ids.includes(f.id))
  if (has('wallet', 'bank')) return 'otp-digital-wallet'
  if (has('sender', 'replyTo', 'greeting')) return 'suspicious-emails'
  if (has('job', 'payment', 'urgent', 'scholarship')) return 'social-engineering'
  if (has('lookalike', 'brand', 'disguise', 'idn')) return 'fake-websites'
  if (has('secrets')) return 'password-safety'
  return type === 'email'
    ? 'suspicious-emails'
    : type === 'sms'
      ? 'otp-digital-wallet'
      : 'suspicious-links'
}
