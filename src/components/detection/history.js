import { summarize } from './riskSummary.js'
import { historyKey } from './storage.js'
export function readHistory(owner) {
  if (!owner) return []
  const key = historyKey(owner)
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
export function saveHistory(owner, rows) {
  if (!owner) return false
  const key = historyKey(owner)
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
