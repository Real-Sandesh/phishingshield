import { request } from './network.js'
import { canShare } from '../src/components/detection/sharing.js'
const vtTimes = []
function reserve() {
  const now = Date.now()
  while (vtTimes.length && now - vtTimes[0] >= 60000) vtTimes.shift()
  if (vtTimes.length >= 4) throw Error('quota')
  vtTimes.push(now)
}
export const providers = [
  {
    name: 'Google Safe Browsing',
    key: 'GOOGLE_SAFE_BROWSING_API_KEY',
    build: (url, key) => [
      'https://safebrowsing.googleapis.com/v5/urls:search?' + new URLSearchParams({ urls: url, key }),
      {},
    ],
    parse(data) {
      if (!data || data.error || (!Array.isArray(data.threats) && !data.cacheDuration)) throw Error()
      return data.threats?.length ? 'hit' : 'clear'
    },
  },
  {
    name: 'URLhaus',
    key: 'URLHAUS_AUTH_KEY',
    build: (url, key) => [
      'https://urlhaus-api.abuse.ch/v1/url/',
      {
        method: 'POST',
        headers: { 'Auth-Key': key, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ url }).toString(),
      },
    ],
    parse(data) {
      if (data.query_status === 'ok') return 'hit'
      if (data.query_status === 'no_results') return 'clear'
      throw Error()
    },
  },
  {
    name: 'VirusTotal',
    key: 'VIRUSTOTAL_API_KEY',
    build: (url, key) => [
      'https://www.virustotal.com/api/v3/urls/' + Buffer.from(url).toString('base64url'),
      { headers: { 'x-apikey': key } },
    ],
    parse(data) {
      const stats = data.data.attributes.last_analysis_stats
      if (![stats.malicious, stats.suspicious].every((n) => Number.isSafeInteger(n) && n >= 0))
        throw Error()
      return stats.malicious >= 2 ? 'hit' : stats.malicious || stats.suspicious ? 'flag' : 'clear'
    },
  },
]
export async function intel(url, signal, env = process.env, get = request) {
  return Promise.all(
    providers.map(async (provider) => {
      const key = env[provider.key] || (provider.name === 'VirusTotal' && env.VT_API_KEY)
      const result = { category: 'Threat Intel', signal: provider.name, status: 'info', scoreImpact: 0 }
      if (!key) return { ...result, explanation: 'Not configured.' }
      if (!canShare(url))
        return {
          ...result,
          explanation: 'Skipped for privacy. This address contains restricted components.',
        }
      try {
        if (provider.name === 'VirusTotal') reserve()
        const [endpoint, options] = provider.build(url, key)
        const response = await get(endpoint, { ...options, signal, limit: 1048576 })
        if (response.status === 429) throw Error('quota')
        if (response.status === 404) return { ...result, explanation: 'No existing report.' }
        if (response.status !== 200) throw Error()
        const verdict = provider.parse(JSON.parse(response.body))
        if (verdict === 'hit')
          return {
            ...result,
            status: 'fail',
            scoreImpact: 85,
            explanation:
              'The provider flagged this address. Treat it as high risk and verify independently.',
          }
        if (verdict === 'flag')
          return {
            ...result,
            status: 'warn',
            scoreImpact: 30,
            explanation: 'At least one engine raised a concern. Results may be outdated.',
          }
        return {
          ...result,
          status: 'pass',
          explanation: 'No match reported at the time of lookup. This cannot establish safety.',
        }
      } catch (error) {
        return {
          ...result,
          explanation:
            error.message === 'quota' ? 'Rate limit reached. Try later.' : 'Lookup unavailable.',
        }
      }
    }),
  )
}
