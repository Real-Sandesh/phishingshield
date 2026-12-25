import { useState } from 'react'
import { Split, ChevronDown } from 'lucide-react'
function compareHost(host, raw) {
  const value = raw.trim()
  if (!value) return ''
  try {
    if (!/^[\p{Letter}\d.-]+$/u.test(value)) throw Error()
    const expected = new URL('https://' + value).hostname.replace(/\.$/, '')
    if (
      !expected.includes('.') ||
      expected.split('.').some((p) => !p || p.startsWith('-') || p.endsWith('-'))
    )
      throw Error()
    if (host === expected) return 'Exact hostname match. This does not verify the site owner.'
    if (host.endsWith('.' + expected))
      return 'This host is a subdomain of ' + expected + '. Check who controls the subdomain.'
    return 'Different hostname. The destination is ' + host + ', outside ' + expected + '.'
  } catch {
    return 'Enter a domain only, such as example.org.'
  }
}
export default function DomainCheck({ parsed, network }) {
  const [value, setValue] = useState('')
  const host = network?.finalUrl ? new URL(network.finalUrl).hostname : parsed.host
  return (
    <details className="compare">
      <summary>
        <Split size={17} />
        Compare domains
        <ChevronDown size={16} />
      </summary>
      <label htmlFor="expected">Which domain did you expect?</label>
      <input
        id="expected"
        value={value}
        spellCheck={false}
        autoComplete="off"
        placeholder="example.org"
        maxLength={253}
        onChange={(e) => setValue(e.target.value)}
      />
      <p>
        Checking against the {network?.finalUrl ? 'final' : 'submitted'} host <bdi>{host}</bdi>
      </p>
      <p role="status">{compareHost(host, value)}</p>
    </details>
  )
}
