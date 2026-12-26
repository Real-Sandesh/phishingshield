export const disclaimer =
  'AI can make mistakes. Treat this as guidance and verify using trusted sources.'
export const advice =
  'Avoid following the link. Open the official app or type a known website address. Contact support using independently verified details before sharing information or paying.'
export const labels = { url: 'URL', email: 'Email', sms: 'SMS' }

// Each signal contributes only once, even when a message repeats a link.
const rules = {
  hosting: [
    8,
    'Shared hosting',
    'Anyone can publish on this platform. Verify the individual site owner before trusting the address.',
  ],
  hostLogin: [
    53,
    'Sensitive wording on shared hosting',
    'The site name or path combines shared hosting with a brand or account-related wording. Verify the address independently before entering details.',
  ],
  lookalike: [
    40,
    'Possible lookalike name',
    'One character separates a hostname label from a familiar brand. Check its spelling carefully.',
  ],
  token: [
    8,
    'Account-related wording',
    'A term in the address suggests a sign-in or account action. Verify the domain before continuing.',
  ],
  slashes: [
    8,
    'Repeated path separators',
    'Double slashes inside the path can make a second address look like the destination.',
  ],
  entropy: [
    8,
    'Random-looking path segment',
    'A long segment contains unusually varied characters. This can obscure the page name or simply identify a resource.',
  ],
  redirect: [
    25,
    'Another destination in the URL',
    'A parameter points to a different host. It could redirect you there after a click. Verify both addresses independently.',
  ],
  hidden: [
    30,
    'Invisible formatting',
    'Hidden characters can change the way text looks or hide a link. Compare the normalized address with the intended site.',
  ],
  replyTo: [
    30,
    'Different reply address',
    'Replies go to a different domain from the From address. Some services do this legitimately. Check with the sender separately.',
  ],
  short: [
    30,
    'Shortened link',
    'A short link hides the final destination. Ask for the full address before deciding whether to visit.',
  ],
  suffix: [
    15,
    'Unusual domain ending',
    'This address uses an ending such as .zip, .tk, .xyz or .top. Check the full domain carefully, as the ending alone proves little.',
  ],
  idn: [
    30,
    'Internationalized domain',
    'Some non-English characters resemble familiar letters. Compare the encoded hostname with the official address.',
  ],
  ip: [
    30,
    'IP address as host',
    'A numeric address makes it harder to identify the organization behind the site.',
  ],
  disguise: [
    45,
    'Misleading subdomain',
    'The host starts with what looks like another website. The domain toward the right determines where the browser connects.',
  ],
  http: [
    15,
    'Unencrypted HTTP',
    'This address uses HTTP, so data sent over the connection could be exposed.',
  ],
  depth: [
    12,
    'Many subdomains',
    'Several layers of names can make the actual domain difficult to spot.',
  ],
  at: [
    45,
    'Address contains user information',
    'Text before @ in the address can look like a trusted site. The actual host comes after it.',
  ],
  long: [
    10,
    'Long or opaque address',
    'Very long addresses or mixed strings of letters and digits can obscure a destination. Tracking links can also look this way.',
  ],
  brand: [
    35,
    'Possible brand impersonation',
    'A familiar brand appears outside its usual domain. Check the organization’s official address independently.',
  ],
  urgent: [
    20,
    'Time pressure',
    'This message pressures you to act quickly. A short deadline or a threat can discourage verification.',
  ],
  greeting: [
    8,
    'Generic greeting',
    'A broad greeting can be reused in bulk messages. It provides little evidence that the sender knows you.',
  ],
  secrets: [
    45,
    'Credential request',
    'The message asks for login details or a security code. Sharing these could give someone access to your account.',
  ],
  payment: [
    35,
    'Payment request',
    'A request for money or gift cards deserves independent confirmation, especially when the payment is hard to reverse.',
  ],
  sender: [
    40,
    'Sender identity mismatch',
    'The displayed name or address suggests a different domain from the From address. Verify the sender using a separate channel.',
  ],
  reply: [
    35,
    'Personal details requested',
    'The sender asks you to share private information by message. Verify who is asking before you respond.',
  ],
  wallet: [
    12,
    'Digital wallet notice',
    'Wallet alerts can imitate account or KYC checks. Review notifications inside your wallet app.',
  ],
  delivery: [
    12,
    'Delivery message',
    'Unexpected parcel updates can lead to fake tracking pages or fees. Check your original order directly.',
  ],
  bank: [
    12,
    'Bank alert',
    'Banking alerts can be imitated. Check your account through your usual banking app.',
  ],
  job: [
    15,
    'Job offer',
    'Unexpected offers of easy work can lead to advance fees or identity requests. Verify the employer first.',
  ],
  scholarship: [
    15,
    'Scholarship offer',
    'A scholarship message can be used to collect fees or documents. Confirm it with the institution.',
  ],
  incomplete: [
    10,
    'Incomplete link check',
    'Some links could not be parsed or exceeded the first 50 links checked. Inspect those separately.',
  ],
}

export function summarize(type, ids) {
  if (
    typeof type !== 'string' ||
    !Object.hasOwn(labels, type) ||
    !Array.isArray(ids) ||
    ids.length > Object.keys(rules).length ||
    ids.some((id) => typeof id !== 'string' || !Object.hasOwn(rules, id))
  )
    throw new Error('Invalid report')
  const findings = [...new Set(ids)]
    .map((id) => {
      const [weight, title, detail] = rules[id]
      return {
        id,
        weight,
        title,
        detail,
        severity: weight >= 35 ? 'Danger' : weight >= 15 ? 'Warning' : 'Info',
      }
    })
    .sort((a, b) => b.weight - a.weight)
  const score = Math.min(
    100,
    findings.reduce((n, f) => n + f.weight, 0),
  )
  return { type, findings, score, level: score >= 60 ? 'High' : score >= 30 ? 'Medium' : 'Low' }
}
