import { getLanguage, tr } from './i18n'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  Trophy,
  BookOpen,
  Target,
  Trash2,
  Ellipsis,
  ShieldCheck,
  GraduationCap,
  ScanLine,
  Download,
  LockKeyhole,
  Palette,
} from 'lucide-react'
import { catalog, findItem, names, summarize, total, progressKey } from './academy/progress'
import { readHistory, saveHistory } from './components/detection/history'
import { labels } from './components/detection/riskSummary'
import RiskResults from './components/detection/RiskResults'

const date = (time) =>
  new Date(time).toLocaleString(getLanguage(), { dateStyle: 'medium', timeStyle: 'short' })
function describe(r) {
  return r.type ? tr(labels[r.type]) + ' ' + tr('scan') : findItem(r.kind, r.id).title
}
function outcome(r) {
  return r.type
    ? tr(r.level + ' risk') + ' · ' + r.score + '/100'
    : r.max
      ? r.score + '/' + r.max
      : 'Completed'
}
function combined(rows, scans) {
  return [...rows, ...scans].sort((a, b) => b.time - a.time)
}
function ActivityRow({ item }) {
  const Icon = item.type
    ? ScanLine
    : item.kind === 'lessons'
      ? BookOpen
      : item.kind === 'quizzes'
        ? GraduationCap
        : Target
  const contents = (
    <>
      <Icon size={21} />
      <span>
        {tr(describe(item))}
        <small>
          {tr(item.type ? 'Local report' : names[item.kind])} · {date(item.time)}
        </small>
      </span>
      <span className={item.level ? 'risk ' + item.level : 'resultText'}>{tr(outcome(item))}</span>
    </>
  )
  const to = item.type ? '/history?report=' + item.time : '/academy/' + item.kind + '/' + item.id
  return (
    <div className="activityRow">
      <Link to={to}>{contents}</Link>
    </div>
  )
}
function RowActions({ item, remove, show }) {
  const [open, setOpen] = useState(false)
  const label = tr(describe(item))
  return (
    <div
      className="rowActions"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.currentTarget.querySelector('button').focus()
          setOpen(false)
        }
      }}
    >
      <button
        className="icon-button"
        aria-expanded={open}
        aria-label={tr('Actions for') + ' ' + label}
        onClick={() => setOpen(!open)}
      >
        <Ellipsis size={18} />
      </button>
      {open && (
        <div>
          {item.type ? (
            <button onClick={() => show(item)}>{tr('View report')}</button>
          ) : (
            <Link to={'/academy/' + item.kind + '/' + item.id}>{tr('Open activity')}</Link>
          )}
          <button
            className="error"
            aria-label={tr('Delete') + ' ' + label}
            onClick={() => {
              setOpen(false)
              remove([item])
            }}
          >
            {tr('Delete')}
          </button>
        </div>
      )}
    </div>
  )
}
function Records({ items, show, remove }) {
  return (
    <table className="records">
      <thead>
        <tr>
          <th>{tr('Activity')}</th>
          <th>{tr('Result')}</th>
          <th>{tr('Date')}</th>
          <th>
            <span className="sr-only">{tr('Actions')}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((item, i) => (
          <tr key={item.time + '-' + i}>
            <td>
              {item.type ? (
                <button className="history-item" onClick={() => show(item)}>
                  {tr(describe(item))}
                </button>
              ) : (
                <Link to={'/academy/' + item.kind + '/' + item.id}>{tr(describe(item))}</Link>
              )}
              <small>
                {tr(item.type ? item.findings[0]?.title || 'No indicators' : names[item.kind])}
              </small>
            </td>
            <td className={item.level || ''}>{tr(outcome(item))}</td>
            <td>{date(item.time)}</td>
            <td>
              <RowActions item={item} show={show} remove={remove} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
function SignInNotice() {
  return (
    <section className="panel">
      <LockKeyhole aria-hidden="true" />
      <p>{tr('Sign in to save scan history and Academy progress in this browser. Guest activity isn’t saved.')}</p>
      <Link className="inline" to="/login">{tr('Sign in')} <ArrowRight size={16} /></Link>
    </section>
  )
}
export function Dashboard({ owner, rows, user, labStats }) {
  const scans = readHistory(owner)
  const { target, done, counts, accuracy, percent } = summarize(rows)
  const recent = combined(rows, scans).slice(0, 5)
  const badges = [
    [BookOpen, 'First step', 'Complete a lesson', counts.lessons > 0],
    [Award, 'Full marks', 'Ace a quiz', counts.quizzes > 0],
    [ShieldCheck, 'Scam spotter', 'Solve every scenario', counts.scenarios === catalog.scenarios.length],
    [Trophy, 'Graduate', 'Complete all activities', done === total],
  ]
  return (
    <>
      <h1>{tr('Dashboard')}</h1>
      {user && (
        <p>
          {tr('Signed in as')} {user.name}
        </p>
      )}
      {owner ? <p>{tr('Based on up to six saved scans and your Academy activity.')}</p> : <SignInNotice />}
      <div className="stats">
        {[
          ['Saved scans', scans.length],
          ['High risk', scans.filter((s) => s.level === 'High').length],
          ['Lessons', counts.lessons + ' / ' + catalog.lessons.length],
          ['Quiz accuracy', accuracy === null ? '—' : accuracy + '%'],
        ].map(([label, value]) => (
          <div key={label} className="panel">
            <p>{tr(label)}</p>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="split">
        <section className="panel">
          <div className="row">
            <h2>{tr('Academy progress')}</h2>
            <strong>{percent}%</strong>
          </div>
          <progress max={total} value={done} aria-label={tr('Academy progress')} />
          <p>
            {done} {tr('of')} {total} {tr('complete. Quizzes and scenarios count at full marks.')}
          </p>
          {Object.entries(counts).map(([kind, n]) => (
            <Link className="row category" to={'/academy/' + kind} key={kind}>
              {tr(kind)}
              <span>
                {n} / {tr(catalog[kind].length)} <ArrowRight size={16} />
              </span>
            </Link>
          ))}
        </section>
        <section className="panel spotlight">
          <GraduationCap size={32} />
          <p>{tr(target ? 'Recommended next' : 'Training complete')}</p>
          <h2>{tr(target?.title || 'All activities complete')}</h2>
          <Link
            className="primary"
            to={target ? '/academy/' + target.kind + '/' + target.id : '/practice'}
          >
            {tr(target ? 'Continue learning' : 'Visit practice lab')}
            <ArrowRight size={16} />
          </Link>
        </section>
      </div>
      <Link className="row labShortcut" to="/simulation">
        <span>{tr('Simulation lab')}</span>
        <span className="inline">
          {labStats.attempts
            ? labStats.correct + ' / ' + labStats.attempts + ' ' + tr('correct this session')
            : tr('Start a simulation')}
          <ArrowRight size={16} />
        </span>
      </Link>
      <details className="achievements">
        <summary>
          {tr('Achievements')}
          <span>
            {badges.filter((b) => b[3]).length} {tr('of')} {badges.length} {tr('earned')}
          </span>
        </summary>
        <div className="stats">
          {badges.map(([Icon, name, detail, earned]) => (
            <div key={name} className={'panel award ' + (earned ? 'earned' : '')}>
              <Icon />
              <strong>{tr(name)}</strong>
              <p>{tr(earned ? 'Earned' : detail)}</p>
            </div>
          ))}
        </div>
      </details>
      <div className="spread">
        <h2>{tr('Recent activity')}</h2>
        <Link to="/history">{tr('Manage history →')}</Link>
      </div>
      {recent.length ? (
        <div className="activityList">
          {recent.map((item, i) => (
            <ActivityRow key={i} item={item} />
          ))}
        </div>
      ) : (
        <p>
          {tr('No activity yet.')} <Link to="/scanner">{tr('Scan a link')}</Link> {tr('or')}{' '}
          <Link to="/academy">{tr('start a lesson')}</Link>.
        </p>
      )}
    </>
  )
}

export function History(props) {
  if (!props.owner) return <div className="reader"><h1>{tr('History')}</h1><SignInNotice /></div>
  return <SavedHistory {...props} />
}
function SavedHistory({ owner, rows, update }) {
  const [scans, setScans] = useState(() => readHistory(owner))
  const [params, setParams] = useSearchParams()
  const report = scans.find((item) => String(item.time) === params.get('report'))
  function show(item) {
    setParams(item ? { report: String(item.time) } : {})
    window.scrollTo(0, 0)
  }
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [risk, setRisk] = useState('')
  const [notice, setNotice] = useState('')
  const [sort, setSort] = useState('new')
  const [page, setPage] = useState(0)
  const all = combined(rows, scans)
  if (sort === 'old') all.reverse()
  if (sort === 'risk') all.sort((a, b) => (b.type ? b.score : -1) - (a.type ? a.score : -1))
  const matches = all.filter(
    (r) =>
      (!filter || filter === r.type || filter === r.kind || (filter === 'scans' && r.type)) &&
      (!risk || r.level === risk) &&
      [describe(r), outcome(r), date(r.time), names[r.kind], ...(r.findings?.map((f) => f.title) ?? [])]
        .flatMap((value) => [value, tr(value)])
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  const pages = Math.max(1, Math.ceil(matches.length / 10))
  const current = Math.min(page, pages - 1)
  function remove(items) {
    const scanning = items.some((r) => r.type)
    const learning = items.some((r) => r.kind)
    if (
      !window.confirm(
        tr('Delete') +
          ' ' +
          (items.length === 1 ? tr(describe(items[0])) : items.length + ' ' + tr('records')) +
          '? ' +
          (learning ? tr('Learning progress will be recalculated. ') : '') +
          tr('This cannot be undone.'),
      )
    )
      return
    if (scanning) {
      const next = scans.filter((r) => !items.includes(r))
      if (!saveHistory(owner, next)) {
        setNotice('Unable to clear scan history.')
        return
      }
      setScans(next)
    }
    if (learning) update(rows.filter((r) => !items.includes(r)))
    setNotice('Removed ' + items.length + (items.length === 1 ? ' record.' : ' records.'))
  }
  if (report)
    return (
      <>
        <button onClick={() => show(null)}>{tr('← Back to history')}</button>
        <RiskResults result={report} />
      </>
    )
  return (
    <>
      <h1>{tr('History')}</h1>
      <p>
        {tr(
          'Academy activity and the last six local scans. Original inputs, live checks, private scans and batches are excluded.',
        )}
      </p>
      <div className="toolbar" onChange={() => setPage(0)}>
        <input
          type="search"
          aria-label={tr('Search history')}
          placeholder={tr('Search activity or findings')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label={tr('Activity type')}
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value)
            setRisk('')
          }}
        >
          <option value="">{tr('All activity')}</option>
          <option value="scans">{tr('All scans')}</option>
          {Object.entries({ ...labels, ...names }).map(([id, label]) => (
            <option value={id} key={id}>
              {tr(label)}
            </option>
          ))}
        </select>
        {!Object.hasOwn(names, filter) && (
          <select aria-label={tr('Risk')} value={risk} onChange={(e) => setRisk(e.target.value)}>
            <option value="">{tr('All risks')}</option>
            {['High', 'Medium', 'Low'].map((level) => (
              <option key={level} value={level}>
                {tr(level)}
              </option>
            ))}
          </select>
        )}
        <select aria-label={tr('Sort history')} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="new">{tr('Newest first')}</option>
          <option value="old">{tr('Oldest first')}</option>
          <option value="risk">{tr('Highest risk')}</option>
        </select>
      </div>
      <div className="spread">
        <p role="status">
          {tr(notice)} {matches.length} {tr('of')} {all.length} {tr('records')}
        </p>
        {!!all.length && (
          <button className="quiet" disabled={!matches.length} onClick={() => remove(matches)}>
            <Trash2 size={16} />
            {tr(matches.length === all.length ? 'Clear all history' : 'Delete matching records')}
          </button>
        )}
      </div>
      {matches.length ? (
        <>
          <Records items={matches.slice(current * 10, current * 10 + 10)} show={show} remove={remove} />
          {pages > 1 && (
            <nav aria-label={tr('History pages')} className="spread">
              <button disabled={!current} onClick={() => setPage(current - 1)}>
                {tr('Previous')}
              </button>
              <span>
                {tr('Page')} {tr(current + 1)} {tr('of')} {pages}
              </span>
              <button disabled={current === pages - 1} onClick={() => setPage(current + 1)}>
                {tr('Next')}
              </button>
            </nav>
          )}
        </>
      ) : (
        <p className="empty">
          {tr(all.length ? 'No matching activity. Try another filter.' : 'No saved activity yet.')}
        </p>
      )}
    </>
  )
}
function redactedScans(owner) {
  return readHistory(owner).map(({ time, type, findings, level, score }) => ({
    time,
    type,
    level,
    score,
    ids: findings.map((f) => f.id),
  }))
}
export function Preferences({
  owner,
  languageControl,
  appearance,
  selectTheme,
  isPrivate,
  changePrivacy,
  update,
  rows,
}) {
  const [notice, setNotice] = useState('')
  function clear(scope) {
    const all = scope === 'all'
    if (
      !window.confirm(
        tr(
          all
            ? 'Remove all saved scans, Academy activity and preferences?'
            : 'Remove all lessons, attempts and achievements?',
        ) +
          ' ' +
          tr('This cannot be undone.'),
      )
    )
      return
    try {
      localStorage.removeItem(progressKey(owner))
      update([])
      if (all) {
        if (!saveHistory(owner, [])) throw Error()
        localStorage.removeItem('phishingshield.language')
        localStorage.removeItem('phishingshield.theme')
        localStorage.removeItem('phishingshield.theme.v2')
        localStorage.removeItem('phishingshield.private')
        window.location.reload()
        return
      }
      setNotice('Academy progress reset.')
    } catch {
      setNotice('Could not finish clearing browser storage.')
    }
  }
  function exportData() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify({ scans: redactedScans(owner), academy: rows }, null, 2)], {
        type: 'application/json',
      }),
    )
    link.download = 'phishingshield-activity.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  return (
    <div className="reader">
      <h1>{tr('Settings')}</h1>
      {languageControl}
      <p>{tr('Preferences apply to this browser.')}</p>
      <div className="options panel">
        <div>
          <Palette />
          <section>
            <h2>{tr('Appearance')}</h2>
            <p>{tr('Follow your device or choose a theme.')}</p>
          </section>
          <select
            aria-label={tr('Theme')}
            value={appearance}
            onChange={(e) => selectTheme(e.target.value)}
          >
            <option value="light">{tr('Light')}</option>
            <option value="dark">{tr('Dark')}</option>
            <option value="system">{tr('System')}</option>
          </select>
        </div>
        <div>
          <LockKeyhole />
          <section>
            <h2>{tr('Private scans')}</h2>
            <p>{tr(owner ? 'Disable live checks and new scan records. Academy progress still saves.' : 'Disable live checks.')}</p>
          </section>
          <button className="secondary" onClick={changePrivacy}>
            {tr('Turn')} {tr(isPrivate ? 'off' : 'on')}
          </button>
        </div>
      </div>
      <h2 className="groupTitle">{tr('Data management')}</h2>
      {!owner ? <SignInNotice /> : (
      <div className="options panel">
        <div>
          <Download />
          <section>
            <h2>{tr('Export activity')}</h2>
            <p>{tr('Download redacted scan data and Academy results as JSON.')}</p>
          </section>
          <button className="secondary" onClick={exportData}>
            {tr('Export JSON')}
          </button>
        </div>
        <div>
          <GraduationCap />
          <section>
            <h2>{tr('Reset Academy')}</h2>
            <p>{tr('Clear training history and badges. Keep saved scans.')}</p>
          </section>
          <button className="secondary error" onClick={() => clear('academy')}>
            {tr('Reset progress')}
          </button>
        </div>
        <div>
          <Trash2 />
          <section>
            <h2>{tr('Clear all app data')}</h2>
            <p>{tr('Remove history, progress and preferences from this browser.')}</p>
          </section>
          <button className="secondary error" onClick={() => clear('all')}>
            {tr('Clear all data')}
          </button>
        </div>
      </div>
      )}
      <p role="status">{tr(notice)}</p>
    </div>
  )
}
