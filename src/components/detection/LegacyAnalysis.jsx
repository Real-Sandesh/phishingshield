import { useState } from 'react'
import { analyze, advice, labels } from './analysisEngine'
import { modes } from './modes'
// Compatibility for the original standalone components and their string-based callbacks.
export default function LegacyAnalysis({ type, onResult }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const Field = type === 'url' ? 'input' : 'textarea'
  function submit(e) {
    e.preventDefault()
    let result
    try {
      result = analyze(type, value)
    } catch (err) {
      setError(err.message)
      return
    }
    onResult({
      ...result,
      risk: result.level.toLowerCase(),
      findings: result.findings.map((f) => f.detail),
      saferStep: advice,
    })
  }
  return (
    <form className="pg sheet p-5" onSubmit={submit}>
      <label>
        {modes[type].label}
        <Field
          spellCheck={false}
          autoComplete="off"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setError('')
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="action">Analyze {labels[type]}</button>
    </form>
  )
}
