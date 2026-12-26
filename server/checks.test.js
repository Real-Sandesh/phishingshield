import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../src/components/detection/analysisEngine.js'
import { normalize, resolvePublic, trace, Blocked } from './network.js'
import { inspect, scoreChecks } from './report.js'
import { inspectPage } from './page.js'
import { intel } from './intel.js'
import { registration } from './domain.js'
import { createApi } from './index.js'
test('allowlist, shared hosting, lookalikes and lexical metrics', () => {
  assert.equal(analyze('url', 'https://www.google.com/login').score, 0)
  assert.ok(analyze('url', 'https://portfolio.vercel.app').score < 30)
  const result = analyze('url', 'https://paypal-login-verify.vercel.app')
  assert.equal(result.level, 'High')
  assert.ok(result.parsed.telemetry.hostingPlatformFlag)
  assert.ok(result.parsed.telemetry.hostnameEntropy > 0)
  assert.ok(analyze('url', 'https://paypol.net').findings.some((f) => f.id === 'lookalike'))
  for (const [address, id] of [
    ['https://8.8.8.8', 'ip'],
    ['https://xn--pple-43d.com', 'idn'],
  ])
    assert.ok(analyze('url', address).findings.some((f) => f.id === id))
})
test('reject restricted IPs, ambiguous DNS, credentials and schemes', async () => {
  for (const host of [
    '127.0.0.1',
    '169.254.169.254',
    '10.0.0.1',
    '172.17.0.1',
    '192.168.0.1',
    '[::1]',
    '[fc00::1]',
    '[fe80::2]',
    '224.0.0.1',
    '[::ffff:127.0.0.1]',
    'localhost',
    'user@test.org',
    'example.org:8000',
  ])
    assert.throws(() => normalize('http://' + host), Blocked)
  for (const u of ['file:///', 'data:text/plain,hi', 'javascript:void(0)'])
    assert.throws(() => normalize(u), Blocked)
  await assert.rejects(
    resolvePublic(new URL('https://example.org'), {
      resolve4: async () => ['8.8.8.8'],
      resolve6: async () => ['::1'],
    }),
    Blocked,
  )
})
test('redirects are individually validated and bounded', async () => {
  const first = 'https://example.org/'
  for (const location of ['http://127.0.0.1', 'http://169.254.169.254', 'file:///']) {
    const r = await trace(first, null, async (url) => ({ url, status: 302, location }))
    assert.equal(r.chain.length, 1)
    assert.match(r.stop, /Blocked/)
  }
  const loop = await trace(first, null, async (url) => ({ url, status: 301, location: url + 'a' }))
  assert.equal(loop.chain.length, 9)
})
test('static forms, hidden frames and scripts are inspected without execution', () => {
  const items = inspectPage(
    '<title>PayPal</title><form action="https://other.org"><input type="password"><textarea name="seed"></textarea></form><iframe hidden></iframe><script>atob("a")</script>',
    'https://example.org',
  )
  for (const name of [
    'Recovery phrase',
    'Password field',
    'External form',
    'Encoded or dynamic script',
    'Hidden frame',
    'Brand on unrelated site',
  ])
    assert.ok(
      items.some((c) => c.signal === name),
      name,
    )
})
test('provider hits override scores, absent keys and quotas are neutral', async () => {
  const url = 'https://example.org/'
  const none = await intel(url, null, {})
  assert.ok(none.every((c) => c.status === 'info'))
  const checks = await intel(
    url,
    null,
    { GOOGLE_SAFE_BROWSING_API_KEY: 'fake', URLHAUS_AUTH_KEY: 'fake' },
    async (target) =>
      target.includes('googleapis') ? { status: 200, body: '{"threats":[{}]}' } : { status: 429 },
  )
  assert.equal(scoreChecks(checks).score, 85)
  assert.match(checks[1].explanation, /limit/)
})
test('domain dates and redirect destination are reflected in report', async () => {
  const domain = await registration('example.org', null, async () => ({
    status: 200,
    body: JSON.stringify({
      events: [{ eventAction: 'registration', eventDate: new Date().toISOString() }],
    }),
  }))
  const end = 'https://example.org/login'
  const report = await inspect('https://example.com/', {
    trace: async (url) => ({
      chain: [
        { url, status: 301 },
        { url: end, status: 200 },
      ],
      last: { url: end, body: '<input type=password>', addresses: ['8.8.8.8'] },
    }),
    intel: async () => [],
    domain: async () => domain,
  })
  assert.equal(report.telemetry.domainAgeDays, 0)
  assert.ok(report.telemetry.originChanged)
  assert.equal(report.finalUrl, end)
  assert.ok(report.score >= 55)
})
test('HTTP handler enforces consent and cache limits locally', async (t) => {
  let calls = 0
  const app = createApi(async (url) => {
    calls++
    return { finalUrl: url, redirectChain: [] }
  },null)
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
  t.after(() => app.close())
  async function send(url, consent = true) {
    const res = await fetch('http://127.0.0.1:' + app.address().port + '/api/check-url', {
      method: 'POST',
      body: JSON.stringify({ url, consent }),
      headers: { 'content-type': 'application/json' },
    })
    return res.status
  }
  assert.equal(await send('http://127.0.0.1'), 400)
  assert.equal(await send('https://example.org', false), 400)
  assert.equal(await send('https://EXAMPLE.org'), 200)
  assert.equal(await send('https://example.org/'), 200)
  assert.equal(calls, 1)
  for (let i = 0; i < 8; i++) await send('https://example.org')
  assert.equal(await send('https://example.org'), 429)
})
