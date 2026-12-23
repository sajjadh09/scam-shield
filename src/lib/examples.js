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
    label: 'Normal message',
    text: 'Hey, it\'s Tunde from class. Are we still meeting at the library at 4pm to finish the group assignment? I\'ll bring the printed notes.',
  },
];

// "Spot the scam" training quiz. answer: true = scam.
export const QUIZ = [
  {
    text: 'Amazon: Your order #112-4471 has shipped and will arrive Thursday. Track it in the Amazon app.',
    answer: false,
    why: 'No link to tap, no request for money or codes, and it sends you to the official app.',
  },
  {
    text: 'Congratulations! Your number has won ₦5,000,000 in the MTN anniversary promo. Pay ₦10,000 processing fee to claim.',
    answer: true,
    why: 'You can\'t win a draw you never entered, and real prizes never ask you to pay a fee.',
  },
  {
    text: 'Hi Mum, I dropped my phone in the toilet. This is my new number. Can you send me money for rent today? I\'ll pay back tomorrow.',
    answer: true,
    why: 'Classic "Hi Mum" scam: new number, urgent money request. Call the old number to check.',
  },
  {
    text: 'Your Netflix payment failed. Update your card at netfIix-billing.com within 24 hours to avoid suspension.',
    answer: true,
    why: 'Look closely: "netfIix" uses a capital I instead of an L. Lookalike site plus a deadline.',
  },
  {
    text: 'Reminder: Your dentist appointment is tomorrow at 10:00 AM. Reply C to confirm or call the clinic to reschedule.',
    answer: false,
    why: 'It asks for nothing sensitive and offers you a normal way to contact them.',
  },
  {
    text: 'This is the bank fraud team. We noticed a suspicious transfer. Please read us the 6-digit code we just sent you so we can cancel it.',
    answer: true,
    why: 'Banks never ask for your OTP. Anyone asking for the code is trying to take your money.',
  },
];

export const LANGUAGES = [
  'English', 'French', 'Spanish', 'Portuguese', 'Arabic', 'Hindi', 'Urdu', 'Bengali',
  'Swahili', 'Hausa', 'Yoruba', 'Igbo', 'Amharic', 'Indonesian', 'Tagalog', 'Chinese', 'Russian', 'Uzbek',
];
