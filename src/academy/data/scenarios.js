export const scenarios = [
  {
    id: 'esewa-khalti',
    title: 'Fake eSewa / Khalti Message',
    context:
      'You receive an SMS that appears to be from eSewa or Khalti. It says your digital wallet has been "temporarily suspended" due to suspicious activity and asks you to click a link to verify your identity by entering your PIN and OTP.',
    options: [
      {
        text: 'Click the link and enter your PIN and OTP to reactivate your wallet.',
        correct: false,
        feedback:
          'Incorrect. Legitimate digital wallet providers will never ask for your PIN or OTP via SMS or a link. This is a classic OTP phishing attempt.',
      },
      {
        text: 'Ignore the message and open the official eSewa/Khalti app directly to check your account status.',
        correct: true,
        feedback:
          'Correct. Always access your digital wallet through the official app or website by typing the address yourself. Never enter credentials through links in unsolicited messages.',
      },
      {
        text: 'Reply to the SMS asking for more details about the suspension.',
        correct: false,
        feedback:
          'Incorrect. Replying confirms your number is active and may encourage further scam attempts. Do not engage with suspicious messages.',
      },
    ],
  },
  {
    id: 'fake-job-offer',
    title: 'Fake Job Offer',
    context:
      'You receive an email offering you a high-paying remote job you never applied for. The sender asks you to pay a "processing fee" or "equipment deposit" via bank transfer before you can start.',
    options: [
      {
        text: 'Pay the fee immediately so you do not lose the opportunity.',
        correct: false,
        feedback:
          'Incorrect. Legitimate employers never ask job candidates to pay for processing, equipment, or training upfront. This is a common employment scam.',
      },
      {
        text: 'Research the company independently and report the email as a potential job scam.',
        correct: true,
        feedback:
          'Correct. Unsolicited job offers requesting money are almost always scams. Verify the company through official channels and report suspicious offers.',
      },
      {
        text: 'Send your personal documents and bank details to secure the position.',
        correct: false,
        feedback:
          'Incorrect. Never share personal identification or banking information with an unverified job offer. This can lead to identity theft.',
      },
    ],
  },
  {
    id: 'scholarship-scam',
    title: 'Scholarship Scam',
    context:
      'A message congratulates you on winning a scholarship you never applied for. To claim the funds, you are asked to provide your bank account details and pay a small "transfer fee".',
    options: [
      {
        text: 'Provide your bank details and pay the transfer fee to claim the scholarship.',
        correct: false,
        feedback:
          'Incorrect. Real scholarships do not require you to pay fees to receive money, nor do they award scholarships you never applied for.',
      },
      {
        text: 'Ignore the message and verify through your school\'s official financial aid office.',
        correct: true,
        feedback:
          'Correct. Consult your school\'s financial aid office or official scholarship portals before responding to any unsolicited award notification.',
      },
      {
        text: 'Forward the message to classmates so they can also claim the scholarship.',
        correct: false,
        feedback:
          'Incorrect. Sharing a suspected scam spreads the risk to others. Treat it as a potential fraud and report it instead.',
      },
    ],
  },
  {
    id: 'fake-delivery',
    title: 'Fake Delivery Notification',
    context:
      'You receive a text or email claiming a package delivery failed. It includes a link to "reschedule delivery" and asks for your address, phone number, and a small redelivery fee.',
    options: [
      {
        text: 'Click the link and pay the redelivery fee to receive your package.',
        correct: false,
        feedback:
          'Incorrect. Fake delivery notifications are widespread phishing scams. Legitimate couriers do not request payment via text message links.',
      },
      {
        text: 'Visit the courier\'s official website directly and enter your tracking number there.',
        correct: true,
        feedback:
          'Correct. If you are expecting a package, check its status on the courier\'s official site using your tracking number. Never enter payment details through unsolicited links.',
      },
      {
        text: 'Call the phone number listed in the message to resolve the issue.',
        correct: false,
        feedback:
          'Incorrect. The phone number in the message may belong to the scammer. Use contact information from the courier\'s official website instead.',
      },
    ],
  },
  {
    id: 'suspicious-email',
    title: 'Suspicious Email from "IT Support"',
    context:
      'You get an email from someone claiming to be your company\'s IT support. It says your email password has expired and includes a link to "reset your password now" before your account is locked.',
    options: [
      {
        text: 'Click the link and reset your password immediately.',
        correct: false,
        feedback:
          'Incorrect. This is likely a credential-harvesting phishing page. Clicking and entering your password hands it directly to the attacker.',
      },
      {
        text: 'Contact your IT department through their official phone number or internal ticket system to verify.',
        correct: true,
        feedback:
          'Correct. Always verify IT requests through a separate, trusted channel before taking action. Report the email to your security team.',
      },
      {
        text: 'Reply with your current password so they can reset it for you.',
        correct: false,
        feedback:
          'Incorrect. Never share your password with anyone, including IT support. Legitimate support will never ask you to email your password.',
      },
    ],
  },
];
