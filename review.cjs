const { chromium } = require('playwright-core')
const routes = [
  '/',
  '/email',
  '/sms',
  '/qr',
  '/batch',
  '/academy/lessons',
  '/academy/quizzes',
  '/academy/scenarios',
  '/academy/lessons/intro-phishing',
  '/academy/quizzes/phishing-basics',
  '/academy/scenarios/fake-delivery',
  '/practice',
  '/dashboard',
  '/history',
  '/settings',
  '/notes',
  '/missing',
  '/scanner',
]
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    for (const width of [1280, 390, 768]) {
      const height = width === 390 ? 844 : 900
      const page = await browser.newPage({
        viewport: { width, height },
        colorScheme: width === 390 ? 'dark' : 'light',
        reducedMotion: 'reduce',
      })
      if (width === 390)
        await page.addInitScript(() => localStorage.setItem('phishingshield.theme', 'dark'))
      const sheet = await browser.newPage({
        viewport: { width: width === 390 ? 1200 : 1320, height: 900 },
      })
      const images = []
      const errors = []
      page.on('pageerror', (err) => errors.push(err.message))
      page.setDefaultTimeout(8000)
      for (const route of routes) {
        await page.goto('http://localhost:5174' + route, { waitUntil: 'domcontentloaded' })
        await page.locator('h1').first().waitFor()
        if (route === '/batch') await page.locator('#urls').waitFor()
        await page.evaluate(() => document.fonts.ready)
        if (
          (await page.locator('.tabs').count()) &&
          (await page.locator('.tabs').evaluate((el) => getComputedStyle(el).display)) !== 'flex'
        )
          errors.push('Missing scanner CSS ' + route)
        if (route === '/scanner') {
          await page.locator('#address').fill('http://paypal.com.verify.example/login')
          await page.keyboard.press('Enter')
          await page.locator('.verdict').waitFor()
        }
        if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
          errors.push(route)
        const shot = await page.screenshot({
          path: process.env.TEMP + '/review-' + width + '-' + images.length + '.png',
        })
        images.push(
          '<img width="' +
            (width === 390 ? 194 : 426) +
            '" src="data:image/png;base64,' +
            shot.toString('base64') +
            '">',
        )
      }
      await sheet.setContent(
        '<body style="display:grid;grid-template-columns:repeat(' +
          (width === 390 ? 6 : 3) +
          ',1fr);gap:6px;background:#999">' +
          images.join('') +
          '</body>',
      )
      await sheet.screenshot({ path: process.env.TEMP + '/review' + width + '.png', fullPage: true })
      console.log(width, errors)
      await page.close()
      await sheet.close()
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
