const { chromium } = require('playwright-core')
const { once } = require('node:events')
const assert = require('node:assert/strict')
;(async () => {
  const { createApi } = await import('./server/index.js')
  const { createAuth } = await import('./server/auth.js')
  const base = 'http://localhost:5174'
  const api = createApi(
    undefined,
    createAuth({
      database: ':memory:',
      origin: base,
      clientId: '',
      clientSecret: '',
    }),
  )
  api.listen(0, '127.0.0.1')
  await once(api, 'listening')
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ colorScheme: 'dark', viewport: { width: 375, height: 800 } })
    page.setDefaultTimeout(7000)
    const issues = []
    page.on('pageerror', (e) => issues.push(e.message))
    await page.route('**/api/auth/**', async (route) => {
      const request = route.request()
      const res = await route.fetch({
        url: 'http://127.0.0.1:' + api.address().port + new URL(request.url()).pathname,
      })
      await route.fulfill({ response: res })
    })
    const activity = async () => {
      await page.goto(base + '/')
      await page.getByRole('button', { name: 'Try an example' }).click()
      await page.locator('.examples button').first().click()
      await page.getByRole('button', { name: 'Scan URL' }).click()
      await page.locator('.verdict').waitFor()
      await page.goto(base + '/academy/lessons/fake-websites')
      await page.getByText('Mark complete').click()
      await page.getByText('Lesson completed').waitFor()
    }
    const guestHistory = async () => {
      await page.goto(base + '/history?report=123')
      await page.getByText(/Guest activity isn’t saved/).waitFor()
      assert.equal(await page.locator('.records, .verdict').count(), 0)
      await page.locator('main a[href="/login"]').first().click()
    }
    await activity()
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(k => /academy|detection/.test(k))), [])
    await guestHistory()
    await page.evaluate(() => localStorage.setItem('phishingshield.theme', 'dark'))
    await page.reload()
    await page.locator('.site.light').waitFor()
    await page.locator('button.google').click()
    await page.locator('.setupHelp').waitFor()
    await page.locator('button.google').click()
    await page.getByText('New here? Create an account').click()
    const enter = async (name = 'Example_User') => {
      await page.locator('#username').fill(name)
      await page.locator('#password').fill('example local test only')
      await page.locator('.credentials button[type=submit]').click()
      await page.locator('.accountFacts').waitFor()
    }
    await enter()
    await activity()
    await page.goto(base + '/login')
    await page.getByText('Edit profile').click()
    await page.locator('#displayName').fill('New Name')
    const bio = 'Testing the Academy <b>display as text</b>'
    await page.locator('#bio').fill(bio)
    await page.getByText('Save profile').click()
    await page.getByText('Profile saved.').waitFor()
    await page.reload()
    await page.getByText('New Name').waitFor()
    await page.locator('.accountFacts').waitFor()
    await page.getByRole('button', { name: 'Sign out' }).click()
    await guestHistory()
    await page.getByText('New here? Create an account').click()
    await enter('Other_User')
    await page.goto(base + '/history')
    await page.getByText('No saved activity yet.').waitFor()
    await page.goto(base + '/login')
    await page.getByRole('button', { name: 'Sign out' }).click()
    await enter()
    await page.goto(base + '/history')
    await page.locator('.records tbody tr').nth(1).waitFor()
    assert.equal(await page.locator('.records tbody tr').count(), 2)
    await page.goto(base + '/login')
    await page.getByText('New Name').waitFor()
    await page.getByText(bio, { exact: true }).waitFor()
    assert.equal(await page.locator('.authCard b').filter({ hasText: 'display as text' }).count(), 0)
    assert.equal(await page.locator('.accountFacts dd').last().innerText(), '2')
    await page.locator('.controls .icon-button:has(.lucide-moon)').click()
    await page.reload()
    await page.locator('.site.dark .accountFacts').waitFor()
    await page.locator('.authCard select').selectOption('ne')
    await page.setViewportSize({ width: 320, height: 760 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    assert.deepEqual(issues, [])
    console.log(
      'Light default, saved dark choice, setup help, registration, session, logout, repeat login and Nepali mobile profile passed',
    )
  } finally {
    api.close()
    await browser.close()
  }
})()
