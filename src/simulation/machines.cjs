const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 840 } })
    const issues = []
    const origin = process.env.DETECTION_URL || 'http://localhost:5174'
    context.on('page', (p) => p.on('pageerror', (e) => issues.push(e.message)))
    context.on('request', (req) => {
      if (
        req.url().startsWith('http') &&
        (new URL(req.url()).origin !== origin || req.method() !== 'GET')
      )
        issues.push(req.url())
    })
    context.setDefaultTimeout(8000)
    const p = await context.newPage()
    const click = (p, name) => p.getByRole('button', { name, exact: true }).click()
    const snap = (name) =>
      p.screenshot({ path: process.env.TEMP + '/shield-machines' + name + '.png', fullPage: true })
    await p.goto(origin + '/simulation')
    await p.locator('.vm-setup select').last().selectOption('prize')
    await click(p, 'Start simulation')
    const [second] = await Promise.all([context.waitForEvent('page'), p.getByText('Pop out').click()])
    await second.getByRole('button', { name: 'Paste', exact: true }).waitFor()
    const other = await context.newPage()
    await other.route('**/api/auth/session', route =>
      route.fulfill({ json: { configured: false, user: { name: 'Other' }, storageId: 'other' } }))
    await other.goto(second.url())
    await other.getByText('Waiting for VM 1').waitFor()
    await click(second, 'Paste')
    await click(second, 'Go')
    await p.locator('.vm-demo').waitFor()
    assert.equal(await second.locator('.vm-demo input[type=password]').count(), 0)
    await click(second, 'Use demo account')
    await p.getByText('Simulate sign-in').waitFor()
    await snap('Running')
    await click(second, 'Simulate sign-in')
    await p.getByText('Demo record received').waitFor()
    assert.ok(await other.getByText('Waiting for VM 1').isVisible())
    assert.equal(await other.locator('.vm-demo').count(), 0)
    await other.close()
    await snap('Record')
    assert.equal(await p.locator('.vm-record li').count(), 5)
    await click(p, 'Reset simulation')
    await second.getByText('Waiting for VM 1').waitFor()
    await click(p, 'Start simulation')
    await second.close()
    const [participant] = await Promise.all([
      context.waitForEvent('page'),
      p.getByText('Pop out').click(),
    ])
    await participant.setViewportSize({ width: 320, height: 710 })
    await click(participant, 'Paste')
    await click(participant, 'Go')
    const field=participant.getByLabel('Practice email')
    const submit=participant.getByRole('button',{name:'Submit',exact:true})
    await field.fill('river@example.org')
    await participant.getByLabel('Practice ID').fill('learner_99')
    assert.ok(await submit.isDisabled())
    await field.fill('river.fox@example.invalid')
    assert.ok(await participant.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await submit.click()
    await p.getByText('Demo record received').waitFor()
    assert.doesNotMatch(await p.locator('.vm-record').innerText(), /river|learner_99/)
    await click(p, 'Reset simulation')
    await participant.close()
    await click(p, 'Use dark theme')
    for (const lang of ['en', 'ne']) {
      await p.setViewportSize({ width: 1280, height: 840 })
      await p.locator('.desktopAuth select').selectOption(lang)
      await p.locator('.vm-setup select').first().selectOption('microsoft')
      await p.locator('.vm-setup select').last().selectOption('copyright')
      for (const step of ['start', 'copy', 'go', 'report']) {
        if (step === 'start') await p.locator('.sim-controls .primary').click()
        if (step === 'copy') await p.locator('.vm-link button').click()
        if (step === 'go') await p.locator('.vm-toolbar .primary').click()
        if (step === 'report') await p.locator('.vm-demo .vm-report').click()
        for (const width of [1280, 1151, 1024, 821, 768, 640, 390, 320]) {
          await p.setViewportSize({ width, height: 800 })
          const bad = await p.evaluate(() =>
            [...document.querySelectorAll('html,.bar,.sim-box,.vm-toolbar,.vm-record')]
              .filter((n) => n.scrollWidth > n.clientWidth + 1)
              .map((n) => n.className || n.tagName),
          )
          if (bad.length) issues.push({ width, step, lang, bad })
          if (width === 390 && step === 'go') await snap(lang + 'Mobile')
        }
      }
      await p.locator('.sim-controls button').last().click()
    }
    assert.deepEqual(issues, [])
    console.log(
      'Two-tab address handoff, demo submission, event record, reset, report and responsive checks passed',
    )
  } finally {
    await browser.close()
  }
})()
