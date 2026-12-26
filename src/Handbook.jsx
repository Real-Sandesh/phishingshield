import { tr } from './i18n'
import { Link } from 'react-router-dom'
export default function Handbook({ isPrivate, changePrivacy }) {
  return (
    <article className="guide">
      <h1>{tr('Field guide')}</h1>
      <p>{tr('Follow a link’s structure, then check the evidence behind its score.')}</p>
      <details open>
        <summary>{tr('How do I read an address?')}</summary>
        <p>
          <code>https://support.google.com/</code>{' '}
          {tr('The host is support.google.com. The domain is google.com and support is its subdomain.')}
        </p>
      </details>
      <details>
        <summary>{tr('What does the score mean?')}</summary>
        <p>
          {tr(
            'Low risk is 0–29, suspicious is 30–59, and high risk starts at 60. A blocklist match sets a minimum of 85. The total is a rule-based estimate, not a probability. Shared hosting alone carries little weight.',
          )}
        </p>
      </details>
      <details>
        <summary>{tr('What happens during live checks?')}</summary>
        <p>
          {tr(
            'The server visits public addresses, follows up to eight HTTP redirects and reads static page markup. It never submits forms or runs the page’s scripts. It checks domain records and can send eligible hostnames to Cloudflare DNS and share eligible addresses with configured reputation providers. The destination may record the request. Do not submit private links.',
          )}
        </p>
      </details>
      <details>
        <summary>{tr('What stays on this device?')}</summary>
        <p>
          {tr(
            'Local scans do not contact the destination. History contains up to six local report times, types and rule identifiers. Live reports are excluded. The server may cache results for one minute.',
          )}
        </p>
        <button onClick={changePrivacy}>
          {tr('Turn private mode')} {tr(isPrivate ? 'off' : 'on')}
        </button>
      </details>
      <details>
        <summary>{tr('What might checks miss?')}</summary>
        <p>
          {tr(
            'New phishing pages, content behind a login and script-based redirects can evade these checks. Domain age may describe the hosting provider. HTTPS alone does not prove trustworthiness. Missing lookups are not evidence of safety.',
          )}
        </p>
      </details>
      <Link className="primary" to="/practice">
        {tr('Try a challenge')}
      </Link>
    </article>
  )
}
