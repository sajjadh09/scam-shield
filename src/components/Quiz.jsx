import { useState } from 'react';
import { QUIZ } from '../lib/examples.js';

export default function Quiz() {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const done = i >= QUIZ.length;

  if (done) {
    const pct = Math.round((score / QUIZ.length) * 100);
    return (
      <section className="card quiz">
        <h2>You scored {score}/{QUIZ.length}</h2>
        <p>{pct === 100 ? 'Scam expert! Share this with someone who needs it.' : pct >= 60 ? 'Nice. A few tricks almost got you.' : 'Scammers are clever. Practice again and check messages with Scam Shield.'}</p>
        <button type="button" className="primary" onClick={() => { setI(0); setScore(0); setPicked(null); }}>Play again</button>
      </section>
    );
  }

  const q = QUIZ[i];
  const answer = (isScam) => {
    if (picked !== null) return;
    setPicked(isScam);
    if (isScam === q.answer) setScore((s) => s + 1);
  };

  return (
    <section className="card quiz">
      <p className="progress">Question {i + 1} of {QUIZ.length} · Score {score}</p>
      <div className="bubble">{q.text}</div>
      <div className="row">
        <button type="button" className={`big bad ${picked === true ? 'chosen' : ''}`} onClick={() => answer(true)} disabled={picked !== null}>🚨 Scam</button>
        <button type="button" className={`big good ${picked === false ? 'chosen' : ''}`} onClick={() => answer(false)} disabled={picked !== null}>✅ Safe</button>
      </div>
      {picked !== null && (
        <div className={`feedback ${picked === q.answer ? 'good' : 'bad'}`}>
          <strong>{picked === q.answer ? 'Correct!' : 'Not quite.'}</strong> It's {q.answer ? 'a scam' : 'safe'}. {q.why}
          <div><button type="button" className="primary" onClick={() => { setI(i + 1); setPicked(null); }}>Next</button></div>
        </div>
      )}
    </section>
  );
}
