import assert from 'node:assert/strict'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { createHandler } from './server/handler.js'
import { createAuth } from './server/auth.js'
import unavailable from './api/unavailable.js'

// Use the project's preview proxy with a disposable backend, never the developer's DB.
let handle = unavailable
const api = createServer((req, res) => handle(req, res))
api.listen(0, '127.0.0.1')
await once(api, 'listening')
let browser, server, auth
try {
  server = await preview({
    preview: {
      host: '127.0.0.1', port: 0, open: false,
      proxy: { '/api': 'http://127.0.0.1:' + api.address().port },
    },
  })
  const baseURL = 'http://127.0.0.1:' + server.httpServer.address().port
  browser = await chromium.launch({ channel: 'chrome' })
  const context = await browser.newContext({ baseURL })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', e => errors.push(e.name))
  await page.addInitScript(() => {
    window.policyErrors = []
    document.addEventListener('securitypolicyviolation', e => window.policyErrors.push(e.effectiveDirective))
  })
  const button = name => page.getByRole('button', { name, exact: true })
  const offline = page.waitForResponse(r => r.url().endsWith('/api/auth/session'))
  await page.goto('/login')
  assert.equal((await offline).status(), 503)
  await page.getByText('Sign-in server unavailable.').waitFor()
  assert.equal(await page.locator('input[type=password], a.google').count(), 0)
  assert.deepEqual(await page.evaluate(() => window.policyErrors), [])
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 100))
  })
  // Vite sets NODE_ENV to production. Only the disposable HTTP loopback API runs in test mode.
  assert.equal(new URL(baseURL).hostname, '127.0.0.1')
  const environment = process.env.NODE_ENV
  try {
    process.env.NODE_ENV = 'test'
    auth = createAuth({ database: ':memory:', clientId: '', clientSecret: '', origin: baseURL })
  } finally {
    if (environment === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = environment
  }
  handle = createHandler(async () => { throw Error('Unexpected live scan') }, auth)
  await button('Try again').click()
  await button('New here? Create an account').click()
  await page.locator('#username').fill('Preview_Learner')
  await page.locator('#password').fill('temporary test account only')
  await page.locator('.credentials button[type=submit]').click()
  await page.locator('.accountFacts').waitFor()
  assert.deepEqual(await page.evaluate(() => window.policyErrors), [])
  for (const path of ['/login', '/academy/lessons/fake-websites', '/simulation', '/scanner', '/history']) {
    const response = await page.goto(path)
    assert.equal(response.status(), 200)
    assert.match(response.headers()['content-security-policy'], /frame-ancestors 'none'/)
    await page.locator('main h1').first().waitFor()
    if (path === '/academy/lessons/fake-websites') {
      await button('Mark complete').click()
      await page.getByText('Lesson completed').waitFor()
    }
    if (path === '/scanner') {
      await page.getByRole('button', { name: 'Try an example' }).click()
      await page.locator('.examples button').first().click()
      await page.getByRole('button', { name: 'Scan URL' }).click()
      await page.locator('.scoreDial').waitFor()
    }
    if (path === '/history') {
      await page.locator('.records tbody tr').nth(1).waitFor()
      assert.equal(await page.locator('.records tbody tr').count(), 2)
    }
    assert.deepEqual(await page.evaluate(() => window.policyErrors), [])
  }
  const other = await context.newPage()
  await other.goto(baseURL + '/login')
  await other.getByRole('button', { name: 'Sign out' }).click()
  await page.getByText(/Guest activity isn’t saved/).waitFor()
  assert.equal(await page.locator('.records').count(), 0)
  assert.deepEqual(errors, [])
  console.log('Production preview passed: unavailable service, retry, registration, CSP, Academy, scanning, history and cross-tab logout')
} finally {
  await browser?.close()
  await server?.close()
  api.close()
  auth?.close()
}
