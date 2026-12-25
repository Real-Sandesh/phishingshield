import { advice } from './analysisEngine'
import LocalSummary from './LocalSummary'
export default function AiExplanationPanel({ result }) {
  const first = result.findings[0]
  const has = (id) => result.findings.some((f) => f.id === id)
  let context = first?.detail
  if (result.parsed && has('disguise'))
    context = (
      <>
        The name <strong>{result.parsed.subdomain}</strong> appears before the likely destination,{' '}
        <strong>{result.parsed.domain}</strong>. Check that last part against the site you meant to
        visit.
      </>
    )
  else if (has('urgent') && has('secrets'))
    context =
      'The sender combines a deadline or threat with a request for credentials. That pressure can make it harder to pause and check who is asking.'
  else if (has('sender') && has('brand'))
    context =
      'The name looks familiar, but the sender address points elsewhere. A display name alone cannot establish who sent an email.'
  else if (has('delivery') && has('payment'))
    context =
      'An unexpected parcel fee can be a way to collect payment details. Look up the tracking number through your original order.'
  else if (has('short'))
    context =
      'The shortened address points to a redirect service. This check does not follow the redirect, so the final site remains unknown.'
  return (
    <aside className="guide explanation">
      <h2>What this means</h2>
      <LocalSummary key={result.time} findings={result.findings} />
      <p>
        {first
          ? context
          : 'The checks found no matching warning signs. New tactics can go undetected, and these checks cannot confirm who sent a message or where a link redirects.'}
      </p>
      <h3>Safer next step</h3>
      <p>{advice}</p>
      <small>Explanations use local detection rules. Any additional AI summary is labeled.</small>
    </aside>
  )
}
