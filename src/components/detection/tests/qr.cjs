const { chromium } = require('playwright-core')
const QR = require('qrcode')
const assert = require('node:assert/strict')

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(10000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const base = process.env.DETECTION_URL || 'http://localhost:5174'
    await page.goto(new URL('/qr', base).href)
    await page.locator('.qr-target').waitFor()
    page.on('request', (r) => {
      if (
        r.url().startsWith('http') &&
        (new URL(r.url()).origin !== new URL(base).origin || r.method() === 'POST')
      )
        errors.push(r.url())
    })
    const input = page.locator('input[type=file]')
    const address = page.locator('#address')
    const upload = async (buffer, name = 'test.png', mimeType = 'image/png') =>
      input.setInputFiles({ name, mimeType, buffer })
    const success = async (url) => {
      await page.getByText(/Link decoded/).waitFor()
      assert.equal(await address.inputValue(), url)
      assert.ok(await page.locator('.qr-result canvas').isVisible())
      assert.match(await page.locator('.qr-score').innerText(), /\/100/)
    }
    const link = 'https://example.org/test?token=private'
    const png = await QR.toBuffer(link)
    const [picker] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.locator('.qr-target').click(),
    ])
    await picker.setFiles({ name: 'first.png', mimeType: 'image/png', buffer: png })
    await success(link)
    await page.locator('.scanner .primary').click()
    await page.locator('.verdict').waitFor()
    await page.setViewportSize({ width: 320, height: 720 })
    await upload(await QR.toBuffer('example.org'))
    await success('example.org')
    assert.equal(await page.locator('.verdict').count(), 0)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    await upload(await QR.toBuffer('WIFI:T:WPA;S:Test;P:example-secret;;'))
    await page.getByText(/not a web link/).waitFor()
    assert.equal(await address.inputValue(), '')
    assert.ok(!(await page.locator('body').innerText()).includes('example-secret'))
    await upload(Buffer.from('invalid'))
    await page.getByText(/Unsupported image/).waitFor()
    await upload(Buffer.alloc(5242881))
    await page.getByText(/Choose a PNG/).waitFor()
    await upload(png)
    await success(link)
    await page.getByRole('button', { name: 'Remove image' }).click()
    assert.equal(await address.inputValue(), '')
    await page.evaluate(async (bytes) => {
      const image = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: 'image/png' }))
      const c = document.createElement('canvas')
      c.width = c.height = 540
      const ctx = c.getContext('2d')
      ctx.drawImage(image, 0, 0, 540, 540)
      const file = await new Promise((resolve) => c.toBlob(resolve, 'image/jpeg'))
      const data = new DataTransfer()
      data.items.add(new File([file], 'photo.jpg', { type: 'image/jpeg' }))
      document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data }))
    }, Array.from(png))
    await success(link)
    await address.fill('https://other.example')
    assert.equal(await page.locator('.qr-result').count(), 0)
    assert.deepEqual(errors, [])
    console.log(
      'QR picker, local verdict, bare domain, non-link, corrupt and oversized image, retry, removal, JPEG paste and mobile layout passed.',
    )
  } finally {
    await browser.close()
  }
})()
