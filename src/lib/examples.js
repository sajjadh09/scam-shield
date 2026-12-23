// Real-world style examples (names and numbers made up) for quick demos.
export const EXAMPLES = [
  {
    label: 'Fake bank alert',
    text: 'Dear Customer, your account has been BLOCKED due to unauthorized login. Verify your BVN and OTP immediately at http://gtbank-secure-verify.xyz or your account will be closed within 24 hours.',
  },
  {
    label: 'Fake delivery fee',
    text: 'DHL: Your parcel is on hold at our warehouse. Pay a small delivery fee of $1.99 to release it today: https://dhl-parcel-redelivery.top/pay',
  },
  {
    label: 'Job / task scam',
    text: 'Hello! We are hiring for a part-time job, no experience needed. Earn $300 daily doing simple tasks like rating products. Contact our recruiter on Telegram @HR_Amanda_jobs to start today!',
  },
  {
    label: 'Crypto doubling',
    text: 'Invest $100 and get $1,000 in 48 hours! Guaranteed profit with our forex and bitcoin plan. Risk-free. Send USDT to the wallet address below and DM me for proof.',
  },
  {
    label: 'Wrong number opener',
    text: 'Hi, is this Dr. Michael? We met at the conference last week. Sorry, wrong number maybe? You seem nice, can we be friends? Message me on WhatsApp.',
  },
  {
    label: 'Tax refund phishing',
    text: 'Final notice from IRS tax office: Your unclaimed tax refund of $642 expires today. Confirm your card number and login details at https://irs-refund-claim.click',
  },
  {
    label: 'Normal message',
    text: 'Hey, it\'s Tunde from class. Are we still meeting at the library at 4pm to finish the group assignment? I\'ll bring the printed notes.',
  },
];

// "Spot the scam" training quiz. answer: true = scam.
export const QUIZ = [
  {
    channel: 'SMS · Amazon',
    text: 'Amazon: Your order #112-4471 has shipped and will arrive Thursday. Track it in the Amazon app.',
    answer: false,
    why: 'No link to tap, no request for money or codes, and it sends you to the official app.',
  },
  {
    channel: 'SMS · Unknown number',
    text: 'Congratulations! Your number has won ₦5,000,000 in the MTN anniversary promo. Pay ₦10,000 processing fee to claim.',
    answer: true,
    why: 'You can\'t win a draw you never entered, and real prizes never ask you to pay a fee.',
  },
  {
    channel: 'WhatsApp · Unsaved number',
    text: 'Hi Mum, I dropped my phone in the toilet. This is my new number. Can you send me money for rent today? I\'ll pay back tomorrow.',
    answer: true,
    why: 'Classic "Hi Mum" scam: new number, urgent money request. Call the old number to check.',
  },
  {
    channel: 'Email · Billing Alert',
    text: 'Your Netflix payment failed. Update your card at netfIix-billing.com within 24 hours to avoid suspension.',
    answer: true,
    why: 'Look closely: "netfIix" uses a capital I instead of an L. Lookalike site plus a deadline.',
  },
  {
    channel: 'SMS · Clinic',
    text: 'Reminder: Your dentist appointment is tomorrow at 10:00 AM. Reply C to confirm or call the clinic to reschedule.',
    answer: false,
    why: 'It asks for nothing sensitive and offers you a normal way to contact them.',
  },
  {
    channel: 'Phone / SMS · Fraud Team',
    text: 'This is the bank fraud team. We noticed a suspicious transfer. Please read us the 6-digit code we just sent you so we can cancel it.',
    answer: true,
    why: 'Banks never ask for your OTP. Anyone asking for the code is trying to take your money.',
  },
  {
    channel: 'Telegram · Recruiter',
    text: 'Part-time remote work! Earn $250/day liking YouTube videos. No experience needed. Send a small registration fee of $20 to activate your worker account.',
    answer: true,
    why: 'Real employers never charge a registration or activation fee to start working.',
  },
  {
    channel: 'WhatsApp · Friend',
    text: 'Hey, are you free for lunch on Friday after lab? My brother is visiting and wants to check out the new spot near campus.',
    answer: false,
    why: 'Ordinary personal message with no urgency, secrecy, suspicious link, or request for money.',
  },
];

