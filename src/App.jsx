import { useEffect, useState } from 'react';
import Checker from './components/Checker.jsx';
import Quiz from './components/Quiz.jsx';
import History from './components/History.jsx';

const HISTORY_KEY = 'scamshield.history.v1';

export default function App() {
  const [tab, setTab] = useState('check');
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch { return []; }
  });

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20)));
  }, [history]);

  const addToHistory = (entry) => setHistory((h) => [entry, ...h].slice(0, 20));

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <img src="/shield.svg" alt="" width="36" height="36" />
          <div>
            <h1>Scam Shield</h1>
            <p>Is this message a scam? Find out in seconds.</p>
          </div>
        </div>
        <nav className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'check'} className={tab === 'check' ? 'on' : ''} onClick={() => setTab('check')}>Check a message</button>
          <button role="tab" aria-selected={tab === 'quiz'} className={tab === 'quiz' ? 'on' : ''} onClick={() => setTab('quiz')}>Spot the scam</button>
          <button role="tab" aria-selected={tab === 'history'} className={tab === 'history' ? 'on' : ''} onClick={() => setTab('history')}>
            History{history.length ? ` (${history.length})` : ''}
          </button>
        </nav>
      </header>

      <main>
        {tab === 'check' && <Checker onResult={addToHistory} />}
        {tab === 'quiz' && <Quiz />}
        {tab === 'history' && <History items={history} onClear={() => setHistory([])} />}
      </main>

      <footer className="foot">
        <p>
          Scam Shield gives advice, not a guarantee. Never share OTPs, PINs or passwords with anyone.
          Your messages are checked and not stored on our server. History stays on your device.
        </p>
      </footer>
    </div>
  );
}
