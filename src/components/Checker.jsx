import { useRef, useState } from 'react';
import { EXAMPLES, LANGUAGES } from '../lib/examples.js';
import { heuristicResult, analyzeText } from '../lib/heuristics.js';
import Result from './Result.jsx';

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function Checker({ onResult }) {
  const [text, setText] = useState('');
  const [image, setImage] = useState(null); // { data, mimeType, preview, name }
  const [language, setLanguage] = useState(() => localStorage.getItem('scamshield.lang') || 'English');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const fileRef = useRef(null);

  const pickImage = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Please choose an image file.'); return; }
    if (file.size > 4 * 1024 * 1024) { setError('Image is too big. Use one under 4 MB.'); return; }
    const data = await fileToBase64(file);
    setImage({ data, mimeType: file.type, preview: URL.createObjectURL(file), name: file.name });
    setError('');
  };

  const onPaste = (e) => {
    const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
    if (item) { e.preventDefault(); pickImage(item.getAsFile()); }
  };

  const check = async () => {
    if (!text.trim() && !image) { setError('Paste a message, link or screenshot first.'); return; }
    setLoading(true); setError(''); setResult(null);
    localStorage.setItem('scamshield.lang', language);
    let out;
    try {
      const r = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language, image: image ? { data: image.data, mimeType: image.mimeType } : null }),
      });
      if (r.status === 404) throw new Error('no-api');
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Something went wrong.');
      out = data;
    } catch (e) {
      if (e.message === 'no-api' || e.name === 'TypeError') {
        if (!text.trim()) { setError('Screenshot checks need the server. Run with "vercel dev" or deploy.'); setLoading(false); return; }
        out = { ...heuristicResult(text), rules: analyzeText(text), note: 'Server not reachable, showing rule-based check only.' };
      } else {
        setError(e.message); setLoading(false); return;
      }
    }
    const checkedText = text || out.extracted_text || '';
    setResult({ ...out, checkedText });
    onResult?.({ at: Date.now(), text: checkedText.slice(0, 280), verdict: out.verdict, score: out.risk_score, type: out.scam_type });
    setLoading(false);
  };

  const reset = () => { setText(''); setImage(null); setResult(null); setError(''); };

  return (
    <section className="checker">
      <div className="card input-card">
        <label htmlFor="msg" className="label">Paste the message, email or link</label>
        <textarea
          id="msg"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={onPaste}
          placeholder="e.g. Your account has been blocked. Verify your OTP at http://..."
          rows={6}
          maxLength={6000}
        />

        <div className="row">
          <button type="button" className="ghost" onClick={() => fileRef.current?.click()}>
            📷 {image ? 'Change screenshot' : 'Add screenshot'}
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pickImage(e.target.files?.[0])} />
          <label className="lang">
            Answer in
            <select value={language} onChange={(e) => setLanguage(e.target.value)}>
              {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
        </div>

        {image && (
          <div className="preview">
            <img src={image.preview} alt="Screenshot to check" />
            <button type="button" className="link" onClick={() => setImage(null)}>Remove</button>
          </div>
        )}

        <div className="row">
          <button type="button" className="primary" onClick={check} disabled={loading}>
            {loading ? 'Checking…' : 'Check it'}
          </button>
          {(text || image || result) && <button type="button" className="link" onClick={reset}>Clear</button>}
        </div>

        {error && <p className="error" role="alert">{error}</p>}

        <div className="examples">
          <span>Try an example:</span>
          {EXAMPLES.map((ex) => (
            <button key={ex.label} type="button" className="chip" onClick={() => { setText(ex.text); setImage(null); setResult(null); }}>
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <div className="card skeleton" aria-busy="true"><div /><div /><div /></div>}
      {result && <Result result={result} />}
    </section>
  );
}
