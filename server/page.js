import { parse } from 'parse5'
import { getDomain } from 'tldts'
import { brands, belongs } from '../src/components/detection/signals.js'

export function inspectPage(html, url) {
  const root = new URL(url)
  const site = (host) => getDomain(host, { allowPrivateDomains: true }) || host
  const matched = new Map()
  const flag = (signal, scoreImpact, explanation) =>
    matched.set(signal, {
      category: 'Page Content',
      signal,
      status: scoreImpact >= 30 ? 'fail' : 'warn',
      scoreImpact,
      explanation,
    })
  const stack = [parse(html)]
  let base = root
  const forms = []
  const text = []
  while (stack.length) {
    const node = stack.pop()
    const tag = node.tagName
    const attrs = Object.fromEntries((node.attrs || []).map((a) => [a.name, a.value]))
    if (tag === 'base' && attrs.href && base === root) {
      try {
        base = new URL(attrs.href, root)
      } catch {
        /* Invalid base ignored. */
      }
    }
    if (tag === 'form') forms.push(attrs.action)
    if (tag === 'button' && 'formaction' in attrs) forms.push(attrs.formaction)
    if (tag === 'input' || tag === 'textarea') {
      const desc = [
        attrs.type,
        attrs.name,
        attrs.id,
        attrs.autocomplete,
        attrs.placeholder,
        attrs['aria-label'],
      ].join(' ')
      if (/password|passwd/i.test(desc))
        flag('Password field', 12, 'The page asks for a password. Verify the site before signing in.')
      if (/otp|one.time|verification.code|auth.code/i.test(desc))
        flag('One-time code field', 18, 'The page may collect a verification code.')
      if (/cc-number|card.?number|credit.?card|cvv|cvc|cc-csc/i.test(desc))
        flag('Payment details', 20, 'A field appears to request a card number or security code.')
      if (/seed|mnemonic|recovery.?phrase/i.test(desc))
        flag('Recovery phrase', 60, 'A page requests wallet recovery information. Do not disclose it.')
    }
    if (
      tag === 'iframe' &&
      ('hidden' in attrs ||
        attrs.width === '0' ||
        attrs.height === '0' ||
        /display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0\b/i.test(attrs.style || ''))
    )
      flag(
        'Hidden frame',
        15,
        'An embedded page is hidden. Some legitimate tracking tools also do this.',
      )
    if (tag === 'meta' && attrs['http-equiv']?.toLowerCase() === 'refresh')
      flag(
        'Timed navigation',
        15,
        'A meta refresh can change the destination after loading. It was not followed.',
      )
    if (tag === 'script') {
      const code = node.childNodes.map((c) => c.value).join('')
      if (/eval\s*\(|atob\s*\(|fromCharCode\s*\(|(?:\\x[a-f0-9]{2}){6}/i.test(code))
        flag(
          'Encoded or dynamic script',
          12,
          'Inline script contains encoding or dynamic execution patterns. No code was run.',
        )
      if (/contextmenu|devtools|keyCode\s*={2,3}\s*123|['"]F12['"]/i.test(code))
        flag(
          'Browser control script',
          10,
          'A script references actions sometimes used to prevent inspection.',
        )
      continue
    }
    if (tag === 'style' || tag === 'noscript') continue
    if (node.nodeName === '#text') text.push(node.value)
    const children = node.childNodes || []
    for (let i = children.length - 1; i >= 0; i--) stack.push(children[i])
  }
  for (const action of forms) {
    if (!action?.trim()) {
      flag(
        'Implicit form destination',
        3,
        'A form has no explicit destination. This often submits to the same page.',
      )
      continue
    }
    try {
      const target = new URL(action, base)
      if (!['http:', 'https:'].includes(target.protocol))
        flag('Unusual form destination', 32, 'A form uses email or another non-web protocol.')
      else if (site(target.hostname) !== site(root.hostname))
        flag('External form', 35, 'Submitted data could be sent to a different site.')
      else if (root.protocol === 'https:' && target.protocol === 'http:')
        flag('Unencrypted form', 35, 'The form sends data over HTTP.')
    } catch {
      flag('Invalid form destination', 8, 'A form action could not be resolved.')
    }
  }
  const visible = text.join(' ').toLowerCase()
  if (
    Object.entries(brands).some(
      ([name, domain]) =>
        !belongs(root.hostname, domain) && new RegExp('\\b' + name + '\\b').test(visible),
    )
  ) {
    const shared = site(root.hostname) !== getDomain(root.hostname)
    flag(
      'Brand on unrelated site',
      shared ? 48 : 20,
      'Visible text names a brand outside its usual domain. This may be a reference or an impersonation.',
    )
  }
  return [...matched.values()]
}
