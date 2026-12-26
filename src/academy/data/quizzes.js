export const quizzes = [
  {
    id: 'phishing-basics',
    title: 'Phishing Basics',
    description: 'Test your understanding of what phishing is and how it works.',
    lessonId: 'intro-phishing',
    questions: [
      {
        id: 'q1',
        question: 'What is phishing primarily designed to do?',
        options: [
          'Speed up your internet connection',
          'Steal sensitive information by impersonating a trusted source',
          'Clean your computer of viruses',
          'Improve website search rankings',
        ],
        correctAnswer: 1,
        explanation:
          'Phishing is a social engineering attack where attackers impersonate trustworthy people or organizations to steal sensitive data such as passwords and credit card numbers.',
      },
      {
        id: 'q2',
        question: 'Which of the following is a common sign of a phishing email?',
        options: [
          'A message from your best friend',
          'Urgent language threatening to close your account',
          'An email you were expecting from your bank',
          'A newsletter you subscribed to',
        ],
        correctAnswer: 1,
        explanation:
          'Phishing emails often use urgent or threatening language to pressure you into acting without thinking.',
      },
      {
        id: 'q3',
        question: 'You receive an email claiming your account will be deleted unless you click a link and log in immediately. What should you do?',
        options: [
          'Click the link and log in right away',
          'Reply with your password to verify your identity',
          'Visit the official website by typing the address manually',
          'Forward the link to all your contacts',
        ],
        correctAnswer: 2,
        explanation:
          'Never log in through links in unsolicited messages. Navigate to the official website directly to check your account status.',
      },
    ],
  },
  {
    id: 'email-spotting',
    title: 'Spotting Suspicious Emails',
    description: 'Practice identifying red flags in phishing emails.',
    lessonId: 'suspicious-emails',
    questions: [
      {
        id: 'q1',
        question: 'What does a generic greeting like "Dear Customer" suggest?',
        options: [
          'The sender definitely knows you personally',
          'It could be a mass phishing email',
          'The email is from your bank',
          'It is always safe to click links in the email',
        ],
        correctAnswer: 1,
        explanation:
          'Legitimate companies usually address you by name. Generic greetings are common in mass phishing campaigns.',
      },
      {
        id: 'q2',
        question: 'You see an email from "support@paypa1.com". What should you suspect?',
        options: [
          'It is the official PayPal support team',
          'A spoofed sender address using character substitution',
          'A typo that does not matter',
          'An email from PayPal headquarters',
        ],
        correctAnswer: 1,
        explanation:
          'Attackers often use lookalike domains with subtle character substitutions (paypa1 vs paypal) to impersonate trusted brands.',
      },
      {
        id: 'q3',
        question: 'What is the safest action when you receive an unexpected email attachment?',
        options: [
          'Open it immediately to see what it is',
          'Delete it or verify with the sender through another channel',
          'Forward it to your entire contact list',
          'Upload it to social media',
        ],
        correctAnswer: 1,
        explanation:
          'Unexpected attachments can contain malware. Verify with the sender through a trusted channel before opening anything.',
      },
    ],
  },
  {
    id: 'fake-websites',
    title: 'Identifying Fake Websites',
    description: 'Check whether you can tell real sites from fake ones.',
    lessonId: 'fake-websites',
    questions: [
      {
        id: 'q1',
        question: 'Nepal Rastra Bank publishes its website at www.nrb.org.np. Which host matches exactly?',
        options: [
          'secure-bank-login.test',
          'www.nrb.org.np',
          'www.nrb.org.np.security-login.test',
          'login-bank-verify.test',
        ],
        correctAnswer: 1,
        explanation:
          'Only www.nrb.org.np matches. In www.nrb.org.np.security-login.test, the host ends in security-login.test.',
      },
      {
        id: 'q2',
        question: 'Does the presence of HTTPS and a padlock icon guarantee a website is safe?',
        options: [
          'Yes, always',
          'No, phishing sites can also use HTTPS',
          'Only on mobile devices',
          'Only if the site is in your bookmarks',
        ],
        correctAnswer: 1,
        explanation:
          'HTTPS encrypts the connection but does not verify the identity or intentions of the site owner.',
      },
      {
        id: 'q3',
        question: 'You received an SMS with a link to "track your package". What should you do?',
        options: [
          'Click the link and enter your delivery details',
          'Ignore it or visit the courier\'s official website directly',
          'Reply with your home address',
          'Share the link with friends',
        ],
        correctAnswer: 1,
        explanation:
          'Fake delivery notifications are a common phishing tactic. Go to the courier\'s official website by typing the address yourself.',
      },
    ],
  },
];
