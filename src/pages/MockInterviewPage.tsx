import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Circle, ExternalLink, Pause, Play, RotateCcw, Shuffle, Sparkles, Timer, Trophy } from 'lucide-react';
import { Link } from '../components/Link';
import { PILLAR_META, PILLAR_ORDER, analyze, type Analysis } from '../studio/rules';
import { toGraph } from '../studio/share';
import { topicPath } from '../router';
import { useProgress } from '../progress/useProgress';
import { PASS_PERCENT, isPass, useResults } from '../results/useResults';
import { MOCK_PROMPTS, type MockPrompt } from '../practice/mockPrompts';

const PROMPTS = MOCK_PROMPTS;
type Level = 'All' | MockPrompt['level'];

const PHASES = [
  { id: 'req', title: 'Clarify requirements', minutes: 5, items: ['Functional requirements (what users can do)', 'Non-functional: scale, latency, availability', 'What is out of scope'] },
  { id: 'est', title: 'Back-of-the-envelope estimates', minutes: 5, items: ['QPS (average and peak)', 'Storage per year', 'Bandwidth'] },
  { id: 'hld', title: 'High-level design', minutes: 15, items: ['Draw the main components in the 3D Builder', 'APIs between client and services', 'Data model and database choice'] },
  { id: 'deep', title: 'Deep dive', minutes: 15, items: ['Scale the hardest component', 'Caching strategy', 'Consistency and failure handling'] },
  { id: 'wrap', title: 'Bottlenecks & wrap-up', minutes: 5, items: ['Single points of failure removed', 'Monitoring and alerts', 'Trade-offs you made, and what you would do next'] },
];
const TOTAL = PHASES.reduce((s, p) => s + p.minutes, 0) * 60;
const KEY = 'architect3d.mock.v1';

interface MockState {
  promptId: string;
  checks: Record<string, boolean>;
  notes: string;
  elapsed: number;
}

function loadState(): MockState {
  try {
    const s = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as MockState | null;
    if (s && typeof s.promptId === 'string') return { ...s, elapsed: s.elapsed ?? 0 };
  } catch {
    /* ignore */
  }
  return { promptId: PROMPTS[0].id, checks: {}, notes: '', elapsed: 0 };
}

const fmt = (sec: number) => `${String(Math.floor(Math.abs(sec) / 60)).padStart(2, '0')}:${String(Math.floor(Math.abs(sec) % 60)).padStart(2, '0')}`;

function builderGraph() {
  try {
    return toGraph(JSON.parse(window.localStorage.getItem('architect3d.builder.v1') ?? 'null'));
  } catch {
    return null;
  }
}

