import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeText, analyzeUrl } from '../src/lib/heuristics.js';
import { EXAMPLES } from '../src/lib/examples.js';

test('fake bank alert is flagged as scam', () => {
  const r = analyzeText(EXAMPLES[0].text);
  assert.equal(r.verdict, 'scam');
});

test('normal message looks safe', () => {
  const r = analyzeText(EXAMPLES.at(-1).text);
  assert.equal(r.verdict, 'likely_safe');
});

test('lookalike domain is caught', () => {
  const r = analyzeUrl('https://paypa1.com/login');
  assert.ok(r.score >= 30, JSON.stringify(r));
});

test('official domain is not flagged as brand impersonation', () => {
  const r = analyzeUrl('https://www.paypal.com/signin');
  assert.ok(!r.flags.some((f) => f.includes('paypal')), JSON.stringify(r));
});
