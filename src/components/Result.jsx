import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Download,
  Volume2,
  VolumeX,
  Share2,
  ShieldAlert,
  Link2,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { inspectUrlDetails } from '../lib/heuristics.js';
import { RECOVERY_CHECKLIST, SPEECH_LANGS } from '../lib/examples.js';
import { downloadWarningCard } from '../lib/exportCard.js';

const VERDICT_META = {
  scam: {
    label: 'Scam',
    headline: 'Likely a scam',
    Icon: AlertOctagon,
    color: 'var(--bad)',
    soft: 'var(--bad-soft)',
    border: 'var(--bad-border)',
  },
  suspicious: {
    label: 'Suspicious',
    headline: 'Treat with caution',
    Icon: AlertTriangle,
    color: 'var(--warn)',
    soft: 'var(--warn-soft)',
    border: 'var(--warn-border)',
  },
  likely_safe: {
    label: 'Looks safe',
    headline: 'No clear scam signs',
    Icon: CheckCircle2,
    color: 'var(--good)',
    soft: 'var(--good-soft)',
    border: 'var(--good-border)',
  },
};

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightedText({ text, quotes }) {
  const qs = [...new Set(
    quotes.filter((q) => q && q.length >= 2 && text.toLowerCase().includes(q.toLowerCase())),
  )].sort((a, b) => b.length - a.length);

  if (!qs.length) {
    return <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink-secondary">{text}</p>;
  }

  const re = new RegExp(`(${qs.map(escapeRe).join('|')})`, 'gi');
  const parts = text.split(re);
  return (
    <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink-secondary">
      {parts.map((part, idx) => (
        qs.some((q) => q.toLowerCase() === part.toLowerCase())
          ? <mark key={idx} className="highlight-flag">{part}</mark>
          : <span key={idx}>{part}</span>
      ))}
    </p>
  );
}

