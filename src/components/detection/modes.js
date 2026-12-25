import { Link2, Mail, MessageSquare } from 'lucide-react'
export const modes = {
  url: {
    Icon: Link2,
    label: 'Website URL',
    placeholder: 'https://example.com',
    samples: {
      'Deceptive domain': 'http://paypal.com.verify.example/login',
      'Short link': 'https://bit.ly/demo-only',
      'Redirect parameter': 'https://go.example/continue?next=https%3A%2F%2Fwallet.example%2F',
      'Standard URL': 'https://www.example.org/help?lang=en',
    },
  },
  email: {
    Icon: Mail,
    label: 'Email body or headers',
    placeholder: 'Paste the email, including the From line if available…',
    samples: {
      'Account warning':
        'From: PayPal <alerts@billing.example>\nSubject: Urgent account notice\n\nDear customer, your account will be suspended. Verify your password immediately at http://paypal.com.billing.example.',
      'Gift cards':
        'From: Team Lead <office@example.org>\nPlease buy gift cards and send the codes within 10 minutes.',
      'Reply address':
        'From: Office <team@office.example>\nReply-To: office@another.example\nPlease send your full name.',
      'Meeting note': 'Hi Maya, our review is at 2 pm tomorrow. Bring your notes.',
    },
  },
  sms: {
    Icon: MessageSquare,
    label: 'SMS message',
    placeholder: 'Paste a text message here…',
    samples: {
      Wallet: 'HimalPay wallet: KYC blocked. Reply with your OTP immediately to restore access.',
      Delivery: 'Koshi Parcel: Delivery failed. Pay NPR 50 today only at https://bit.ly/demo-only',
      'Job offer':
        'Pokhara Jobs: Earn NPR 5000 daily! Reply with your full name and citizenship number.',
      Scholarship: 'Himal Scholarship: Act now! Pay a registration fee of Rs 500 to claim your grant.',
      Bank: 'Peak Bank alert: Your account is locked. Send your PIN immediately.',
    },
  },
}
