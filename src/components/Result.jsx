import { useState } from 'react';

const VERDICTS = {
  scam: { label: 'Scam', emoji: '🚨', cls: 'bad' },
  suspicious: { label: 'Suspicious', emoji: '⚠️', cls: 'warn' },
  likely_safe: { label: 'Looks safe', emoji: '✅', cls: 'good' },
};

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// Highlight the exact quoted phrases inside the original message.
function Highlighted({ text, quotes }) {
  const qs = [...new Set(quotes.filter((q) => q && q.length >= 2 && text.toLowerCase().includes(q.toLowerCase())))]
    .sort((a, b) => b.length - a.length);
  if (!qs.length) return <p className="original">{text}</p>;
  const re = new RegExp(`(${qs.map(escapeRe).join('|')})`, 'gi');
  const parts = text.split(re);
  return (
    <p className="original">
      {parts.map((p, i) => (qs.some((q) => q.toLowerCase() === p.toLowerCase())
        ? <mark key={i}>{p}</mark>
        : <span key={i}>{p}</span>))}
    </p>
  );
}

function Meter({ score, cls }) {
  return (
    <div className={`meter ${cls}`} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} aria-label="Risk score">
      <div className="meter-fill" style={{ width: `${score}%` }} />
      <span>{score}/100 risk</span>
    </div>
  );
}

export default function Result({ result }) {
  const v = VERDICTS[result.verdict] || VERDICTS.suspicious;
  const [copied, setCopied] = useState('');
  const flags = result.red_flags || [];
  const urls = result.rules?.urls || [];

  const copy = async (what, value) => {
    try { await navigator.clipboard.writeText(value); setCopied(what); setTimeout(() => setCopied(''), 1500); } catch { /* ignore */ }
  };

  const shareText = `Scam Shield says: ${v.label} (${result.risk_score}/100). ${result.summary}\n\nCheck your own messages: ${location.origin}`;

  return (
    <div className={`card result ${v.cls}`} aria-live="polite">
      <div className="verdict">
        <span className="emoji" aria-hidden>{v.emoji}</span>
        <div>
          <h2>{v.label}</h2>
          {result.scam_type && result.scam_type !== 'None' && result.verdict !== 'likely_safe' && <p className="type">{result.scam_type}</p>}
        </div>
      </div>
      <Meter score={result.risk_score} cls={v.cls} />
      <p className="summary">{result.summary}</p>
      {result.note && <p className="note">{result.note}</p>}

      {flags.length > 0 && (
        <>
          <h3>Red flags</h3>
          <ul className="flags">
            {flags.map((f, i) => (
              <li key={i}>
                <strong>{f.flag}</strong>
                {f.quote && <q>{f.quote}</q>}
                {f.explanation && <span>{f.explanation}</span>}
              </li>
            ))}
          </ul>
        </>
      )}

      {result.checkedText && flags.some((f) => f.quote) && (
        <>
          <h3>Where the warning signs are</h3>
          <Highlighted text={result.checkedText} quotes={flags.map((f) => f.quote)} />
        </>
      )}

      {urls.length > 0 && (
        <>
          <h3>Link check</h3>
          <ul className="links">
            {urls.map((u) => (
              <li key={u.url}>
                <code>{u.host}</code>
                {u.flags.length ? <span className="bad-text">{u.flags.join(' · ')}</span> : <span className="ok-text">No obvious tricks in this address</span>}
              </li>
            ))}
          </ul>
        </>
      )}

      {result.safe_signs?.length > 0 && (
        <>
          <h3>Good signs</h3>
          <ul className="plain">{result.safe_signs.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </>
      )}

      {result.what_to_do?.length > 0 && (
        <>
          <h3>What to do now</h3>
          <ol className="steps">{result.what_to_do.map((s, i) => <li key={i}>{s}</li>)}</ol>
        </>
      )}

      {result.reply_suggestion && (
        <div className="reply">
          <h3>Safe reply you can send</h3>
          <p>{result.reply_suggestion}</p>
          <button type="button" className="ghost" onClick={() => copy('reply', result.reply_suggestion)}>{copied === 'reply' ? 'Copied!' : 'Copy reply'}</button>
        </div>
      )}

      <div className="row share">
        <button type="button" className="ghost" onClick={() => copy('share', shareText)}>{copied === 'share' ? 'Copied!' : 'Copy result to warn family'}</button>
        <a className="ghost btn" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer">Share on WhatsApp</a>
      </div>
      <p className="source">{result.source === 'ai' ? `Checked by AI + rule scanner` : 'Checked by rule scanner'}</p>
    </div>
  );
}
