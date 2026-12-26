import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/cloud-auth.js'

test('cloud auth keeps credentials server-side and verifies cookie sessions', async t => {
  const origin = 'https://test.example'
  const url = 'https://test.supabase.co'
  const key = 'sb_publishable_' + 'example'
  const env = { APP_ORIGIN: origin, SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key, SUPABASE_GOOGLE_ENABLED: 'true' }
  const before = { ...process.env }
  Object.assign(process.env, env)
  t.after(() => {
    for (const name in env) {
      if (before[name] === undefined) delete process.env[name]
      else process.env[name] = before[name]
    }
  })
  const jar = new Map()
  async function request(action, body, source = origin) {
    const headers = {}
    const req = { url: '/api/cloud-auth?action=' + action, method: body ? 'POST' : 'GET', body,
      headers: { origin: source, 'content-type': 'application/json',
        cookie: [...jar].map(pair => pair.join('=')).join('; ') } }
    const res = {
      setHeader(k,v) { headers[k] = v },
      writeHead(status,h) { this.status = status; Object.assign(headers,h) },
      end(data) { this.body = data ? JSON.parse(data) : null },
    }
    await handler(req, res)
    for (const cookie of headers['Set-Cookie'] || []) {
      assert.match(cookie, /^__Host-ps-cloud/)
      assert.match(cookie, /HttpOnly/)
      assert.match(cookie, /Secure/)
      const [name,value] = cookie.split(';')[0].split('=')
      if (value) jar.set(name,value)
      else jar.delete(name)
    }
    assert.ok(!JSON.stringify(res.body).includes(key))
    assert.ok(!JSON.stringify(res.body).includes('access_token'))
    return { ...res, headers }
  }
  const user = { id: 'example', email: 'demo@example.org', user_metadata: {}, app_metadata: {provider:'email'} }
  const calls = []
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const target = new URL(input)
    calls.push(target.pathname)
    if (target.pathname.endsWith('/logout')) return new Response(null,{status:204})
    if (target.pathname.endsWith('/signup')) return Response.json(user)
    if (target.pathname.endsWith('/user')) {
      if (init.method === 'PUT') user.user_metadata = JSON.parse(init.body).data
      return Response.json(user)
    }
    return Response.json({ user, access_token: 'example', refresh_token: 'refresh', expires_in: 3600, token_type:'bearer' })
  })
  assert.equal((await request('session')).body.emailAuth, true)
  const login = { username:user.email, password:'example passphrase' }
  assert.equal((await request('login', login, 'https://other.example')).status,403)
  assert.equal(calls.length,0)
  assert.equal((await request('register',login)).body.error,'confirmEmail')
  const result = await request('login',login)
  assert.equal(result.status,200)
  assert.ok(jar.size)
  const session = await request('session')
  assert.equal(session.body.user.email,user.email)
  assert.equal(session.body.storageId,result.body.storageId)
  assert.ok(calls.includes('/auth/v1/user'))
  assert.equal((await request('profile',{displayName:'Reader',bio:''})).body.user.name,'Reader')
  assert.equal((await request('logout',{})).status,200)
  assert.equal((await request('session')).body.user,null)
  const google = new URL((await request('google')).headers.Location)
  assert.equal(google.searchParams.get('redirect_to'),origin+'/api/auth/google/callback')
  assert.ok(google.searchParams.has('code_challenge'))
  assert.equal((await request('google%2Fcallback&code=demo')).headers.Location,'/login')
})
