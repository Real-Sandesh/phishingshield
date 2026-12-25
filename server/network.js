import http from 'node:http'
import https from 'node:https'
import tls from 'node:tls'
import { isIP } from 'node:net'
import { Resolver } from 'node:dns/promises'
import ipaddr from 'ipaddr.js'

export class Blocked extends Error {}
export function publicAddress(value) {
  if (!isIP(value)) return false
  const ip = ipaddr.parse(value)
  if (ip.range() !== 'unicast') return false
  // Only ordinary global IPv6 unicast. Exclude special transition and documentation prefixes.
  if (ip.kind() === 'ipv6')
    return (
      ip.match(ipaddr.parse('2000::'), 3) &&
      !['2001::/23', '2002::/16', '3fff::/20'].some((prefix) => ip.match(ipaddr.parseCIDR(prefix)))
    )
  return !['168.63.129.16', '192.0.0.0'].includes(value)
}
export function normalize(value, base) {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.length > 4096 ||
    /[\p{Cc}\p{Cf}\\]/u.test(value)
  )
    throw new Blocked()
  let url
  try {
    url = new URL(value.trim(), base)
  } catch {
    throw new Blocked()
  }
  const host = url.hostname.replace(/\.$/, '')
  if (host.endsWith('.') || (!base && !/^https?:\/\/[^/]/i.test(value.trim()))) throw new Blocked()
  if (
    !['https:', 'http:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.port ||
    !host ||
    url.href.length > 4096
  )
    throw new Blocked()
  url.hash = ''
  url.hostname = host
  const name = host.replace(/^\[|\]$/g, '')
  if (isIP(name)) {
    if (!publicAddress(name)) throw new Blocked()
  } else if (
    !name.includes('.') ||
    name.length > 253 ||
    name.split('.').some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ||
    /(?:^|\.)(localhost|local|internal|corp|intranet|lan|home|arpa|onion|invalid|example|test)$/.test(
      name,
    )
  )
    throw new Blocked()
  return url
}
export async function resolvePublic(url, resolver = new Resolver({ timeout: 1700, tries: 1 })) {
  const host = url.hostname.replace(/^\[|\]$/g, '')
  const empty = (err) => {
    if (['ENODATA', 'ENOTFOUND'].includes(err.code)) return []
    throw err
  }
  const addresses = isIP(host)
    ? [host]
    : (
        await Promise.all([
          resolver.resolve4(host + '.').catch(empty),
          resolver.resolve6(host + '.').catch(empty),
        ])
      ).flat()
  if (!addresses.length) throw Error('No address records')
  if (!addresses.every(publicAddress)) throw new Blocked()
  return addresses
}
export function certificate(socket, host) {
  const cert = socket.getPeerCertificate()
  if (!cert?.valid_to) return null
  const issued = Date.parse(cert.valid_from)
  const expires = Date.parse(cert.valid_to)
  const mismatch = Boolean(tls.checkServerIdentity(host, cert))
  return {
    tlsIssuer: String(cert.issuer?.O || cert.issuer?.CN || 'Unknown').slice(0, 150),
    tlsExpires: new Date(expires).toISOString(),
    tlsAgeDays: Math.floor((Date.now() - issued) / 86400000),
    tlsValid: Boolean(socket.authorized) && !mismatch && expires > Date.now() && issued <= Date.now(),
    tlsMismatch: mismatch,
  }
}
// Connect to the validated numeric address only. Preserve the original Host, SNI and certificate identity.
export async function request(
  raw,
  { method = 'GET', body, headers = {}, limit = 262144, signal, html = false } = {},
) {
  const timeout = AbortSignal.timeout(5000)
  const url = normalize(String(raw))
  const addresses = await resolvePublic(url)
  const host = url.hostname.replace(/^\[|\]$/g, '')
  const secure = url.protocol === 'https:'
  const stop = signal ? AbortSignal.any([timeout, signal]) : timeout
  stop.throwIfAborted()
  return new Promise((resolve, reject) => {
    const req = (secure ? https : http).request(
      {
        hostname: addresses[0],
        family: isIP(addresses[0]),
        agent: false,
        method,
        path: url.pathname + url.search,
        signal: stop,
        servername: isIP(host) ? '' : host,
        checkServerIdentity: (_, cert) => tls.checkServerIdentity(host, cert),
        headers: {
          'User-Agent': 'PhishingShield/1.0',
          'Accept-Encoding': 'identity',
          Accept: html ? 'text/html,application/xhtml+xml' : 'application/json',
          ...headers,
          Host: url.host,
        },
        maxHeaderSize: 16384,
      },
      (res) => {
        const status = res.statusCode
        const type = res.headers['content-type']?.split(';')[0].trim().toLowerCase()
        const result = {
          url: url.href,
          status,
          location: res.headers.location,
          type,
          addresses,
          certificate: secure ? certificate(res.socket, host) : null,
          body: '',
        }
        res.on('error', reject)
        if (
          status < 200 ||
          status >= 300 ||
          (html && !['text/html', 'application/xhtml+xml'].includes(type))
        ) {
          resolve(result)
          res.destroy()
          return
        }
        if (
          (res.headers['content-encoding'] || 'identity') !== 'identity' ||
          Number(res.headers['content-length']) > limit
        ) {
          reject(Error('Unsupported content'))
          res.destroy()
          return
        }
        const chunks = []
        let size = 0
        res.on('data', (chunk) => {
          size += chunk.length
          if (size > limit) {
            reject(Error('Content too large'))
            res.destroy()
            return
          }
          chunks.push(chunk)
        })
        res.on('end', () => {
          result.body = Buffer.concat(chunks).toString('utf8')
          resolve(result)
        })
      },
    )
    req.on('error', reject)
    req.end(body)
  })
}
export const redirectCodes = new Set([301, 302, 303, 307, 308])
export async function trace(input, signal, get = request) {
  const chain = []
  let last = null
  let url = normalize(input)
  const seen = new Set()
  try {
    for (;;) {
      if (seen.has(url.href) || chain.length > 8) return { chain, stop: 'Redirect loop or limit' }
      seen.add(url.href)
      last = await get(url.href, { html: true, signal })
      chain.push({ url: url.href, status: last.status })
      if (!redirectCodes.has(last.status) || !last.location) return { chain, last }
      url = normalize(last.location, url)
    }
  } catch (err) {
    const code = String(err.code || '')
    if (err instanceof Blocked && !chain.length) throw err
    const tlsError = /CERT|VERIFY|SELF_SIGNED|TLS|SSL/.test(code)
    return {
      chain,
      stop:
        err instanceof Blocked
          ? 'Blocked non-public or unsupported destination'
          : tlsError
            ? 'TLS verification failed'
            : 'Page unavailable or exceeded a limit',
      tlsError,
      mismatch: code === 'ERR_TLS_CERT_ALTNAME_INVALID',
    }
  }
}
