import { useEffect, useState } from 'react';
import { Sun, Moon, ArrowUp } from 'lucide-react';
import Checker from './components/Checker.jsx';
import Quiz from './components/Quiz.jsx';
import Playbook from './components/Playbook.jsx';
import History from './components/History.jsx';

const HISTORY_KEY = 'scamshield.history.v1';
const THEME_KEY = 'scamshield.theme';

const NAV_ITEMS = [
  { id: 'check', label: 'Checker' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'playbook', label: 'Playbook' },
  { id: 'history', label: 'History' },
];

export default function App() {
  const [tab, setTab] = useState('check');
  const [queuedText, setQueuedText] = useState('');
  const [focusSignal, setFocusSignal] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);

  const [history, setHistory] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      /* ignore */
    }
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 50)));
    } catch {
      /* ignore */
    }
  }, [history]);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        const y = window.scrollY || 0;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        setScrolled(y > 10);
        setShowTop(y > 360);
        setScrollProgress(Math.min(1, Math.max(0, y / max)));
        raf = 0;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [tab]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const addToHistory = (entry) => {
    setHistory((prev) => [entry, ...prev].slice(0, 50));
  };

  const navigateTab = (id) => {
    setTab(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openInChecker = (text) => {
    setQueuedText(text);
    setTab('check');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startNewCheck = () => {
    setTab('check');
    setFocusSignal((n) => n + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-dvh flex flex-col overflow-x-clip">
      {/* Strict 3-Zone Top Bar Contract with frosted scroll & progress line */}
      <header className={`sticky top-0 z-30 border-b border-hairline site-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => navigateTab('check')}
            className="inline-flex items-center gap-2.5 text-lg font-semibold font-display tracking-tight text-ink whitespace-nowrap shrink-0"
          >
            <img src="/shield.svg" alt="" width="24" height="24" className="shrink-0" />
            <span>Scam Shield</span>
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active ? 'text-ink' : 'text-ink-secondary hover:text-ink border-transparent'
                  }`}
                  style={active ? { borderColor: 'var(--accent)' } : undefined}
                >
                  {item.label}
                  {item.id === 'history' && history.length > 0 ? ` (${history.length})` : ''}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={startNewCheck}
              className="btn-primary rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 min-h-[38px]"
            >
              New check
            </button>
          </div>
        </div>

        {/* Compact mobile tab strip (keeps total sticky height <= 15% of viewport) */}
        <nav
          className="md:hidden border-t border-hairline px-4 flex items-center justify-between gap-2 overflow-x-auto h-11"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`h-full px-2 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors inline-flex items-center ${
                  active ? 'text-ink' : 'text-ink-secondary border-transparent'
                }`}
                style={active ? { borderColor: 'var(--accent)' } : undefined}
              >
                {item.label}
                {item.id === 'history' && history.length > 0 ? ` (${history.length})` : ''}
              </button>
            );
          })}
        </nav>

        {/* Smooth compositor-only reading progress line */}
        <div className="scroll-progress-track" aria-hidden="true">
          <div
            className="scroll-progress-bar"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1180px] mx-auto px-4 sm:px-6 py-7 sm:py-10">
        {tab === 'check' && (
          <Checker
            onResult={addToHistory}
            initialText={queuedText}
            onInitialConsumed={() => setQueuedText('')}
            focusSignal={focusSignal}
            onOpenQuiz={() => navigateTab('quiz')}
            onOpenPlaybook={() => navigateTab('playbook')}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        )}
        {tab === 'quiz' && <Quiz onInspectMessage={openInChecker} />}
        {tab === 'playbook' && <Playbook onTestExample={openInChecker} />}
        {tab === 'history' && (
          <History
            items={history}
            onClear={() => setHistory([])}
            onStartCheck={startNewCheck}
            onRecheck={openInChecker}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-hairline mt-10">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-ink-muted">
          <p className="max-w-[68ch] leading-relaxed">
            Scam Shield provides guidance, not a guarantee. Never share OTPs, PINs, or passwords with anyone.
            Messages are checked without being stored on our server; history stays on this device.
          </p>

          <div className="flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-ink transition-colors whitespace-nowrap min-h-[36px]"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Smooth Back-to-Top Floating Action */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Back to top"
        tabIndex={showTop ? 0 : -1}
        className={`fixed bottom-5 right-5 z-20 h-11 w-11 rounded-full btn-primary inline-flex items-center justify-center back-to-top ${
          showTop ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        <ArrowUp className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
