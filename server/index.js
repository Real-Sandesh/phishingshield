import http from 'node:http'
import { pathToFileURL } from 'node:url'
import { Blocked, normalize } from './network.js'
import { inspect } from './report.js'
export function createApi(scan = inspect) {
  const buckets = new Map()
  const cache = new Map()
  let running = 0
  const allowed = new Set(
    (
      process.env.PHISHGUARD_ORIGIN ||
      'http://localhost:5173,http://localhost:5174,http://localhost:4186,http://127.0.0.1:5173'
    )
      .split(',')
      .map((x) => x.trim()),
  )
  return http.createServer(
    { headersTimeout: 6000, requestTimeout: 10000, maxHeaderSize: 8192 },
    async (req, res) => {
      const reply = (status, body) => {
        res.writeHead(status, {
          'Cache-Control': 'no-store',
          'Content-Type': 'application/json',
          'X-Content-Type-Options': 'nosniff',
          'Cross-Origin-Resource-Policy': 'same-origin',
          'Referrer-Policy': 'no-referrer',
        })
        res.end(JSON.stringify(body))
      }
      if (req.url !== '/api/check-url') return reply(404, { error: 'Unknown endpoint.' })
      if (req.method !== 'POST' || !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''))
        return reply(400, { error: 'Expected a JSON POST.' })
      if (
        (req.headers.origin && !allowed.has(req.headers.origin)) ||
        (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
      )
        return reply(403, { error: 'Origin not permitted.' })
      const now = Date.now()
      for (const map of [buckets, cache]) for (const [id, v] of map) if (v.until <= now) map.delete(id)
      const remote = req.socket.remoteAddress
      const bucket = buckets.get(remote) || { until: now + 60000, count: 0 }
      if (buckets.size >= 2048 || ++bucket.count > 12 || running >= 6)
        return reply(429, { error: 'Server busy. Try again in a minute.' })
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
    },
  )
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApi().listen(8791, '127.0.0.1', () => console.log('PhishingShield API listening on 127.0.0.1:8791'))
}
