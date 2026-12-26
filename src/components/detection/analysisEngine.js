import { signals, brands, belongs } from './signals.js'
import { getDomain } from 'tldts'
import { advice, disclaimer, labels, summarize } from './riskSummary.js'
export { advice, disclaimer, labels, summarize }

function imitates(text, host) {
  return Object.entries(brands).some(
    ([name, domain]) => new RegExp('\\b' + name + '\\b', 'i').test(text) && !belongs(host, domain),
  )
}

function inspectUrl(raw, add) {
  const invalid = () => {
    throw new Error('Enter a complete website address, such as https://www.nrb.org.np/.')
  }
  if (
    /^(?!https?:\/\/)[a-z][\w+.-]*:(?!\d+(?:[/?#]|$))/i.test(raw) ||
    /[\s\\]/.test(raw) ||
    /^(?!https?:)[a-z][\w+.-]*:\/\//i.test(raw) ||
    /^https?:(?!\/\/[^/])/i.test(raw)
  )
    invalid()
  let url
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw)
  } catch {
    invalid()
  }
  const host = url.hostname.replace(/\.$/, '')
  const ip = /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.startsWith('[')
  const parts = host.split('.')
  if (
    !ip &&
    (host.length > 253 ||
      parts.length < 2 ||
      parts.some((x) => !/^([a-z0-9]|[a-z0-9][a-z0-9-]{0,61}[a-z0-9])$/.test(x)) ||
      parts.at(-1).length < 2)
  )
    invalid()
  // The bundled suffix list also separates tenants on shared hosting. No DNS lookup.
  const telemetry = signals(url, host, add)
  const registered = ip ? host : getDomain(host, { allowPrivateDomains: true }) || host
  const domain = telemetry.platform && registered === telemetry.platform
    ? parts.slice(-3).join('.')
    : registered
  const size = domain.split('.').length
  const subdomain = parts.slice(0, -size).join('.')
  if (
    [
      'bit.ly',
      'tinyurl.com',
      't.co',
      'goo.gl',
      'is.gd',
      'ow.ly',
      'buff.ly',
      'cutt.ly',
      'rebrand.ly',
      'shorturl.at',
      'rb.gy',
      'tiny.cc',
      'lnkd.in',
      's.id',
    ].some((x) => belongs(host, x))
  )
    add('short')
  if (/\.(zip|tk|xyz|top|click|work|gq|ml|cf)$/.test(host)) add('suffix')
  if (
    parts.some((x) => x.startsWith('xn--')) ||
    /[^\p{ASCII}]/u.test(raw.replace(/^https?:\/\//i, '').split(/[/?#]/)[0])
  )
    add('idn')
  if (ip) add('ip')
  if (/\.(com|org|net|gov|edu|io|co|np|uk|app)(\.|$)/.test(subdomain)) add('disguise')
  if (url.protocol === 'http:') add('http')
  if (parts.length - size >= 3) add('depth')
  if (
    raw
      .replace(/^https?:\/\//i, '')
      .split(/[/?#]/)[0]
      .includes('@')
  )
    add('at')
  if (
    raw.length > 120 ||
    raw.split(/[^a-z0-9]/i).some((s) => s.length >= 20 && /\d/.test(s) && /[a-z]/i.test(s))
  )
    add('long')

  const targets = new Set()
  for (const value of url.searchParams.values()) {
    if (!/^(?:https?:)?\/\//i.test(value)) continue
    try {
      const other = new URL(value, url).hostname.replace(/\.$/, '')
      if (other && other !== host) targets.add(other)
    } catch {
      add('incomplete')
    }
  }
  if (targets.size) add('redirect')
  return {
    telemetry,
    targets: [...targets],
    scheme: url.protocol.slice(0, -1),
    port: url.port,
    host,
    domain,
    subdomain,
    path: url.pathname,
    query: [...url.searchParams].map(([k, v]) => k + '=' + v).join(' & '),
    href: url.href,
  }
}

function inspectMessage(text, type, add) {
  if (
    /\b(urgent(?:ly)?|immediately|act now|right now|limited time|final (?:notice|warning)|today only|suspend(?:ed)?|blocked|locked|expire[sd]?|within \d+ (?:hours?|hrs?|minutes?|mins?)|asap|verify now)\b|तुरुन्त/i.test(
      text,
    )
  )
    add('urgent')
  if (/\bdear (?:valued )?(?:customer|user|member|client|sir|madam|account holder)\b/i.test(text))
    add('greeting')
  const request = text.replace(
    /\b(?:never|don't|do not)\s+(?:share|send|provide|reply|give|enter)\b/gi,
    '',
  )
  if (
    /\b(?:send|reply|provide|confirm|verify|share|submit|enter|reset|update|give|validate|need)\b[^.!?\n]{0,65}\b(?:password|otp|pin|credentials|login details|security code|one[- ]time (?:password|code)|passcode|card number|cvv)\b/i.test(
      request,
    )
  )
    add('secrets')
  if (
    /\b(?:gift\s*cards?|pay\b|send (?:money|funds|cash)|transfer (?:money|funds)|payment (?:required|due|requested)|(?:delivery|processing|registration|advance) fee|wire transfer|make a payment)\b/i.test(
      request,
    )
  )
    add('payment')
  if (
    /\b(reply|respond|send|share|text|submit|provide)\b[^.!?\n]{0,80}\b(details|information|info|name|address|dob|date of birth|number|otp|pin|password|citizenship|id|passport|email|photo)\b/i.test(
      request,
    )
  )
    add('reply')
  const from = text.match(/^from:[ \t]*([^\r\n]{0,256}?)<?[\w.+-]{1,128}@([\w.-]+\.[a-z]{2,})>?\s*$/im)
  if (from) {
    const reply = text.match(/^reply-to:[^\r\n@]{1,320}@([\w.-]+\.[a-z]{2,})/im)?.[1]?.toLowerCase()
    if (reply && reply !== from[2].toLowerCase()) add('replyTo')
    const display = from[1].toLowerCase()
    const host = from[2].toLowerCase()
    const claimed = display.match(/[\w-]+(?:\.[\w-]+)+/)?.[0]
    if (imitates(display, host) || (claimed && !belongs(host, claimed))) add('sender')
    if (
      imitates(display, host) ||
      imitates(host, host) ||
      imitates(
        text.match(/(?:regards,?|sincerely,?|your|from)\s+(\w+)\s+(?:team|support|security)/i)?.[1] ||
          '',
        host,
      )
    )
      add('brand')
  }
  if (type === 'sms') {
    if (/wallet|esewa|khalti|kyc|वालेट/i.test(text)) add('wallet')
    if (/deliver|parcel|courier|shipment|package|डेलिभरी/i.test(text)) add('delivery')
    if (/bank|debit card|बैंक/i.test(text)) add('bank')
    if (/job|hiring|vacanc|work from home|part.time|earn (?:rs|npr)|रोजगार/i.test(text)) add('job')
    if (/scholarship|student grant|छात्रवृत्ति/i.test(text)) add('scholarship')
  }
  const hosts = new Set()
  const links =
    text.match(
      /https?:\/\/[^\s<>"']+|(?<![@\w.-])(?:[\p{L}\d-]+\.)+[\p{L}]{2,}(?:[/?#][^\s<>"']*)?/giu,
    ) || []
  if (links.length > 50) add('incomplete')
  for (const link of links.slice(0, 50)) {
    try {
      const { host, targets } = inspectUrl(link.replace(/[.,;:!)\]]+$/, ''), add)
      hosts.add(host)
      targets.forEach((target) => hosts.add(target))
      if (
        imitates(
          text.match(
            /\b(?:paypal|google|microsoft|apple|amazon|netflix|esewa|khalti|facebook|dhl)\s+(?:support|security|team|alert|account)/i,
          )?.[0] || '',
          host,
        )
      )
        add('brand')
    } catch {
      add('incomplete')
    }
  }
  return [...hosts]
}

export function analyze(type, value) {
  if (typeof value !== 'string' || value.length > (type === 'url' ? 4096 : 30000))
    throw new Error('Input too long. Shorten it and try again.')
  const cleaned = value.trim().replace(/[\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/gu, '')
  const raw = cleaned.replace(/\bhxxp(s?):\/\//gi, 'http$1://').replaceAll('[.]', '.')
  if (!raw) throw new Error(type === 'url' ? 'Paste a URL to analyze.' : 'Paste a message to analyze.')
  const ids = new Set()
  const add = (id) => ids.add(id)
  if (cleaned !== value.trim()) add('hidden')
  let parsed, hosts
  if (type === 'url') parsed = inspectUrl(raw, add)
  else {
    if (!/[\p{L}\p{N}]/u.test(raw)) throw new Error('Enter readable message text or headers.')
    hosts = inspectMessage(raw, type, add)
  }
  return { ...summarize(type, [...ids]), parsed, hosts, normalized: raw !== value.trim() }
}

export function formatReport(result) {
  const { type, score, level, findings } = result
  return [
    'PhishingShield • ' + labels[type] + ' analysis',
    level + ' risk • ' + score + '/100 (local rules)',
    ...findings.map((f) => '- ' + f.severity + ' • ' + f.title + ' (+' + f.weight + ') — ' + f.detail),
    ...(!findings.length ? ['No indicators found. Other risks may exist.'] : []),
    'Safer next step',
    advice,
    disclaimer,
  ].join('\n')
}
