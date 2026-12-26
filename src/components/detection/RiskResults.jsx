import { tr } from '../../i18n'
import { Link } from 'react-router-dom'
import { relatedLesson, findItem } from '../../academy/progress'
import DomainCheck from './DomainCheck'
import { useState } from 'react'
import {
  AlertTriangle,
  Download,
  ScanLine,
  Route,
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
import { advice, labels } from './riskSummary'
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
export default function RiskResults({ result, reset }) {
  const { type, level, score, network, parsed, hosts } = result
  const [copy, setCopy] = useState('')
  const lesson = findItem('lessons', relatedLesson(result))
  const checks = network?.checks || localChecks(result)
  const highlights = checks.filter((c) => c.scoreImpact > 0).slice(0, 3)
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
          {tr(result.notice)} {tr('Local score only.')}
        </p>
      )}
      <div className={'verdict ' + level}>
        <div className="riskOverview" role="status">
          <div className="scoreDial">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="45" stroke="var(--line)" />
              <circle cx="50" cy="50" r="45" stroke="currentColor" pathLength="100"
                transform="rotate(-90 50 50)" strokeLinecap="round"
                strokeDasharray={score + ' 100'} visibility={score ? 'visible' : 'hidden'} />
            </svg>
            <span>{tr('Risk score')}</span>
            <strong>{score}<small>/100</small></strong>
          </div>
          <h2 className="badge">
            <Status size={23} aria-hidden="true" />
            {tr(verdicts[level])}
          </h2>
          <p>
            {tr(
              level === 'High'
                ? 'The scan found strong signs of phishing.'
                : level === 'Medium'
                  ? 'The scan found details that need verification.'
                  : 'Few or no warning signs were found. This does not guarantee safety.',
            )}
          </p>
          <p className="identity">
            {parsed ? <bdi>{parsed.host}</bdi> : tr(labels[type]) + ' ' + tr('report')} ·{' '}
            {tr(network ? 'Live checks · ' + network.confidence + ' confidence' : 'Local scan')}{' '}
          </p>
        </div>
        <p className="riskAdvice">
          <strong>{tr('What to do next')}</strong>
          {tr(
            level === 'Low'
              ? 'Verify the sender independently before entering sensitive information.'
              : advice,
          )}
        </p>
        <div className="report-actions">
          {reset && (
            <button className="primary" onClick={reset}>
              <ScanLine size={17} aria-hidden="true" />
              {tr('Scan another')}
            </button>
          )}
          <button className="secondary" aria-live="polite" onClick={copyReport}>
            <Copy size={16} />
            {tr(copy === 'Copied' ? 'Copied' : 'Copy report')}
          </button>
          <button
            className="secondary"
            onClick={exportReport}
            title={tr('Export redacted JSON')}
          >
            <Download size={17} aria-hidden="true" />
            {tr('Download JSON')}
          </button>
        </div>
      </div>
      {copy && copy !== 'Copied' && (
        <label>
          {tr(copy)}
          <textarea readOnly value={text} onFocus={(e) => e.target.select()} />
        </label>
      )}
      <div className="findings">
        <section>
          <h2>{tr('Findings')}</h2>
          {highlights.length > 0 && (
            <ul className="riskHighlights">
              {highlights.map((c, i) => (
                <li key={i}>{tr(c.signal)}</li>
              ))}
            </ul>
          )}
          {!checks.length && (
            <p>{tr('No warning patterns matched. A low score can still miss threats.')}</p>
          )}
          {Object.entries(groups).map(([name, Icon]) => {
            const items = checks.filter((c) => c.category === name)
            if (!items.length) return null
            return (
              <details key={name}>
                <summary>
                  <Icon size={18} />
                  {tr(name)}
                  <small>{items.length}</small>
                  <ChevronDown size={17} />
                </summary>
                {items.map((c, i) => (
                  <div className="signal" key={i}>
                    <strong>{tr(c.signal)}</strong>
                    <span className={c.status}>
                      {tr(c.scoreImpact ? '+' + c.scoreImpact : c.status)}
                    </span>
                    <p>{tr(c.explanation)}</p>
                  </div>
                ))}
              </details>
            )
          })}
          <details>
            <summary>
              <Info size={18} />
              {tr('How to read this score')}
              <ChevronDown size={17} />
            </summary>
            <p>
              {tr(
                'Distinct findings contribute points up to 100. Scores from 30 are suspicious and 60 or more indicate high risk. A confirmed feed match sets a minimum of 85. Confidence describes evidence coverage, not certainty.',
              )}
            </p>
          </details>
        </section>
        <aside>
          {parsed && (
            <>
              <details>
                <summary>
                  <Route size={17} aria-hidden="true" />
                  {tr('Link and redirects')}
                  <ChevronDown size={16} />
                </summary>
                <ol className="trail">
                  {(network?.redirectChain?.length ? network.redirectChain : [{ url: parsed.href }]).map(
                    (hop, i) => (
                      <li key={i}>
                        {hop.status && <small>{tr(hop.status)}</small>}
                        <bdi>{display(hop.url)}</bdi>
                      </li>
                    ),
                  )}
                </ol>
                <p>
                  {tr(
                    network
                      ? network.finalUrl
                        ? network.telemetry.originChanged
                          ? 'The destination origin changed.'
                          : 'The final origin matches the input.'
                        : 'The destination could not be verified.'
                      : 'Local checks do not follow links.',
                  )}
                </p>
                {parsed.targets.length > 0 && (
                  <p>
                    {tr('Other hosts in the query:')} {tr(parsed.targets.join(', '))}
                  </p>
                )}
              </details>
            </>
          )}
          {hosts?.length > 0 && (
            <p>
              {tr('Linked hosts:')} {tr(hosts.join(', '))}
            </p>
          )}
          {parsed && <DomainCheck parsed={parsed} network={network} />}

          {facts && (
            <details>
              <summary>
                <Network size={17} />
                {tr('Technical details')}
                <ChevronDown size={16} />
              </summary>
              <dl>
                {Object.entries(facts)
                  .filter(([, v]) => v != null && v !== '')
                  .map(([k, v]) => (
                    <div key={k}>
                      <dt>{tr(k)}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
              </dl>
              <p>{tr('HTTPS encrypts the connection. It does not establish the site’s legitimacy.')}</p>
            </details>
          )}
          <Link to={'/academy/lessons/' + lesson.id}>
            {tr('Academy ·')} {tr(lesson.title)} <ArrowRight size={15} />
          </Link>
          <Link to="/notes">
            {tr('Read the guide')} <ArrowRight size={15} />
          </Link>
        </aside>
      </div>
    </article>
  )
}
