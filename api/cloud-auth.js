import { createHash } from 'node:crypto'
import { createServerClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr'

const clean = (value, max) => typeof value === 'string' && value.length <= max &&
  !/\p{Cc}/u.test(value) ? value.trim() : ''

async function readBody(req) {
  if (req.body !== undefined) return req.body
  let body = ''
  for await (const chunk of req) {
    body += chunk
    if (body.length > 4096) throw Error()
  }
  return JSON.parse(body)
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  function send(status, data) {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(data))
  }
  const fail = (status, error) => send(status, { error })
  function redirect(location) {
    res.writeHead(303, { Location: location })
    res.end()
  }
  try {
    const { APP_ORIGIN: origin, SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key } = process.env
    if (!origin || new URL(origin).origin !== origin || !origin.startsWith('https://') ||
        !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) || !key?.startsWith('sb_publishable_'))
      return fail(503, 'unavailable')
    const { pathname, searchParams } = new URL(req.url, origin)
    const action = pathname.startsWith('/api/auth/') ? pathname.slice(10) :
      req.query?.action ?? searchParams.get('action')
    const google = process.env.SUPABASE_GOOGLE_ENABLED === 'true'
    const callback = origin + '/api/auth/google/callback'
    const oauth = action === 'google' || action === 'google/callback'
    const post = ['login', 'register', 'profile', 'logout'].includes(action)
    if (!post && !oauth && action !== 'session') return fail(404, 'unknown')
    if (req.method !== (post ? 'POST' : 'GET')) return fail(405, 'invalid')
    if (!oauth && ((post || req.headers.origin) && req.headers.origin !== origin ||
        ['same-site','cross-site'].includes(req.headers['sec-fetch-site'])))
      return fail(403, 'forbidden')
    if (post && (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '') ||
        Number(req.headers['content-length']) > 4096)) return fail(400, 'invalid')

    const jar = new Map(parseCookieHeader(req.headers.cookie || '').map(c => [c.name, c.value]))
    const changes = new Map()
    const { auth } = createServerClient(url, key, {
      cookieOptions: { name: '__Host-ps-cloud', path: '/', sameSite: 'lax', secure: true, httpOnly: true },
      cookies: {
        encode: 'tokens-only',
        getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
        setAll(items) {
          for (const { name, value, options } of items) {
            if (value) jar.set(name, value)
            else jar.delete(name)
            changes.set(name, serializeCookieHeader(name, value, options))
          }
          res.setHeader('Set-Cookie', [...changes.values()])
        },
      },
    })
    const guest = { emailAuth: true, configured: google, user: null }
    function account(user) {
      const meta = user.user_metadata || {}
      const name = clean(meta.display_name, 60) || clean(meta.full_name, 60) ||
        user.email?.split('@')[0].slice(0, 60) || 'Member'
      send(200, {
        ...guest, storageId: createHash('sha256').update(url + ':' + user.id).digest('hex'),
        user: { name, email: user.email, bio: clean(meta.bio, 160),
          provider: user.app_metadata?.provider, createdAt: user.created_at, lastLogin: user.last_sign_in_at },
      })
    }
    if (action === 'google') {
      if (!google) return fail(404, 'unknown')
      const { data, error } = await auth.signInWithOAuth({
        provider: 'google', options: { redirectTo: callback, skipBrowserRedirect: true },
      })
      return redirect(error ? '/login?error=unavailable' : data.url)
    }
    if (action === 'google/callback') {
      const code = searchParams.get('code') || req.query?.code
      if (typeof code !== 'string' || !code) return redirect('/login?error=cancelled')
      const { error } = await auth.exchangeCodeForSession(code)
      return redirect(error ? '/login?error=cancelled' : '/login')
    }
    if (action === 'logout') {
      const { error } = await auth.signOut({ scope: 'local' })
      return error ? fail(503, 'unavailable') : send(200, guest)
    }
    if (action === 'session' || action === 'profile') {
      const { data, error } = await auth.getUser()
      if (error && (error.status >= 500 || error.name === 'AuthRetryableFetchError'))
        return fail(503, 'unavailable')
      if (!data.user) return post ? fail(401, 'signedOut') : send(200, guest)
      if (!post) return account(data.user)
      const { displayName, bio } = await readBody(req)
      const display_name = clean(displayName, 60)
      if (!display_name || typeof bio !== 'string' || bio.length > 160 || /\p{Cc}/u.test(bio))
        return fail(400, 'invalidProfile')
      const result = await auth.updateUser({ data: { display_name, bio: bio.trim() } })
      return result.error ? fail(503, 'unavailable') : account(result.data.user)
    }
    const { username, password } = await readBody(req)
    const email = clean(username, 254)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' ||
        password.length < 15 || password.length > 128) return fail(400, 'invalidEmail')
    const { data, error } = action === 'register'
      ? await auth.signUp({ email, password, options: { emailRedirectTo: callback } })
      : await auth.signInWithPassword({ email, password })
    if (error?.status === 429) return fail(429, 'busy')
    if (error?.status >= 500 || error?.name === 'AuthRetryableFetchError') return fail(503, 'unavailable')
    if (error?.code === 'email_not_confirmed' || (!error && !data.session))
      return fail(403, 'confirmEmail')
    if (error) return fail(400, action === 'register' ? 'invalidEmail' : 'emailCredentials')
    return account(data.user)
  } catch {
    return fail(503, 'unavailable')
  }
}