export function MockInterviewPage() {
  const [st, setSt] = useState<MockState>(loadState);
  const [running, setRunning] = useState(false);
  const [level, setLevel] = useState<Level>('All');
  const [result, setResult] = useState<{ analysis: Analysis | null; nodes: number } | null>(null);
  const prompt = PROMPTS.find((p) => p.id === st.promptId) ?? PROMPTS[0];

  useEffect(() => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(st));
    } catch {
      /* ignore */
    }
  }, [st]);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setSt((s) => ({ ...s, elapsed: s.elapsed + 1 })), 1000);
    return () => window.clearInterval(t);
  }, [running]);

  const remaining = TOTAL - st.elapsed;
  const currentPhase = useMemo(() => {
    let acc = 0;
    for (const p of PHASES) {
      acc += p.minutes * 60;
      if (st.elapsed < acc) return p.id;
    }
    return 'wrap';
  }, [st.elapsed]);

  const allItems = PHASES.flatMap((p) => p.items.map((_, i) => `${p.id}:${i}`));
  const checked = allItems.filter((id) => st.checks[id]).length;
  const coverage = Math.round((checked / allItems.length) * 100);
  const designScore = result?.analysis ? result.analysis.overall : 0;
  const final = result ? Math.round(coverage * 0.5 + designScore * 0.5) : null;

  const reset = (promptId = st.promptId) => {
    setRunning(false);
    setResult(null);
    setSt({ promptId, checks: {}, notes: '', elapsed: 0 });
  };

  const score = () => {
    const g = builderGraph();
    setRunning(false);
    const analysis = g && g.nodes.length ? analyze(g) : null;
    const design = analysis ? analysis.overall : 0;
    const total = Math.round(coverage * 0.5 + design * 0.5);
    if (isPass(total)) useProgress.getState().mark('x:mock');
    useResults.getState().record({
      kind: 'mock',
      title: `Mock interview · ${prompt.title}`,
      score: total,
      seconds: st.elapsed,
      retry: '/practice/mock-interview',
      items: [
        { label: 'Interview checklist covered', value: `${checked}/${allItems.length} (${coverage}%)`, ok: isPass(coverage) },
        { label: 'Design score (Builder advisor)', value: analysis ? `${design}/100` : 'Builder empty', ok: isPass(design) },
        ...(analysis ? PILLAR_ORDER.map((p) => ({ label: PILLAR_META[p].short, value: `${analysis.score[p]}/100`, ok: isPass(analysis.score[p]) })) : []),
      ],
    });
    setResult({ analysis, nodes: g?.nodes.length ?? 0 });
  };

  return (
    <main className="mx-auto max-w-page px-4 py-10 sm:px-6 md:py-14">
      <Link to="/practice" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-100">
        <ArrowLeft size={15} /> Practice
      </Link>
      <div className="mt-3 eyebrow text-emerald-300">Mock interview</div>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">Practice a real system design interview</h1>
      <p className="mt-3 max-w-[70ch] text-base leading-[1.75] text-slate-400">
        Pick a question, start the 45-minute timer and work through the five phases like you would with an interviewer. Draw your design in the 3D Builder, then get a score from the Well-Architected
        advisor.
      </p>

      {/* prompt picker */}
      <div className="mt-8 flex flex-wrap items-center gap-2" role="group" aria-label="Question level">
        {(['All', 'Beginner', 'Intermediate', 'Advanced'] as Level[]).map((l) => (
          <button
            key={l}
            onClick={() => setLevel(l)}
            aria-pressed={level === l}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ${level === l ? 'bg-slate-100 text-slate-950 ring-slate-100' : 'text-slate-300 ring-slate-700 hover:ring-slate-500'}`}
          >
            {l === 'All' ? `All (${PROMPTS.length})` : `${l} (${PROMPTS.filter((p) => p.level === l).length})`}
          </button>
        ))}
        <button
          onClick={() => {
            const pool = PROMPTS.filter((p) => p.id !== st.promptId && (level === 'All' || p.level === level));
            if (pool.length) reset(pool[Math.floor(Math.random() * pool.length)].id);
          }}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold text-emerald-300 ring-1 ring-emerald-500/40 hover:bg-emerald-500/10"
        >
          <Shuffle size={14} /> Random question
        </button>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {PROMPTS.filter((p) => level === 'All' || p.level === level).map((p) => (
          <button
            key={p.id}
            onClick={() => p.id !== st.promptId && reset(p.id)}
            aria-pressed={p.id === st.promptId}
            className={`rounded-xl border p-4 text-left transition-colors ${p.id === st.promptId ? 'border-emerald-400/60 bg-emerald-500/10' : 'border-slate-800 bg-slate-900/50 hover:border-slate-600'}`}
          >
            <span
              className={`rounded-full px-2 py-0.5 text-2xs font-semibold ${p.level === 'Beginner' ? 'bg-emerald-500/15 text-emerald-300' : p.level === 'Intermediate' ? 'bg-cyan-500/15 text-cyan-300' : 'bg-violet-500/15 text-violet-300'}`}
            >
              {p.level}
            </span>
            <div className="mt-2 text-md font-semibold text-slate-100">{p.title}</div>
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px]">
        {/* left: brief + phases */}
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="eyebrow text-slate-500">The interviewer says</div>
            <h2 className="mt-1 text-xl font-semibold text-slate-50">{prompt.title}</h2>
            <p className="mt-2 text-md leading-[1.7] text-slate-300">“{prompt.brief}”</p>
            <details className="mt-4 rounded-xl bg-slate-950/40 p-3">
              <summary className="cursor-pointer text-sm font-medium text-violet-300">Stuck? Show hints and follow-up questions</summary>
              <ul className="mt-2 space-y-1 text-md text-slate-300">
                {prompt.hints.map((h) => (
                  <li key={h}>• {h}</li>
                ))}
              </ul>
              <div className="mt-3 text-sm font-medium text-slate-300">The interviewer may follow up with:</div>
              <ul className="mt-1 space-y-1 text-md text-slate-300">
                {prompt.followUps.map((f) => (
                  <li key={f}>• {f}</li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                Study:
                {prompt.study.map(([m, t]) => (
                  <Link key={t} to={topicPath(m, t)} className="rounded-md bg-slate-800 px-2 py-0.5 text-cyan-300 hover:underline">
                    {t.replace(/-/g, ' ')}
                  </Link>
                ))}
              </div>
            </details>
          </section>

          <ol className="space-y-3">
            {PHASES.map((p, n) => {
              const active = running && p.id === currentPhase;
              return (
                <li key={p.id} className={`rounded-2xl border p-5 transition-colors ${active ? 'border-emerald-400/60 bg-emerald-500/5' : 'border-slate-800 bg-slate-900/50'}`}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className={`grid h-7 w-7 place-items-center rounded-full font-mono text-sm font-bold ${active ? 'bg-success text-on-success' : 'bg-slate-800 text-slate-300'}`}>
                        {n + 1}
                      </span>
                      <span className="text-base font-semibold text-slate-100">{p.title}</span>
                    </div>
                    <span className="text-xs text-slate-500">~{p.minutes} min</span>
                  </div>
                  <ul className="mt-3 space-y-1.5 pl-1">
                    {p.items.map((it, i) => {
                      const id = `${p.id}:${i}`;
                      const on = Boolean(st.checks[id]);
                      return (
                        <li key={id}>
                          <button onClick={() => setSt((s) => ({ ...s, checks: { ...s.checks, [id]: !on } }))} aria-pressed={on} className="flex items-center gap-2.5 text-left text-md">
                            {on ? <CheckCircle2 size={18} className="shrink-0 text-emerald-400" /> : <Circle size={18} className="shrink-0 text-slate-600" />}
                            <span className={on ? 'text-slate-400 line-through' : 'text-slate-200'}>{it}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {p.id === 'hld' && (
                    <a
                      href="/studio/builder"
                      target="_blank"
                      rel="noopener"
                      className="mt-3 inline-flex items-center gap-2 rounded-lg bg-violet-500/15 px-3 py-1.5 text-sm font-semibold text-violet-200 ring-1 ring-violet-400/40 hover:bg-violet-500/25"
                    >
                      Open the 3D Builder in a new tab <ExternalLink size={13} />
                    </a>
                  )}
                </li>
              );
            })}
          </ol>

          <label className="block">
            <span className="text-sm font-medium text-slate-400">Your notes (saved automatically)</span>
            <textarea
              value={st.notes}
              onChange={(e) => setSt((s) => ({ ...s, notes: e.target.value }))}
              rows={6}
              placeholder="Requirements, numbers, API sketches, trade-offs…"
              className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 p-3 font-mono text-sm text-slate-100 placeholder:text-slate-500"
            />
          </label>
        </div>

        {/* right: timer + score */}
        <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center">
            <Timer size={20} className="mx-auto text-emerald-300" />
            <div className={`mt-2 font-mono text-5xl font-bold ${remaining < 0 ? 'text-rose-300' : remaining < 300 ? 'text-amber-300' : 'text-slate-50'}`}>
              {remaining < 0 ? '+' : ''}
              {fmt(remaining)}
            </div>
            <div className="mt-1 text-xs text-slate-500">{remaining < 0 ? 'Over time, wrap up!' : `Phase: ${PHASES.find((p) => p.id === currentPhase)?.title}`}</div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${Math.min(100, (st.elapsed / TOTAL) * 100)}%` }} />
            </div>
            <div className="mt-4 flex justify-center gap-2">
              <button
                onClick={() => setRunning(!running)}
                className="inline-flex items-center gap-2 rounded-xl btn btn-success px-5 py-2.5 text-md font-semibold"
              >
                {running ? <Pause size={16} /> : <Play size={16} />} {running ? 'Pause' : st.elapsed ? 'Resume' : 'Start'}
              </button>
              <button onClick={() => reset()} title="Reset" aria-label="Reset interview" className="rounded-xl border border-slate-700 px-3 text-slate-300 hover:border-slate-500">
                <RotateCcw size={16} />
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-violet-500/30 bg-slate-900/50 p-6">
            <div className="flex items-center gap-2 eyebrow text-violet-300">
              <Sparkles size={14} /> Score my interview
            </div>
            <p className="mt-2 text-sm leading-[1.6] text-slate-400">
              Half of the score is how many checklist items you covered; half is the advisor’s score for the design currently in your 3D Builder. You pass with 70 or more.
            </p>
            <button onClick={score} className="mt-3 w-full rounded-xl btn btn-accent px-4 py-2.5 text-md font-semibold">
              Finish &amp; score
            </button>
            {result && (
              <div className="animate-pop mt-4">
                <div className="flex items-center justify-center gap-2">
                  <Trophy size={22} className="text-violet-300" />
                  <span className="text-4xl font-bold text-slate-50">{final}</span>
                  <span className="text-slate-500">/ 100</span>
                </div>
                <div
                  className={`mt-2 rounded-lg px-3 py-2 text-center text-sm font-semibold ring-1 ${isPass(final ?? 0) ? 'bg-emerald-500/10 text-emerald-200 ring-emerald-500/40' : 'bg-rose-500/10 text-rose-200 ring-rose-500/40'}`}
                >
                  {isPass(final ?? 0) ? `PASSED · pass mark ${PASS_PERCENT}%` : `NOT PASSED · you need ${PASS_PERCENT}%`}
                  <Link to="/reports" className="ml-2 font-medium underline">
                    View report
                  </Link>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-slate-950/50 p-2">
                    <div className="font-mono text-lg text-emerald-300">{coverage}</div>Checklist
                  </div>
                  <div className="rounded-lg bg-slate-950/50 p-2">
                    <div className="font-mono text-lg text-cyan-300">{designScore}</div>Design
                  </div>
                </div>
                {result.analysis ? (
                  <>
                    <ul className="mt-3 space-y-1">
                      {PILLAR_ORDER.map((p) => (
                        <li key={p} className="flex items-center gap-2 text-xs">
                          <span className="w-24 shrink-0 text-slate-400">{PILLAR_META[p].short}</span>
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                            <span className="block h-full rounded-full" style={{ width: `${result.analysis!.score[p]}%`, background: PILLAR_META[p].color }} />
                          </span>
                          <span className="w-8 text-right font-mono text-slate-300">{result.analysis!.score[p]}</span>
                        </li>
                      ))}
                    </ul>
                    {result.analysis.findings.length > 0 && (
                      <div className="mt-3">
                        <div className="text-xs font-semibold text-slate-300">Top things to improve</div>
                        <ul className="mt-1 space-y-1 text-xs text-slate-400">
                          {result.analysis.findings.slice(0, 3).map((f) => (
                            <li key={f.title}>• {f.title}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="mt-3 text-xs text-amber-300">Your 3D Builder is empty, so the design part scored 0. Draw your architecture there and score again.</p>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
