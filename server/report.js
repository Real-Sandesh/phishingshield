import { analyze } from '../src/components/detection/analysisEngine.js'
import { normalize, trace } from './network.js'
import { filteredDns } from './filteredDns.js'
import { intel } from './intel.js'
import { domainInfo } from './domain.js'
import { inspectPage } from './page.js'

export function scoreChecks(checks) {
  const sum = checks.reduce((total, item) => total + item.scoreImpact, 0)
  const hit = checks.some((c) => c.category === 'Threat Intel' && c.status === 'fail')
  const score = Math.min(100, Math.max(hit ? 85 : 0, sum))
  return { score, verdict: score >= 60 ? 'High' : score >= 30 ? 'Medium' : 'Low' }
}
export async function inspect(raw, services = {}) {
  const start = normalize(raw)
  const signal = AbortSignal.timeout(14000)
  const checks = []
  const record = (
    category,
    signal,
    scoreImpact,
    explanation,
    status = scoreImpact >= 30 ? 'fail' : scoreImpact ? 'warn' : 'info',
  ) => checks.push({ category, signal, scoreImpact, explanation, status })
  const traceResult = await (services.trace || trace)(start.href, signal)
  const { chain, last, stop, tlsError, mismatch } = traceResult
  const end = last ? new URL(last.url) : start
  const lookup =
    services.intel ||
    (async (url, stop) => {
      const [feeds, dns] = await Promise.all([intel(url, stop), filteredDns(url, stop)])
      return [dns, ...feeds]
    })
  const [domain, ...feeds] = await Promise.all([
    (services.domain || domainInfo)(end.hostname, signal).catch(() => ({})),
    ...[...new Set([start.href, end.href])].map((url) => lookup(url, signal)),
  ])
  feeds.forEach((feed, i) =>
    checks.push(
      ...feed.map((c) => ({
        ...c,
        signal: feeds.length > 1 ? c.signal + (i ? ' · destination' : ' · original') : c.signal,
      })),
    ),
  )
  const seen = new Set()
  const inputs = [...new Set([start.href, ...chain.map((step) => step.url)])]
  let telemetry = {}
  for (const item of inputs) {
    const { parsed, findings } = analyze('url', item)
    telemetry = parsed.telemetry
    for (const finding of findings) {
      if (seen.has(finding.id)) continue
      seen.add(finding.id)
      record(
        ['hosting', 'hostLogin'].includes(finding.id) ? 'Hosting/PaaS' : 'URL Heuristics',
        finding.title,
        finding.weight,
        finding.detail + (inputs.length > 1 ? ' Seen on ' + parsed.host + '.' : ''),
      )
    }
  }
  if (!seen.has('hosting'))
    record('Hosting/PaaS', 'Shared platforms', 0, 'No known shared hosting suffix detected.', 'pass')
  if (!checks.some((c) => c.category === 'URL Heuristics'))
    record('URL Heuristics', 'Link structure', 0, 'No matching URL warnings.', 'pass')
  const originChanged = last ? start.origin !== end.origin : null
  if (originChanged)
    record(
      'URL Heuristics',
      'Origin changed',
      8,
      'The final origin differs from the original. Check the destination before entering data.',
    )
  if (stop)
    record(
      'Domain/TLS',
      'Incomplete navigation',
      tlsError ? 35 : stop.startsWith('Blocked') ? 30 : 0,
      stop,
      'warn',
    )
  const cert = last?.certificate
  if (cert)
    record(
      'Domain/TLS',
      'TLS certificate',
      cert.tlsValid ? 0 : 35,
      cert.tlsValid
        ? 'The certificate passed validation. HTTPS protects the connection, not the legitimacy of the site.'
        : 'Certificate validation failed.',
      cert.tlsValid ? 'pass' : 'fail',
    )
  if (mismatch)
    record(
      'Domain/TLS',
      'Hostname mismatch',
      0,
      'The certificate did not cover the requested hostname.',
      'fail',
    )
  const days = domain.domainAgeDays
  record(
    'Domain/TLS',
    'Domain registration',
    days == null ? 0 : days < 30 ? 35 : days < 90 ? 18 : 0,
    days == null
      ? 'Registration date unavailable.'
      : 'Registered ' + days + ' days ago. A recent registration warrants extra care.',
  )
  for (const name of ['mx', 'spf', 'dmarc']) {
    const found = domain[name]
    record(
      'Domain/TLS',
      name.toUpperCase(),
      0,
      found == null
        ? 'Lookup unavailable.'
        : found
          ? 'Record present.'
          : 'No record detected. Sites that do not send mail may omit it.',
      found ? 'pass' : found === false ? 'warn' : 'info',
    )
  }
  const addresses = last?.addresses || []
  record(
    'Domain/TLS',
    'Public address records',
    0,
    addresses.length
      ? 'All resolved addresses passed the network checks.'
      : 'No completed address check for a landing page.',
    addresses.length ? 'pass' : 'info',
  )
  const inspected = Boolean(last?.body)
  if (inspected) {
    const page = inspectPage(last.body, last.url)
    checks.push(...page)
    if (!page.length)
      record(
        'Page Content',
        'Static HTML',
        0,
        'No matching patterns in the returned HTML. Scripts were not executed.',
        'pass',
      )
  } else record('Page Content', 'Static HTML', 0, 'No inspectable HTML was returned.')
  const { score, verdict } = scoreChecks(checks)
  const confidence = checks.some((c) => c.category === 'Threat Intel' && c.status === 'fail')
    ? 'high'
    : inspected && days != null
      ? 'medium'
      : 'limited'
  return {
    normalizedUrl: start.href,
    finalUrl: last?.url || null,
    score,
    verdict,
    confidence,
    redirectChain: chain,
    checks,
    telemetry: {
      ...telemetry,
      domainAgeDays: null,
      tlsIssuer: null,
      ...domain,
      ...cert,
      ...(tlsError ? { tlsValid: false, tlsMismatch: mismatch } : {}),
      originChanged,
      aCount: addresses.filter((a) => !a.includes(':')).length,
      aaaaCount: addresses.filter((a) => a.includes(':')).length,
    },
    disclaimer: 'Heuristics can miss threats. Verify the destination independently.',
  }
}
