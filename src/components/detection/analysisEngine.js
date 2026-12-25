import { signals, brands, belongs } from './signals.js'
export const disclaimer =
  'AI can make mistakes. Treat this as guidance and verify using trusted sources.'
export const advice =
  'Avoid following the link. Open the official app or type a known website address. Contact support using independently verified details before sharing information or paying.'
export const labels = { url: 'URL', email: 'Email', sms: 'SMS' }

// Each signal contributes only once, even when a message repeats a link.
const rules = {
  hosting: [
    8,
    'Shared hosting',
    'Anyone can publish on this platform. Verify the individual site owner before trusting the address.',
  ],
  hostLogin: [
    53,
    'Sensitive wording on shared hosting',
    'The site name or path combines shared hosting with a brand or account-related wording. Verify the address independently before entering details.',
  ],
  lookalike: [
    40,
    'Possible lookalike name',
    'One character separates a hostname label from a familiar brand. Check its spelling carefully.',
  ],
  token: [
    8,
    'Account-related wording',
    'A term in the address suggests a sign-in or account action. Verify the domain before continuing.',
  ],
  slashes: [
    8,
    'Repeated path separators',
    'Double slashes inside the path can make a second address look like the destination.',
  ],
  entropy: [
    8,
    'Random-looking path segment',
    'A long segment contains unusually varied characters. This can obscure the page name or simply identify a resource.',
  ],
  redirect: [
    25,
    'Another destination in the URL',
    'A parameter points to a different host. It could redirect you there after a click. Verify both addresses independently.',
  ],
  hidden: [
    30,
    'Invisible formatting',
    'Hidden characters can change the way text looks or hide a link. Compare the normalized address with the intended site.',
  ],
  replyTo: [
    30,
    'Different reply address',
    'Replies go to a different domain from the From address. Some services do this legitimately. Check with the sender separately.',
  ],
  short: [
    30,
    'Shortened link',
    'A short link hides the final destination. Ask for the full address before deciding whether to visit.',
  ],
  suffix: [
    15,
    'Unusual domain ending',
    'This address uses an ending such as .zip, .tk, .xyz or .top. Check the full domain carefully, as the ending alone proves little.',
  ],
  idn: [
    30,
    'Internationalized domain',
    'Some non-English characters resemble familiar letters. Compare the encoded hostname with the official address.',
  ],
  ip: [
    30,
    'IP address as host',
    'A numeric address makes it harder to identify the organization behind the site.',
  ],
  disguise: [
    45,
    'Misleading subdomain',
    'The host starts with what looks like another website. The domain toward the right determines where the browser connects.',
  ],
  http: [
    15,
    'Unencrypted HTTP',
    'This address uses HTTP, so data sent over the connection could be exposed.',
  ],
  depth: [
    12,
    'Many subdomains',
    'Several layers of names can make the actual domain difficult to spot.',
  ],
  at: [
    45,
    'Address contains user information',
    'Text before @ in the address can look like a trusted site. The actual host comes after it.',
  ],
  long: [
    10,
    'Long or opaque address',
    'Very long addresses or mixed strings of letters and digits can obscure a destination. Tracking links can also look this way.',
  ],
  brand: [
    35,
    'Possible brand impersonation',
    'A familiar brand appears outside its usual domain. Check the organization’s official address independently.',
  ],
  urgent: [
    20,
    'Time pressure',
    'This message pressures you to act quickly. A short deadline or a threat can discourage verification.',
  ],
  greeting: [
    8,
    'Generic greeting',
    'A broad greeting can be reused in bulk messages. It provides little evidence that the sender knows you.',
  ],
  secrets: [
    45,
    'Credential request',
    'The message asks for login details or a security code. Sharing these could give someone access to your account.',
  ],
  payment: [
    35,
    'Payment request',
    'A request for money or gift cards deserves independent confirmation, especially when the payment is hard to reverse.',
  ],
  sender: [
    40,
    'Sender identity mismatch',
    'The displayed name or address suggests a different domain from the From address. Verify the sender using a separate channel.',
  ],
  reply: [
    35,
    'Personal details requested',
    'The sender asks you to share private information by message. Verify who is asking before you respond.',
  ],
  wallet: [
    12,
    'Digital wallet notice',
    'Wallet alerts can imitate account or KYC checks. Review notifications inside your wallet app.',
  ],
  delivery: [
    12,
    'Delivery message',
    'Unexpected parcel updates can lead to fake tracking pages or fees. Check your original order directly.',
  ],
  bank: [
    12,
    'Bank alert',
    'Banking alerts can be imitated. Check your account through your usual banking app.',
  ],
  job: [
    15,
    'Job offer',
    'Unexpected offers of easy work can lead to advance fees or identity requests. Verify the employer first.',
  ],
  scholarship: [
    15,
    'Scholarship offer',
    'A scholarship message can be used to collect fees or documents. Confirm it with the institution.',
  ],
  incomplete: [
    10,
    'Incomplete link check',
    'Some links could not be parsed or exceeded the first 50 links checked. Inspect those separately.',
  ],
}

function imitates(text, host) {
  return Object.entries(brands).some(
    ([name, domain]) => new RegExp('\\b' + name + '\\b', 'i').test(text) && !belongs(host, domain),
  )
}

function inspectUrl(raw, add) {
  const invalid = () => {
    throw new Error('Enter a complete website address, such as https://example.org.')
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
  // Estimate common multi-label suffixes. Always expose the complete host as well.
  const telemetry = signals(url, host, add)
  const size = ip
    ? parts.length
    : telemetry.platform
      ? 3
      : /\.(?:github\.io|pages\.dev|vercel\.app|netlify\.app|blogspot\.com|appspot\.com|workers\.dev|(?:co|ac|com|org|edu|gov|net|mil|gob|go)\.[a-z]{2})$/.test(
            host,
          )
        ? 3
        : 2
  const domain = parts.slice(-size).join('.')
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

export function summarize(type, ids) {
  if (
    typeof type !== 'string' ||
    !Object.hasOwn(labels, type) ||
    !Array.isArray(ids) ||
    ids.length > Object.keys(rules).length ||
    ids.some((id) => typeof id !== 'string' || !Object.hasOwn(rules, id))
  )
    throw new Error('Invalid report')
  const findings = [...new Set(ids)]
    .map((id) => {
      const [weight, title, detail] = rules[id]
      return {
        id,
        weight,
        title,
        detail,
        severity: weight >= 35 ? 'Danger' : weight >= 15 ? 'Warning' : 'Info',
      }
    })
    .sort((a, b) => b.weight - a.weight)
  const score = Math.min(
    100,
    findings.reduce((n, f) => n + f.weight, 0),
  )
  return { type, findings, score, level: score >= 60 ? 'High' : score >= 30 ? 'Medium' : 'Low' }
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
