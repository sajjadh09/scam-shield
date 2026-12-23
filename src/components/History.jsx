import { useMemo, useState } from 'react';
import {
  Search,
  FileDown,
  Trash2,
  ArrowLeft,
  RotateCcw,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { exportHistoryCsv } from '../lib/exportCard.js';
import { heuristicResult, analyzeText } from '../lib/heuristics.js';
import Result from './Result.jsx';

const VERDICT_META = {
  scam: { label: 'Scam', color: 'var(--bad)', Icon: AlertOctagon },
  suspicious: { label: 'Suspicious', color: 'var(--warn)', Icon: AlertTriangle },
  likely_safe: { label: 'Looks safe', color: 'var(--good)', Icon: CheckCircle2 },
};

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'scam', label: 'Scam' },
  { id: 'suspicious', label: 'Suspicious' },
  { id: 'likely_safe', label: 'Safe' },
];

export default function History({ items, onClear, onStartCheck, onRecheck }) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [selected, setSelected] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== 'all' && item.verdict !== filter) return false;
      if (!q) return true;
      return (
        (item.text || '').toLowerCase().includes(q)
        || (item.type || '').toLowerCase().includes(q)
      );
    });
  }, [items, filter, query]);

  if (selected) {
    const snapshot = selected.snapshot || {
      ...heuristicResult(selected.text),
      rules: analyzeText(selected.text),
      checkedText: selected.text,
      verdict: selected.verdict,
      risk_score: selected.score,
      scam_type: selected.type,
    };

    return (
      <div className="space-y-6 panel-enter">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to history</span>
          </button>

          <button
            type="button"
            onClick={() => onRecheck?.(selected.text)}
            className="btn-secondary rounded-lg px-4 py-2 text-sm font-medium inline-flex items-center gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Re-check message</span>
          </button>
        </div>

        <Result result={snapshot} />
      </div>
    );
  }

  if (!items.length) {
    return (
      <section className="surface-card rounded-xl p-10 text-center max-w-[640px] mx-auto panel-enter">
        <h1 className="text-2xl font-semibold text-ink">No checks saved yet</h1>
        <p className="mt-2 text-sm text-ink-secondary leading-relaxed max-w-[44ch] mx-auto">
          Your last 50 message checks stay privately on this device so you can review, filter, or export them anytime.
        </p>
        <button
          type="button"
          onClick={onStartCheck}
          className="mt-6 btn-primary rounded-lg px-6 py-2.5 text-sm font-semibold min-h-[44px]"
        >
          Check your first message
        </button>
      </section>
    );
  }

  const scamCount = items.filter((i) => i.verdict === 'scam').length;
  const suspiciousCount = items.filter((i) => i.verdict === 'suspicious').length;

  return (
    <div className="space-y-6 panel-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">Recent checks</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted tabular-nums">
            <span>{items.length} saved locally</span>
            <span aria-hidden="true">·</span>
            <span>{scamCount} scam</span>
            <span aria-hidden="true">·</span>
            <span>{suspiciousCount} suspicious</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportHistoryCsv(filtered)}
            disabled={!filtered.length}
            className="btn-secondary rounded-lg px-3.5 py-2 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap min-h-[38px] disabled:opacity-50"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="btn-secondary rounded-lg px-3.5 py-2 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap min-h-[38px]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear all</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => { onClear(); setConfirmClear(false); }}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-white min-h-[38px]"
                style={{ backgroundColor: 'var(--bad)' }}
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="btn-secondary rounded-lg px-3 py-2 text-xs font-medium min-h-[38px]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filter + search toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg surface-subtle border border-hairline w-fit">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === f.id ? 'surface-card text-ink' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <label className="relative block w-full sm:w-64">
          <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter excerpts or types…"
            className="w-full surface-card border border-hairline rounded-lg pl-9 pr-3 py-2 text-sm text-ink placeholder:text-ink-muted"
          />
        </label>
      </div>

      {/* Ledger table */}
      {filtered.length === 0 ? (
        <div className="surface-card rounded-xl p-10 text-center">
          <p className="text-sm text-ink-secondary">No checks match your current search or filter.</p>
          <button
            type="button"
            onClick={() => { setFilter('all'); setQuery(''); }}
            className="mt-3 text-sm font-medium hover:underline"
            style={{ color: 'var(--accent)' }}
          >
            Show all checks
          </button>
        </div>
      ) : (
        <div className="surface-card rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-hairline text-xs font-medium text-ink-muted surface-subtle">
                  <th className="py-3 pl-5 pr-4">Verdict</th>
                  <th className="py-3 pr-4">Risk</th>
                  <th className="py-3 pr-4">Message</th>
                  <th className="py-3 pr-5 text-right">Checked</th>
                </tr>
              </thead>
              <tbody className="divide-y border-hairline">
                {filtered.map((item) => {
                  const meta = VERDICT_META[item.verdict] || VERDICT_META.suspicious;
                  const Icon = meta.Icon;
                  return (
                    <tr
                      key={item.at}
                      onClick={() => setSelected(item)}
                      className="cursor-pointer transition-colors hover:bg-[var(--surface-subtle)]"
                    >
                      <td className="py-3.5 pl-5 pr-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: meta.color }}>
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{meta.label}</span>
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs tabular-nums font-medium text-ink whitespace-nowrap">
                        {item.score}/100
                      </td>
                      <td className="py-3.5 pr-4 max-w-[380px]">
                        {item.type && item.verdict !== 'likely_safe' && (
                          <div className="text-xs font-medium text-ink mb-0.5 truncate">{item.type}</div>
                        )}
                        <div className="text-xs text-ink-secondary truncate">{item.text || 'Screenshot check'}</div>
                      </td>
                      <td className="py-3.5 pr-5 text-right font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
                        {new Date(item.at).toLocaleDateString()} · {new Date(item.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
