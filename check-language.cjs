const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({
      baseURL: 'http://localhost:5174',
      viewport: { width: 1280, height: 820 },
    })
    page.setDefaultTimeout(5500)
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e)))
    await page.goto('/')
    await page.locator('h1').waitFor()
    assert.equal(await page.locator('html').getAttribute('lang'), 'en')
    await page.locator('form input[placeholder]').first().fill('https://example.org')
    await page.locator('.desktopAuth select').selectOption('ne')
    assert.equal(
      await page.locator('form input[placeholder]').first().inputValue(),
      'https://example.org',
    )
    await page.locator('form .primary').click()
    await page.locator('.verdict').waitFor()
    console.log(await page.locator('.verdict').innerText())
    await page.locator('.desktopAuth a').click()
    await page.locator('.authCard').waitFor()
    assert.deepEqual(
      await page.locator('.authCard option').evaluateAll((opts) => opts.map((o) => o.value)),
      ['en', 'ne'],
    )
    await page.reload()
    await page.locator('.authCard').waitFor()
    assert.equal(await page.locator('html').getAttribute('lang'), 'ne')
    await page.locator('.authCard a.inline').click()
    await page.locator('.tabs').waitFor()
    await page.locator('.controls button:has(.lucide-moon)').click()
    await page.locator('.site.dark').waitFor()
    assert.equal(
      await page.locator('.site').evaluate((n) => getComputedStyle(n).getPropertyValue('--base').trim()),
      '#191b1e',
    )
    for (const path of [
      '/',
      '/login',
      '/email',
      '/sms',
      '/batch',
      '/qr',
      '/academy/lessons',
      '/academy/lessons/intro-phishing',
      '/academy/quizzes',
      '/dashboard',
      '/history',
      '/settings',
    ]) {
      await page.goto(path)
      await page.locator('h1').first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      for (const width of [1280, 1052, 768, 375, 320]) {
        await page.setViewportSize({ width, height: 790 })
        const overflow = await page.evaluate(() =>
          [...document.querySelectorAll('header,main,footer,.bar,.tabs,.authCard')]
            .filter((n) => n.scrollWidth > n.clientWidth + 2)
            .map((n) => n.className),
        )
        if (overflow.length) errors.push([width, path, overflow])
        if (['/', '/login'].includes(path) && [1280, 320].includes(width))
          await page.screenshot({
            path: process.env.TEMP + '/shield-' + (path === '/' ? 'home' : 'login') + width + '.png',
          })
      }
    }
    await page.locator('button.menu').click()
    await page.locator('.mobileAuth select').selectOption('en')
    await page.locator('.mobileAuth a').click()
    await page.locator('.authCard').waitFor()
    assert.equal(await page.locator('h1').innerText(), 'Sign in')
    await page.evaluate(() => localStorage.setItem('phishingshield.language', 'hi'))
    await page.reload()
    await page.locator('.authCard').waitFor()
    assert.equal(await page.locator('.authCard select').inputValue(), 'en')
    assert.deepEqual(errors, [])
    console.log('Scanner, guest login, language persistence, mobile menu and layout checks passed.')
  } finally {
    await browser.close()
  }
})()
