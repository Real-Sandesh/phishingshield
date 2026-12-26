export const historyKey = (owner) => owner && 'phishingshield.detection.v1.' + owner
export function privateDefault() {
  try {
    return localStorage.getItem('phishingshield.private') === 'true'
  } catch {
    return true
  }
}
