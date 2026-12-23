const LABEL = { scam: '🚨 Scam', suspicious: '⚠️ Suspicious', likely_safe: '✅ Looks safe' };

export default function History({ items, onClear }) {
  if (!items.length) return <section className="card"><p>No checks yet. Your last 20 checks will show here, saved only on this device.</p></section>;
  return (
    <section className="card history">
      <div className="row between">
        <h2>Your recent checks</h2>
        <button type="button" className="link" onClick={onClear}>Clear history</button>
      </div>
      <ul>
        {items.map((h) => (
          <li key={h.at}>
            <div className="row between">
              <strong>{LABEL[h.verdict] || h.verdict}</strong>
              <span className="muted">{h.score}/100 · {new Date(h.at).toLocaleString()}</span>
            </div>
            {h.type && h.verdict !== 'likely_safe' && <p className="type">{h.type}</p>}
            <p className="muted clip">{h.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
