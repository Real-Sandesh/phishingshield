const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    for (const [width, height, theme] of [
      [1494, 730, 'dark'],
      [390, 844, 'dark'],
      [320, 600, 'light'],
      [768, 920, 'light'],
      [1280, 820, 'light'],
      [375, 812, 'light'],
      [430, 890, 'dark'],
      [1024, 768, 'dark'],
      [1440, 900, 'light'],
      [1920, 1080, 'dark'],
    ]) {
      const page = await browser.newPage({ viewport: { width, height }, colorScheme: theme })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto('http://localhost:5174/')
      await page.locator('#address').waitFor()
      assert.equal(
        await page.locator('.site.light').count(),
        1,
        'Fresh visits should default to light even on dark devices',
      )
      if (theme === 'dark') {
        await page.getByRole('button', { name: 'Use dark theme' }).click()
        await page.reload()
        await page.locator('.site.dark').waitFor()
      }
      await page.evaluate(() => Promise.allSettled(document.getAnimations().map((a) => a.finished)))
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: process.env.TEMP + '/shield-ui' + width + '.png' })
      for (const tab of ['URL', 'Email', 'SMS', 'QR code', 'Batch']) {
        await page.locator('.tabs').getByText(tab, { exact: true }).click()
        await page.locator(tab === 'Batch' ? '#urls' : '#address').waitFor()
        const bad = await page.evaluate(() =>
          [
            ...document.querySelectorAll(
              'main input:not([type=file]),main .tabs a,main button,main textarea,header a',
            ),
          ]
            .filter(
              (x) =>
                x.getBoundingClientRect().right > innerWidth + 1 || x.scrollWidth > x.clientWidth + 2,
            )
            .map((x) => x.outerHTML.slice(0, 85)),
        )
        if (bad.length) console.log('Check', width, tab, bad)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      }
      assert.deepEqual(errors, [])
      console.log(width, 'ok')
      await page.close()
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
