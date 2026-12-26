const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const base = process.env.DETECTION_URL || 'http://localhost:5174'
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [540, 720],
      [844, 390],
      [1024, 768],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        hasTouch: true,
        isMobile: true,
        reducedMotion: 'reduce',
      })
      page.setDefaultTimeout(8000)
      await page.goto(base)
      const button = (name) => page.getByRole('button', { name, exact: true })
      await button('Menu').tap()
      await page.locator('#navigation').getByText('Academy').tap()
      await page.locator('.curriculum').waitFor()
      await page.getByLabel('Search lessons').fill('Password')
      await page.locator('.curriculum .tile').first().tap()
      await button('Mark complete').tap()
      await page.getByText('Lesson completed').waitFor()
      await button('Use dark theme').tap()
      await button('Menu').tap()
      await page.locator('#navigation').getByText('Scanner').tap()
      await page.locator('.tabs').getByText('SMS').tap()
      await button('Try an example').tap()
      await page.locator('.examples button').first().tap()
      await button('Scan SMS').tap()
      await page.locator('.verdict').waitFor()
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      await page.close()
      console.log('Touch workflows passed', width, height)
    }
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
