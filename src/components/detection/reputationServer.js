import { canShare, validCount } from './sharing.js'
// Mount behind an authenticated gateway. Limit a single Node process even if upstream quotas are absent.
let recent = []
export async function reputationHandler(req, res, transport) {
  const reply = (code, body = {}) => {
    res.writeHead(code, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(JSON.stringify(body))
  }
  const key = process.env.VIRUSTOTAL_API_KEY || process.env.VT_API_KEY
  if (!key) return reply(503)
  if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') return reply(400)
  if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') return reply(403)
  if (req.headers.origin && !process.env.PHISHGUARD_ORIGIN?.split(',').includes(req.headers.origin))
    return reply(403)
  let id
  try {
    const chunks = []
    let length = 0
    for await (const chunk of req) {
      const bytes = Buffer.from(chunk)
      length += bytes.length
      if (length > 8192) return reply(413)
      chunks.push(bytes)
    }
    const { consent, url } = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (consent !== true || !canShare(url)) return reply(400)
    id = Buffer.from(new URL(url).href).toString('base64url')
  } catch {
    return reply(400)
  }
  const now = Date.now()
  recent = recent.filter((time) => now - time < 60000)
  if (recent.length >= 4) return reply(429)
  recent.push(now)
  try {
    const send = transport || (await import('../../../server/network.js')).request
    const response = await send('https://www.virustotal.com/api/v3/urls/' + id, {
      headers: { 'x-apikey': key },
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    })
    if (response.status !== 200)
      return reply([404, 429].includes(response.status) ? response.status : 502)
    const { malicious, suspicious } = JSON.parse(response.body).data.attributes.last_analysis_stats
    if (!validCount(malicious) || !validCount(suspicious)) return reply(502)
    return reply(200, { malicious, suspicious })
  } catch {
    return reply(502)
  }
}
