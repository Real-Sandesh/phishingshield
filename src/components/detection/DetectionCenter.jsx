import { useRef, useState, useEffect } from 'react'
import { readHistory, saveHistory } from './history'
import { analyze } from './analysisEngine'
import AnalysisForm from './AnalysisForm'
import RiskResults from './RiskResults'
import RecentAnalyses from './RecentAnalyses'
import './detection.css'

export default function DetectionCenter({
  type = 'url',
  qr = false,
  historyView = false,
  isPrivate = false,
}) {
  const [history, setHistory] = useState(readHistory)
  const [result, setResult] = useState(null)
  const [storageError, setStorageError] = useState(false)
  const [busy, setBusy] = useState(false)
  const current = useRef(null)
  const report = useRef(null)
  useEffect(() => () => current.current?.abort(), [])
  useEffect(() => {
    if (isPrivate) current.current?.abort()
  }, [isPrivate])
  useEffect(() => {
    if (result) {
      report.current?.focus({ preventScroll: true })
      report.current?.scrollIntoView({ block: 'start' })
    }
  }, [result])
  function update(rows) {
    const saved = saveHistory(rows)
    setStorageError(!saved)
    setHistory(saved ? rows : readHistory())
  }
  async function inspect(value, live) {
    const local = { ...analyze(type, value), time: Date.now() }
    /** @type {typeof local & {network?:import('../../../server/types').Report,notice?:string}} */
    let next = local
    if (live && type === 'url' && !isPrivate) {
      const controller = new AbortController()
      current.current = controller
      setBusy(true)
      try {
        const response = await fetch('/api/check-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: local.parsed.href, consent: true }),
          redirect: 'error',
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(23000)]),
        })
        if (!response.ok)
          throw Error(
            response.status === 400
              ? 'Only public web addresses without credentials or custom ports can be checked online.'
              : response.status === 429
                ? 'Rate limit reached. Retry in a minute.'
                : 'Live checks unavailable.',
          )
        /** @type {import('../../../server/types').Report} */
        const data = await response.json()
        if (
          !Array.isArray(data.checks) ||
          !Number.isInteger(data.score) ||
          !['Low', 'Medium', 'High'].includes(data.verdict)
        )
          throw Error()
        const findings = data.checks
          .filter((c) => c.scoreImpact > 0)
          .map((c) => ({
            id: c.signal,
            title: c.signal,
            detail: c.explanation,
            weight: c.scoreImpact,
            severity: c.status,
          }))
        next = { ...local, score: data.score, level: data.verdict, findings, network: data }
      } catch (err) {
        if (controller.signal.aborted) return
        next = {
          ...local,
          notice:
            err.message.startsWith('Only public') || err.message.startsWith('Rate limit')
              ? err.message
              : 'Live checks unavailable. Showing local results.',
        }
      } finally {
        setBusy(false)
        current.current = null
      }
    }
    if (!isPrivate && !live) {
      const { time, findings, score, level } = local
      update([{ type, time, findings, score, level }, ...readHistory()].slice(0, 6))
    }
    setResult(next)
  }
  return (
    <>
      {historyView ? (
        <section className="history">
          <h1>Scan history</h1>
          <p>Last six local reports on this device. Original inputs are omitted.</p>
          {result ? (
            <button onClick={() => setResult(null)}>Back to history</button>
          ) : (
            <RecentAnalyses history={history} show={setResult} clear={() => update([])} />
          )}
        </section>
      ) : (
        <AnalysisForm
          {...{ type, qr, inspect, busy, isPrivate, history, show: setResult }}
          hasResult={!!result}
          cancel={() => current.current?.abort()}
          invalidate={() => setResult(null)}
        />
      )}
      {storageError && <p role="alert">Could not change the history on this device.</p>}
      {result && (
        <div ref={report} tabIndex={-1} className="report-anchor">
          <RiskResults key={result.time} result={result} />
        </div>
      )}
    </>
  )
}
