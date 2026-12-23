import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  SearchCheck,
} from 'lucide-react';
import { QUIZ } from '../lib/examples.js';

const BEST_KEY = 'scamshield.quiz.best.v1';

export default function Quiz({ onInspectMessage }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(() => {
    try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
  });

  const done = i >= QUIZ.length;

  useEffect(() => {
    if (done && score > best) {
      setBest(score);
      try { localStorage.setItem(BEST_KEY, String(score)); } catch { /* ignore */ }
    }
  }, [done, score, best]);

  const restart = () => {
    setI(0);
    setScore(0);
    setStreak(0);
    setPicked(null);
  };

  if (done) {
    const pct = Math.round((score / QUIZ.length) * 100);
    return (
      <section className="max-w-[720px] mx-auto surface-card rounded-xl p-8 text-center panel-enter">
        <div className="text-xs font-medium text-ink-muted">Training complete</div>
        <h1 className="mt-2 text-4xl font-semibold text-ink tabular-nums">
          You scored {score} out of {QUIZ.length}
        </h1>
        <p className="mt-3 text-base text-ink-secondary max-w-[46ch] mx-auto leading-relaxed">
          {pct === 100
            ? 'Sharp instincts. Share this quiz with a parent or friend who gets frequent unknown messages.'
            : pct >= 70
              ? 'Solid work. Watch closely for misspelled domains and small urgent fee requests.'
              : 'Scammers rely on urgency and habit. Replay the rounds to spot the recurring patterns faster.'}
        </p>

        <div className="mt-6 pt-6 border-t border-hairline flex flex-wrap justify-center gap-8 text-sm">
          <div>
            <div className="font-mono text-xl font-semibold text-ink tabular-nums">{pct}%</div>
            <div className="text-xs text-ink-muted">Accuracy</div>
          </div>
          <div>
            <div className="font-mono text-xl font-semibold text-ink tabular-nums">{best}/{QUIZ.length}</div>
            <div className="text-xs text-ink-muted">Personal best</div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={restart}
            className="btn-primary rounded-lg px-6 py-2.5 text-sm font-semibold inline-flex items-center gap-2 min-h-[44px]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Play again</span>
          </button>
        </div>
      </section>
    );
  }

  const q = QUIZ[i];
  const progressPct = Math.round(((i + (picked !== null ? 1 : 0)) / QUIZ.length) * 100);

  const answer = (isScam) => {
    if (picked !== null) return;
    setPicked(isScam);
    if (isScam === q.answer) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
  };

  return (
    <div className="max-w-[780px] mx-auto space-y-6 panel-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">Spot the scam</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Practice judging real-world SMS, WhatsApp, email, and job messages.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-ink-muted tabular-nums">
          <span>Score <strong className="text-ink font-mono">{score}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Streak <strong className="text-ink font-mono">{streak}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Best <strong className="text-ink font-mono">{best}/{QUIZ.length}</strong></span>
        </div>
      </div>

      {/* Progress hairline */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-ink-muted tabular-nums">
          <span>Question {i + 1} of {QUIZ.length}</span>
          <span>{progressPct}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full surface-subtle overflow-hidden">
          <div
            className="h-full transition-[width] duration-300 ease-out"
            style={{ width: `${progressPct}%`, backgroundColor: 'var(--accent)' }}
          />
        </div>
      </div>

      <section className="surface-card rounded-xl p-6 sm:p-8 space-y-6">
        <div className="space-y-3">
          <div className="text-xs font-medium text-ink-muted">{q.channel}</div>
          <blockquote
            className="rounded-xl p-5 text-base sm:text-lg leading-relaxed text-ink border border-hairline"
            style={{ backgroundColor: 'var(--surface-canvas)' }}
          >
            {q.text}
          </blockquote>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => answer(true)}
            disabled={picked !== null}
            className="rounded-xl px-5 py-4 text-base font-semibold inline-flex items-center justify-center gap-2.5 border transition-colors min-h-[54px] disabled:cursor-default"
            style={
              picked === true
                ? { backgroundColor: 'var(--bad-soft)', borderColor: 'var(--bad)', color: 'var(--bad)' }
                : { backgroundColor: 'var(--surface-card)', borderColor: 'var(--border-hairline)', color: 'var(--ink-primary)' }
            }
          >
            <AlertOctagon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Scam</span>
          </button>

          <button
            type="button"
            onClick={() => answer(false)}
            disabled={picked !== null}
            className="rounded-xl px-5 py-4 text-base font-semibold inline-flex items-center justify-center gap-2.5 border transition-colors min-h-[54px] disabled:cursor-default"
            style={
              picked === false
                ? { backgroundColor: 'var(--good-soft)', borderColor: 'var(--good)', color: 'var(--good)' }
                : { backgroundColor: 'var(--surface-card)', borderColor: 'var(--border-hairline)', color: 'var(--ink-primary)' }
            }
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Safe</span>
          </button>
        </div>

        {picked !== null && (
          <div
            className="rounded-xl p-5 border space-y-4 panel-enter"
            style={{
              backgroundColor: picked === q.answer ? 'var(--good-soft)' : 'var(--bad-soft)',
              borderColor: picked === q.answer ? 'var(--good-border)' : 'var(--bad-border)',
            }}
          >
            <div className="space-y-1">
              <div
                className="text-sm font-semibold"
                style={{ color: picked === q.answer ? 'var(--good)' : 'var(--bad)' }}
              >
                {picked === q.answer ? 'Correct.' : 'Not quite.'} This message is {q.answer ? 'a scam' : 'safe'}.
              </div>
              <p className="text-sm leading-relaxed text-ink-secondary">{q.why}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => { setI((n) => n + 1); setPicked(null); }}
                className="btn-primary rounded-lg px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 min-h-[42px]"
              >
                <span>{i + 1 === QUIZ.length ? 'See results' : 'Next question'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onInspectMessage?.(q.text)}
                className="btn-secondary rounded-lg px-4 py-2.5 text-sm font-medium inline-flex items-center gap-2 min-h-[42px]"
              >
                <SearchCheck className="h-4 w-4" />
                <span>Inspect in checker</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
