import test from 'node:test'
import assert from 'node:assert/strict'
import { createApi } from './index.js'
test('reject extra fields, incorrect URL types, cross-origin, encoded and oversized requests before inspection', async (t) => {
  let calls = 0
  const api = createApi(() => {
    calls++
  },null)
  await new Promise((resolve) => api.listen(0, '127.0.0.1', resolve))
  t.after(() => api.close())
  const url = 'https://example.org'
  for (const [params, headers, status] of [
    [{ url, extra: true }, {}, 400],
    [{ url: [url] }, {}, 400],
    [{ url }, { origin: 'https://other.invalid' }, 403],
    [{ url }, { 'content-encoding': 'gzip' }, 415],
    [{ url: 'a'.repeat(17000) }, {}, 413],
  ]) {
    const res = await fetch('http://127.0.0.1:' + api.address().port + '/api/check-url', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify({ ...params, consent: true }),
    })
    assert.equal(res.status, status)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    assert.equal(res.headers.get('x-frame-options'), 'DENY')
  }
  assert.equal(calls, 0)
})
