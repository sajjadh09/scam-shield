import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image as ImageIcon,
  X,
  ArrowRight,
  Globe,
  Sun,
  Moon,
  BookOpen,
  ShieldCheck,
  SearchCheck,
  Languages,
} from 'lucide-react';
import heroShieldImg from '../assets/images/hero-shield.jpg';
import { EXAMPLES, LANGUAGES } from '../lib/examples.js';
import { analyzeText, detectLiveHints, heuristicResult } from '../lib/heuristics.js';
import { extractTextFromImage } from '../lib/ocr.js';
import { ResultSummaryCard, ResultDetails } from './Result.jsx';

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const HOW_IT_WORKS = [
  {
    num: '01.',
    title: 'Instant pattern and link inspection',
    desc: 'Scans 12 fraud tactics and decomposes URLs to spot lookalikes, punycode, shorteners, and raw IP addresses.',
  },
  {
    num: '02.',
    title: 'AI reasoning and screenshot reading',
    desc: 'Reads pasted text or screenshots directly and weighs context alongside Google Safe Browsing checks when configured.',
  },
  {
    num: '03.',
    title: 'Clear action steps in 18 languages',
    desc: 'Explains exact warning phrases plainly, reads verdicts aloud, and exports a shareable warning card for family.',
  },
];

