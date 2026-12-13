import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Layers, RotateCcw, Timer, Trophy, XCircle, GraduationCap } from 'lucide-react';
import { CURRICULUM } from '../content/curriculum';
import { Link } from '../components/Link';
import { ProgressBar } from '../components/ui/Surface';
import { ButtonLink } from '../components/ui/Button';
import { allFlashcards, buildQuiz, quizPoolSize, type QuizQuestion } from '../practice/questions';
import { loadBest, saveBest, useSrs, type Grade } from '../practice/useSrs';
import { useProgress } from '../progress/useProgress';
import { PASS_PERCENT, isPass, useResults } from '../results/useResults';

type Tab = 'quiz' | 'cards';

function ModuleSelect({ value, onChange, withGlossary = false }: { value: string; onChange: (v: string) => void; withGlossary?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-400">
      Module
      <select value={value} onChange={(e) => onChange(e.target.value)} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-md text-slate-100">
        <option value="all">All modules</option>
        {CURRICULUM.map((m) => (
          <option key={m.id} value={m.id}>
            {m.number}. {m.short}
          </option>
        ))}
        {withGlossary && <option value="glossary">Glossary terms</option>}
      </select>
    </label>
  );
}

/* ------------------------------ Quiz ------------------------------ */

function Quiz() {
  const [moduleId, setModuleId] = useState('all');
  const [length, setLength] = useState(10);
  const [seed, setSeed] = useState(0);
  const questions = useMemo<QuizQuestion[]>(() => buildQuiz(moduleId, length), [moduleId, length, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<string[]>([]);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [finished, setFinished] = useState(false);
  const [best, setBest] = useState(loadBest);
  const mark = useProgress((s) => s.mark);

  const restart = (m = moduleId, len = length) => {
    setModuleId(m);
    setLength(len);
    setSeed((n) => n + 1);
    setI(0);
    setPicked(null);
    setScore(0);
    setMissed([]);
    setStartedAt(Date.now());
    setFinished(false);
  };

  const q = questions[i];
  if (!q) return <p className="text-slate-400">No questions for this module yet.</p>;

  const next = () => {
    if (i + 1 >= questions.length) {
      const pct = Math.round((score / questions.length) * 100);
      setBest(saveBest(moduleId, pct));
      if (isPass(pct)) mark(`x:quiz-${moduleId}`);
      const modTitle = moduleId === 'all' ? 'All modules' : (CURRICULUM.find((m) => m.id === moduleId)?.title ?? moduleId);
      useResults.getState().record({
        kind: 'quiz',
        title: `Quiz · ${modTitle} · ${questions.length} Qs`,
        score: pct,
        seconds: Math.round((Date.now() - startedAt) / 1000),
        retry: '/practice',
        items: [
          { label: 'Correct answers', value: `${score}/${questions.length}`, ok: isPass(pct) },
          ...missed.map((p) => ({ label: p.length > 90 ? `${p.slice(0, 88)}…` : p, value: 'Wrong', ok: false })),
        ],
      });
      setFinished(true);
    } else {
      setI(i + 1);
      setPicked(null);
    }
  };

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="animate-pop rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-8 text-center">
        <Trophy size={40} className={`mx-auto ${isPass(pct) ? 'text-violet-300' : 'text-slate-500'}`} />
        <div className="mt-3 text-4xl font-bold text-slate-50">
          {score} / {questions.length}
        </div>
        <p className="mt-2 text-base text-slate-300">
          {pct >= 90
            ? 'Outstanding! You really know this.'
            : isPass(pct)
              ? 'Great job, you passed!'
              : pct >= 40
                ? 'Good start. Review the topics and try again.'
                : 'Keep going! Read the lessons, then come back.'}
        </p>
        <div
          className={`mx-auto mt-3 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold ring-1 ${isPass(pct) ? 'bg-emerald-500/15 text-emerald-200 ring-emerald-500/40' : 'bg-rose-500/15 text-rose-200 ring-rose-500/40'}`}
        >
          {isPass(pct) ? `PASSED · ${pct}%` : `NOT PASSED · ${pct}% (need ${PASS_PERCENT}%)`}
        </div>
        <p className="mt-2 text-sm text-slate-500">
          <Link to="/reports" className="text-cyan-300 underline">
            See your full report
          </Link>
        </p>
        <p className="mt-1 text-sm text-slate-500">Best score for this selection: {best[moduleId] ?? pct}%</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button onClick={() => restart()} className="inline-flex items-center gap-2 rounded-xl btn btn-success px-5 py-2.5 text-md font-semibold">
            <RotateCcw size={16} /> New quiz
          </button>
          <Link to="/practice/mock-interview" className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-5 py-2.5 text-md font-semibold text-slate-200 hover:border-slate-500">
            <Timer size={16} /> Try a mock interview
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <ModuleSelect value={moduleId} onChange={(m) => restart(m)} />
          <div className="inline-flex rounded-xl bg-slate-900 p-1 ring-1 ring-slate-700" role="radiogroup" aria-label="Number of questions">
            {[10, 20, 30].map((n) => (
              <button
                key={n}
                role="radio"
                aria-checked={length === n}
                onClick={() => restart(moduleId, n)}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${length === n ? 'btn btn-success' : 'text-slate-300 hover:text-slate-100'}`}
              >
                {n} Qs
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500">{quizPoolSize(moduleId)} questions in this pool</span>
        </div>
        <div className="text-sm text-slate-400">
          Question <b className="text-slate-100">{i + 1}</b> of {questions.length} · Score <b className="text-emerald-300">{score}</b>
        </div>
      </div>
      <ProgressBar className="mt-3" size="sm" value={i / questions.length} label="Quiz progress" />

      <div key={q.id} className="animate-pop mt-6 rounded-2xl border border-slate-800 bg-slate-900/50 p-6 md:p-8">
        <div className={`eyebrow ${q.kind === 'concept' ? 'text-cyan-300' : q.kind === 'scenario' ? 'text-emerald-300' : 'text-violet-300'}`}>
          {q.kind === 'concept' ? 'Concept check' : q.kind === 'scenario' ? 'Scenario · what would you do?' : 'Interview question · pick the best opening answer'}
        </div>
        <h2 className="mt-2 text-xl font-semibold leading-[1.5] text-slate-50">{q.prompt}</h2>
        <ul className="mt-5 space-y-2.5">
          {q.options.map((o, n) => {
            const state = picked === null ? 'idle' : n === q.correct ? 'right' : n === picked ? 'wrong' : 'dim';
            return (
              <li key={n}>
                <button
                  disabled={picked !== null}
                  onClick={() => {
                    setPicked(n);
                    if (n === q.correct) setScore((s) => s + 1);
                    else setMissed((m) => [...m, q.prompt]);
                  }}
                  className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-md leading-[1.55] transition-colors ${
                    state === 'idle'
                      ? 'border-slate-700 text-slate-200 hover:border-cyan-400/60 hover:bg-cyan-500/5'
                      : state === 'right'
                        ? 'border-emerald-400/70 bg-emerald-500/10 text-emerald-100'
                        : state === 'wrong'
                          ? 'border-rose-400/70 bg-rose-500/10 text-rose-100'
                          : 'border-slate-800 text-slate-500'
                  }`}
                >
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-slate-800 font-mono text-xs text-slate-300">{String.fromCharCode(65 + n)}</span>
                  <span className="flex-1">{o}</span>
                  {state === 'right' && <CheckCircle2 size={18} className="shrink-0 text-emerald-300" />}
                  {state === 'wrong' && <XCircle size={18} className="shrink-0 text-rose-300" />}
                </button>
              </li>
            );
          })}
        </ul>
        {picked !== null && (
          <div role="status" className={`animate-pop mt-5 rounded-xl border p-4 ${picked === q.correct ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-rose-500/40 bg-rose-500/5'}`}>
            <div className={`flex items-center gap-2 text-md font-semibold ${picked === q.correct ? 'text-emerald-300' : 'text-rose-300'}`}>
              {picked === q.correct ? <CheckCircle2 size={17} aria-hidden /> : <XCircle size={17} aria-hidden />}
              {picked === q.correct ? 'Correct!' : `Not quite. The answer is ${String.fromCharCode(65 + q.correct)}.`}
            </div>
            <p className="mt-1 text-md leading-[1.65] text-slate-300">{q.explain}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button autoFocus onClick={next} className="inline-flex items-center gap-2 rounded-lg btn btn-primary px-4 py-2 text-md font-semibold">
                {i + 1 >= questions.length ? 'See results' : 'Next question'} <ArrowRight size={15} />
              </button>
              <Link to={q.link} className="inline-flex items-center gap-1.5 text-sm text-cyan-300 hover:underline">
                <BookOpen size={14} /> Review this topic
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------- Flashcards ---------------------------- */

function Flashcards() {
  const [moduleId, setModuleId] = useState('all');
  const states = useSrs((s) => s.cards);
  const grade = useSrs((s) => s.grade);
  const [flipped, setFlipped] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const deck = useMemo(() => allFlashcards().filter((c) => moduleId === 'all' || c.moduleId === moduleId), [moduleId]);
  const due = deck.filter((c) => (states[c.id]?.due ?? 0) <= now);
  // New cards come after reviewed-but-due cards, in syllabus order.
  const queue = [...due.filter((c) => states[c.id]), ...due.filter((c) => !states[c.id])];
  const card = queue[0];
  const learned = deck.filter((c) => (states[c.id]?.box ?? 0) >= 3).length;

  const onGrade = (g: Grade) => {
    if (!card) return;
    grade(card.id, g);
    setFlipped(false);
    setNow(Date.now());
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ModuleSelect value={moduleId} onChange={setModuleId} withGlossary />
        <div className="flex gap-4 text-sm text-slate-400">
          <span>
            Due now <b className="text-violet-300">{queue.length}</b>
          </span>
          <span>
            Learned <b className="text-emerald-300">{learned}</b> / {deck.length}
          </span>
        </div>
      </div>

      {card ? (
        <>
          <button
            key={card.id}
            onClick={() => setFlipped(!flipped)}
            aria-label={flipped ? 'Show question' : 'Show answer'}
            className={`animate-pop mt-6 flex min-h-[260px] w-full flex-col justify-center rounded-2xl border p-8 text-center transition-colors ${flipped ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-cyan-500/30 bg-slate-900/60 hover:border-cyan-400/60'}`}
          >
            <span className="eyebrow text-slate-500">
              {card.source} · {flipped ? 'Answer' : 'Question (click to flip)'}
            </span>
            <span className={`mx-auto mt-4 max-w-[60ch] ${flipped ? 'text-base leading-[1.75] text-slate-200' : 'text-xl font-semibold leading-[1.5] text-slate-50'}`}>
              {flipped ? card.back : card.front}
            </span>
          </button>
          {flipped ? (
            <div className="mt-4 grid grid-cols-3 gap-3">
              {(
                [
                  ['again', 'Again', 'Didn’t know it', 'border-rose-500/40 text-rose-200 hover:bg-rose-500/10'],
                  ['good', 'Good', 'Knew it', 'border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/10'],
                  ['easy', 'Easy', 'Too easy', 'border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/10'],
                ] as const
              ).map(([g, label, hint, cls]) => (
                <button key={g} onClick={() => onGrade(g)} className={`rounded-xl border px-3 py-3 text-md font-semibold ${cls}`}>
                  {label}
                  <span className="block text-xs font-normal text-slate-400">{hint}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-center text-sm text-slate-500">Think of your answer, then click the card to check it.</p>
          )}
          <div className="mt-3 text-center">
            <Link to={card.link} className="text-sm text-cyan-300 hover:underline">
              Open the lesson for this card
            </Link>
          </div>
        </>
      ) : (
        <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-10 text-center">
          <CheckCircle2 size={36} className="mx-auto text-emerald-300" />
          <p className="mt-3 text-lg font-semibold text-slate-100">All caught up!</p>
          <p className="mt-1 text-md text-slate-400">No cards are due in this deck. Come back tomorrow, or pick another module.</p>
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Page ------------------------------ */

export function PracticePage() {
  const [tab, setTab] = useState<Tab>('quiz');
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="eyebrow flex items-center gap-2 text-emerald-300">
        <GraduationCap size={14} aria-hidden /> Practice
      </div>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">Test what you’ve learned</h1>
      <p className="mt-3 max-w-[68ch] text-base leading-[1.75] text-slate-400">
        Short quizzes check your understanding; flashcards use spaced repetition so you review each card right before you’d forget it. Everything is saved in your browser.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Practice mode">
        {(
          [
            ['quiz', 'Quiz', Trophy],
            ['cards', 'Flashcards', Layers],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            role="tab"
            id={`tab-${id}`}
            aria-controls="practice-panel"
            aria-selected={tab === id}
            tabIndex={tab === id ? 0 : -1}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                const nextTab = id === 'quiz' ? 'cards' : 'quiz';
                setTab(nextTab);
                document.getElementById(`tab-${nextTab}`)?.focus();
              }
            }}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-md font-semibold ring-1 transition-colors ${tab === id ? 'bg-emerald-500/15 text-emerald-100 ring-emerald-400/60' : 'text-slate-300 ring-slate-700 hover:text-slate-100'}`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>
        <ButtonLink to="/practice/mock-interview" variant="ghost" className="sm:ml-auto" icon={<Timer size={16} aria-hidden />}>
          Timed mock interview
        </ButtonLink>
      </div>

      <div id="practice-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-8">
        {tab === 'quiz' ? <Quiz /> : <Flashcards />}
      </div>
    </main>
  );
}
