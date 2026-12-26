export const lessons = [
  {
    id: 'intro-phishing',
    title: 'Introduction to Phishing',
    description:
      'Learn what phishing is, how attackers deceive victims, and why it remains one of the most common cyber threats.',
    level: 'Beginner',
    duration: '8 min',
    icon: 'Fish',
    content: [
      {
        text: 'Phishing is a type of social engineering attack where an attacker impersonates a trustworthy person or organization to steal sensitive information such as passwords, credit card numbers, or personal data.',
      },
      {
        text: 'These attacks usually arrive through email, SMS, phone calls, or fake websites that look almost identical to legitimate services.',
      },
      {
        heading: 'Common phishing tactics',
      },
      {
        items: [
          {
            text: 'Spoofed email addresses that resemble real companies',
          },
          {
            text: 'Urgent messages demanding immediate action',
          },
          {
            text: 'Links to fake login pages that capture your credentials',
          },
          {
            text: 'Malicious attachments disguised as invoices or receipts',
          },
        ],
      },
      {
        heading: 'Why phishing works',
      },
      {
        text: 'Attackers exploit trust, urgency, fear, and curiosity. A well-crafted phishing message can bypass technical filters because it targets human behavior rather than software vulnerabilities.',
      },
    ],
    takeaways: [
      'Phishing targets people, not just technology.',
      'Always verify the sender before clicking links or opening attachments.',
      'Legitimate organizations will never ask for your password via email.',
    ],
  },
  {
    id: 'suspicious-emails',
    title: 'Recognizing Suspicious Emails',
    description: 'Spot the red flags in phishing emails before you click, reply, or download anything.',
    level: 'Beginner',
    duration: '10 min',
    icon: 'MailWarning',
    content: [
      {
        text: 'Email remains the most common delivery method for phishing attacks. Learning to read an email critically is your first line of defense.',
      },
      {
        heading: 'Red flags to watch for',
      },
      {
        items: [
          {
            label: 'Generic greetings:',
            text: ' "Dear Customer" instead of your name.',
          },
          {
            label: 'Urgent or threatening language:',
            text: ' "Your account will be closed in 24 hours."',
          },
          {
            label: 'Mismatched URLs:',
            text: ' Hover over links to see the real destination.',
          },
          {
            label: 'Unexpected attachments:',
            text: ' .exe, .zip, or .scr files you did not request.',
          },
          {
            label: 'Sender address spoofing:',
            text: ' support@paypa1.com instead of support@paypal.com.',
          },
        ],
      },
      {
        heading: 'Safe email habits',
      },
      {
        items: [
          {
            text: 'Do not click links in unsolicited emails.',
          },
          {
            text: 'Visit the official website by typing the address manually.',
          },
          {
            text: 'Report suspicious messages to your security team.',
          },
        ],
      },
    ],
    takeaways: [
      'Hover before you click to reveal the true URL.',
      'Urgent language is a manipulation tactic.',
      'When in doubt, contact the organization through official channels.',
    ],
  },
  {
    id: 'fake-websites',
    title: 'Identifying Fake Websites',
    description:
      'Distinguish legitimate websites from cleverly designed phishing pages built to steal your credentials.',
    level: 'Intermediate',
    duration: '12 min',
    icon: 'Globe',
    content: [
      {
        text: 'Attackers create fake websites that mimic banks, shopping sites, and login portals. These pages often use slight misspellings or subdomains to trick visitors.',
      },
      {
        heading: 'How to spot a fake website',
      },
      {
        items: [
          {
            text: 'Check the URL carefully: look for extra characters, hyphens, or misspelled domain names.',
          },
          {
            text: 'Look for HTTPS and the padlock icon, but remember that phishing sites can also use HTTPS.',
          },
          {
            text: 'Examine the site design: low-resolution images, broken layouts, or grammar errors are warning signs.',
          },
          {
            text: 'Never enter credentials on a page you reached by clicking an email or SMS link.',
          },
        ],
      },
      {
        heading: 'Verification steps',
      },
      {
        text: 'Type the official address directly into your browser, use bookmarked links, or verify through a known phone number before submitting any personal information.',
      },
    ],
    takeaways: [
      'HTTPS does not guarantee a site is legitimate.',
      'Double-check spelling in the address bar.',
      'Navigate to sensitive sites manually, never through links.',
    ],
  },
  {
    id: 'social-engineering',
    title: 'Social Engineering Attacks',
    description: 'Understand how attackers manipulate human psychology to bypass security controls.',
    level: 'Intermediate',
    duration: '10 min',
    icon: 'Users',
    content: [
      {
        text: 'Social engineering is the art of manipulating people into performing actions or divulging confidential information. Unlike technical hacking, it exploits trust, authority, and helpfulness.',
      },
      {
        heading: 'Common techniques',
      },
      {
        items: [
          {
            label: 'Pretexting:',
            text: ' Creating a fabricated scenario to obtain information.',
          },
          {
            label: 'Baiting:',
            text: ' Offering something enticing, like a free download, to deliver malware.',
          },
          {
            label: 'Tailgating:',
            text: ' Following an authorized person into a restricted area.',
          },
          {
            label: 'Vishing:',
            text: ' Voice phishing over the phone, often pretending to be tech support.',
          },
        ],
      },
      {
        heading: 'Defending against manipulation',
      },
      {
        text: "Verify identities through independent channels, question unsolicited requests for sensitive data, and follow your organization's verification procedures.",
      },
    ],
    takeaways: [
      'Social engineering exploits human psychology, not software bugs.',
      'Verify the identity of anyone requesting sensitive information.',
      'Be skeptical of urgency, authority, and too-good-to-be-true offers.',
    ],
  },
  {
    id: 'password-safety',
    title: 'Password Safety',
    description:
      'Create strong passwords, manage them securely, and understand why password reuse is dangerous.',
    level: 'Beginner',
    duration: '7 min',
    icon: 'Lock',
    content: [
      {
        text: 'Weak or reused passwords are one of the easiest ways for attackers to gain access to your accounts. Once one service is breached, attackers try the same credentials everywhere — a tactic called credential stuffing.',
      },
      {
        heading: 'Password best practices',
      },
      {
        items: [
          {
            text: 'Use long, unique passwords for every account (12+ characters).',
          },
          {
            text: 'Combine uppercase, lowercase, numbers, and symbols.',
          },
          {
            text: 'Avoid dictionary words, birthdays, and common patterns.',
          },
          {
            text: 'Use a reputable password manager to generate and store credentials.',
          },
          {
            text: 'Enable multi-factor authentication (MFA) wherever possible.',
          },
        ],
      },
      {
        heading: 'Never do this',
      },
      {
        items: [
          {
            text: 'Reuse the same password across multiple sites.',
          },
          {
            text: 'Share passwords over email, chat, or SMS.',
          },
          {
            text: 'Write passwords on sticky notes or unencrypted files.',
          },
        ],
      },
    ],
    takeaways: [
      'Use unique passwords for every account.',
      'A password manager makes strong passwords easy.',
      'Enable MFA for critical accounts.',
    ],
  },
  {
    id: 'otp-digital-wallet',
    title: 'OTP and Digital Wallet Scams',
    description: 'Protect yourself from one-time password theft and digital payment fraud.',
    level: 'Intermediate',
    duration: '9 min',
    icon: 'Smartphone',
    content: [
      {
        text: 'One-time passwords (OTPs) and digital wallets (such as eSewa, Khalti, PayPal, and Apple Pay) are convenient, but attackers have developed scams specifically to compromise them.',
      },
      {
        heading: 'Common OTP scams',
      },
      {
        items: [
          {
            label: 'OTP phishing:',
            text: ' A fake login page captures your username, password, and the OTP you enter in real time.',
          },
          {
            label: 'SIM swapping:',
            text: ' Attackers transfer your phone number to a new SIM to intercept your OTPs.',
          },
          {
            label: 'Social engineering:',
            text: ' A caller pretends to be your bank and asks you to read out the OTP "for verification."',
          },
        ],
      },
      {
        heading: 'Digital wallet safety',
      },
      {
        items: [
          {
            text: 'Never share your OTP, PIN, or biometric authentication with anyone.',
          },
          {
            text: 'Verify recipient details before sending money.',
          },
          {
            text: 'Use app locks and device-level biometrics.',
          },
          {
            text: 'Monitor transaction history regularly.',
          },
        ],
      },
    ],
    takeaways: [
      'No legitimate service will ever ask for your OTP over the phone.',
      'Treat OTPs like passwords — never share them.',
      'Verify payment recipients before confirming transfers.',
    ],
  },
  {
    id: 'safe-browsing',
    title: 'Safe Browsing Practices',
    description: 'Browse the internet securely by understanding risky behaviors and protective tools.',
    level: 'Beginner',
    duration: '8 min',
    icon: 'Browser',
    content: [
      {
        text: 'Every time you click a link, download a file, or enter information on a website, you make a security decision. Safe browsing habits reduce your exposure to phishing, malware, and tracking.',
      },
      {
        heading: 'Safe browsing habits',
      },
      {
        items: [
          {
            text: 'Keep your browser and operating system updated.',
          },
          {
            text: 'Use an ad-blocker to reduce exposure to malicious ads (malvertising).',
          },
          {
            text: 'Avoid entering sensitive data on public Wi-Fi without a VPN.',
          },
          {
            text: 'Be cautious of pop-ups claiming your device is infected.',
          },
          {
            text: 'Check download sources — only install software from official websites.',
          },
        ],
      },
      {
        heading: 'Browser security features',
      },
      {
        text: 'Enable built-in phishing and malware protection, use password autofill only from trusted managers, and review site permissions regularly.',
      },
    ],
    takeaways: [
      'Keep software updated to patch known vulnerabilities.',
      'Avoid sensitive transactions on unsecured public Wi-Fi.',
      'Trust your instincts — if a site feels wrong, leave it.',
    ],
  },
  {
    id: 'suspicious-links',
    title: 'Recognizing Suspicious Links',
    description:
      'Inspect URLs before clicking and learn the techniques attackers use to disguise malicious links.',
    level: 'Intermediate',
    duration: '9 min',
    icon: 'Link',
    content: [
      {
        text: 'Links are the most common way phishing attacks reach their victims. A single click on a malicious link can lead to credential theft, malware installation, or financial fraud.',
      },
      {
        heading: 'Link inspection techniques',
      },
      {
        items: [
          {
            text: 'Hover over links to preview the destination URL before clicking.',
          },
          {
            text: 'Watch for URL shorteners (bit.ly, tinyurl) that hide the real destination.',
          },
          {
            text: 'Look for subtle character substitutions: paypa1.com vs paypal.com.',
          },
          {
            text: 'Be wary of links in unexpected emails, SMS messages, or social media DMs.',
          },
          {
            text: 'Check for subdomain tricks: www.paypal.com.account-review.test is not PayPal.',
          },
        ],
      },
      {
        heading: 'When you click anyway',
      },
      {
        text: 'If you accidentally visit a suspicious site, do not enter any information, close the tab immediately, run a security scan, and change any passwords you may have entered.',
      },
    ],
    takeaways: [
      'Always preview a link before clicking.',
      'Shortened URLs hide the real destination.',
      'Character substitutions can spoof trusted brands.',
    ],
  },
]
