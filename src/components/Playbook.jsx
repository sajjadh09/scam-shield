import { useMemo, useState } from 'react';
import { Search, ArrowRight, ShieldCheck } from 'lucide-react';
import familyImg from '../assets/images/family_safety_editorial_1798066106670.jpg';
import { PLAYBOOK, PLAYBOOK_CATEGORIES } from '../lib/examples.js';

export default function Playbook({ onTestExample }) {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PLAYBOOK.filter((item) => {
      const catOk = category === 'All' || item.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q)
        || item.summary.toLowerCase().includes(q)
        || item.signs.some((s) => s.toLowerCase().includes(q))
        || item.rule.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  return (
    <div className="space-y-8 panel-enter">
      {/* Editorial banner with measured contrast scrim */}
      <section className="surface-card rounded-xl overflow-hidden relative aspect-[16/7] min-h-[220px] max-h-[340px]">
        {!imgFailed ? (
          <img
            src={familyImg}
            alt="A student and parent checking a smartphone message together at a sunlit table"
            className="w-full h-full object-cover object-center"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="w-full h-full surface-subtle" />
        )}
        <div
          className="absolute inset-0 flex flex-col justify-end p-6 sm:p-10"
          style={{
            background: 'linear-gradient(to top, rgba(11,17,19,0.88) 0%, rgba(11,17,19,0.52) 55%, rgba(11,17,19,0.16) 100%)',
          }}
        >
          <p className="text-xs font-medium text-white/80">Safety playbook · 8 common scams</p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-semibold tracking-tight text-white max-w-[22ch]">
            Know the trick before it arrives.
          </h1>
          <p className="mt-2 text-sm sm:text-base text-white/85 max-w-[58ch]">
            Share these everyday patterns with students, parents, and elders—or test any example straight inside the checker.
          </p>
        </div>
      </section>

      {/* Search + segmented category filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 p-1 rounded-lg surface-subtle border border-hairline">
          {PLAYBOOK_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                category === cat
                  ? 'surface-card text-ink'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <label className="relative block w-full md:w-64">
          <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search scams…"
            className="w-full surface-card border border-hairline rounded-lg pl-9 pr-3 py-2 text-sm text-ink placeholder:text-ink-muted"
          />
        </label>
      </div>

      {/* Hairline-divided 2-column editorial catalog */}
      {filtered.length === 0 ? (
        <div className="surface-card rounded-xl p-10 text-center">
          <p className="text-sm text-ink-secondary">No scam guides match “{query}”.</p>
          <button
            type="button"
            onClick={() => { setQuery(''); setCategory('All'); }}
            className="mt-3 text-sm font-medium hover:underline"
            style={{ color: 'var(--accent)' }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((item) => (
            <article key={item.id} className="surface-card rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="text-xs text-ink-muted">{item.category}</div>
                <h2 className="mt-1 text-xl font-semibold text-ink">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.summary}</p>

                <ul className="mt-4 pt-4 border-t border-hairline space-y-2 text-sm text-ink-secondary">
                  {item.signs.map((sign, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs text-ink-muted mt-0.5 tabular-nums">0{idx + 1}.</span>
                      <span>{sign}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 pt-4 border-t border-hairline space-y-3">
                <div className="flex items-start gap-2 text-xs leading-relaxed text-ink">
                  <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                  <span>{item.rule}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onTestExample?.(item.example)}
                  className="btn-secondary rounded-lg px-4 py-2 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap min-h-[38px]"
                >
                  <span>Test example in checker</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
