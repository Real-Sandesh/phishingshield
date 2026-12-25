import { canShare } from './sharing'
import { useReputation } from './reputation'
export default function ReputationCheck({ url }) {
  const { status, check, enabled } = useReputation()
  return (
    <>
      <p>
        VirusTotal: <span role="status">{status}</span>
      </p>
      {enabled && !canShare(url) && <p>Lookup unavailable for this address.</p>}
      {enabled && canShare(url) && status !== 'Not configured' && (
        <>
          <p>
            This lookup shares the full address with the server and VirusTotal. Do not share private
            links.
          </p>
          <button disabled={status === 'Checking…'} onClick={() => check(url)}>
            Share URL and check
          </button>
        </>
      )}
    </>
  )
}
