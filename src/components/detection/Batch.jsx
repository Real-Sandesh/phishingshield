import { tr } from '../../i18n'
import { useState } from 'react'
import { analyze } from './analysisEngine'
import Findings from './Findings'
import { urlSamples } from './modes'
export default function Batch() {
  const [input, setInput] = useState('')
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const [sort, setSort] = useState(false)
  function run(e) {
    e.preventDefault()
    const urls = input
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean)
    if (urls.length < 1 || urls.length > 25 || input.length > 102400)
      return setError('Paste between 1 and 25 URLs, one per line.')
    setRows(
      urls.map((url, i) => {
        try {
          return { ...analyze('url', url), line: i + 1 }
        } catch {
          return { line: i + 1, error: true, score: -1 }
        }
      }),
    )
    setError('')
  }
  const ordered = sort ? [...rows].sort((a, b) => b.score - a.score) : rows
  return (
    <section className="pg">
      {!rows.length ? (
        <form onSubmit={run}>
          <div className="row">
            <label htmlFor="urls">{tr('One URL per line')}</label>
            <span>{input.split(/\r?\n/).filter((line) => line.trim()).length} / 25</span>
          </div>
          <textarea
            id="urls"
            rows={8}
            dir="ltr"
            spellCheck={false}
            autoComplete="off"
            placeholder={[urlSamples['Nepal Rastra Bank'], urlSamples['Google Help']].join('\n')}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) run(e)
            }}
          />
          {error && (
            <p role="alert" className="pg-danger">
              {tr(error)}
            </p>
          )}
          <div className="actions">
            <button
              type="button"
              onClick={() => setInput(Object.values(urlSamples).join('\n'))}
            >
              {tr('Load examples')}
            </button>
            <button className="primary">{tr('Scan links')}</button>
          </div>
        </form>
      ) : (
        <>
          <div className="spread filters">
            <button className="text-link" onClick={() => setRows([])}>
              {tr('Edit URLs')}
            </button>
            <button className="text-link" onClick={() => setSort(!sort)}>
              {tr(sort ? 'Restore input order' : 'Highest risk first')}
            </button>
            <button
              className="text-link"
              onClick={() => {
                setRows([])
                setInput('')
              }}
            >
              {tr('Clear all')}
            </button>
          </div>
          <div>
            {ordered.map((row) =>
              row.error ? (
                <p className="pg-danger p-5" key={row.line}>
                  {tr('Line')} {row.line} {tr('· Invalid or oversized URL')}
                </p>
              ) : (
                <details key={row.line}>
                  <summary>
                    <span className={'pg-' + row.level.toLowerCase()}>
                      {tr(row.level)} · {row.score}/100{tr(' — ')}
                    </span>
                    {tr('Line')} {row.line} · <bdi>{row.parsed.host}</bdi>
                  </summary>
                  <div>
                    <Findings findings={row.findings} />
                  </div>
                </details>
              ),
            )}
          </div>
        </>
      )}
    </section>
  )
}
