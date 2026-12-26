import { Blocked, normalize } from './network.js'
import { inspect } from './report.js'
export function createHandler(scan=inspect,auth){
  const buckets = new Map()
  const cache = new Map()
  let running = 0
  const allowed = new Set(
    (
      process.env.PHISHGUARD_ORIGIN || process.env.APP_ORIGIN ||
      'http://localhost:5173,http://localhost:5174,http://localhost:4186,http://127.0.0.1:5173'
    )
      .split(',')
      .map((x) => x.trim()),
  )
  return async (req,res)=>{
      const reply = (status, body) => {
        res.writeHead(status, {
          'Cache-Control': 'no-store',
          'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
          'X-Frame-Options': 'DENY',
          'Content-Type': 'application/json',
          'X-Content-Type-Options': 'nosniff',
          'Cross-Origin-Resource-Policy': 'same-origin',
          'Referrer-Policy': 'no-referrer',
        })
        res.end(JSON.stringify(body))
      }
      if (auth && req.url.startsWith('/api/auth/')) {
        try {
          return await auth(req, res, reply)
        } catch {
          return reply(503, { error: 'unavailable' })
        }
      }
      if (req.url !== '/api/check-url') return reply(404, { error: 'Unknown endpoint.' })
      if (req.method !== 'POST' || !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''))
        return reply(400, { error: 'Expected a JSON POST.' })
      if (
        (req.headers.origin && !allowed.has(req.headers.origin)) ||
        (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
      )
        return reply(403, { error: 'Origin not permitted.' })
      if (req.headers['content-encoding'] && req.headers['content-encoding'] !== 'identity')
        return reply(415, { error: 'Unsupported body encoding.' })
      if (Number(req.headers['content-length']) > 16384)
        return reply(413, { error: 'Request too large.' })
      const now = Date.now()
      for (const map of [buckets, cache]) for (const [id, v] of map) if (v.until <= now) map.delete(id)
      const remote = req.socket.remoteAddress
      const bucket = buckets.get(remote) || { until: now + 60000, count: 0 }
      if ((!buckets.has(remote)&&buckets.size >= 2048) || ++bucket.count > 12 || running >= 6)
        {res.setHeader('Retry-After','60');return reply(429, { error: 'Server busy. Try again in a minute.' })}
      buckets.set(remote, bucket)
      let url
      try {
        const chunks = []
        let length = 0
        for await (const chunk of req) {
          length += chunk.length
          if (length > 16384) return reply(413, { error: 'Request too large.' })
          chunks.push(chunk)
        }
        const data = JSON.parse(Buffer.concat(chunks).toString('utf8'))
        if (data.consent !== true) return reply(400, { error: 'Explicit permission is required.' })
        if (
          typeof data.url !== 'string' ||
          Object.keys(data).some((key) => key !== 'url' && key !== 'consent')
        )
          return reply(400, { error: 'Expected only a URL and consent.' })
        url = normalize(data.url).href
      } catch {
        return reply(400, {
          error: 'Use a public HTTP or HTTPS URL without credentials or custom ports.',
        })
      }
      if (running >= 6) return reply(429, { error: 'Too many active inspections.' })
      if (cache.get(url)?.until > Date.now()) return reply(200, cache.get(url).report)
      running++
      try {
        const report = await scan(url)
        if (
          report.finalUrl &&
          [url, report.finalUrl, ...report.redirectChain.map((item) => item.url)].every(
            (value) => new URL(value).origin + '/' === value,
          )
        ) {
          if (cache.size >= 100) cache.delete(cache.keys().next().value)
          cache.set(url, { until: Date.now() + 60000, report })
        }
        reply(200, report)
      } catch (error) {
        if (error instanceof Blocked)
          reply(400, { error: 'Blocked non-public or restricted destination.' })
        else reply(502, { error: 'Inspection could not complete.' })
      } finally {
        running--
      }
    }
}
