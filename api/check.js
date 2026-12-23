// Vercel serverless function: POST /api/check
// Body: { text?: string, image?: { data: base64, mimeType: string }, language?: string }
// Keeps the Gemini key on the server. Falls back to rule-based checks if no key.

import { analyzeText, heuristicResult, extractUrls } from '../src/lib/heuristics.js';

// First model that answers wins. Override with GEMINI_MODEL if Google renames models.
const MODELS = (process.env.GEMINI_MODEL || 'gemini-3-flash-preview,gemini-3.5-flash-lite,gemini-3.1-flash-lite')
  .split(',').map((m) => m.trim()).filter(Boolean);
const MAX_TEXT = 6000;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    verdict: { type: 'STRING', enum: ['scam', 'suspicious', 'likely_safe'] },
    risk_score: { type: 'INTEGER', description: '0 = clearly safe, 100 = certain scam' },
    scam_type: { type: 'STRING', description: 'Short name, e.g. "Fake bank alert", "Advance-fee", "Job scam", "None"' },
    summary: { type: 'STRING', description: 'One or two plain sentences a 12-year-old understands' },
    red_flags: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          flag: { type: 'STRING', description: 'Short label' },
          quote: { type: 'STRING', description: 'Exact words copied from the message that show this flag, or empty' },
          explanation: { type: 'STRING', description: 'Why this is a warning sign, one sentence' },
        },
        required: ['flag', 'quote', 'explanation'],
      },
    },
    safe_signs: { type: 'ARRAY', items: { type: 'STRING' } },
    what_to_do: { type: 'ARRAY', items: { type: 'STRING' }, description: '2 to 4 concrete next steps' },
    reply_suggestion: { type: 'STRING', description: 'A short safe reply the user could send, or empty if they should not reply at all' },
    extracted_text: { type: 'STRING', description: 'If an image was given, the text read from it; else empty' },
  },
  required: ['verdict', 'risk_score', 'scam_type', 'summary', 'red_flags', 'safe_signs', 'what_to_do', 'reply_suggestion', 'extracted_text'],
};

function buildPrompt({ text, language, rules, hasImage }) {
  return `You are Scam Shield, a careful fraud analyst who protects ordinary people worldwide,
including students, parents and older adults in Africa, Asia, Europe and the Americas.

Decide if the message is a scam. Know the common patterns: fake bank or mobile-money alerts,
OTP/PIN theft, advance-fee and inheritance fraud, fake jobs and "task" scams, investment and
crypto doubling, romance scams, fake delivery fees, prize/lottery scams, impersonation of
government or companies, "wrong number" openers, fake customer care, SIM-swap setups,
sextortion, and phishing links.

Rules:
- Be accurate, not paranoid. Normal messages from friends, real receipts and genuine notices are "likely_safe".
- Quote the exact words from the message in each red flag's "quote" so the app can highlight them.
- Use simple words. Short sentences.
- Write "summary", "red_flags[].flag", "red_flags[].explanation", "safe_signs", "what_to_do" and "reply_suggestion" in ${language}. Keep "quote" in the original language of the message.
- If the user should not engage at all, leave "reply_suggestion" empty.
- Never tell the user to share codes, PINs or passwords.
${hasImage ? '- An image (likely a screenshot) is attached. Read all text in it, put it in "extracted_text", and judge it.\n' : ''}
A rule-based scanner already found these signals (may include false alarms, use your judgment):
${JSON.stringify(rules)}

Message to check:
"""
${text || '(see image)'}
"""`;
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

async function safeBrowsing(urls) {
  const key = process.env.SAFE_BROWSING_API_KEY;
  if (!key || !urls.length) return [];
  try {
    const r = await fetch(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client: { clientId: 'scam-shield', clientVersion: '1.0' },
        threatInfo: {
          threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
          platformTypes: ['ANY_PLATFORM'],
          threatEntryTypes: ['URL'],
          threatEntries: urls.map((url) => ({ url })),
        },
      }),
    });
    const data = await r.json();
    return (data.matches || []).map((m) => ({ url: m.threat.url, threat: m.threatType }));
  } catch {
    return [];
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST' });
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    return res.status(400).json({ error: 'Invalid JSON' });
  }

  const text = String(body.text || '').slice(0, MAX_TEXT).trim();
  const language = String(body.language || 'English').slice(0, 40);
  const image = body.image && body.image.data ? body.image : null;

  if (!text && !image) return res.status(400).json({ error: 'Paste a message, link or screenshot first.' });
  if (image) {
    const bytes = Math.ceil((image.data.length * 3) / 4);
    if (bytes > MAX_IMAGE_BYTES) return res.status(413).json({ error: 'Image is too big. Use one under 4 MB.' });
    if (!/^image\/(png|jpe?g|webp|heic|heif)$/.test(image.mimeType || '')) {
      return res.status(400).json({ error: 'Use a PNG, JPG or WEBP image.' });
    }
  }

  const rules = analyzeText(text);
  const blocklist = await safeBrowsing(extractUrls(text));

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    if (!text) return res.status(503).json({ error: 'Screenshot checks need the AI. Add GEMINI_API_KEY on the server.' });
    const result = heuristicResult(text);
    return res.status(200).json({ ...result, rules, blocklist, note: 'AI is offline, showing rule-based check only.' });
  }

  const parts = [{ text: buildPrompt({ text, language, rules: { score: rules.score, matches: rules.matches, urls: rules.urls }, hasImage: !!image }) }];
  if (image) parts.push({ inline_data: { mime_type: image.mimeType, data: image.data } });

  try {
    let r;
    let usedModel = '';
    for (const model of MODELS) {
      r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
              responseSchema: SCHEMA,
            },
          }),
        },
      );
      usedModel = model;
      // Try the next model if this one is gone, busy or rate-limited.
      if (r.ok || ![404, 429, 500, 503].includes(r.status)) break;
      console.warn('Model unavailable, trying next:', model, r.status);
    }

    if (!r.ok) {
      const errText = await r.text();
      console.error('Gemini error', r.status, errText.slice(0, 500));
      if (text) {
        return res.status(200).json({ ...heuristicResult(text), rules, blocklist, note: 'AI is busy right now, showing rule-based check only.' });
      }
      return res.status(502).json({ error: 'The AI could not read this right now. Try again in a minute.' });
    }

    const data = await r.json();
    const raw = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '{}';
    const ai = JSON.parse(raw);

    // A known-bad link on Google's list always wins.
    if (blocklist.length) {
      ai.verdict = 'scam';
      ai.risk_score = Math.max(ai.risk_score || 0, 95);
      ai.red_flags = [
        { flag: 'Link is on Google\'s danger list', quote: blocklist[0].url, explanation: `Google Safe Browsing marks it as ${blocklist[0].threat.toLowerCase().replace(/_/g, ' ')}.` },
        ...(ai.red_flags || []),
      ];
    }
    ai.risk_score = Math.max(0, Math.min(100, Math.round(ai.risk_score || 0)));

    return res.status(200).json({ ...ai, rules, blocklist, source: 'ai', model: usedModel });
  } catch (e) {
    console.error(e);
    if (text) return res.status(200).json({ ...heuristicResult(text), rules, blocklist, note: 'AI had a problem, showing rule-based check only.' });
    return res.status(500).json({ error: 'Something went wrong. Try again.' });
  }
}
