const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { tmpdir } = require('node:os')

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.setDefaultTimeout(12000)
    await page.addInitScript({ path: require.resolve('axe-core/axe.min.js') })
    await page.goto(process.env.DETECTION_URL || 'http://localhost:5174')
    const button = name => page.getByRole('button', { name, exact: true })
    const external = []
    const origin = new URL(page.url()).origin
    page.on('request', r => {
      if (r.url().startsWith('http') && (new URL(r.url()).origin !== origin || r.method() === 'POST'))
        external.push(r.url())
    })
    await page.setViewportSize({ width: 320, height: 760 })
    await button('Try an example').click()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    await page.locator('.examples button').filter({ hasText: 'Nepal Rastra Bank' }).click()
    assert.equal(await page.locator('#address').inputValue(), 'https://www.nrb.org.np/')
    await button('Scan URL').click()
    await page.locator('.verdict.Low').waitFor()
    assert.deepEqual(external, [])
    await button('Scan another').click()
    await button('Try an example').click()
    await page.locator('.examples button').first().click()
    await button('Scan URL').click()
    const report = page.locator('.report')
    await report.locator('.scoreDial').waitFor()
    assert.match(await report.innerText(), /High risk/)
    assert.ok(await report.locator('.riskHighlights li').count())
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      if (width === 320) {
        await button('Use dark theme').click()
        await page.locator('.mobileAuth select').evaluate(el => {
          el.value = 'ne'
          el.dispatchEvent(new Event('change', { bubbles: true }))
        })
        await page.getByText('जोखिम अङ्क').waitFor()
      }
      await page.evaluate(() => document.fonts.ready)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      assert.deepEqual(await page.evaluate(async () =>
        (await axe.run('.report')).violations.map(v => [v.id, v.nodes[0].target])), [])
      if (process.env.REPORT_SHOTS)
        await report.screenshot({ path: join(tmpdir(), 'shield-report-' + width + '.png') })
      console.log('Report passed', width)
    }
  } finally {
    await browser.close()
  }
})()
