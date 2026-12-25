import { Link } from 'react-router-dom'
export default function Handbook({ isPrivate, changePrivacy }) {
  return (
    <article className="guide">
      <h1>Field guide</h1>
      <p>Follow a link’s structure, then check the evidence behind its score.</p>
      <details open>
        <summary>How do I read an address?</summary>
        <p>
          In <code>bank.verify.example/login</code>, the estimated domain is{' '}
          <strong>verify.example</strong>. Its owner can choose “bank” as a subdomain. Compare the full
          host with a bookmark you trust.
        </p>
      </details>
      <details>
        <summary>What does the score mean?</summary>
        <p>
          Low risk is 0–29, suspicious is 30–59, and high risk starts at 60. A blocklist match sets a
          minimum of 85. The total is a rule-based estimate, not a probability. Shared hosting alone
          carries little weight.
        </p>
      </details>
      <details>
        <summary>What happens during live checks?</summary>
        <p>
          The server visits public addresses, follows up to eight HTTP redirects and reads static page
          markup. It never submits forms or runs the page’s scripts. It checks domain records and can
          send eligible hostnames to Cloudflare DNS and share eligible addresses with configured reputation providers. The destination may record the
          request. Do not submit private links.
        </p>
      </details>
      <details>
        <summary>What stays on this device?</summary>
        <p>
          Local scans do not contact the destination. History contains up to six local report times,
          types and rule identifiers. Live reports are excluded. The server may cache results for one
          minute.
        </p>
        <button onClick={changePrivacy}>Turn private mode {isPrivate ? 'off' : 'on'}</button>
      </details>
      <details>
        <summary>What might checks miss?</summary>
        <p>
          New phishing pages, content behind a login and script-based redirects can evade these checks.
          Domain age may describe the hosting provider. HTTPS alone does not prove trustworthiness.
          Missing lookups are not evidence of safety.
        </p>
      </details>
      <Link className="primary" to="/practice">
        Try a challenge
      </Link>
    </article>
  )
}
