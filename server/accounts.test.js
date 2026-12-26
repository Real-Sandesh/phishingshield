import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { createAuth } from './auth.js'
import { createApi } from './index.js'
import { openAccounts } from './accounts.js'

test('accounts survive restart, sessions expire, passwords stay out of profiles', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'shield-accounts-'))
  const database = join(dir, 'accounts.sqlite')
  const origin = 'http://localhost:5174'
  let api
  async function start() {
    api = createApi(
      undefined,
      createAuth({
        database,
        origin,
        clientId: '',
        clientSecret: '',
      }),
    )
    api.listen(0, '127.0.0.1')
    await once(api, 'listening')
  }
  t.after(async () => {
    if (api.listening) await new Promise((resolve) => api.close(resolve))
    rmSync(dir, { recursive: true, force: true })
  })
  const username = 'Test_Account'
  const password = 'sample test only password'
  const call = (path, body, cookie = '', source = origin) =>
    fetch('http://127.0.0.1:' + api.address().port + '/api/auth/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { origin: source, cookie, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  await start()
  assert.equal((await call('google')).status, 503)
  assert.equal((await call('register', { username, password }, '', 'https://other.example')).status, 403)
  assert.equal((await call('register', { username, password: 'short' })).status, 400)
  const created = await call('register', { username, password })
  assert.equal(created.status, 200)
  const session = created.headers.get('set-cookie').split(';')[0]
  const profile = await created.json()
  assert.equal(profile.user.name, username)
  assert.equal(profile.user.loginCount, 1)
  assert.deepEqual(Object.keys(profile.user).sort(), [
    'bio',
    'createdAt',
    'email',
    'lastLogin',
    'loginCount',
    'name',
    'provider',
  ])
  assert.equal((await call('register', { username: username.toLowerCase(), password })).status, 409)
  assert.equal((await call('profile', { displayName: 'test', bio: '' })).status, 401)
  const updated = await call(
    'profile',
    { displayName: 'Custom name', bio: 'About me', email: 'changed@example.org' },
    session,
  )
  assert.equal((await updated.json()).user.email, null)
  await new Promise((resolve) => api.close(resolve))
  const db = new DatabaseSync(database, { readOnly: true })
  const row = db.prepare('SELECT password_hash,salt FROM accounts').get()
  assert.equal(row.password_hash.length, 64)
  assert.equal(row.salt.length, 16)
  db.close()
  const accounts = openAccounts(database)
  const google = { sub: 'unique', name: username, email: 'example@example.org' }
  assert.equal(accounts.google(google).loginCount, 1)
  accounts.update({ provider: 'google', id: google.sub }, 'Custom Google name', 'Profile')
  const second = accounts.google({ ...google, email: 'changed@example.org' })
  assert.equal(second.loginCount, 2)
  assert.equal(second.name, 'Custom Google name')
  assert.equal(second.bio, 'Profile')
  accounts.close()
  await start()
  assert.equal((await (await call('session', undefined, session)).json()).user, null)
  assert.equal((await call('login', { username, password: password + '!' })).status, 401)
  const login = await call('login', { username, password })
  const returning = await login.json()
  assert.ok(profile.expiresInMs > 0 && profile.expiresInMs <= 28800000)
  assert.ok(profile.storageId)
  assert.equal(returning.storageId, profile.storageId)
  const user = returning.user
  assert.equal(user.loginCount, 2)
  assert.equal(user.name, 'Custom name')
  assert.equal(user.bio, 'About me')
  const newSession = login.headers.get('set-cookie').split(';')[0]
  assert.notEqual(newSession, session)
  assert.equal((await call('logout', {}, newSession)).status, 200)
  assert.equal((await (await call('session', undefined, newSession)).json()).user, null)
})
