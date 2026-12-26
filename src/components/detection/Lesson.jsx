import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

const lessons = {
  url: [
    'Read a URL',
    'Select a part of the address to inspect it.',
    [
      ['https://', 'Protocol', 'HTTPS encrypts the connection. A scam site can also use HTTPS.'],
      [
        'bank.',
        'Subdomain',
        'The site owner can choose this prefix. A familiar name here can be misleading.',
      ],
      [
        'account-review.test',
        'Domain',
        'This is the domain you would visit. The word “bank” before it is just a subdomain.',
      ],
      ['/login', 'Path', 'The path names a page. Anyone can call a page “login”.'],
    ],
  ],
  email: [
    'Read a sender',
    'Select part of the sender line to inspect it.',
    [
      ['Support ', 'Display name', 'Anyone can set a familiar display name.'],
      ['<help@', 'Mailbox', 'A generic mailbox such as help does not verify the sender.'],
      [
        'billing.test',
        'Sender domain',
        'Compare this domain with the service you know. A matching From address alone cannot authenticate a sender.',
      ],
      ['>', 'Address format', 'Angle brackets separate the mailbox from the name.'],
    ],
  ],
  sms: [
    'Read a text',
    'Select a phrase to inspect the message.',
    [
      ['Wallet ', 'Claim', 'A familiar service name can be copied.'],
      ['locked! ', 'Pressure', 'The threat of losing access can rush your decision.'],
      ['Send OTP', 'Credential request', 'A one-time code can unlock an account. Keep it to yourself.'],
    ],
  ],
}
export default function Lesson({ type }) {
  const [idx, setIdx] = useState(2)
  const [name, subtitle, parts] = lessons[type]
  return (
    <section className="lesson">
      <h2>{name}</h2>
      <p>{subtitle}</p>
      <div className="sheet">
        <div className="anatomy">
          {parts.map(([part, title], i) => (
            <button
              key={title}
              aria-label={part + ' ' + title}
              aria-pressed={idx === i}
              onClick={() => setIdx(i)}
            >
              {part}
            </button>
          ))}
        </div>
        <div className="lesson-copy" aria-live="polite">
          <h3>{parts[idx][1]}</h3>
          <p>{parts[idx][2]}</p>
        </div>
        <Link className="text-link" to="/practice">
          Try a challenge <ArrowUpRight size={16} />
        </Link>
      </div>
    </section>
  )
}
