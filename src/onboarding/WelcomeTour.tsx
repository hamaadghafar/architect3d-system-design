import { useEffect, useLayoutEffect, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, Sparkles, X } from 'lucide-react';

import { TOUR_EVENT, TOUR_KEY as KEY } from './tourEvents';

interface Step {
  target?: string;
  title: string;
  text: string;
}

const STEPS: Step[] = [
  { title: 'Welcome to Architect3D 👋', text: 'Learn system design and cloud infrastructure step by step: read short lessons, then explore every architecture in interactive 3D. Free, no account needed.' },
  { target: 'roadmap', title: '1 · Follow the roadmap', text: 'Start with Stage 1 and go in order. Tick topics off as you finish them; your progress is saved in this browser.' },
  { target: 'search', title: '2 · Find anything fast', text: 'Press Ctrl + K (or ⌘ K) to search topics, interview questions, glossary terms and labs.' },
  { target: 'studio', title: '3 · Build in 3D', text: 'The Architecture Studio has reference blueprints, a drag-and-drop 3D Builder and Chaos Labs missions.' },
  { target: 'practice', title: '4 · Practice', text: 'Quizzes, flashcards and a timed mock interview help you remember what you learned and prepare for interviews.' },
  { target: 'theme', title: 'Light or dark?', text: 'Switch the reading theme here any time. You can replay this tour from the “How to use” section on the home page.' },
];

/** Short, skippable first-visit tour; shown once per browser. */
export function WelcomeTour() {
  const [open, setOpen] = useState(() => {
    try {
      return !window.localStorage.getItem(KEY);
    } catch {
      return false;
    }
  });
  const [i, setI] = useState(0);
  // The highlighted element's box, tagged with the step it belongs to (stale boxes are ignored at render).
  const [box, setBox] = useState<{ target: string; rect: DOMRect } | null>(null);
  const step = STEPS[i];

  useEffect(() => {
    const reopen = () => {
      setI(0);
      setOpen(true);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener(TOUR_EVENT, reopen);
    return () => window.removeEventListener(TOUR_EVENT, reopen);
  }, []);

  useLayoutEffect(() => {
    if (!open || !step.target) {
      return;
    }
    const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
    if (!el) {
      return;
    }
    el.scrollIntoView({ block: 'nearest' });
    const target = step.target;
    const update = () => setBox({ target, rect: el.getBoundingClientRect() });
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
      if (e.key === 'ArrowRight') setI((n) => Math.min(n + 1, STEPS.length - 1));
      if (e.key === 'ArrowLeft') setI((n) => Math.max(n - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!open) return null;

  function finish() {
    try {
      window.localStorage.setItem(KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    setOpen(false);
  }

  const last = i === STEPS.length - 1;
  const W = 340;
  // Place the card under the highlighted element (or centered if none / not visible).
  const rect = open && box && box.target === step.target ? box.rect : null;
  const visible = rect && rect.bottom > 0 && rect.top < window.innerHeight;
  const cardStyle: CSSProperties = visible
    ? {
        position: 'fixed',
        width: W,
        left: Math.min(Math.max(12, rect!.left + rect!.width / 2 - W / 2), window.innerWidth - W - 12),
        top: rect!.bottom + 14 + 220 > window.innerHeight ? Math.max(12, rect!.top - 14 - 220) : rect!.bottom + 14,
      }
    : { position: 'fixed', width: W, left: '50%', top: '50%', transform: 'translate(-50%, -50%)' };

  return (
    <div className="fixed inset-0 z-[85]" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="absolute inset-0 bg-black/50" onClick={finish} />
      {visible && (
        <div
          className="pointer-events-none fixed rounded-xl ring-2 ring-violet-400 transition-all duration-200"
          style={{ left: rect!.left - 6, top: rect!.top - 6, width: rect!.width + 12, height: rect!.height + 12, boxShadow: '0 0 0 9999px rgba(2,6,23,0.35), 0 0 0 3px rgba(118,156,241,0.55)' }}
        />
      )}
      <div style={{ ...cardStyle, maxWidth: 'calc(100vw - 24px)' }} className="animate-pop rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 eyebrow text-violet-300">
            <Sparkles size={13} /> Quick tour · {i + 1}/{STEPS.length}
          </div>
          <button onClick={finish} aria-label="Skip tour" className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100">
            <X size={15} />
          </button>
        </div>
        <h2 id="tour-title" className="mt-2 text-lg font-semibold text-slate-50">
          {step.title}
        </h2>
        <p className="mt-1.5 text-md leading-[1.65] text-slate-300">{step.text}</p>
        <div className="mt-4 flex items-center gap-2">
          <div className="flex gap-1">
            {STEPS.map((_, n) => (
              <span key={n} className={`h-1.5 rounded-full transition-all ${n === i ? 'w-5 bg-cyan-400' : 'w-1.5 bg-slate-700'}`} />
            ))}
          </div>
          <div className="ml-auto flex gap-2">
            {i > 0 && (
              <button onClick={() => setI(i - 1)} className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">
                <ArrowLeft size={14} /> Back
              </button>
            )}
            <button
              onClick={() => (last ? finish() : setI(i + 1))}
              className="inline-flex items-center gap-1 rounded-lg btn btn-primary px-3.5 py-1.5 text-sm font-semibold"
            >
              {last ? 'Start learning' : i === 0 ? 'Show me around' : 'Next'} {!last && <ArrowRight size={14} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
