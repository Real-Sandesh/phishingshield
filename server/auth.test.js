import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createApi } from './index.js'
import { createAuth } from './auth.js'
import { once } from 'node:events'
test('Google flow binds the browser, checks nonce, rotates sessions and enforces logout origin', async (t) => {
  const origin = 'https://shield.example'
  let claim, nonce,
    valid = false
  const client = {
    async generateCodeVerifierAsync() {
      return { codeVerifier: 'secret', codeChallenge: 'challenge' }
    },
    generateAuthUrl(opts) {
      nonce = opts.nonce
      return 'https://accounts.google.com/?' + new URLSearchParams(opts)
    },
    async getToken(opts) {
      assert.deepEqual(opts, { code: 'abc', codeVerifier: 'secret' })
      return { tokens: { id_token: 'jwt' } }
    },
    async verifyIdToken(opts) {
      assert.deepEqual(opts, { idToken: 'jwt', audience: 'app' })
      return {
        getPayload: () => ({
          email: 'sample@example.org',
          email_verified: claim !== 'unverified',iss:claim==='issuer'?'https://untrusted.example':'https://accounts.google.com',aud:claim==='audience'?'other':'app',
          sub: '1',
          nonce: valid ? nonce : 'wrong',
          exp: Date.now() / 1000 + (claim === 'expired' ? -60 : 60),
        }),
      }
    },
  }
  const api = createApi(
    undefined,
    createAuth({
      database: ':memory:',
      origin,
      client,
      clientId: 'app',
      clientSecret: 'example',
    }),
  )
  api.listen(0, '127.0.0.1')
  await once(api, 'listening')
  t.after(() => api.close())
  const call = (path, cookie = '', source) =>
    fetch('http://127.0.0.1:' + api.address().port + '/api/auth/' + path, {
      redirect: 'manual',
      method: source ? 'POST' : 'GET',
      headers: { cookie, ...(source ? { origin: source, 'content-type': 'application/json' } : {}) },
    })
  const pending = await call('google')
  const state = new URL(pending.headers.get('location')).searchParams.get('state')
  const pendingCookie = pending.headers.get('set-cookie').split(';')[0]
  assert.equal((await call('logout', pendingCookie, origin)).status, 200)
  const cancelled = await call('google/callback?code=abc&state=' + state, pendingCookie)
  assert.match(cancelled.headers.get('location'), /error=state/)
  for (claim of ['nonce','audience','issuer','expired','unverified','ok']) {valid=claim!=='nonce'
    const start = await call('google')
    const loc = new URL(start.headers.get('location'))
    assert.equal(loc.searchParams.get('code_challenge_method'), 'S256')
    const cookie = start.headers.get('set-cookie').split(';')[0]
    const path = 'google/callback?code=abc&state=' + loc.searchParams.get('state')
    assert.match((await call(path)).headers.get('location'), /error=state/)
    const result = await call(path, cookie)
    assert.match((await call(path, cookie)).headers.get('location'), /error=state/)
    if (claim!=='ok') {
      assert.match(result.headers.get('location'), /error=provider/)
      continue
    }
    assert.equal(result.headers.get('location'), '/login')
    const header = result.headers.getSetCookie()[1]
    assert.match(header, /^__Host-ps-session=/)
    assert.match(header, /HttpOnly; SameSite=Lax; Max-Age=28800; Secure/)
    const session = header.split(';')[0]
    assert.equal((await call('logout', session, 'https://other.example')).status, 403)
    const { configured, user } = await (await call('session', session)).json()
    assert.equal(configured, true)
    assert.equal(user.provider, 'google')
    assert.equal(user.email, 'sample@example.org')
    assert.equal(user.loginCount, 1)
    assert.equal(user.password_hash, undefined)
    assert.equal((await call('logout', session, origin)).status, 200)
    assert.equal((await (await call('session', session)).json()).user, null)
  }
})
