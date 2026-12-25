import { request, publicAddress } from './network.js'
import { canShare } from '../src/components/detection/sharing.js'

export async function filteredDns(url, signal, get = request) {
  const info = { category: 'Threat Intel', signal: 'Cloudflare DNS', status: 'info', scoreImpact: 0 }
  if (!canShare(url)) return { ...info, explanation: 'Skipped for privacy or unsupported hostname.' }
  try {
    const endpoint = new URL('https://security.cloudflare-dns.com/dns-query')
    endpoint.searchParams.set('name', new URL(url).hostname)
    endpoint.searchParams.set('type', 'A')
    const timeout = AbortSignal.timeout(2800)
    const response = await get(endpoint.href, {
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      limit: 16384,
      headers: { Accept: 'application/dns-json' },
    })
    if (response.status === 429) return { ...info, explanation: 'Rate limit reached. Try again later.' }
    if (response.status !== 200) throw Error()
    const data = JSON.parse(response.body)
    if (data.Status !== 0 || data.TC || !Array.isArray(data.Answer)) throw Error()
    const records = data.Answer.filter((entry) => entry.type === 1).map((entry) => entry.data)
    if (records.includes('0.0.0.0'))
      return {
        ...info,
        status: 'warn',
        scoreImpact: 30,
        explanation:
          'The filtered resolver returned a blocking address. This may indicate phishing, malware or a domain configuration issue.',
      }
    if (!records.length || !records.every(publicAddress)) throw Error()
    return {
      ...info,
      status: 'pass',
      explanation: 'The filtered resolver returned a public address. This does not verify the page.',
    }
  } catch {
    return { ...info, explanation: 'No usable DNS response. Reputation is unknown.' }
  }
}
