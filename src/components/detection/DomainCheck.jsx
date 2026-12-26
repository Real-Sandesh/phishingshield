import { tr } from '../../i18n'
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
      return (
        tr('This host is a subdomain of') + ' ' + expected + tr('. Check who controls the subdomain.')
      )
    return (
      tr('Different hostname. The destination is') + ' ' + host + tr(', outside') + ' ' + expected + '.'
    )
  } catch {
    return 'Enter a domain only, such as www.paypal.com.'
  }
}
export default function DomainCheck({ parsed, network }) {
  const [value, setValue] = useState('')
  const host = network?.finalUrl ? new URL(network.finalUrl).hostname : parsed.host
  return (
    <details className="compare">
      <summary>
        <Split size={17} />
        {tr('Compare domains')}
        <ChevronDown size={16} />
      </summary>
      <label htmlFor="expected">{tr('Which domain did you expect?')}</label>
      <input
        id="expected"
        value={value}
        spellCheck={false}
        autoComplete="off"
        placeholder="www.paypal.com"
        maxLength={253}
        onChange={(e) => setValue(e.target.value)}
      />
      <p>
        {tr(
          network?.finalUrl ? 'Checking against the final host' : 'Checking against the submitted host',
        )}{' '}
        <bdi>{host}</bdi>
      </p>
      <p role="status">{tr(compareHost(host, value))}</p>
    </details>
  )
}
