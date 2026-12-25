import { useState } from 'react'
import { analyze } from './analysisEngine'
import Findings from './Findings'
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
      <h1>Batch URL check</h1>
      <p className="lede">Compare up to 25 links locally. Batch reports are never saved.</p>
      {!rows.length ? (
        <form onSubmit={run}>
          <label htmlFor="urls">One URL per line</label>
          <textarea
            id="urls"
            rows={8}
            dir="ltr"
            spellCheck={false}
            autoComplete="off"
            placeholder={'https://example.org\nhttps://bank.verify.example/login'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) run(e)
            }}
          />
          {error && (
            <p role="alert" className="pg-danger">
              {error}
            </p>
          )}
          <div className="actions">
            <button
              type="button"
              onClick={() =>
                setInput(
                  'https://example.org\nhttp://paypal.com.verify.example/login\nhttps://bit.ly/demo-only',
                )
              }
            >
              Load examples
            </button>
            <button className="primary">Scan links</button>
          </div>
        </form>
      ) : (
        <>
          <div className="spread filters">
            <button className="text-link" onClick={() => setRows([])}>
              Edit URLs
            </button>
            <button className="text-link" onClick={() => setSort(!sort)}>
              {sort ? 'Restore input order' : 'Highest risk first'}
            </button>
            <button
              className="text-link"
              onClick={() => {
                setRows([])
                setInput('')
              }}
            >
              Clear all
            </button>
          </div>
          <div>
            {ordered.map((row) =>
              row.error ? (
                <p className="pg-danger p-5" key={row.line}>
                  Line {row.line} · Invalid or oversized URL
                </p>
              ) : (
                <details key={row.line}>
                  <summary>
                    <span className={'pg-' + row.level.toLowerCase()}>
                      {row.level} · {row.score}/100{' — '}
                    </span>
                    Line {row.line} · <bdi>{row.parsed.host}</bdi>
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
      <p className="muted">These checks can miss threats. Verify the source independently.</p>
    </section>
  )
}
