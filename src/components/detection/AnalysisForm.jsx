import { useEffect, useRef, useState } from 'react'
import { Clipboard, ArrowUpRight, LockKeyhole, LoaderCircle, X, ScanLine } from 'lucide-react'
import { modes } from './modes'
import { labels } from './analysisEngine'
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
  const [online, setLive] = useState(false)
  useEffect(() => {
    if (isPrivate) setLive(false)
  }, [isPrivate])
  const live = !isPrivate && online && !qr
  const [error, setError] = useState('')
  const field = useRef(null)
  const { label, placeholder, Icon } = modes[type]
  const Field = type === 'url' ? 'input' : 'textarea'
  function edit(text) {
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
    if (busy) return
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
        {qr && <QrInput load={choose} disabled={busy} />}
        <label className="sr-only" htmlFor="address">
          {qr ? 'Decoded URL' : label}
        </label>
        <div className={'entry ' + type}>
          <div className="field">
            <Icon size={20} />
            <Field
              id="address"
              ref={field}
              rows={5}
              dir="ltr"
              value={value}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              readOnly={busy}
              inputMode={type === 'url' ? 'url' : 'text'}
              placeholder={qr ? 'Decoded link' : type === 'url' ? 'Paste a URL to scan' : placeholder}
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
                aria-label="Clear input"
                onClick={() => {
                  edit('')
                  field.current.focus()
                }}
              >
                <X size={17} />
              </button>
            ) : (
              <button type="button" className="paste" onClick={readClipboard}>
                <Clipboard size={15} />
                Paste
              </button>
            )}
          </div>
          <button className="primary" disabled={busy}>
            {busy ? (
              <>
                <LoaderCircle className="spin" size={18} />
                Checking…
              </>
            ) : (
              <>
                Scan {labels[type]}
                <ArrowUpRight size={19} />
              </>
            )}
          </button>
        </div>
        {error && (
          <p className="error" role="alert" id="input-error">
            {error}
          </p>
        )}
        <div className="settings">
          <span>
            <LockKeyhole size={15} />
            {live
              ? 'Online scan selected'
              : isPrivate
                ? 'Private scan · No history'
                : 'Local scan · Stays on this device'}
          </span>
          {type === 'url' && !isPrivate && !qr && (
            <label>
              <ScanLine size={16} />
              Include live checks
              <input
                type="checkbox"
                checked={live}
                disabled={busy}
                onChange={() => {
                  setLive(!live)
                  invalidate()
                }}
              />
            </label>
          )}
        </div>
        {live && (
          <p className="consent">
            The server visits this public URL and follows redirects. Cloudflare receives eligible
            hostnames. Eligible URLs may be shared with configured reputation services. Use public links
            only. This report won’t enter history.
          </p>
        )}
        {busy && (
          <p role="status">
            Checking the domain, redirects and page content…{' '}
            <button type="button" onClick={cancel}>
              Cancel
            </button>
          </p>
        )}
      </form>
      {!hasResult && !busy && !qr && <Examples {...{ type, choose, history, show, isPrivate }} />}
    </>
  )
}
