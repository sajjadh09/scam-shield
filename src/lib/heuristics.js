// Rule-based scam signals. Runs in the browser and on the server.
// It gives a second opinion next to the AI and keeps the app useful offline.

const SHORTENERS = [
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly',
  'cutt.ly', 'rebrand.ly', 'shorturl.at', 'tiny.cc', 'rb.gy', 's.id', 'wa.link',
];

const RISKY_TLDS = [
  'xyz', 'top', 'icu', 'click', 'link', 'live', 'shop', 'buzz', 'rest',
  'cyou', 'cfd', 'sbs', 'monster', 'quest', 'tk', 'ml', 'ga', 'cf', 'gq', 'zip', 'mov',
];

// Brands scammers copy most. Used to spot lookalike domains.
const BRANDS = {
  paypal: ['paypal.com'],
  amazon: ['amazon.com', 'amazon.co.uk', 'amazon.ca', 'amazon.in'],
  apple: ['apple.com', 'icloud.com'],
  microsoft: ['microsoft.com', 'live.com', 'outlook.com'],
  netflix: ['netflix.com'],
  google: ['google.com', 'gmail.com'],
  whatsapp: ['whatsapp.com', 'whatsapp.net', 'wa.me'],
  facebook: ['facebook.com', 'fb.com'],
  instagram: ['instagram.com'],
  dhl: ['dhl.com'],
  fedex: ['fedex.com'],
  usps: ['usps.com'],
  binance: ['binance.com'],
  mtn: ['mtn.ng', 'mtn.com', 'mtn.co.za'],
  opay: ['opayweb.com', 'opay.ng'],
  mpesa: ['safaricom.co.ke'],
  gtbank: ['gtbank.com'],
  hsbc: ['hsbc.com', 'hsbc.co.uk'],
  chase: ['chase.com'],
  irs: ['irs.gov'],
};

