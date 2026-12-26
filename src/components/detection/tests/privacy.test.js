import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyze, formatReport } from '../analysisEngine.js'
import { canShare, validCount } from '../sharing.js'
import { readHistory, saveHistory } from '../history.js'
import { reputationHandler } from '../reputationServer.js'
test('defanged URLs and redirects are inspected without opening a link', () => {
  const r = analyze('url', 'hxxps://go[.]example/login?next=https%3A%2F%2Fbilling.example%2Ftoken')
  assert.ok(r.normalized)
  assert.equal(r.parsed.domain, 'go.example')
  assert.deepEqual(r.parsed.targets, ['billing.example'])
  assert.equal(r.findings[0].id, 'redirect')
  assert.ok(!formatReport(r).includes('billing.example'))
})
test('embedded links, reply addresses and hidden characters', () => {
  const r = analyze(
    'email',
    'From: A <a@agency.example>\nReply-To: B <b@elsewhere.example>\nVisit hxxps://bit[.]ly/demo or https://news.example\u200B/',
  )
  assert.deepEqual(r.hosts, ['bit.ly', 'news.example'])
  assert.deepEqual(r.findings.map((f) => f.id).sort(), ['hidden', 'replyTo', 'short'])
})
test('history is redacted and malformed data is rejected', (t) => {
  let raw
  const existing = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => raw,
      setItem: (_, v) => {
        raw = v
      },
    },
  })
  t.after(() => {
    if (existing) Object.defineProperty(globalThis, 'localStorage', existing)
    else delete globalThis.localStorage
  })
  const r = analyze('url', 'https://sensitive.example/private?key=secret')
  assert.equal(saveHistory('alice', [{ ...r, time: 1700000000000 }]), true)
  assert.deepEqual(readHistory(), [])
  assert.equal(saveHistory(null, [r]), false)
  assert.deepEqual(Object.keys(JSON.parse(raw)[0]), ['time', 'type', 'ids'])
  assert.equal(readHistory('alice')[0].score, r.score)
  for (raw of [
    '{',
    '[{"time":1,"type":["url"],"ids":[]}]',
    '[{"time":1,"type":"email","ids":["constructor"]}]',
  ])
    assert.deepEqual(readHistory('alice'), [])
})
test('sensitive and internal addresses are ineligible for external checks', () => {
  for (const address of [
    'localhost',
    '[::1]',
    '192.168.0.1',
    'intranet.local',
    'files.internal',
    'user:pass@example.org',
    'example.org/path?token=value',
    'example.org/#secret',
    'example.org:8080',
  ])
    assert.equal(canShare('https://' + address), false)
  assert.ok(canShare('https://example.org/'))
  assert.ok(!validCount(-1))
  assert.ok(!validCount('5'))
})
test('server rejects cross-site requests and oversized inputs before a lookup', async (t) => {
  const key = process.env.VT_API_KEY
  t.after(() => {
    if (key === undefined) delete process.env.VT_API_KEY
    else process.env.VT_API_KEY = key
  })
  process.env.VT_API_KEY = 'fake'
  const stub = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('unexpected fetch')
  })
  for (const [site, body, expected] of [
    ['cross-site', '{}', 403],
    ['same-origin', 'a'.repeat(9000), 413],
    ['same-origin', '{"consent":true,"url":"https://example.org/?id=private"}', 400],
  ]) {
    let status
    const req = Object.assign([body], {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'sec-fetch-site': site },
    })
    await reputationHandler(req, {
      writeHead: (code) => {
        status = code
      },
      end() {},
    })
    assert.equal(status, expected)
  }
  assert.equal(stub.mock.callCount(), 0)
})
