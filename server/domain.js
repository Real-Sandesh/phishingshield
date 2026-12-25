import { Resolver } from 'node:dns/promises'
import { getDomain } from 'tldts'
import { request, normalize, redirectCodes } from './network.js'
const day = 86400000
export async function registration(domain, signal, get = request) {
  let url = new URL('https://rdap.org/domain/' + domain)
  for (let i = 0; i < 4; i++) {
    const res = await get(url.href, {
      signal,
      limit: 524288,
      headers: { Accept: 'application/rdap+json, application/json' },
    })
    if (redirectCodes.has(res.status) && res.location) {
      url = normalize(res.location, url)
      if (url.protocol !== 'https:') throw Error()
      continue
    }
    if (res.status !== 200) break
    const date = Date.parse(
      JSON.parse(res.body).events?.find((e) => e.eventAction === 'registration')?.eventDate,
    )
    if (!Number.isFinite(date) || date > Date.now()) break
    return {
      registered: new Date(date).toISOString(),
      domainAgeDays: Math.floor((Date.now() - date) / day),
    }
  }
  return null
}
export async function domainInfo(host, signal) {
  const domain = getDomain(host)
  if (!domain) return {}
  const dns = new Resolver({ timeout: 1800, tries: 1 })
  const optional = (err) => (['ENOTFOUND', 'ENODATA'].includes(err.code) ? [] : null)
  const [record, mx, txt, dmarc] = await Promise.all([
    registration(domain, signal).catch(() => null),
    dns.resolveMx(domain + '.').catch(optional),
    dns.resolveTxt(domain + '.').catch(optional),
    dns.resolveTxt('_dmarc.' + domain + '.').catch(optional),
  ])
  return {
    domain,
    ...record,
    mx: mx?.some((x) => Boolean(x.exchange) && x.exchange !== '.') ?? null,
    spf: txt?.some((r) => /^v=spf1\b/i.test(r.join(''))) ?? null,
    dmarc: dmarc?.some((r) => /^v=DMARC1\b/i.test(r.join(''))) ?? null,
  }
}
