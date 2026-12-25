import { summarize } from './analysisEngine.js'
const key = 'phishingshield.detection.v1'
export function readHistory() {
  try {
    const raw = localStorage.getItem(key) || '[]'
    if (raw.length > 12000) return []
    return JSON.parse(raw)
      .slice(0, 6)
      .map(({ time, type, ids }) => {
        if (!Number.isSafeInteger(time) || time <= 0 || time > 8640000000000000)
          throw Error('Invalid time')
        return { ...summarize(type, ids), time }
      })
  } catch {
    return []
  }
}
export function saveHistory(rows) {
  try {
    if (!rows.length) localStorage.removeItem(key)
    else
      localStorage.setItem(
        key,
        JSON.stringify(
          rows
            .slice(0, 6)
            .map(({ time, type, findings }) => ({ time, type, ids: findings.map((f) => f.id) })),
        ),
      )
    return true
  } catch {
    return false
  }
}
export function privateDefault() {
  try {
    return localStorage.getItem('phishingshield.private') === 'true'
  } catch {
    return true
  }
}
