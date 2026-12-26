import { useState, useEffect, useRef, useCallback } from 'react'

export function useAccount() {
  const [account, set] = useState(null)
  const [error, setError] = useState(false)
  const current = useRef(null)
  const pending = useRef(false)
  const recheck = useRef(false)
  const load = useCallback(async () => {
    if (pending.current) {
      recheck.current = true
      return
    }
    current.current?.abort()
    const controller = new AbortController()
    current.current = controller
    try {
      const response = await fetch('/api/auth/session', {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]),
        cache: 'no-store',
        redirect: 'error',
      })
      if (!response.ok) throw Error()
      const data = await response.json()
      if (!data || typeof data.configured !== 'boolean' ||
          (data.user !== null && (!data.user?.name || !data.storageId))) throw Error()
      if (!controller.signal.aborted) set(data)
    } catch {
      if (!controller.signal.aborted) set({ offline: true })
    }
  }, [])
  useEffect(() => {
    const timer = window.setTimeout(load, 0)
    function restore(event) {
      if (event.persisted) {
        set(null)
        load()
      }
    }
    window.addEventListener('pageshow', restore)
    window.addEventListener('focus', load)
    return () => {
      window.clearTimeout(timer)
      current.current?.abort()
      window.removeEventListener('pageshow', restore)
      window.removeEventListener('focus', load)
    }
  }, [load])
  useEffect(() => {
    if (!Number.isFinite(account?.expiresInMs)) return
    const timer = setTimeout(() => {
      set(null)
      load()
    }, account.expiresInMs)
    return () => clearTimeout(timer)
  }, [account, load])
  useEffect(() => {
    if (!window.BroadcastChannel) return
    const channel = new BroadcastChannel('phishingshield.auth')
    channel.onmessage = () => {
      set(null)
      load()
    }
    return () => channel.close()
  }, [load])
  async function submit(action, credentials) {
    current.current?.abort()
    pending.current = true
    setError(false)
    try {
      const r = await fetch('/api/auth/' + action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
        redirect: 'error',signal:AbortSignal.timeout(15000),
      })
      const data = await r.json()
      if (!r.ok) {
        if (data.error === 'signedOut') set({ user: null, configured: account?.configured, emailAuth: account?.emailAuth })
        return data.error || 'unavailable'
      }
      set(data)
      if (action !== 'profile' && window.BroadcastChannel) {
        const channel = new BroadcastChannel('phishingshield.auth')
        channel.postMessage('changed')
        channel.close()
      }
      return null
    } catch {
      return 'unavailable'
    } finally {
      pending.current = false
      if (recheck.current) {
        recheck.current = false
        load()
      }
    }
  }
  async function logout() {
    if (await submit('logout')) setError(true)
  }
  return { account, error, logout, submit, load }
}
