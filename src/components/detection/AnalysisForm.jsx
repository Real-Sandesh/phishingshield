import { tr } from '../../i18n'
import { useRef, useState, useEffect } from 'react'
import { Clipboard, ArrowRight, LockKeyhole, LoaderCircle, X, ScanLine } from 'lucide-react'
import { modes } from './modes'
import { labels } from './riskSummary'
import Examples from './Examples'
import QrInput from './QrInput'

export default function AnalysisForm({
  type,
  qr,
  inspect,
  invalidate,
  busy,
  cancel,
  isPrivate,
  hasResult,
  history,
  show,
}) {
  const [value, setValue] = useState('')
  const [reading, setReading] = useState(false)
  const [qrKey, resetQr] = useState(0)
  const [online, setLive] = useState(false)
  if (online && isPrivate) setLive(false)
  const [connected, setConnected] = useState(navigator.onLine)
  useEffect(() => {
    const change = () => {
      setConnected(navigator.onLine)
      if (!navigator.onLine) setLive(false)
    }
    window.addEventListener('online', change)
    window.addEventListener('offline', change)
    return () => {
      window.removeEventListener('online', change)
      window.removeEventListener('offline', change)
    }
  }, [])
  const live = connected && !isPrivate && online && !qr
  const [error, setError] = useState('')
  const field = useRef(null)
  const { label, placeholder, Icon } = modes[type]
  const Field = type === 'url' ? 'input' : 'textarea'
  function edit(text, fromImage = false) {
    if (qr && !fromImage) {
      resetQr((n) => n + 1)
      setReading(false)
    }
    setLive(false)
    setValue(text)
    invalidate()
    setError('')
  }
  function choose(text) {
    setLive(false)
    edit(text)
    field.current?.focus()
  }
  async function submit(e) {
    e.preventDefault()
    if (busy || reading) return
    setError('')
    try {
      await inspect(value, live)
    } catch (err) {
      invalidate()
      setError(err.message)
      field.current?.focus()
    } finally {
      setLive(false)
    }
  }
  function paste(text) {
    if (type === 'url' && /[\r\n]/.test(text.trim())) {
      edit('')
      setError('Choose Batch to check multiple links.')
    } else edit(text.trim())
  }
  async function readClipboard() {
    try {
      const text = await navigator.clipboard.readText()
      if (field.current && !field.current.value) paste(text)
    } catch {
      setError('Clipboard access is unavailable. Paste directly into the field.')
    }
    field.current?.focus()
  }
  return (
    <>
      <form className="scanner" onSubmit={submit} aria-busy={busy}>
        {qr && (
          <QrInput key={qrKey} load={(url) => edit(url, true)} disabled={busy} setReading={setReading} />
        )}
        <label className="sr-only" htmlFor="address">
          {tr(qr ? 'Decoded URL' : label)}
        </label>
        <div className={'entry ' + type}>
          <div className="field">
            <Icon size={20} />
            <Field
              id="address"
              maxLength={type==="url"?4097:30001}
              ref={field}
              rows={5}
              dir="ltr"
              value={value}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              readOnly={busy || reading}
              inputMode={type === 'url' ? 'url' : 'text'}
              placeholder={tr(qr ? 'Decoded link' : type === 'url' ? 'Paste a URL here' : placeholder)}
              aria-invalid={!!error}
              aria-describedby={error ? 'input-error' : undefined}
              onChange={(e) => edit(e.target.value)}
              onPaste={(e) => {
                const text = e.clipboardData.getData('text')
                if (type === 'url' && /[\r\n]/.test(text.trim())) {
                  e.preventDefault()
                  paste(text)
                }
              }}
              onKeyDown={(e) => {
                if (type !== 'url' && (e.metaKey || e.ctrlKey) && e.key === 'Enter') submit(e)
              }}
            />
            {value ? (
              <button
                type="button"
                className="paste"
                disabled={busy}
                aria-label={tr('Clear input')}
                onClick={() => {
                  edit('')
                  field.current.focus()
                }}
              >
                <X size={17} />
              </button>
            ) : (
              <button type="button" className="paste" disabled={reading} onClick={readClipboard}>
                <Clipboard size={15} />
                {tr('Paste')}
              </button>
            )}
          </div>
          <button className="primary" disabled={busy || reading || (qr && !value.trim())}>
            {busy ? (
              <>
                <LoaderCircle className="spin" size={18} />
                {tr('Checking…')}
              </>
            ) : (
              <>
                {tr('Scan ' + labels[type])}
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </div>
        {error && (
          <p className="error" role="alert" id="input-error">
            {tr(error)}
          </p>
        )}
        <div className="settings">
          <span>
            <LockKeyhole size={15} />
            {tr(
              live
                ? 'Online scan selected'
                : isPrivate
                  ? 'Private · No history'
                  : 'Stays on this device',
            )}
          </span>
          {type === 'url' && !isPrivate && !qr && (
            <details className="liveOptions">
              <summary>{tr(live ? 'Live checks on' : 'Live checks')}</summary>
              <p>
                {tr(
                  'The server visits this URL and follows redirects. Cloudflare receives eligible hostnames. Configured reputation providers may receive public URLs. Never submit private links. Live reports are excluded from history.',
                )}
              </p>
              <label>
                <ScanLine size={16} />
                {tr('Include live checks')}
                <input
                  type="checkbox"
                  checked={live}
                  disabled={busy || !connected}
                  onChange={() => {
                    setLive(!live)
                    invalidate()
                  }}
                />
              </label>
            </details>
          )}
        </div>
        {!connected && <p role="status">{tr('Offline. Local checks are available.')}</p>}
        {busy && (
          <p role="status">
            {tr('Checking the domain, redirects and page content…')}{' '}
            <button type="button" onClick={cancel}>
              {tr('Cancel')}
            </button>
          </p>
        )}
      </form>
      {!hasResult && !busy && !qr && <Examples {...{ type, choose, history, show, isPrivate }} />}
    </>
  )
}