export default function Checker({
  onResult,
  initialText = '',
  onInitialConsumed,
  focusSignal = 0,
  onOpenQuiz,
  onOpenPlaybook,
  theme,
  onToggleTheme,
}) {
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [language, setLanguage] = useState(() => localStorage.getItem('scamshield.lang') || 'English');
  const [loading, setLoading] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const fileRef = useRef(null);
  const textareaRef = useRef(null);
  const resultAnchorRef = useRef(null);

  useEffect(() => {
    if (initialText) {
      setText(initialText);
      setImage(null);
      setResult(null);
      setError('');
      onInitialConsumed?.();
      setTimeout(() => textareaRef.current?.focus(), 60);
    }
  }, [initialText, onInitialConsumed]);

  useEffect(() => {
    if (focusSignal > 0) {
      // "New check" starts fresh: clear the old message, screenshot and result.
      setText('');
      setImage(null);
      setResult(null);
      setError('');
      textareaRef.current?.focus();
    }
  }, [focusSignal]);

  const liveHints = useMemo(() => detectLiveHints(text), [text]);

  const pickImage = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose a PNG, JPG, or WEBP image file.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Image is too large. Please choose one under 4 MB.');
      return;
    }
    const data = await fileToBase64(file);
    setImage({ data, mimeType: file.type, preview: URL.createObjectURL(file), name: file.name });
    setError('');
  };

  const onPaste = (e) => {
    const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
    if (item) {
      e.preventDefault();
      pickImage(item.getAsFile());
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) pickImage(file);
  };

  const check = async (overrideText) => {
    const content = typeof overrideText === 'string' ? overrideText : text;
    if (!content.trim() && !image) {
      setError('Paste a message, link, or screenshot first.');
      textareaRef.current?.focus();
      return;
    }
    setLoading(true);
    setOcrStatus('');
    setError('');
    setResult(null);
    localStorage.setItem('scamshield.lang', language);

    const runLocalScreenshotCheck = async (reasonNote) => {
      if (!image) {
        if (!content.trim()) {
          setError('Paste a message, link, or screenshot first.');
          setLoading(false);
          return null;
        }
        return {
          ...heuristicResult(content),
          rules: analyzeText(content),
          note: reasonNote,
        };
      }

      setOcrStatus('Reading text from screenshot on this device…');
      let extracted = '';
      try {
        extracted = await extractTextFromImage(image.preview, (pct) => {
          setOcrStatus(`Reading text from screenshot… ${pct}%`);
        });
      } catch {
        if (content.trim()) {
          return {
            ...heuristicResult(content),
            rules: analyzeText(content),
            note: 'Could not read screenshot offline. Showing rule-based check for your pasted text only.',
          };
        }
        setError('Could not read text from this screenshot right now. Please paste the message text directly or try a clearer image.');
        setLoading(false);
        setOcrStatus('');
        return null;
      }

      const combined = [content.trim(), extracted].filter(Boolean).join('\n\n').trim();
      if (!combined) {
        setError('No readable text was found in this screenshot. Try a clearer image or paste the message text directly.');
        setLoading(false);
        setOcrStatus('');
        return null;
      }

      return {
        ...heuristicResult(combined),
        extracted_text: extracted,
        rules: analyzeText(combined),
        note: reasonNote,
      };
    };

    let out;
    try {
      const r = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: content,
          language,
          image: image ? { data: image.data, mimeType: image.mimeType } : null,
        }),
      });
      if (r.status === 404) throw new Error('no-api');
      const data = await r.json();
      if (!r.ok) {
        if (image && (data.code === 'NO_API_KEY' || data.code === 'AI_ERROR' || r.status === 503)) {
          const fallbackNote = data.code === 'NO_API_KEY'
            ? 'Showing on-device screenshot text scan and rule-based check. Full AI analysis in 18 languages turns on once the server has a Gemini API key.'
            : 'AI is busy right now. Showing on-device screenshot text scan and rule-based check instead.';
          out = await runLocalScreenshotCheck(fallbackNote);
          if (!out) return;
        } else {
          throw new Error(data.error || 'Something went wrong. Please try again.');
        }
      } else {
        out = data;
      }
    } catch (e) {
      if (e.message === 'no-api' || e.name === 'TypeError') {
        out = await runLocalScreenshotCheck('Server not reachable. Showing on-device screenshot scan and rule-based check.');
        if (!out) return;
      } else {
        setError(e.message);
        setLoading(false);
        setOcrStatus('');
        return;
      }
    }

    const checkedText = [content.trim(), out.extracted_text].filter(Boolean).join('\n\n').trim() || content || out.extracted_text || '';
    const fullResult = { ...out, checkedText };
    setResult(fullResult);
    onResult?.({
      at: Date.now(),
      text: checkedText.slice(0, 280),
      verdict: out.verdict,
      score: out.risk_score,
      type: out.scam_type,
      snapshot: fullResult,
    });
    setOcrStatus('');
    setLoading(false);
    setTimeout(() => {
      if (window.innerWidth < 1024) {
        resultAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
  };

  const reset = () => {
    setText('');
    setImage(null);
    setResult(null);
    setError('');
    textareaRef.current?.focus();
  };

  const loadExample = (ex) => {
    setText(ex.text);
    setImage(null);
    setResult(null);
    setError('');
  };

  return (
    <div className="space-y-8">
      {/* Classic Editorial Hero Strip */}
      {!result && !loading && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-2">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-medium tracking-wide text-ink-muted">
              Free message and link verifier · 18 languages · Private on your device
            </p>
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-ink">
              Check if a message is a scam before you tap.
            </h1>
            <p className="text-base sm:text-[17px] leading-relaxed text-ink-secondary max-w-[60ch]">
              Paste a suspicious SMS, WhatsApp forward, link, or screenshot. Scam Shield flags hidden traps,
              explains every warning sign plainly, and gives you concrete next steps.
            </p>
          </div>
          <div className="lg:col-span-5 hidden sm:block">
            <div className="surface-card rounded-xl overflow-hidden aspect-[4/3] relative">
              {!heroImgFailed ? (
                <img
                  src={heroShieldImg}
                  alt="Architectural frosted glass and slate shield resting in calm morning light"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                />
              ) : (
                <div className="w-full h-full surface-subtle flex flex-col items-center justify-center p-6 text-center">
                  <ShieldCheck className="h-12 w-12 mb-3" style={{ color: 'var(--accent)' }} />
                  <p className="text-sm font-medium text-ink-secondary">Calm, clear message verification</p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Balanced 2-Column Checker Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Input Composer */}
        <div
          className={`lg:col-span-7 surface-card rounded-xl p-6 flex flex-col justify-between transition-colors ${dragging ? 'border-dashed' : ''}`}
          style={dragging ? { borderColor: 'var(--accent)', backgroundColor: 'var(--accent-soft)' } : undefined}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <label htmlFor="scam-input" className="text-sm font-semibold text-ink">
                Message, link, or screenshot
              </label>

              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                  <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="sr-only">Response language</span>
                  <select
                    value={language}
                    onChange={(e) => {
                      setLanguage(e.target.value);
                      localStorage.setItem('scamshield.lang', e.target.value);
                    }}
                    className="surface-card rounded-md px-2 py-1 text-xs font-medium text-ink border border-hairline"
                  >
                    {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="btn-secondary rounded-md p-1.5 inline-flex items-center justify-center"
                >
                  {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <textarea
              ref={textareaRef}
              id="scam-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onPaste={onPaste}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !loading) {
                  e.preventDefault();
                  check();
                }
              }}
              placeholder="Paste text here, drop an image, or press Ctrl+V with a screenshot…"
              rows={7}
              maxLength={6000}
              className="w-full rounded-lg border border-hairline p-4 text-[15px] leading-relaxed text-ink placeholder:text-ink-muted resize-y min-h-[172px]"
              style={{ backgroundColor: 'var(--surface-canvas)' }}
            />

            {/* Live client-side preview hint line */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted min-h-[18px]">
              <div className="flex flex-wrap items-center gap-2 tabular-nums">
                {text.trim() ? (
                  <>
                    <span>{liveHints.urlCount} {liveHints.urlCount === 1 ? 'link' : 'links'}</span>
                    {liveHints.signals.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: 'var(--warn)' }}>
                          Early signal: {liveHints.signals[0]}
                        </span>
                      </>
                    )}
                    {liveHints.hasBadUrl && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: 'var(--bad)' }}>Suspicious link pattern</span>
                      </>
                    )}
                  </>
                ) : (
                  <span>Supports text, URLs, and pasted PNG/JPG/WEBP screenshots (max 4 MB).</span>
                )}
              </div>
              <span className="font-mono tabular-nums">{text.length}/6000</span>
            </div>

            {image && (
              <div className="mt-4 flex items-center gap-3 pt-4 border-t border-hairline">
                <img
                  src={image.preview}
                  alt="Attached screenshot preview"
                  className="h-16 w-24 object-cover rounded-md border border-hairline shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-ink truncate">{image.name || 'Pasted screenshot'}</div>
                  <div className="text-xs text-ink-muted">Text will be extracted and inspected</div>
                </div>
                <button
                  type="button"
                  onClick={() => setImage(null)}
                  className="btn-secondary rounded-md p-2 text-ink-muted hover:text-ink"
                  aria-label="Remove screenshot"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {error && (
              <p className="mt-4 text-sm font-medium" style={{ color: 'var(--bad)' }} role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="mt-5 pt-5 border-t border-hairline space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => check()}
                disabled={loading}
                className="btn-primary rounded-lg px-6 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap min-h-[44px]"
              >
                <SearchCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{loading ? 'Analyzing…' : 'Check message'}</span>
              </button>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="btn-secondary rounded-lg px-4 py-2.5 text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap min-h-[44px]"
              >
                <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{image ? 'Replace screenshot' : 'Upload screenshot'}</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => pickImage(e.target.files?.[0])}
              />

              {(text || image || result) && (
                <button
                  type="button"
                  onClick={reset}
                  className="px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Interactive example selector */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-ink-muted">Load a sample message</div>
              <div className="flex flex-wrap gap-1.5">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    onClick={() => loadExample(ex)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap border ${
                      text === ex.text
                        ? 'border-transparent text-white dark:text-[#120b24]'
                        : 'surface-subtle border-hairline text-ink-secondary hover:text-ink'
                    }`}
                    style={text === ex.text ? { backgroundImage: 'var(--accent-gradient)' } : undefined}
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: How It Works OR Loading OR Verdict Summary */}
        <div className="lg:col-span-5" ref={resultAnchorRef}>
          {loading ? (
            <div className="surface-card rounded-xl p-6 h-full flex flex-col justify-between" aria-busy="true" aria-label="Analyzing message">
              <div className="space-y-5">
                <div className="flex items-start gap-3">
                  <div className="skeleton-bar h-10 w-10 rounded-lg shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="skeleton-bar h-3 w-28 rounded" />
                    <div className="skeleton-bar h-7 w-48 rounded" />
                  </div>
                </div>
                <div className="skeleton-bar h-2.5 w-full rounded-full" />
                <div className="space-y-2">
                  <div className="skeleton-bar h-4 w-full rounded" />
                  <div className="skeleton-bar h-4 w-5/6 rounded" />
                  <div className="skeleton-bar h-4 w-2/3 rounded" />
                </div>
                {ocrStatus && (
                  <p className="text-xs font-medium text-ink-secondary tabular-nums">{ocrStatus}</p>
                )}
              </div>
              <div className="pt-5 border-t border-hairline grid grid-cols-2 gap-2.5 mt-6">
                <div className="skeleton-bar h-10 rounded-lg" />
                <div className="skeleton-bar h-10 rounded-lg" />
              </div>
            </div>
          ) : result ? (
            <ResultSummaryCard result={result} language={language} />
          ) : (
            <aside className="surface-card rounded-xl p-6 h-full flex flex-col justify-between">
              <div>
                <h2 className="text-xl font-semibold text-ink pb-4 border-b border-hairline">
                  How Scam Shield checks
                </h2>
                <ol className="divide-y border-hairline">
                  {HOW_IT_WORKS.map((item) => (
                    <li key={item.num} className="py-4 first:pt-4 last:pb-0">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
                          {item.num}
                        </span>
                        <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                      </div>
                      <p className="mt-1 pl-7 text-sm leading-relaxed text-ink-secondary">
                        {item.desc}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mt-6 pt-5 border-t border-hairline flex flex-wrap gap-4 text-sm">
                <button
                  type="button"
                  onClick={onOpenQuiz}
                  className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap hover:underline"
                  style={{ color: 'var(--accent)' }}
                >
                  <span>Practice with the quiz</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onOpenPlaybook}
                  className="inline-flex items-center gap-1.5 font-medium text-ink-secondary hover:text-ink whitespace-nowrap hover:underline"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Read scam guide</span>
                </button>
              </div>
            </aside>
          )}
        </div>
      </section>

      {/* Full-width Forensic Breakdown when result is ready */}
      {result && <ResultDetails result={result} />}

      {/* Honest Capabilities Strip */}
      {!result && (
        <section className="pt-4 border-t border-hairline grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <div className="flex items-center gap-2 text-ink font-semibold text-lg font-display tabular-nums">
              <Languages className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <span>18 Languages</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Includes Hausa, Yoruba, Igbo, Swahili, Amharic, Arabic, Hindi, Urdu, and more.
            </p>
          </div>
          <div>
            <div className="text-ink font-semibold text-lg font-display tabular-nums">12 Scam Patterns</div>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Detects urgency, OTP theft, fake jobs, crypto doubling, romance, and fee traps.
            </p>
          </div>
          <div>
            <div className="text-ink font-semibold text-lg font-display">Link Forensics</div>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Spots lookalike domains, raw IP addresses, punycode tricks, and risky endings.
            </p>
          </div>
          <div>
            <div className="text-ink font-semibold text-lg font-display">Private by Design</div>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Messages are not saved on our server. Check history stays only on your device.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
