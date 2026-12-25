// Restrict optional third-party lookups to simple public-looking addresses.
// Local scans never query DNS. Public-looking names can still identify private resources.
export function canShare(value) {
  if (typeof value !== 'string' || value.length > 2048) return false
  try {
    const url = new URL(value)
    const host = url.hostname.replace(/\.$/, '')
    return (
      ['https:', 'http:'].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      !url.port &&
      /^[a-z\d-]+(?:\.[a-z\d-]+)*\.[a-z]{2,63}$/i.test(host) &&
      !/\.(?:internal|corp|home|arpa|local|lan|localhost|intranet|example|invalid|test|onion)$/i.test(
        host,
      )
    )
  } catch {
    return false
  }
}
export const validCount = (n) => Number.isSafeInteger(n) && n >= 0
