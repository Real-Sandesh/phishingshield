import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze, formatReport, disclaimer } from '../analysisEngine.js'
import { reputationHandler } from '../reputationServer.js'

function check(type, text, expected) {
  const result = analyze(type, text)
  assert.deepEqual(result.findings.map((f) => f.id).sort(), expected.sort())
  return result
}
test('URL parsing, common country suffixes and query decoding', () => {
  const { parsed, score } = check('url', 'https://portal.school.edu.np/class?a=hello%20there&a=2', [])
  assert.equal(score, 0)
  assert.equal(parsed.domain, 'school.edu.np')
  assert.equal(parsed.subdomain, 'portal')
  assert.equal(parsed.path, '/class')
  assert.equal(parsed.query, 'a=hello there & a=2')
})
test('domain display respects multi-level education suffixes, hosting tenants and IPs', () => {
  for (const [host, domain, subdomain] of [
    ['www.nrb.org.np', 'nrb.org.np', 'www'],
    ['portal.school.k12.ca.us', 'school.k12.ca.us', 'portal'],
    ['docs.learner.github.io', 'learner.github.io', 'docs'],
    ['127.0.0.1', '127.0.0.1', ''],
  ]) {
    const { parsed } = analyze('url', 'https://' + host + '/')
    assert.equal(parsed.domain, domain)
    assert.equal(parsed.subdomain, subdomain)
  }
})
test('host deception and score cap', () => {
  assert.equal(
    check('url', 'http://paypal.com.evil.xyz', ['http', 'disguise', 'brand', 'suffix']).score,
    100,
  )
  check('url', 'https://user@127.0.0.1', ['at', 'ip'])
  check('url', 'https://[::1]/', ['ip'])
  check('url', 'https://a.b.c.test.zip/ab1234567890abcdefghijkl', ['long', 'depth', 'suffix', 'entropy'])
  check('url', 'https://аpple.example', ['idn'])
  check('url', 'https://xn--pple-43d.example', ['idn'])
  check('url', 'https://paypal.com/?name=a@b.com', [])
})
test('empty and invalid inputs', () => {
  for (const type of ['url', 'email', 'sms']) assert.throws(() => analyze(type, '  '))
  for (const url of [
    'not a link',
    'https://',
    'ftp://example.org',
    'https://a..org',
    'javascript:alert(1)',
    'x'.repeat(5000),
  ])
    assert.throws(() => analyze('url', url))
})
test('sender, credentials, money and repeated links', () => {
  check(
    'email',
    'From: PayPal <x@billing.example>\nDear customer, act now and verify your password. Buy gift cards.',
    ['sender', 'brand', 'greeting', 'urgent', 'secrets', 'payment'],
  )
  check('email', 'From: PayPal <x@paypal.com>\nNever share your password.', [])
  assert.equal(check('email', 'https://bit.ly/demo https://bit.ly/demo', ['short']).score, 30)
})
test('SMS themes and private report', () => {
  const result = check('sms', 'Wallet blocked! Reply with your OTP 123456', [
    'wallet',
    'urgent',
    'reply',
    'secrets',
  ])
  const report = formatReport(result)
  assert.ok(report.includes(disclaimer))
  assert.ok(!report.includes('123456'))
  check('sms', 'Bank parcel delivery, job offer and scholarship', [
    'bank',
    'delivery',
    'job',
    'scholarship',
  ])
  check('sms', 'See you tomorrow', [])
})
test('reputation uses only consented report lookups and forwards quota failures', async (t) => {
  const key = process.env.VT_API_KEY
  t.after(() => {
    if (key === undefined) delete process.env.VT_API_KEY
    else process.env.VT_API_KEY = key
  })
  delete process.env.VT_API_KEY
  const fetchMock = t.mock.fn(async () => ({ ok: false, status: 429 }))
  async function run(consent) {
    const req = Object.assign([JSON.stringify({ consent, url: 'https://example.org/' })], {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
    })
    let status
    await reputationHandler(
      req,
      {
        writeHead: (code) => {
          status = code
        },
        end() {},
      },
      fetchMock,
    )
    return status
  }
  assert.equal(await run(true), 503)
  process.env.VT_API_KEY = 'fake'
  assert.equal(await run(false), 400)
  assert.equal(fetchMock.mock.callCount(), 0)
  assert.equal(await run(true), 429)
  assert.equal(fetchMock.mock.callCount(), 1)
  assert.ok(fetchMock.mock.calls[0].arguments[0].startsWith('https://www.virustotal.com/api/v3/urls/'))
})