export function ResultSummaryCard({ result, language = 'English' }) {
  const meta = VERDICT_META[result.verdict] || VERDICT_META.suspicious;
  const Icon = meta.Icon;
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      if (speechSupported) window.speechSynthesis.cancel();
    };
  }, [speechSupported, result]);

  const shareText = `Scam Shield verdict: ${meta.label} (${result.risk_score}/100 risk). ${result.summary}\n\nCheck messages before clicking: ${window.location.origin}`;

  const toggleSpeak = () => {
    if (!speechSupported) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const steps = (result.what_to_do || []).slice(0, 3).join('. ');
    const utterance = new SpeechSynthesisUtterance(
      `${meta.headline}. Risk score ${result.risk_score} out of 100. ${result.summary}. ${steps}`,
    );
    utterance.lang = SPEECH_LANGS[language] || 'en-US';
    utterance.rate = 0.96;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const handleDownloadCard = () => {
    downloadWarningCard(result);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2000);
  };

  return (
    <div
      className="surface-card rounded-xl p-6 flex flex-col justify-between h-full panel-enter"
      style={{ borderTop: `3px solid ${meta.color}` }}
      aria-live="polite"
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: meta.soft, color: meta.color, border: `1px solid ${meta.border}` }}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                <span>{result.source === 'ai' ? 'AI and rule check' : 'Rule-based check'}</span>
                {result.scam_type && result.scam_type !== 'None' && result.verdict !== 'likely_safe' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{result.scam_type}</span>
                  </>
                )}
              </div>
              <h2 className="mt-0.5 text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
                {meta.headline}
              </h2>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div
              className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums leading-none"
              style={{ color: meta.color }}
            >
              {result.risk_score}
            </div>
            <div className="mt-1 text-xs text-ink-muted tabular-nums">of 100 risk</div>
          </div>
        </div>

        {/* Accessible risk meter */}
        <div className="mt-5">
          <div
            className="relative h-2.5 w-full overflow-hidden rounded-full surface-subtle"
            role="meter"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={result.risk_score}
            aria-label={`Risk score ${result.risk_score} out of 100`}
          >
            <div
              className="h-full transition-[width] duration-500 ease-out"
              style={{ width: `${Math.max(2, result.risk_score)}%`, backgroundColor: meta.color }}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-xs text-ink-muted tabular-nums">
            <span>Low (0)</span>
            <span>Caution (30)</span>
            <span>High (60+)</span>
          </div>
        </div>

        <p className="mt-5 text-[15px] leading-relaxed text-ink">
          {result.summary}
        </p>

        {result.note && (
          <p className="mt-4 rounded-lg px-3.5 py-2.5 text-xs leading-relaxed text-ink-secondary surface-subtle">
            {result.note}
          </p>
        )}
      </div>

      {/* Action bar */}
      <div className="mt-6 pt-5 border-t border-hairline flex flex-col gap-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {speechSupported && (
            <button
              type="button"
              onClick={toggleSpeak}
              className="btn-secondary rounded-lg px-4 py-2.5 text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap min-h-[42px]"
            >
              {speaking ? <VolumeX className="h-4 w-4 shrink-0" /> : <Volume2 className="h-4 w-4 shrink-0" />}
              <span>{speaking ? 'Stop reading' : 'Read aloud'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadCard}
            className="btn-secondary rounded-lg px-4 py-2.5 text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap min-h-[42px]"
          >
            {downloaded ? <Check className="h-4 w-4 shrink-0" /> : <Download className="h-4 w-4 shrink-0" />}
            <span>{downloaded ? 'Saved PNG' : 'Warning card'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="btn-secondary rounded-lg px-4 py-2.5 text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap min-h-[42px]"
          >
            {copied ? <Check className="h-4 w-4 shrink-0" /> : <Copy className="h-4 w-4 shrink-0" />}
            <span>{copied ? 'Copied summary' : 'Copy summary'}</span>
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noreferrer"
            className="btn-primary rounded-lg px-4 py-2.5 text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap min-h-[42px]"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            <span>Warn on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export function ResultDetails({ result }) {
  const [replyCopied, setReplyCopied] = useState(false);
  const [showRecovery, setShowRecovery] = useState(result.verdict === 'scam');
  const [checkedSteps, setCheckedSteps] = useState({});

  const flags = result.red_flags || [];
  const urls = (result.rules?.urls || []).map((u) => inspectUrlDetails(u.url));
  const hasQuotes = Boolean(result.checkedText && flags.some((f) => f.quote));

  const copyReply = async () => {
    try {
      await navigator.clipboard.writeText(result.reply_suggestion);
      setReplyCopied(true);
      setTimeout(() => setReplyCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const toggleStep = (id) => {
    setCheckedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = RECOVERY_CHECKLIST.filter((item) => checkedSteps[item.id]).length;

  const jumpLinks = [
    (flags.length > 0 || hasQuotes) && { id: 'report-flags', label: 'Warning signs' },
    urls.length > 0 && { id: 'report-links', label: 'Link inspector' },
    { id: 'report-actions', label: 'What to do' },
    result.verdict !== 'likely_safe' && { id: 'report-recovery', label: 'Recovery steps' },
  ].filter(Boolean);

  const jumpTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-8 panel-enter">
      {/* Smooth jump navigation for longer reports */}
      {jumpLinks.length > 1 && (
        <nav
          aria-label="Jump to report section"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-hairline pb-3 text-xs font-medium text-ink-muted"
        >
          <span>Jump to</span>
          {jumpLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => jumpTo(link.id)}
              className="text-ink-secondary hover:text-ink transition-colors whitespace-nowrap"
            >
              {link.label}
            </button>
          ))}
        </nav>
      )}

      {/* Red flags + highlighted original message */}
      {result.extracted_text && !hasQuotes && (
        <section className="surface-card rounded-xl p-6">
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-hairline">
            <h3 className="text-base font-semibold text-ink">Text read from screenshot</h3>
            <span className="text-xs text-ink-muted">
              {result.source === 'ai' ? 'Extracted by AI' : 'Extracted on this device'}
            </span>
          </div>
          <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-secondary">
            {result.extracted_text}
          </p>
        </section>
      )}

      {(flags.length > 0 || hasQuotes) && (
        <section id="report-flags" className="surface-card rounded-xl overflow-hidden scroll-target">
          <div className={`grid grid-cols-1 ${hasQuotes && flags.length ? 'lg:grid-cols-12' : ''} divide-y lg:divide-y-0 lg:divide-x border-hairline`}>
            {flags.length > 0 && (
              <div className={hasQuotes ? 'lg:col-span-6 p-6' : 'p-6'}>
                <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-hairline">
                  <h3 className="text-base font-semibold text-ink">Warning signs found</h3>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {flags.length} {flags.length === 1 ? 'signal' : 'signals'}
                  </span>
                </div>
                <ul className="divide-y border-hairline">
                  {flags.map((f, idx) => (
                    <li key={idx} className="py-3.5 first:pt-4 last:pb-0">
                      <div className="text-sm font-semibold text-ink">{f.flag}</div>
                      {f.quote && (
                        <div className="mt-1 font-mono text-xs" style={{ color: 'var(--bad)' }}>
                          “{f.quote}”
                        </div>
                      )}
                      {f.explanation && (
                        <p className="mt-1 text-sm leading-relaxed text-ink-secondary">{f.explanation}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {hasQuotes && (
              <div className={flags.length ? 'lg:col-span-6 p-6 surface-subtle' : 'p-6'}>
                <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-hairline">
                  <h3 className="text-base font-semibold text-ink">Evidence in message</h3>
                  <span className="text-xs text-ink-muted">Matched phrases underlined</span>
                </div>
                <div className="pt-4">
                  <HighlightedText text={result.checkedText} quotes={flags.map((f) => f.quote)} />
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Forensic Link Inspector */}
      {urls.length > 0 && (
        <section id="report-links" className="surface-card rounded-xl p-6 scroll-target">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-hairline">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <h3 className="text-base font-semibold text-ink">Link inspector</h3>
            </div>
            <span className="text-xs text-ink-muted tabular-nums">
              {urls.length} {urls.length === 1 ? 'address checked' : 'addresses checked'}
            </span>
          </div>

          <div className="overflow-x-auto -mx-6 px-6 mt-2">
            <table className="w-full text-left border-collapse min-w-[620px]">
              <thead>
                <tr className="border-b border-hairline text-xs font-medium text-ink-muted">
                  <th className="py-3 pr-4">Scheme</th>
                  <th className="py-3 pr-4">Subdomain</th>
                  <th className="py-3 pr-4">Main domain</th>
                  <th className="py-3 pr-4">Risk score</th>
                  <th className="py-3">Findings</th>
                </tr>
              </thead>
              <tbody className="divide-y border-hairline text-sm">
                {urls.map((u) => (
                  <tr key={u.url} className="align-top">
                    <td className="py-3.5 pr-4 font-mono text-xs whitespace-nowrap" style={{ color: u.hasHttps ? 'var(--ink-secondary)' : 'var(--warn)' }}>
                      {u.protocol}
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-xs text-ink-muted break-all max-w-[140px]">
                      {u.subdomain}
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-ink whitespace-nowrap">
                      {u.domain}
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-xs tabular-nums whitespace-nowrap" style={{ color: u.score >= 30 ? 'var(--bad)' : u.score > 0 ? 'var(--warn)' : 'var(--good)' }}>
                      {u.score}/100
                    </td>
                    <td className="py-3.5 text-xs leading-relaxed">
                      {u.flags.length ? (
                        <span style={{ color: 'var(--bad)' }}>{u.flags.join(' · ')}</span>
                      ) : (
                        <span style={{ color: 'var(--good)' }}>No obvious tricks in this address</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Good signs + Next steps + Safe reply */}
      <section id="report-actions" className="surface-card rounded-xl p-6 scroll-target">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <h3 className="text-base font-semibold text-ink pb-3 border-b border-hairline">What to do now</h3>
            <ol className="mt-4 space-y-3">
              {(result.what_to_do || []).map((step, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-ink-secondary">
                  <span className="font-mono text-xs font-semibold tabular-nums mt-0.5 text-ink-muted w-5 shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            {result.reply_suggestion && (
              <div className="mt-6 pt-5 border-t border-hairline">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-ink">Safe reply you can send</h4>
                  <button
                    type="button"
                    onClick={copyReply}
                    className="text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap hover:underline"
                    style={{ color: 'var(--accent)' }}
                  >
                    {replyCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{replyCopied ? 'Copied' : 'Copy reply'}</span>
                  </button>
                </div>
                <p className="mt-2 rounded-lg p-3.5 text-sm leading-relaxed surface-subtle text-ink">
                  {result.reply_suggestion}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <h3 className="text-base font-semibold text-ink pb-3 border-b border-hairline">
              {result.safe_signs?.length ? 'Reassuring signs' : 'Key safety rule'}
            </h3>
            {result.safe_signs?.length ? (
              <ul className="mt-4 space-y-2.5">
                {result.safe_signs.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-secondary">
                    <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" style={{ color: 'var(--good)' }} aria-hidden="true" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                Pause before acting on unexpected requests. Legitimate banks, couriers, and government offices
                never ask for one-time codes, PINs, or urgent payments via links or gift cards.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Emergency recovery checklist for scam / suspicious */}
      {result.verdict !== 'likely_safe' && (
        <section id="report-recovery" className="surface-card rounded-xl overflow-hidden scroll-target">
          <button
            type="button"
            onClick={() => setShowRecovery((v) => !v)}
            className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:opacity-90 transition-opacity"
            aria-expanded={showRecovery}
          >
            <div className="flex items-center gap-3">
              <ShieldAlert className="h-5 w-5 shrink-0" style={{ color: 'var(--bad)' }} aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-ink">Already clicked, replied, or sent money?</div>
                <div className="text-xs text-ink-muted tabular-nums">
                  Emergency recovery checklist · {completedCount} of {RECOVERY_CHECKLIST.length} done
                </div>
              </div>
            </div>
            {showRecovery
              ? <ChevronUp className="h-4 w-4 text-ink-muted shrink-0" />
              : <ChevronDown className="h-4 w-4 text-ink-muted shrink-0" />}
          </button>

          {showRecovery && (
            <div className="px-6 pb-6 border-t border-hairline">
              <ul className="divide-y border-hairline mt-1">
                {RECOVERY_CHECKLIST.map((item) => {
                  const done = Boolean(checkedSteps[item.id]);
                  return (
                    <li key={item.id} className="py-3">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => toggleStep(item.id)}
                          className="mt-0.5 h-4 w-4 rounded shrink-0"
                          style={{ accentColor: 'var(--accent)' }}
                        />
                        <span className={`text-sm leading-relaxed ${done ? 'line-through text-ink-muted' : 'text-ink-secondary'}`}>
                          {item.label}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4 pt-4 border-t border-hairline text-xs text-ink-muted flex items-center gap-2">
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Your checklist stays private in this browser and is never uploaded.</span>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default function Result({ result, language = 'English' }) {
  return (
    <div className="space-y-6">
      <ResultSummaryCard result={result} language={language} />
      <ResultDetails result={result} />
    </div>
  );
}
