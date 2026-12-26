import { Link2, Mail, MessageSquare } from 'lucide-react'
// Public reference sites are plain input values. Mock destinations use reserved .test hosts.
export const urlSamples = {
  'Mock sign-in': 'http://paypal.com.account-review.test/login',
  PayPal: 'https://www.paypal.com/',
  'Nepal Rastra Bank': 'https://www.nrb.org.np/',
  'Google Help': 'https://support.google.com/',
  Wikipedia: 'https://en.wikipedia.org/wiki/PayPal',
  'Redirect parameter': 'https://links.test/continue?next=https%3A%2F%2Fwallet.test%2F',
  'URL shortener': 'https://bit.ly/',
}
export const modes = {
  url: {
    Icon: Link2,
    label: 'Website URL',
    placeholder: urlSamples['Nepal Rastra Bank'],
    samples: urlSamples,
  },
  email: {
    Icon: Mail,
    label: 'Email body or headers',
    placeholder: 'Paste the email, including the From line if available…',
    samples: {
      'Account warning':
        'From: PayPal <alerts@billing.test>\nSubject: Urgent account notice\n\nDear customer, your account will be suspended. Verify your password immediately at http://paypal.com.billing.test.',
      'Gift cards':
        'From: Team Lead <office@team-mail.test>\nPlease buy gift cards and send the codes within 10 minutes.',
      'Reply address':
        'From: Office <team@office.test>\nReply-To: office@another.test\nPlease send your full name.',
      'Meeting note': 'Hi Maya, our review is at 2 pm tomorrow. Bring your notes.',
    },
  },
  sms: {
    Icon: MessageSquare,
    label: 'SMS message',
    placeholder: 'Paste a text message here…',
    samples: {
      Wallet: 'HimalPay wallet: KYC blocked. Reply with your OTP immediately to restore access.',
      Delivery: 'Koshi Parcel: Delivery failed. Pay NPR 50 today only at https://parcel-fees.test/',
      'Job offer':
        'Pokhara Jobs: Earn NPR 5000 daily! Reply with your full name and citizenship number.',
      Scholarship: 'Himal Scholarship: Act now! Pay a registration fee of Rs 500 to claim your grant.',
      Bank: 'Peak Bank alert: Your account is locked. Send your PIN immediately.',
    },
  },
}
