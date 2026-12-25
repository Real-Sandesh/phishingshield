export const brands = {
  paypal: 'paypal.com',
  google: 'google.com',
  gmail: 'gmail.com',
  microsoft: 'microsoft.com',
  apple: 'apple.com',
  amazon: 'amazon.com',
  netflix: 'netflix.com',
  facebook: 'facebook.com',
  esewa: 'esewa.com.np',
  khalti: 'khalti.com',
  instagram: 'instagram.com',
  dhl: 'dhl.com',
  chase: 'chase.com',
  hsbc: 'hsbc.com',
  bankofamerica: 'bankofamerica.com',
  wellsfargo: 'wellsfargo.com',
  nabilbank: 'nabilbank.com',
  coinbase: 'coinbase.com',
  metamask: 'metamask.io',
  trustwallet: 'trustwallet.com',
  binance: 'binance.com',
}
const allowlist = new Set([
  ...Object.values(brands),
  'github.com',
  'wikipedia.org',
  'mozilla.org',
  'microsoftonline.com',
  'live.com',
  'amazon.co.uk',
])
export const platforms = [
  'vercel.app',
  'netlify.app',
  'pages.dev',
  'github.io',
  'web.app',
  'firebaseapp.com',
  'onrender.com',
  'glitch.me',
  'surge.sh',
  'workers.dev',
  'blogspot.com',
  'appspot.com',
]
export const belongs = (host, domain) => host === domain || host.endsWith('.' + domain)
const tokens = /login|sign[-_]?in|verify|secure|update|account|banking|wallet|support|suspended|otp|kyc/g
function entropy(s) {
  const counts = new Map()
  for (const c of s) counts.set(c, (counts.get(c) || 0) + 1)
  let sum = 0
  for (const count of counts.values()) {
    const p = count / s.length
    sum -= p * Math.log2(p)
  }
  return Number(sum.toFixed(2))
}
// Bounded label comparisons. Skip large length differences before allocating rows.
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + Number(a[i - 1] !== b[j - 1]))
    row = next
  }
  return row[b.length]
}
export function signals(url, host, add) {
  const path = url.pathname
  const platform = platforms.find((p) => host.endsWith('.' + p)) || null
  const owner = platform ? host.slice(0, -platform.length - 1) : host
  const trusted =
    allowlist.has(host.replace(/^www\./, '')) || Object.values(brands).some((d) => belongs(host, d))
  let decoded = path
  try {
    decoded = decodeURIComponent(path)
  } catch {
    /* Keep malformed escapes literal. */
  }
  const searchable = owner + decoded.toLowerCase()
  const words = [...new Set(searchable.match(tokens) || [])]
  const labels = owner.split(/[.-]/)
  let brand = null
  if (!trusted) {
    for (const name of Object.keys(brands)) {
      if (
        (name.length >= 5 && owner.includes(name)) ||
        labels.includes(name) ||
        (platform && searchable.includes(name))
      ) {
        brand = name
        add('brand')
        break
      }
    }
    if (!brand)
      for (const name of Object.keys(brands)) {
        if (
          name.length >= 5 &&
          labels.some(
            (label) =>
              label.length >= 5 &&
              Math.abs(label.length - name.length) <= 1 &&
              distance(label, name) === 1,
          )
        ) {
          brand = name
          add('lookalike')
          break
        }
      }
    if (words.length && !platform && !brand) add('token')
  }
  if (platform) {
    add('hosting')
    if (brand || words.length) add('hostLogin')
  }
  if (path.includes('//')) add('slashes')
  if (!trusted && path.split('/').some((s) => s.length >= 24 && entropy(s) >= 4.1)) add('entropy')
  return {
    urlLength: url.href.length,
    hostnameLength: host.length,
    pathDepth: path.split('/').filter(Boolean).length,
    queryDepth: url.searchParams.size,
    dotCount: host.split('.').length - 1,
    hyphenCount: host.split('-').length - 1,
    slashCount: path.split('/').length - 1,
    hostnameEntropy: entropy(host),
    pathEntropy: entropy(path),
    hostingPlatformFlag: Boolean(platform),
    platform,
    brand,
    tokens: words,
    allowlisted: trusted,
  }
}
