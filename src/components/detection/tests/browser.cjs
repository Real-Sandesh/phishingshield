const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const base = new URL(process.env.DETECTION_URL || 'http://localhost:5174/detection').origin
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const width of [1440, 375, 768, 320, 1024]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        permissions: ['clipboard-read', 'clipboard-write'],
      })
      const page = await context.newPage()
      await page.route('**/api/auth/session', route => route.fulfill({ json: { configured: false, user: { name: 'Tester' }, storageId: 'test' } }))
      page.setDefaultTimeout(12000)
      const errors = []
      page.on('pageerror', (err) => errors.push(err.message))
      page.on('request', (req) => {
        if (req.url().startsWith('http') && new URL(req.url()).origin !== base)
          errors.push('Unexpected remote request')
      })
      const click = (name) => page.getByRole('button', { name, exact: true }).click()
      const snap = async (name) => {
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.allSettled(
            document
              .getAnimations()
              .filter((animation) => animation instanceof CSSTransition)
              .map((animation) => animation.finished),
          )
        })
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, name)
        assert.doesNotMatch(await page.locator('body').innerText(), /\bAI\b/)
        if (process.env.TEMP)
          await page.screenshot({
            path: process.env.TEMP + '/phishingshield' + name + width + '.png',
            fullPage: true,
          })
        if (process.env.AXE && [1440, 375].includes(width)) {
          const results = await page.evaluate(async () => {
            const report = await window.axe.run()
            return report.violations.map((v) => [v.id, v.nodes[0].target])
          })
          assert.deepEqual(results, [], name + ' ' + JSON.stringify(results))
        }
      }
      if (process.env.AXE) await page.addInitScript({ path: require.resolve('axe-core/axe.min.js') })
      await page.goto(base)
      await page.locator('#address').waitFor()
      await snap('start')
      await page.keyboard.press('Control+k')
      await page.getByLabel('Search commands').fill('switch theme')
      await page.keyboard.press('Enter')
      await page.locator('.site.dark').waitFor()
      await snap('dark')
      await click('Use light theme')
      await click('Scan URL')
      await page.getByRole('alert').waitFor()
      await click('Try an example')
      await page.locator('.examples button').first().click()
      await page.keyboard.press('Enter')
      await page.locator('.verdict').waitFor()
      assert.match(await page.locator('.verdict').innerText(), /High risk/)
      await snap('result')
      await page.getByText('Compare domains', { exact: true }).click()
      await page.locator('#expected').fill('paypal.com')
      await page.getByText(/Different hostname/).waitFor()
      const [file] = await Promise.all([page.waitForEvent('download'), click('Download JSON')])
      assert.match(file.suggestedFilename(), /^phishingshield-.*json$/)
      const exported = JSON.parse(require('node:fs').readFileSync(await file.path(), 'utf8'))
      assert.doesNotMatch(JSON.stringify(exported), /account-review\.test/)
      for (const s of await page.locator('.report summary').all()) await s.click()
      await snap('open')
      await click('Copy report')
      await page.getByText('Copied', { exact: true }).waitFor()
      assert.doesNotMatch(
        await page.evaluate(() => navigator.clipboard.readText()),
        /account-review\.test|\bAI\b/,
      )
      await page.locator('#address').fill('https://example.org/' + 'a'.repeat(250))
      await click('Scan URL')
      await snap('long')
      await page.locator('#address').fill('http://127.0.0.1')
      await page.locator('.liveOptions summary').click()
      await page.getByLabel('Include live checks').check()
      await click('Scan URL')
      await page.locator('.report .error').waitFor()
      if (process.env.REQUIRE_API)
        assert.match(await page.locator('.report .error').innerText(), /Only public/)
      await page.goto(base + '/notes')
      await page.getByRole('heading', { name: 'Field guide' }).waitFor()
      await snap('notes')
      for (const route of ['/email', '/sms']) {
        await page.goto(base + route)
        await click('Try an example')
        await page.locator('.examples button').first().click()
        await click(route === '/email' ? 'Scan Email' : 'Scan SMS')
        await page.locator('.verdict').waitFor()
        await snap(route.slice(1))
      }
      await page.goto(base + '/history')
      await page.locator('.history-item').first().click()
      await page.locator('.verdict').waitFor()
      await page.goto(base + '/qr')
      if (process.env.QR_TEST) {
        const buffer = await require('qrcode').toBuffer('https://example.org/test?token=private')
        await page
          .locator('input[type=file]')
          .setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer })
        await page.getByText(/Link decoded/).waitFor()
        assert.equal(
          await page.locator('#address').inputValue(),
          'https://example.org/test?token=private',
        )
        await snap('qr')
        await click('Scan URL')
        await page.locator('.verdict').waitFor()
      }
      await page.goto(base + '/batch')
      await click('Load examples')
      await click('Scan links')
      await page.locator('summary').first().click()
      await snap('batch')
      await page.goto(base + '/practice')
      await page.locator('.answer').first().click()
      await snap('practice')
      assert.deepEqual(errors, [])
      console.log(width, 'passed')
      await context.close()
    }
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
