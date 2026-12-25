import { useRef, useState, useCallback } from 'react'
import { canShare } from './sharing'

// Free URLhaus API — no API key required for basic URL lookups
const URLHAUS_API = 'https://urlhaus-api.abuse.ch/v1/url/'

export function useReputation() {
  const [status, setStatus] = useState('Ready')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)
  const abortRef = useRef(null)

  const check = useCallback(async (url) => {
    if (!canShare(url)) {
      setError('Lookup unavailable for this address.')
      setStatus('Unavailable')
      return
    }

    // Abort previous request
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setError(null)
    setData(null)
    setStatus('Checking…')

    try {
      const response = await fetch(URLHAUS_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ url }).toString(),
        signal: controller.signal,
        redirect: 'error',
      })

      if (response.status === 429) {
        setStatus('Rate limit reached. Try later.')
        return
      }
      if (!response.ok) {
        setStatus('Lookup unavailable. Try later.')
        return
      }

      const json = await response.json()
      setData(json)

      if (json.query_status === 'no_results') {
        setStatus('No known threats found in URLhaus database.')
      } else if (json.query_status === 'ok') {
        const threats = json.payload?.length || 0
        setStatus(
          threats > 0
            ? `${threats} threat(s) found in URLhaus database.`
            : 'No known threats found in URLhaus database.',
        )
      } else {
        setStatus('Lookup unavailable. Try later.')
      }
    } catch (err) {
      if (err.name === 'AbortError') return
      setError('Lookup failed. Try later.')
      setStatus('Lookup unavailable. Try later.')
    } finally {
      setLoading(false)
      abortRef.current = null
    }
  }, [])

  return { status, loading, error, data, check, enabled: true }
}