# 🛡️ Scam Shield

**Paste a message, link or screenshot. Find out in seconds if it's a scam, why, and what to do, in your own language.**

Built for **GenHacks 2026**, track: *AI, Agentic Systems, Cybersecurity, and Dev Tools*.

## The problem

Scam messages now arrive every day on WhatsApp, SMS, email and social media: fake bank alerts asking for an OTP, "you've won" prizes with a fee, fake jobs on Telegram, crypto "doubling", and "Hi Mum, this is my new number". The people hit hardest are students, parents and older adults, and many of them read best in a language other than English. Existing tools are either for security experts or only check links.

## What it does

- **Check any message**: paste text, a link, or a **screenshot** (Scam Shield reads the text in the image).
- **Clear verdict + risk score**: Scam / Suspicious / Looks safe, with a 0 to 100 meter.
- **Shows the exact red flags**: highlights the words in the message that gave it away and explains each one in simple words.
- **Link inspector**: catches lookalike domains (`paypa1.com`, `netfIix`), raw IP links, punycode, URL shorteners, risky endings like `.xyz`, and brand names inside fake addresses.
- **Answers in 18 languages**, including Hausa, Yoruba, Igbo, Swahili, Amharic, Arabic, Hindi, Urdu, French, Spanish and Uzbek.
- **What to do now** steps, plus a **safe reply** you can copy when it's okay to answer.
- **Warn your family**: one tap to share the result on WhatsApp.
- **Spot the Scam quiz**: a quick game that trains people to recognise scams themselves.
- **Private by design**: messages aren't stored on the server; history stays on your device.
- **Works even when the AI is down**: a rule-based scanner gives a result offline.

## How it works

```
React (Vite) frontend
   │  POST /api/check  { text, image?, language }
   ▼
Vercel serverless function
   ├─ Rule scanner (12 scam patterns + link inspector)   ← second opinion, offline fallback
   ├─ Google Safe Browsing (optional)                    ← known-bad links always win
   └─ Gemini (structured JSON output)                    ← verdict, quotes, explanation, language
```

1. The **rule scanner** (`src/lib/heuristics.js`) looks for 12 scam patterns (urgency, threats, OTP/PIN requests, fees, prizes, fake jobs, crypto returns, impersonation, secrecy, "wrong number" openers, moving the chat) and inspects every link.
2. Its findings are passed to **Gemini** together with the message (and screenshot). Gemini returns strict JSON through a response schema: verdict, risk score, scam type, red flags *with exact quotes*, good signs, steps, and a safe reply, written in the chosen language.
3. If a link is on **Google Safe Browsing**'s list, the verdict is forced to Scam.
4. The API key stays on the server. If Gemini is busy, the function tries the next model, then falls back to the rule scanner.

## Run it

```bash
npm install
cp .env.example .env.local      # add your GEMINI_API_KEY
npx vercel dev                  # runs the site and /api together
# or: npm run dev               # site only, uses the rule scanner
npm test                        # rule scanner tests
```

### Deploy on Vercel

1. Import this repo on vercel.com (it detects Vite).
2. Settings → Environment Variables → add `GEMINI_API_KEY` (free at https://aistudio.google.com/apikey).
3. Optional: `SAFE_BROWSING_API_KEY`, `GEMINI_MODEL`.
4. Deploy.

**Never commit your API key.** `.env*` files are git-ignored.

## Built with

React 18, Vite, Vercel Serverless Functions, Google Gemini API (structured output + image understanding), Google Safe Browsing API (optional), plain CSS.

## What's next

- WhatsApp and Telegram bot: forward a message, get the verdict back.
- Browser extension that checks links before you click.
- Report button that feeds a public map of scam trends by country.
- Voice mode for people who can't read well.

## License

MIT
