import test from 'node:test'
import assert from 'node:assert/strict'
import { filteredDns } from './filteredDns.js'
test('Filtered DNS only sends the host and treats missing data as unknown', async () => {
  const calls = []
  const mock =
    (address, status = 200) =>
    async (endpoint) => {
      calls.push(endpoint)
      return { status, body: JSON.stringify({ Status: 0, Answer: [{ type: 1, data: address }] }) }
    }
  const url = 'https://example.org/private'
  for (const value of [
    url + '?token=secret',
    'https://localhost',
    'http://127.0.0.1',
    url + '#secret',
  ]) {
    assert.equal((await filteredDns(value, null, mock('0.0.0.0'))).status, 'info')
  }
  assert.equal(calls.length, 0)
  assert.equal((await filteredDns(url, null, mock('0.0.0.0'))).status, 'warn')
  assert.equal(calls[0], 'https://security.cloudflare-dns.com/dns-query?name=example.org&type=A')
  assert.equal((await filteredDns(url, null, mock('8.8.8.8'))).status, 'pass')
  for (const get of [
    mock('127.0.0.1'),
    mock('', 429),
    async () => {
      throw Error()
    },
    mock(''),
  ]) {
    const check = await filteredDns(url, null, get)
    assert.equal(check.status, 'info')
    assert.equal(check.scoreImpact, 0)
  }
})