export const LANGUAGES = [
  'English', 'French', 'Spanish', 'Portuguese', 'Arabic', 'Hindi', 'Urdu', 'Bengali',
  'Swahili', 'Hausa', 'Yoruba', 'Igbo', 'Amharic', 'Indonesian', 'Tagalog', 'Chinese', 'Russian', 'Uzbek',
];

export const SPEECH_LANGS = {
  English: 'en-US',
  French: 'fr-FR',
  Spanish: 'es-ES',
  Portuguese: 'pt-BR',
  Arabic: 'ar-SA',
  Hindi: 'hi-IN',
  Urdu: 'ur-PK',
  Bengali: 'bn-BD',
  Swahili: 'sw-KE',
  Hausa: 'ha-NG',
  Yoruba: 'yo-NG',
  Igbo: 'ig-NG',
  Amharic: 'am-ET',
  Indonesian: 'id-ID',
  Tagalog: 'fil-PH',
  Chinese: 'zh-CN',
  Russian: 'ru-RU',
  Uzbek: 'uz-UZ',
};

export const PLAYBOOK_CATEGORIES = ['All', 'Banking & Codes', 'Jobs & Crypto', 'Delivery & Prizes', 'Impersonation'];

export const PLAYBOOK = [
  {
    id: 'bank-otp',
    title: 'Fake Bank Alert & OTP Theft',
    category: 'Banking & Codes',
    summary: 'Pretends your account is locked or hacked so you panic and hand over a 6-digit code, PIN, BVN, or login.',
    signs: [
      'Urgent threat: "blocked in 24 hours" or "unauthorized login".',
      'Asks for an OTP, verification code, PIN, or card number.',
      'Links to a lookalike address ending in .xyz, .top, or .click.',
    ],
    rule: 'No bank or payment app will ever ask you to read back an OTP or password.',
    example: 'Dear Customer, your account has been BLOCKED due to unauthorized login. Verify your BVN and OTP immediately at http://gtbank-secure-verify.xyz or your account will be closed within 24 hours.',
  },
  {
    id: 'hi-mum',
    title: 'Family Emergency ("Hi Mum")',
    category: 'Impersonation',
    summary: 'A stranger texts from an unknown number pretending to be your child, parent, or close friend who lost their phone.',
    signs: [
      'Opens with "this is my new number" or "dropped my phone".',
      'Quickly asks for urgent rent, hospital, or bill money.',
      'Avoids voice calls or pushes you to reply only on WhatsApp.',
    ],
    rule: 'Always call the family member on their saved old number before sending a penny.',
    example: 'Hi Mum, I dropped my phone and lost all my contacts. This is my new number. Urgent favor: can you transfer $280 for rent today? I will pay you back tomorrow, please keep it between us.',
  },
  {
    id: 'delivery-fee',
    title: 'Fake Parcel Delivery Fee',
    category: 'Delivery & Prizes',
    summary: 'Claims a package is stuck in customs or at a warehouse until you pay a tiny "$1.99" fee via a phishing page.',
    signs: [
      'Small fee creates low hesitation while capturing your full card details.',
      'Uses generic sender names or misspelled courier URLs.',
      'Asks you to re-enter your address and card number today.',
    ],
    rule: 'Track deliveries only inside the courier\'s official website or mobile app.',
    example: 'DHL: Your parcel is on hold at our warehouse. Pay a small delivery fee of $1.99 to release it today: https://dhl-parcel-redelivery.top/pay',
  },
  {
    id: 'task-job',
    title: 'Remote "Task" & Fake Job Offers',
    category: 'Jobs & Crypto',
    summary: 'Promises high daily pay for simple tasks like liking posts or rating products, then demands "activation" or deposit fees.',
    signs: [
      'Unrealistic pay with zero experience or interview required.',
      'Moves immediately to Telegram or WhatsApp recruiters.',
      'Eventually asks you to pay to unlock withdrawals or earnings.',
    ],
    rule: 'Legitimate employers pay you—you never pay a fee to get hired or unlock wages.',
    example: 'Hello! We are hiring for a part-time job, no experience needed. Earn $300 daily doing simple tasks like rating products. Contact our recruiter on Telegram @HR_Amanda_jobs to start today!',
  },
  {
    id: 'crypto-double',
    title: 'Crypto & Investment Doubling',
    category: 'Jobs & Crypto',
    summary: 'Guarantees fast, risk-free returns through forex, bitcoin, or VIP trading groups—then vanishes with your deposit.',
    signs: [
      'Promises like "guaranteed profit", "risk-free", or "double in 48 hours".',
      'Asks for USDT, bitcoin, or wallet transfers that cannot be reversed.',
      'Uses fabricated screenshots of payouts as social proof.',
    ],
    rule: 'All real investments carry risk; guaranteed high returns are always fraud.',
    example: 'Invest $100 and get $1,000 in 48 hours! Guaranteed profit with our forex and bitcoin plan. Risk-free. Send USDT to the wallet address below and DM me for proof.',
  },
  {
    id: 'prize-fee',
    title: 'Lottery, Prize & Giveaway Fee',
    category: 'Delivery & Prizes',
    summary: 'Congratulates you on winning a large cash prize, phone, or anniversary draw—as long as you pay a processing fee first.',
    signs: [
      'You never entered the lottery, raffle, or promotion.',
      'Demands a "processing fee", "clearance fee", or gift card first.',
      'Asks for secrecy so "others don\'t claim your prize".',
    ],
    rule: 'Real prizes deduct taxes or cost nothing—never pay money to claim free money.',
    example: 'Congratulations! Your number has won ₦5,000,000 in the MTN anniversary promo. Pay ₦10,000 processing fee urgently to claim your prize reward.',
  },
  {
    id: 'wrong-number',
    title: 'Wrong-Number Romance Opener',
    category: 'Impersonation',
    summary: 'Starts as a polite accidental text to build trust over days or weeks before introducing crypto trading or financial emergencies.',
    signs: [
      'Casual opener: "Sorry, wrong number" or "We met at the conference?"',
      'Overly warm compliments and eagerness to move to WhatsApp or Telegram.',
      'Eventually shares a lucrative investment tip or sudden crisis.',
    ],
    rule: 'Be cautious of strangers who turn a wrong number into a close friendship.',
    example: 'Hi, is this Dr. Michael? We met at the conference last week. Sorry, wrong number maybe? You seem nice, can we be friends? Message me on WhatsApp.',
  },
  {
    id: 'gov-tax',
    title: 'Tax, Court & Police Impersonation',
    category: 'Banking & Codes',
    summary: 'Threatens arrest, legal penalties, or an expiring tax refund to pressure quick payments or identity theft.',
    signs: [
      'Severe legal threats paired with a same-day deadline.',
      'Links to unofficial domains impersonating IRS, HMRC, EFCC, or courts.',
      'Requests payment by gift card, wire transfer, or crypto.',
    ],
    rule: 'Government agencies send formal letters first and never demand gift cards or urgent OTPs.',
    example: 'Final notice from IRS tax office: Your unclaimed tax refund of $642 expires today. Confirm your card number and login details at https://irs-refund-claim.click',
  },
];

export const RECOVERY_CHECKLIST = [
  { id: 'stop', label: 'Stop replying and do not send any further money or codes.' },
  { id: 'freeze', label: 'If you shared card details or paid, freeze your card in your official banking app immediately.' },
  { id: 'password', label: 'If you typed a password, change it right away and turn on two-factor authentication (2FA).' },
  { id: 'call', label: 'Call your bank using the official number on the back of your card—not any number in the message.' },
  { id: 'evidence', label: 'Take screenshots of the message, sender number, and receipts before blocking.' },
  { id: 'warn', label: 'Warn family or friends if the scammer pretended to be you or asked for contacts.' },
];
