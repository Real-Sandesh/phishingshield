const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  const origin = process.env.DETECTION_URL || 'http://localhost:5174'
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 860 } })
    p.setDefaultTimeout(7000)
    const issues = []
    p.on('pageerror', (error) => issues.push(error.message))
    p.on('request', (req) => {
      if (
        req.url().startsWith('http') &&
        (new URL(req.url()).origin !== origin || req.method() === 'POST')
      )
        issues.push(req.url())
    })
    await p.goto(origin)
    await p.locator('header nav a[href="/simulation"]').click()
    await p.getByRole('button', { name: 'Spot the signs' }).click()
    await p.locator('.sim-wait').waitFor()
    await p.evaluate(() => document.fonts.ready)
    const shot = (name) =>
      p.screenshot({ path: process.env.TEMP + '/shield-sim' + name + '.png', fullPage: true })
    await shot('Start')
    const click = (name) => p.getByRole('button', { name, exact: true }).click()
    await p.locator('.sim select').last().selectOption('verify')
    await click('Start simulation')
    await click('Compare address')
    assert.deepEqual(await p.locator('.sim-hosts strong').allTextContents(), [
      'www.instagram.com',
      'www.instagram.com.account-review.test',
    ])
    assert.equal(await p.locator('.sim-hosts a').count(), 0)
    await shot('Running')
    await click('Report phishing')
    await p.locator('.sim-round h3.success').waitFor()
    assert.equal(await p.locator('.sim-score strong').innerText(), '1 / 1')
    await click('Next round')
    await click('Stop')
    assert.equal(await p.locator('.sim-score strong').innerText(), '1 / 1')
    await click('Back to setup')
    await p.locator('.sim select').last().selectOption('summary')
    await click('Start simulation')
    await click('Report phishing')
    await p.locator('.sim-round h3.warn').waitFor()
    await click('Play again')
    await click('Looks routine')
    await p.locator('.sim-round h3.success').waitFor()
    await p.locator('.sim-round a').click()
    await p.locator('.reader article').waitFor()
    await p.locator('header nav a[href="/dashboard"]').click()
    assert.match(await p.locator('.labShortcut').innerText(), /2 \/ 3/)
    await p.locator('.labShortcut').click()
    await click('Spot the signs')
    await p.locator('.sim-wait').waitFor()
    await click('Use dark theme')
    for (const lang of ['en', 'ne']) {
      await p.setViewportSize({ width: 1440, height: 860 })
      await p.locator('.desktopAuth select').selectOption(lang)
      await p.locator('.sim select').first().selectOption('microsoft')
      await p.locator('.sim select').last().selectOption('copyright')
      for (const phase of ['idle', 'running', 'ended']) {
        if (phase === 'running') await p.locator('.sim-controls .primary').click()
        if (phase === 'ended') await p.locator('.sim-choices button').first().click()
        await p.evaluate(() => document.fonts.ready)
        for (const width of [1440, 1291, 1241, 1151, 1024, 821, 768, 580, 390, 320]) {
          await p.setViewportSize({ width, height: 810 })
          const overflow = await p.evaluate(() =>
            [...document.querySelectorAll('html,.bar,.sim-box,.sim-round,.sim-message,footer')]
              .filter((n) => n.scrollWidth > n.clientWidth + 1)
              .map((n) => n.className || n.tagName),
          )
          if (overflow.length) issues.push([phase, width, lang, overflow])
          if (width === 390 && phase === 'ended') await shot(lang + 'Mobile')
          if (width === 1241 && phase === 'running') await shot(lang + 'Dark')
        }
      }
      await p.locator('.sim-controls button').last().click()
    }
    await p.locator('.menu').click()
    await p.locator('header nav a[href="/simulation"]').waitFor()
    assert.deepEqual(issues, [])
    console.log(
      'Simulation navigation, report outcomes, score, reset, stop, Academy and Dashboard links, mobile menu and 10 widths in English and Nepali passed',
    )
  } finally {
    await browser.close()
  }
})()
