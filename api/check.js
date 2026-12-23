// Server endpoint: POST /api/check
// Body: { text?: string, image?: { data: base64, mimeType: string }, language?: string }
// Uses @google/genai Interactions API server-side when GEMINI_API_KEY is available.
// Falls back cleanly to rule-based checks when no key is set or the API is busy.

import { GoogleGenAI } from '@google/genai';
import { analyzeText, heuristicResult, extractUrls } from '../src/lib/heuristics.js';

const MODELS = (process.env.GEMINI_MODEL || 'gemini-helium,gemini-3.5-flash-lite')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);

const MAX_TEXT = 6000;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['scam', 'suspicious', 'likely_safe'] },
    risk_score: { type: 'integer', description: '0 = clearly safe, 100 = certain scam' },
    scam_type: { type: 'string', description: 'Short name, e.g. "Fake bank alert", "Advance-fee", "Job scam", "None"' },
    summary: { type: 'string', description: 'One or two plain sentences a 12-year-old understands' },
    red_flags: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          flag: { type: 'string', description: 'Short label' },
          quote: { type: 'string', description: 'Exact words copied from the message that show this flag, or empty' },
          explanation: { type: 'string', description: 'Why this is a warning sign, one sentence' },
        },
        required: ['flag', 'quote', 'explanation'],
      },
    },
    safe_signs: { type: 'array', items: { type: 'string' } },
    what_to_do: { type: 'array', items: { type: 'string' }, description: '2 to 4 concrete next steps' },
    reply_suggestion: { type: 'string', description: 'A short safe reply the user could send, or empty if they should not reply at all' },
    extracted_text: { type: 'string', description: 'If an image was given, the text read from it; else empty' },
  },
  required: [
    'verdict',
    'risk_score',
    'scam_type',
    'summary',
    'red_flags',
    'safe_signs',
    'what_to_do',
    'reply_suggestion',
    'extracted_text',
  ],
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

  if (!text && !image) {
    return res.status(400).json({ error: 'Paste a message, link or screenshot first.' });
  }
  if (image) {
    const bytes = Math.ceil((image.data.length * 3) / 4);
    if (bytes > MAX_IMAGE_BYTES) {
      return res.status(413).json({ error: 'Image is too big. Use one under 4 MB.' });
    }
    if (!/^image\/(png|jpe?g|webp|heic|heif)$/.test(image.mimeType || '')) {
      return res.status(400).json({ error: 'Use a PNG, JPG or WEBP image.' });
    }
  }

  const rules = analyzeText(text);
  const blocklist = await safeBrowsing(extractUrls(text));

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    if (!text) {
      return res.status(503).json({
        code: 'NO_API_KEY',
        error: 'No AI key is configured yet. Check your Settings > Secrets panel to enable full screenshot analysis.',
      });
    }
    const result = heuristicResult(text);
    return res.status(200).json({
      ...result,
      rules,
      blocklist,
      note: 'AI is not connected yet, showing rule-based check only.',
    });
  }

  const aiClient = new GoogleGenAI({
    apiKey: key,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const input = [];
  if (image) {
    input.push({
      type: 'image',
      mime_type: image.mimeType,
      data: image.data,
    });
  }
  input.push({
    type: 'text',
    text: buildPrompt({
      text,
      language,
      rules: { score: rules.score, matches: rules.matches, urls: rules.urls },
      hasImage: Boolean(image),
    }),
  });

  let lastErr = null;
  for (const model of MODELS) {
    try {
      const interaction = await aiClient.interactions.create({
        model,
        input,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
      });

      const raw = (interaction.output_text || '{}').trim();
      const parsed = JSON.parse(raw);

      // Re-run rule scanner on combined text + screenshot extracted text
      const combinedText = [text, parsed.extracted_text].filter(Boolean).join('\n').trim();
      const combinedRules = analyzeText(combinedText);
      const combinedBlocklist = blocklist.length
        ? blocklist
        : await safeBrowsing(extractUrls(parsed.extracted_text || ''));

      if (combinedBlocklist.length) {
        parsed.verdict = 'scam';
        parsed.risk_score = Math.max(parsed.risk_score || 0, 95);
        parsed.red_flags = [
          {
            flag: "Link is on Google's danger list",
            quote: combinedBlocklist[0].url,
            explanation: `Google Safe Browsing marks it as ${combinedBlocklist[0].threat.toLowerCase().replace(/_/g, ' ')}.`,
          },
          ...(parsed.red_flags || []),
        ];
      }
      parsed.risk_score = Math.max(0, Math.min(100, Math.round(parsed.risk_score || 0)));

      return res.status(200).json({
        ...parsed,
        rules: combinedRules,
        blocklist: combinedBlocklist,
        source: 'ai',
        model,
      });
    } catch (err) {
      lastErr = err;
      const status = err?.status || err?.code;
      console.warn('Gemini model attempt failed:', model, status, err?.message?.slice(0, 200));
      if (![404, 429, 500, 503].includes(Number(status))) {
        break;
      }
    }
  }

  console.error('Gemini error:', lastErr?.message || lastErr);
  if (text) {
    return res.status(200).json({
      ...heuristicResult(text),
      rules,
      blocklist,
      note: 'AI is temporarily unavailable, showing rule-based check only.',
    });
  }
  return res.status(502).json({
    code: 'AI_ERROR',
    error: 'The AI could not read this screenshot right now. Please try again shortly.',
  });
}
