import DomainCheck from './DomainCheck'
import { Download } from 'lucide-react'
import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ChevronDown,
  Globe2,
  ShieldAlert,
  Server,
  FileSearch,
  Network,
  Link2,
  Info,
  ArrowRight,
} from 'lucide-react'
import { advice, labels } from './analysisEngine'
const verdicts = { High: 'High risk', Medium: 'Suspicious', Low: 'Low risk' }
const groups = {
  'Threat Intel': ShieldAlert,
  'URL Heuristics': Link2,
  'Hosting/PaaS': Server,
  'Domain/TLS': Globe2,
  'Page Content': FileSearch,
  Message: Info,
}
function localChecks(result) {
  return result.findings.map((f) => ({
    category: ['hosting', 'hostLogin'].includes(f.id)
      ? 'Hosting/PaaS'
      : result.type === 'url'
        ? 'URL Heuristics'
        : 'Message',
    signal: f.title,
    status: f.weight >= 35 ? 'fail' : 'warn',
    scoreImpact: f.weight,
    explanation: f.detail,
  }))
}
function display(url) {
  if (!url) return 'Unknown'
  try {
    const u = new URL(url)
    return u.origin + (u.pathname !== '/' ? '/…' : '') + (u.search ? '?…' : '')
  } catch {
    return 'Unavailable'
  }
}
export default function RiskResults({ result }) {
  const { type, level, score, network, parsed, hosts } = result
  const [copy, setCopy] = useState('')
  const checks = network?.checks || localChecks(result)
  const t = network?.telemetry || parsed?.telemetry
  const text = [
    'PhishingShield · ' + labels[type] + ' report',
    verdicts[level] + ' (' + score + '/100)',
    network ? 'Live inspection' : 'Local inspection',
    ...checks.map(
      (c) =>
        c.category +
        ' / ' +
        c.signal +
        ' (+' +
        c.scoreImpact +
        ') — ' +
        c.explanation.replace(/ Seen on .+\.$/, ''),
    ),
    advice,
    'This score cannot guarantee safety.',
  ].join('\n')
  function exportReport() {
    const findings = checks.map((c) => ({
      ...c,
      explanation: c.explanation.replace(/ Seen on .+\.$/, ''),
    }))
    const data = {
      tool: 'PhishingShield',
      time: new Date(result.time).toISOString(),
      type,
      level,
      score,
      scope: network ? 'live' : 'local',
      findings,
      limitation: 'These checks cannot guarantee safety.',
    }
    const download = document.createElement('a')
    download.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    )
    download.download = 'phishingshield-' + type + '-' + result.time + '.json'
    download.click()
    setTimeout(() => URL.revokeObjectURL(download.href), 1000)
  }
  async function copyReport() {
    try {
      await navigator.clipboard.writeText(text)
      setCopy('Copied')
    } catch {
      setCopy('Select and copy the report below.')
    }
  }
  const Status = level === 'Low' ? CheckCircle2 : AlertTriangle
  const facts = t && {
    'Original domain': parsed?.domain,
    'Destination domain': t.domain,
    'Hosting platform': t.platform || 'No listed platform',
    'Domain age': t.domainAgeDays != null ? t.domainAgeDays + ' days' : 'Unavailable',
    'Certificate issuer': t.tlsIssuer,
    'Certificate age': t.tlsAgeDays != null ? t.tlsAgeDays + ' days' : null,
    'Certificate expires': t.tlsExpires?.slice(0, 10),
    'IPv4 / IPv6 records': t.aCount != null ? t.aCount + ' / ' + t.aaaaCount : null,
    'URL / host length': t.urlLength + ' / ' + t.hostnameLength,
    'Path / query depth': t.pathDepth + ' / ' + t.queryDepth,
    'Dots / hyphens / slashes': [t.dotCount, t.hyphenCount, t.slashCount].join(' / '),
    'Host / path entropy': t.hostnameEntropy + ' / ' + t.pathEntropy,
    'Matched terms': t.tokens?.join(', '),
    'Possible brand': t.brand,
  }
  return (
    <article className="report">
      {result.notice && (
        <p role="alert" className="error">
          {result.notice} Local score only.
        </p>
      )}
      <div className={'verdict ' + level}>
        <div className="dial" role="img" aria-label={score + ' out of 100'}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="44" />
            <circle
              className="value"
              cx="50"
              cy="50"
              r="44"
              pathLength="100"
              strokeDasharray={score + ' 100'}
            />
          </svg>
          <strong>{score}</strong>
          <small>/ 100</small>
        </div>
        <div role="status">
          <span className="badge">
            <Status size={15} />
            {verdicts[level]}
          </span>
          <h2>
            {parsed
              ? parsed.host.split('.').map((part, i) => (
                  <span key={i}>
                    {i > 0 && (
                      <>
                        .<wbr />
                      </>
                    )}
                    {part}
                  </span>
                ))
              : labels[type] + ' report'}
          </h2>
          <p>
            {network ? 'Live checks · ' + network.confidence + ' confidence' : 'Local rules'} ·{' '}
            {checks.filter((c) => c.scoreImpact > 0).length} weighted signals
          </p>
        </div>
        <div className="report-actions">
          <button className="secondary" onClick={copyReport}>
            <Copy size={16} />
            {copy === 'Copied' ? 'Copied' : 'Copy report'}
          </button>
          <button
            className="secondary"
            onClick={exportReport}
            title="Export redacted JSON"
            aria-label="Export redacted JSON"
          >
            <Download size={17} />
          </button>
        </div>
      </div>
      {copy && copy !== 'Copied' && (
        <label>
          {copy}
          <textarea readOnly value={text} onFocus={(e) => e.target.select()} />
        </label>
      )}
      <div className="findings">
        <section>
          <h2>Inspection details</h2>
          {!checks.length && <p>No warning patterns matched. A low score can still miss threats.</p>}
          {Object.entries(groups).map(([name, Icon]) => {
            const items = checks.filter((c) => c.category === name)
            if (!items.length) return null
            return (
              <details key={name} open={items.some((i) => i.scoreImpact >= 30)}>
                <summary>
                  <Icon size={18} />
                  {name}
                  <small>{items.length}</small>
                  <ChevronDown size={17} />
                </summary>
                {items.map((c, i) => (
                  <div className="signal" key={i}>
                    <strong>{c.signal}</strong>
                    <span className={c.status}>{c.scoreImpact ? '+' + c.scoreImpact : c.status}</span>
                    <p>{c.explanation}</p>
                  </div>
                ))}
              </details>
            )
          })}
          <details>
            <summary>
              <Info size={18} />
              How to read this score
              <ChevronDown size={17} />
            </summary>
            <p>
              Distinct findings contribute points up to 100. Scores from 30 are suspicious and 60 or more
              indicate high risk. A confirmed feed match sets a minimum of 85. Confidence describes
              evidence coverage, not certainty.
            </p>
          </details>
        </section>
        <aside>
          {parsed && (
            <>
              <h2>Redirect trail</h2>
              <ol className="trail">
                {(network?.redirectChain?.length ? network.redirectChain : [{ url: parsed.href }]).map(
                  (hop, i) => (
                    <li key={i}>
                      {hop.status && <small>{hop.status}</small>}
                      <bdi>{display(hop.url)}</bdi>
                    </li>
                  ),
                )}
              </ol>
              <p>
                {network
                  ? network.finalUrl
                    ? network.telemetry.originChanged
                      ? 'The destination origin changed.'
                      : 'The final origin matches the input.'
                    : 'The destination could not be verified.'
                  : 'Local checks do not follow links.'}
              </p>
              {parsed.targets.length > 0 && <p>Other hosts in the query: {parsed.targets.join(', ')}</p>}
            </>
          )}
          {hosts?.length > 0 && <p>Linked hosts: {hosts.join(', ')}</p>}
          {parsed && <DomainCheck parsed={parsed} network={network} />}
          <h3>What to do next</h3>
          <p>{advice}</p>
          {facts && (
            <details>
              <summary>
                <Network size={17} />
                Technical details
                <ChevronDown size={16} />
              </summary>
              <dl>
                {Object.entries(facts)
                  .filter(([, v]) => v != null && v !== '')
                  .map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
              </dl>
              <p>HTTPS encrypts the connection. It does not establish the site’s legitimacy.</p>
            </details>
          )}
          <a href="/notes">
            Read the guide <ArrowRight size={15} />
          </a>
        </aside>
      </div>
    </article>
  )
}
