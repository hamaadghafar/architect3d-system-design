import { useState } from 'react';
import { ArrowRight, Box, CheckCircle2, Hammer, LayoutDashboard, Play, SearchX } from 'lucide-react';
import { CURRICULUM } from '../content/curriculum';
import { ALL_TOPICS, TOTAL_QUESTIONS, moduleLevel } from '../content/navigation';
import { labPath, topicPath } from '../router';
import { Link } from '../components/Link';
import { Button, ButtonLink } from '../components/ui/Button';
import { PageHeader, ProgressBar } from '../components/ui/Surface';
import { cardClass } from '../components/ui/styles';
import { MODULE_ICONS } from '../layout/moduleIcons';
import { useProgress } from '../progress/useProgress';
import { hasBuildChallenge } from '../studio/labBuilds';

type Filter = 'all' | 'todo' | 'done';
const FILTERS: [Filter, string][] = [
  ['all', 'All'],
  ['todo', 'Not finished'],
  ['done', 'Completed'],
];

/** All modules: every module as a card with its topics, progress and next action. */
export function DashboardPage() {
  const done = useProgress((s) => s.done);
  const [filter, setFilter] = useState<Filter>('all');
  const completed = ALL_TOPICS.filter((r) => done[r.topic.id]).length;
  const next = ALL_TOPICS.find((r) => !done[r.topic.id]) ?? ALL_TOPICS[0];

  const modules = CURRICULUM.filter((m) => {
    const n = m.topics.filter((t) => done[t.id]).length;
    return filter === 'all' ? true : filter === 'done' ? n === m.topics.length : n < m.topics.length;
  });

  return (
    <main className="mx-auto max-w-page px-4 py-10 sm:px-6 md:py-14">
      <PageHeader
        eyebrow="Learn"
        icon={LayoutDashboard}
        title="All modules"
        description="Pick any module, jump straight to a topic or its 3D lab, and see what you have finished."
      >
        <p className="mt-4 text-md text-slate-400">
          {CURRICULUM.length} modules · {ALL_TOPICS.length} topics · {TOTAL_QUESTIONS} interview questions ·{' '}
          <span className="font-medium text-slate-200">
            {completed} of {ALL_TOPICS.length} topics completed
          </span>
        </p>
      </PageHeader>

      {/* Continue: the one obvious next step */}
      <Link
        to={topicPath(next.module.id, next.topic.id)}
        className={cardClass(true, 'group mt-8 flex items-center gap-4 p-5 shadow-card')}
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary text-on-primary">
          <Play size={20} aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-medium text-cyan-300">{completed ? 'Continue where you left off' : 'Start here'}</span>
          <span className="block truncate text-lg font-semibold text-slate-50">{next.topic.title}</span>
          <span className="block text-sm text-slate-400">
            Module {next.module.number} · {next.module.short}
          </span>
        </span>
        <ArrowRight size={20} aria-hidden className="ml-auto shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-slate-100" />
      </Link>

      {/* Filter */}
      <div className="mt-12 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-slate-50">Modules</h2>
        <div className="flex rounded-xl border border-slate-800 bg-slate-900/50 p-1" role="group" aria-label="Show modules">
          {FILTERS.map(([id, label]) => (
            <button
              key={id}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${filter === id ? 'bg-slate-800 text-slate-50 shadow-card' : 'text-slate-400 hover:text-slate-100'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {modules.length === 0 ? (
        <div className={cardClass(false, 'mt-5 flex flex-col items-center px-6 py-14 text-center')}>
          <SearchX size={28} aria-hidden className="text-slate-500" />
          <p className="mt-3 text-lg font-medium text-slate-100">{filter === 'done' ? 'No module completed yet' : 'Every module is complete'}</p>
          <p className="mt-1 max-w-[46ch] text-md text-slate-400">
            {filter === 'done' ? 'Finish every topic in a module and it will appear here.' : 'You have finished all topics. Try the mock interview to put it all together.'}
          </p>
          <Button variant="secondary" size="sm" className="mt-5" onClick={() => setFilter('all')}>
            Show all modules
          </Button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {modules.map((m) => {
            const Icon = MODULE_ICONS[m.number] ?? Box;
            const n = m.topics.filter((t) => done[t.id]).length;
            const complete = n === m.topics.length;
            const level = moduleLevel(m.number);
            const first = m.topics.find((t) => !done[t.id]) ?? m.topics[0];
            const build = m.topics.find((t) => !done[t.id] && hasBuildChallenge(t.id)) ?? m.topics.find((t) => hasBuildChallenge(t.id));
            return (
              <section key={m.id} aria-labelledby={`mod-${m.id}`} className={cardClass(false, 'flex flex-col p-5')}>
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-800 ring-1 ring-slate-700">
                    <Icon size={19} aria-hidden className="text-cyan-300" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-slate-400">Module {m.number}</span>
                      <span className={`rounded-full px-2 py-0.5 text-2xs font-semibold ring-1 ${level.cls}`}>{level.label}</span>
                    </div>
                    <h3 id={`mod-${m.id}`} className="mt-0.5 text-lg font-semibold leading-snug text-slate-50">
                      {m.title}
                    </h3>
                  </div>
                  {complete && <CheckCircle2 size={20} className="shrink-0 text-emerald-400" aria-label="Module complete" />}
                </div>
                <p className="mt-3 text-md leading-[1.6] text-slate-400">{m.description}</p>

                <div className="mt-4 flex items-center gap-3">
                  <ProgressBar size="sm" value={m.topics.length ? n / m.topics.length : 0} label={`Module ${m.number} progress`} />
                  <span className="shrink-0 font-mono text-xs text-slate-400">
                    {n}/{m.topics.length}
                  </span>
                </div>

                <ul className="mt-4 space-y-0.5 border-t border-slate-800 pt-3">
                  {m.topics.map((t) => (
                    <li key={t.id}>
                      <Link
                        to={topicPath(m.id, t.id)}
                        title={t.tagline}
                        className="group -mx-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-md transition-colors hover:bg-slate-800/60"
                      >
                        {done[t.id] ? (
                          <CheckCircle2 size={15} className="shrink-0 text-emerald-400" aria-label="Completed" />
                        ) : (
                          <span aria-hidden className="mx-[3.5px] h-2 w-2 shrink-0 rounded-full border border-slate-500" />
                        )}
                        <span className={`min-w-0 flex-1 truncate ${done[t.id] ? 'text-slate-400' : 'text-slate-200 group-hover:text-slate-50'}`}>{t.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
                  <ButtonLink to={topicPath(m.id, first.id)} size="sm" iconRight={<ArrowRight size={14} aria-hidden />}>
                    {n === 0 ? 'Start module' : complete ? 'Review' : 'Continue'}
                  </ButtonLink>
                  <ButtonLink to={labPath(m.id, first.id)} variant="secondary" size="sm" icon={<Box size={14} aria-hidden />}>
                    3D lab
                  </ButtonLink>
                  {build && (
                    <ButtonLink to={`/studio/build/${build.id}`} variant="ghost" size="sm" icon={<Hammer size={14} aria-hidden />}>
                      Build it
                    </ButtonLink>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