const PATTERNS = [
  { id: 'urgency', label: 'Pressure to act fast', weight: 12,
    re: /\b(urgent(ly)?|immediately|within (24|48) ?hours?|act now|right now|last chance|expires? (today|soon)|final (notice|warning)|asap|don'?t delay)\b/gi },
  { id: 'threat', label: 'Threat or fear', weight: 14,
    re: /\b(suspended|blocked|locked|deactivat\w*|terminated|legal action|arrest(ed)?|police|court|penalt(y|ies)|unauthori[sz]ed (login|access|transaction))\b/gi },
  { id: 'prize', label: 'Prize or free money', weight: 16,
    re: /\b(you('ve| have)? won|winner|congratulations|lottery|jackpot|prize|reward|free (gift|money|iphone|data|airtime)|giveaway|selected to receive|cash ?back bonus)\b/gi },
  { id: 'secrets', label: 'Asks for codes, PINs or passwords', weight: 25,
    re: /\b(otp|one[- ]time (code|password)|verification code|pin\b|password|cvv|card number|bvn|seed phrase|recovery phrase|private key|login details|6[- ]digit code)\b/gi },
  { id: 'payment', label: 'Asks you to pay or send money', weight: 18,
    re: /\b(processing fee|clearance fee|delivery fee|registration fee|activation fee|pay (a |the )?(small )?fee|send (me )?(money|\$|₦|£|€)|transfer|gift ?cards?|itunes card|steam card|western union|moneygram|bitcoin|usdt|crypto(currency)?|wallet address)\b/gi },
  { id: 'investment', label: 'Too-good-to-be-true returns', weight: 18,
    re: /\b(double your (money|investment)|guaranteed (profit|returns?|income)|\d{2,4}% (profit|returns?|roi)|risk[- ]free|passive income|forex signals?|invest(ment)? (plan|opportunity)|earn \$?\d+[k]? (daily|per day|a day|weekly))\b/gi },
  { id: 'job', label: 'Fake job or task offer', weight: 14,
    re: /\b(work from home|part[- ]time job|earn .{0,20}(daily|per day)|like (and|&) subscribe|simple tasks?|no experience (needed|required)|hiring now|recruit(ment|er) .{0,20}whatsapp|telegram)\b/gi },
  { id: 'romance', label: 'Stranger building trust fast', weight: 10,
    re: /\b(my dear|dearest|beloved|god bless you|i am a (widow|soldier|doctor|engineer) (on|in|at)|inheritance|next of kin|beneficiary|consignment|diplomat)\b/gi },
  { id: 'impersonation', label: 'Claims to be a bank, company or official', weight: 10,
    re: /\b(customer (care|support|service)|security (team|department)|account (team|department)|bank (manager|officer)|tax (office|refund)|irs|hmrc|efcc|cbn|fbi|interpol|helpdesk|it department)\b/gi },
  { id: 'wrong_number', label: '"Wrong number" opener', weight: 12,
    re: /\b(sorry,? (wrong number|who is this)|is this (still )?your number|we met at|remember me\??)\b/gi },
  { id: 'secrecy', label: 'Asks you to keep it secret', weight: 12,
    re: /\b(keep (this|it) (secret|confidential|between us)|don'?t tell (anyone|your (bank|family))|confidential(ly)?)\b/gi },
  { id: 'move_chat', label: 'Pushes you to another app', weight: 8,
    re: /\b(chat (with )?me on|message me on|add me on|contact (me|us) on) (whatsapp|telegram|signal)\b/gi },
];

export function extractUrls(text) {
  if (!text) return [];
  const re = /\b((?:https?:\/\/|www\.)[^\s<>"')]+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<>"')]*)?)/gi;
  const found = new Set();
  for (const m of text.matchAll(re)) {
    let u = m[0].replace(/[.,;:!?]+$/, '');
    if (/^\d+(\.\d+)+$/.test(u)) continue; // plain number like 1.5
    if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
    try {
      const parsed = new URL(u);
      if (!parsed.hostname.includes('.')) continue;
      found.add(parsed.href);
    } catch { /* skip */ }
  }
  return [...found].slice(0, 10);
}

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}

function registrableDomain(host) {
  const parts = host.split('.');
  const twoLevel = ['co.uk', 'com.ng', 'co.za', 'co.ke', 'com.au', 'co.in', 'com.br', 'gov.ng', 'edu.ng'];
  const lastTwo = parts.slice(-2).join('.');
  if (twoLevel.includes(lastTwo) && parts.length >= 3) return parts.slice(-3).join('.');
  return lastTwo;
}

export function analyzeUrl(href) {
  const flags = [];
  let score = 0;
  let host = '';
  try {
    const u = new URL(href);
    host = u.hostname.toLowerCase();
    const tld = host.split('.').pop();
    const domain = registrableDomain(host);
    const label = domain.split('.')[0];

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) { flags.push('Uses a raw IP address instead of a name'); score += 30; }
    if (host.startsWith('xn--') || host.includes('.xn--')) { flags.push('Uses lookalike characters (punycode)'); score += 30; }
    if (SHORTENERS.includes(host)) { flags.push('Shortened link hides the real address'); score += 15; }
    if (RISKY_TLDS.includes(tld)) { flags.push(`".${tld}" ending is popular with scam sites`); score += 15; }
    if (u.username || u.password || href.includes('@')) { flags.push('Has an "@" trick that can hide the real site'); score += 25; }
    if ((host.match(/-/g) || []).length >= 2) { flags.push('Many dashes in the address'); score += 10; }
    if (host.split('.').length >= 5) { flags.push('Very long chain of subdomains'); score += 10; }
    if (/(login|verify|secure|account|update|wallet|bonus|claim|gift|free)/i.test(host)) {
      flags.push('Address uses bait words like "verify" or "claim"'); score += 10;
    }

    for (const [brand, official] of Object.entries(BRANDS)) {
      const isOfficial = official.some((d) => host === d || host.endsWith('.' + d));
      if (isOfficial) continue;
      if (host.includes(brand)) {
        flags.push(`Mentions "${brand}" but isn't ${brand}'s real site`); score += 30; break;
      }
      if (label.length >= 4 && levenshtein(label, brand) === 1) {
        flags.push(`Looks like "${brand}" with one letter changed`); score += 35; break;
      }
    }
  } catch {
    flags.push('Link is broken or malformed'); score += 10;
  }
  return { url: href, host, flags, score: Math.min(score, 100) };
}

// Detailed URL breakdown for the forensic link inspector table.
export function inspectUrlDetails(href) {
  const base = analyzeUrl(href);
  try {
    const u = new URL(href);
    const host = u.hostname.toLowerCase();
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
    const domain = isIp ? host : registrableDomain(host);
    const subdomain = !isIp && host.length > domain.length
      ? host.slice(0, host.length - domain.length - 1)
      : '';
    const tld = isIp ? 'IP' : (host.split('.').pop() || '');
    return {
      ...base,
      protocol: u.protocol.replace(':', '').toUpperCase(),
      hasHttps: u.protocol === 'https:',
      domain,
      subdomain: subdomain || '—',
      tld,
      path: u.pathname && u.pathname !== '/' ? u.pathname : '/',
      isIp,
      isShortener: SHORTENERS.includes(host),
      isPunycode: host.startsWith('xn--') || host.includes('.xn--'),
    };
  } catch {
    return {
      ...base,
      protocol: '—',
      hasHttps: false,
      domain: base.host || '—',
      subdomain: '—',
      tld: '—',
      path: '—',
      isIp: false,
      isShortener: false,
      isPunycode: false,
    };
  }
}

// Fast client-side preview hints while typing or pasting.
export function detectLiveHints(text = '') {
  if (!text.trim()) return { urlCount: 0, signals: [] };
  const urls = extractUrls(text);
  const signals = [];
  for (const p of PATTERNS) {
    if (p.re.test(text)) signals.push(p.label);
    p.re.lastIndex = 0;
  }
  const hasBadUrl = urls.some((u) => analyzeUrl(u).score >= 15);
  return { urlCount: urls.length, hasBadUrl, signals: signals.slice(0, 3) };
}

export function analyzeText(text = '') {
  const matches = [];
  let score = 0;
  for (const p of PATTERNS) {
    const hits = [...text.matchAll(p.re)].map((m) => m[0]);
    if (hits.length) {
      score += p.weight + Math.min(hits.length - 1, 2) * 3;
      matches.push({ id: p.id, label: p.label, phrases: [...new Set(hits.map((h) => h.trim()))].slice(0, 5) });
    }
  }
  const urls = extractUrls(text).map(analyzeUrl);
  const worstUrl = urls.reduce((m, u) => Math.max(m, u.score), 0);
  score += worstUrl * 0.6;

  // Combo bonuses: the classic recipes.
  const ids = new Set(matches.map((m) => m.id));
  if (ids.has('urgency') && ids.has('secrets')) score += 15;
  if (ids.has('prize') && ids.has('payment')) score += 15;
  if (ids.has('impersonation') && ids.has('threat')) score += 10;
  if (ids.has('investment') && ids.has('payment')) score += 20;
  if ((ids.has('secrets') || ids.has('payment')) && worstUrl >= 30) score += 15;
  if (ids.has('threat') && ids.has('secrets')) score += 10;
  if (ids.has('job') && (ids.has('move_chat') || ids.has('payment') || /\btelegram\b/i.test(text))) score += 15;
  if (ids.has('wrong_number') && (ids.has('move_chat') || ids.has('romance'))) score += 12;

  score = Math.round(Math.min(score, 100));
  const verdict = score >= 60 ? 'scam' : score >= 30 ? 'suspicious' : 'likely_safe';
  return { score, verdict, matches, urls };
}

// Build a full result in the same shape as the AI result, for offline mode.
export function heuristicResult(text = '') {
  const h = analyzeText(text);
  const redFlags = [
    ...h.matches.map((m) => ({ flag: m.label, quote: m.phrases[0] || '', explanation: '' })),
    ...h.urls.flatMap((u) => u.flags.map((f) => ({ flag: f, quote: u.host, explanation: '' }))),
  ];
  return {
    verdict: h.verdict,
    risk_score: h.score,
    scam_type: h.matches[0]?.label || (h.urls.some((u) => u.score > 0) ? 'Suspicious link' : 'None detected'),
    summary: h.verdict === 'likely_safe'
      ? 'No common scam signs found. Stay careful with links and money requests.'
      : 'This message shows common scam signs. Do not click links, pay, or share codes.',
    red_flags: redFlags,
    safe_signs: h.verdict === 'likely_safe'
      ? ['No urgent threats or requests for OTPs, PINs, or passwords detected.', 'No suspicious or lookalike web links spotted.']
      : [],
    what_to_do: h.verdict === 'likely_safe'
      ? ['If it asks for money or codes later, stop and check again.']
      : [
          'Do not reply, click links, or send money.',
          'Never share OTPs, PINs or passwords. Real companies never ask for them.',
          'Contact the company yourself using its official app or website.',
          'Block and report the sender.',
        ],
    reply_suggestion: '',
    source: 'rules',
  };
}
