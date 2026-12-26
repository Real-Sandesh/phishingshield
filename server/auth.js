import { openAccounts } from './accounts.js'
import { createHash, randomBytes } from 'node:crypto'
import { OAuth2Client } from 'google-auth-library'

const random = () => randomBytes(32).toString('base64url')
const prefix = '/api/auth/'
export function createAuth({
  database,
  clientId = process.env.GOOGLE_CLIENT_ID?.trim(),
  clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim(),
  origin = process.env.APP_ORIGIN || 'http://localhost:5174',
  client = new OAuth2Client(clientId, clientSecret, origin + prefix + 'google/callback'),
} = {}) {
  const url = new URL(origin)
  const secure = url.protocol === 'https:'
  if (
    url.origin !== origin ||
    (!secure && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))
  )
    throw new Error('APP_ORIGIN must be an HTTPS origin or local development origin')
  if(process.env.NODE_ENV==='production'&&!secure)throw Error('Production requires HTTPS APP_ORIGIN')
  const accounts = openAccounts(database)
  const configured = Boolean(clientId && clientSecret)
  const sessions = new Map(),
    pending = new Map(),
    attempts = new Map()
  let active = 0
  let hashing = 0
  async function auth(req, res, reply) {
    const { pathname, searchParams } = new URL(req.url, 'http://localhost')
    if(!pathname.startsWith(prefix))return reply(404,{error:'unknown'})
    if(req.method==='POST'){
      if(req.headers['content-encoding']&&req.headers['content-encoding']!=='identity')return reply(415,{error:'invalid'})
      if(Number(req.headers['content-length'])>2048)return reply(413,{error:'invalid'})
      if(req.headers['sec-fetch-site']==='cross-site')return reply(403,{error:'forbidden'})
    }
    const now = Date.now()
    for (const map of [pending, sessions, attempts])
      for (const [key, value] of map) if (value.until <= now) map.delete(key)
    const cookies = new Map((req.headers.cookie || '').split(/;\s*/).map((pair) => pair.split('=')))
    const name = secure ? '__Host-ps-' : 'ps-'
    const session = cookies.get(name + 'session')
    const cookie = (key, value, seconds) =>
      name +
      key +
      '=' +
      value +
      '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
      seconds +
      (secure ? '; Secure' : '')
    function redirect(location, set = []) {
      res.writeHead(303, {
        Location: location,
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'Set-Cookie': set,
        'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      })
      res.end()
    }
    function startSession({ provider, id: subject }) {
      const id = random()
      sessions.delete(session)
      sessionInfo = { until: Date.now() + 28800000, provider, id: subject }
      sessions.set(id, sessionInfo)
      return cookie('session', id, 28800)
    }
    function allowed(key, limit) {
      const bucket = attempts.get(key) || { until: now + 60000, count: 0 }
      if (!attempts.has(key) && attempts.size >= 2048) return false
      attempts.set(key, bucket)
      return ++bucket.count <= limit
    }
    let sessionInfo = sessions.get(session)
    // Reject cross-site profile reads before touching the database.
    if (pathname === prefix + 'session') {
      if ((req.headers.origin && req.headers.origin !== origin) ||
          ['same-site', 'cross-site'].includes(req.headers['sec-fetch-site']))
        return reply(403, { error: 'forbidden' })
      if (!allowed('session:' + req.socket.remoteAddress, 240))
        return reply(429, { error: 'busy' })
    }
    function status(user = null) {
      if (!user) return { configured, user }
      const storageId = createHash('sha256')
        .update(JSON.stringify([sessionInfo.provider, sessionInfo.id, user.createdAt]))
        .digest('hex')
      return { configured, user, storageId, expiresInMs: Math.max(0, sessionInfo.until - Date.now()) }
    }
    if (['register', 'login', 'profile'].includes(pathname.slice(prefix.length))) {
      if (
        req.method !== 'POST' ||
        req.headers.origin !== origin ||
        !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')
      )
        return reply(403, { error: 'forbidden' })
      const action = pathname.slice(prefix.length)
      if (!allowed('post:' + req.socket.remoteAddress, 60)) return reply(429, { error: 'busy' })
      let body
      try {
        const chunks = []
        let size = 0
        for await (const chunk of req) {
          size += chunk.length
          if (size > 2048) return reply(413, { error: 'invalid' })
          chunks.push(chunk)
        }
        body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
      } catch {
        return reply(400, { error: 'invalid' })
      }
      if(!body || typeof body!=='object'||Array.isArray(body))return reply(400,{error:'invalid'})
      if (action === 'profile') {
        if(sessionInfo && (sessionInfo.until<=Date.now()||sessions.get(session)!==sessionInfo))return reply(401,{error:'signedOut'})
        if (!sessionInfo) return reply(401, { error: 'signedOut' })
        const { displayName, bio } = body || {}
        if (
          typeof displayName !== 'string' ||
          !displayName.trim() ||
          displayName.length > 60 ||
          typeof bio !== 'string' ||
          bio.length > 160 ||
          /[\p{Cc}\p{Bidi_Control}]/u.test(displayName + bio)
        )
          return reply(400, { error: 'invalidProfile' })
        return reply(200, status(accounts.update(sessionInfo, displayName.trim(), bio.trim())))
      }
      if (!allowed('local:' + req.socket.remoteAddress, 20) || sessions.size >= 5000)
        return reply(429, { error: 'busy' })
      const { username, password } = body || {}
      if (
        typeof username !== 'string' ||
        !/^[a-z0-9_]{3,32}$/i.test(username) ||
        typeof password !== 'string' ||
        [...password].length < 15 ||
        password.length > 128
      )
        return reply(400, { error: 'invalid' })
      if (hashing >= 2 || !allowed('name:' + username.toLowerCase(), 8))
        return reply(429, { error: 'busy' })
      hashing++
      try {
        const user = await accounts.local(action, username, password)
        if (!user)
          return action === 'register'
            ? reply(409, { error: 'taken' })
            : reply(401, { error: 'credentials' })
        res.setHeader('Set-Cookie', startSession({ provider: 'local', id: username.toLowerCase() }))
        return reply(200, status(user))
      } catch {
        return reply(503, { error: 'unavailable' })
      } finally {
        hashing--
      }
    }
    if (pathname === prefix + 'logout') {
      if (req.method !== 'POST' || req.headers.origin !== origin)
        return reply(403, { error: 'Forbidden' })
      sessions.delete(session)
      pending.delete(cookies.get(name + 'state'))
      res.setHeader('Set-Cookie', [cookie('session', '', 0), cookie('state', '', 0)])
      return reply(200, status())
    }
    if (req.method !== 'GET') return reply(405, { error: 'Method not allowed' })
    if (pathname === prefix + 'session')
      return reply(200, status(sessionInfo ? accounts.profile(sessionInfo) : null))
    if (!configured) return reply(503, { error: 'Sign-in unavailable' })
    if (pathname === prefix + 'google') {
      if (req.headers['sec-fetch-site'] === 'cross-site') return reply(403, { error: 'Forbidden' })
      if (!allowed('google:' + req.socket.remoteAddress, 30) || pending.size >= 1024)
        return reply(429, { error: 'Server busy. Try again in a minute.' })
      try {
        const state = random(),
          nonce = random()
        const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync()
        const location = client.generateAuthUrl({
          scope: ['openid', 'email', 'profile'],
          state,
          nonce,
          code_challenge: codeChallenge,
          code_challenge_method: 'S256',
          prompt: 'select_account',
        })
        pending.delete(cookies.get(name + 'state'))
        pending.set(state, { nonce, codeVerifier, until: now + 600000 })
        return redirect(location, [cookie('state', state, 600)])
      } catch {
        return redirect('/login?error=provider')
      }
    }
    if (pathname !== prefix + 'google/callback') return reply(404, { error: 'Unknown endpoint' })
    const state = searchParams.get('state')
    const request = pending.get(state)
    if (searchParams.getAll('state').length!==1 || !request || cookies.get(name + 'state') !== state) return redirect('/login?error=state')
    pending.delete(state)
    const clear = cookie('state', '', 0)
    const code = searchParams.get('code')
    if (searchParams.has("error")||searchParams.getAll("code").length!==1||!code || code.length>4096 || active >= 8 || sessions.size >= 5000) return redirect('/login?error=retry', [clear])
    active++
    try {
      const { tokens } = await client.getToken({ code, codeVerifier: request.codeVerifier })
      const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: clientId })
      const data = ticket.getPayload()
      if (
        !['accounts.google.com','https://accounts.google.com'].includes(data?.iss) ||
        data.aud!==clientId || (data.azp!==undefined && data.azp!==clientId) ||
        typeof data.sub!=='string'||!data.sub||data.sub.length>255 ||
        typeof data.email!=='string'||data.email.length>320||
        !data.email ||
        data.email_verified !== true ||
        data.nonce !== request.nonce ||
        !(data.exp > Date.now() / 1000)
      )
        throw new Error('Invalid identity')
      accounts.google(data)
      return redirect('/login', [clear, startSession({ provider: 'google', id: data.sub })])
    } catch {
      return redirect('/login?error=provider', [clear])
    } finally {
      active--
    }
  }
  auth.close = accounts.close
  return auth
}
