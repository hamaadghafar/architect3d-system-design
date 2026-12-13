import { useEffect, useState } from 'react';
import { BookA, Check, Minus, Scale, Sparkles } from 'lucide-react';
import { COMPARISONS, recommend, type Comparison } from '../comparisons/data';
import { GLOSSARY } from '../glossary/terms';
import { GlossaryTerm } from '../glossary/GlossaryTerm';
import { useProgress } from '../progress/useProgress';

function jump(id: string) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', `#${id}`);
}

function HelpMeChoose({ c }: { c: Comparison }) {
  const [picks, setPicks] = useState<(number | null)[]>(() => c.questions.map(() => null));
  const answered = picks.filter((p) => p !== null).length;
  const complete = answered === c.questions.length;
  const { best } = recommend(c, picks);
  const mark = useProgress((s) => s.mark);

  return (
    <div className="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-6">
      <div className="flex items-center gap-2 eyebrow text-violet-300">
        <Sparkles size={15} /> Help me choose · 3 questions
      </div>
      <ol className="mt-4 space-y-4">
        {c.questions.map((q, i) => (
          <li key={q.q}>
            <div className="text-md font-medium text-slate-100">
              <span className="mr-2 font-mono text-xs text-slate-500">{i + 1}.</span>
              {q.q}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {q.answers.map((a, k) => (
                <button
                  key={a.label}
                  onClick={() => {
                    const next = picks.map((p, j) => (j === i ? k : p));
                    setPicks(next);
                    if (c.id === 'protocols' && next.every((p) => p !== null)) mark('x:compare-protocols');
                  }}
                  aria-pressed={picks[i] === k}
                  className={`rounded-lg px-3 py-1.5 text-sm ring-1 transition-colors ${picks[i] === k ? 'bg-violet-500/25 text-violet-50 ring-violet-400/60' : 'bg-slate-900/70 text-slate-300 ring-slate-700 hover:text-slate-100'}`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <div role="status" className={`mt-5 rounded-xl p-4 ring-1 ${complete ? 'bg-emerald-500/5 ring-emerald-500/40' : 'bg-slate-950/60 ring-slate-800'}`}>
        {complete ? (
          <>
            <div className="eyebrow text-emerald-300">Recommendation</div>
            <div className="mt-1 text-lg font-semibold text-slate-100">{best.name}</div>
            <p className="mt-1 text-md leading-[1.7] text-slate-300">{best.bestFor}</p>
          </>
        ) : (
          <p className="text-md text-slate-400">
            Answer {c.questions.length - answered} more question{c.questions.length - answered > 1 ? 's' : ''} to get a recommendation.
          </p>
        )}
      </div>
    </div>
  );
}

export function ComparisonsPage() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) requestAnimationFrame(() => jump(id));
  }, []);

  return (
    <main>
      <section className="border-b border-slate-800/80">
        <div className="mx-auto max-w-page px-4 sm:px-6 py-12 md:py-14">
          <div className="flex items-center gap-2 eyebrow text-cyan-300">
            <Scale size={15} /> When to use what
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">Trade-offs, side by side</h1>
          <p className="mt-4 max-w-[72ch] text-lg leading-[1.8] text-slate-300">
            Interviewers rarely ask “what is Kafka?” — they ask “why Kafka and not SQS?”. Compare the options, then answer three questions and get a recommendation. Hover any{' '}
            <GlossaryTerm term="SPOF">dotted term</GlossaryTerm> for a plain-English definition.
          </p>
          <nav aria-label="Comparisons" className="mt-6 flex flex-wrap gap-2">
            {COMPARISONS.map((c) => (
              <button key={c.id} onClick={() => jump(c.id)} className="rounded-lg border border-slate-800 bg-slate-900/60 px-3.5 py-2 text-md text-slate-300 hover:border-cyan-500/50 hover:text-slate-100">
                {c.title}
              </button>
            ))}
            <button onClick={() => jump('glossary')} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/60 px-3.5 py-2 text-md text-slate-300 hover:border-cyan-500/50 hover:text-slate-100">
              <BookA size={14} /> Glossary
            </button>
          </nav>
        </div>
      </section>

      {COMPARISONS.map((c) => (
        <section key={c.id} id={c.id} className="scroll-mt-24 border-b border-slate-800/80 py-12">
          <div className="mx-auto max-w-page px-4 sm:px-6">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-50">{c.title}</h2>
            <p className="mt-2 max-w-[76ch] text-base leading-[1.8] text-slate-300">{c.intro}</p>
            <div className={`mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 ${c.options.length > 2 ? 'xl:grid-cols-4' : ''}`}>
              {c.options.map((o) => (
                <article key={o.id} className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
                  <h3 className="text-lg font-semibold leading-snug text-slate-100">{o.name}</h3>
                  <div className="mt-1 text-sm font-medium text-cyan-300">{o.tagline}</div>
                  <p className="mt-3 text-md leading-[1.7] text-slate-200">
                    <span className="font-semibold text-slate-100">Best for: </span>
                    {o.bestFor}
                  </p>
                  <ul className="mt-3 space-y-1.5">
                    {o.strengths.map((s) => (
                      <li key={s} className="flex gap-2 text-md leading-[1.6] text-slate-300">
                        <Check size={15} aria-hidden className="mt-0.5 shrink-0 text-emerald-400" /> <span className="sr-only">Strength: </span>
                        {s}
                      </li>
                    ))}
                    {o.weaknesses.map((s) => (
                      <li key={s} className="flex gap-2 text-md leading-[1.6] text-slate-400">
                        <Minus size={15} aria-hidden className="mt-0.5 shrink-0 text-rose-400" /> <span className="sr-only">Weakness: </span>
                        {s}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-auto pt-4 text-sm text-slate-500">e.g. {o.examples}</p>
                </article>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
              <HelpMeChoose c={c} />
              <div className="h-fit rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5">
                <div className="eyebrow text-emerald-300">Rule of thumb</div>
                <p className="mt-2 text-md leading-[1.75] text-slate-200">{c.rule}</p>
              </div>
            </div>
          </div>
        </section>
      ))}

      <section id="glossary" className="scroll-mt-24 py-12">
        <div className="mx-auto max-w-page px-4 sm:px-6">
          <h2 className="flex items-center gap-2 text-2xl font-semibold text-slate-100">
            <BookA size={22} className="text-cyan-300" /> Plain-English glossary
          </h2>
          <p className="mt-2 max-w-[76ch] text-base leading-[1.8] text-slate-400">The same definitions appear as hover tooltips wherever these terms are used across Architect3D.</p>
          <dl className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Object.entries(GLOSSARY).map(([key, g]) => (
              <div key={key} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <dt className="text-md font-semibold text-slate-100">{g.term}</dt>
                <dd className="mt-1.5 text-md leading-[1.7] text-slate-300">{g.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
