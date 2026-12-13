import { useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, Circle, Download, LayoutDashboard, Upload } from 'lucide-react';
import { PathCards, WhyArchitect3D } from '../home/WhyArchitect3D';
import { CURRICULUM } from '../content/curriculum';
import { ALL_TOPICS, TOTAL_QUESTIONS } from '../content/navigation';
import { topicPath } from '../router';
import { Link } from '../components/Link';
import { ButtonLink } from '../components/ui/Button';
import { Badge, ProgressBar } from '../components/ui/Surface';
import { cardClass } from '../components/ui/styles';
import { ALL_ROADMAP_IDS, STAGES, stageItemIds, stageTopics, type Stage } from '../progress/roadmap';
import { exportProgress, importProgress, useProgress } from '../progress/useProgress';

function Check({ id, label }: { id: string; label: string }) {
  const done = useProgress((s) => Boolean(s.done[id]));
  const toggle = useProgress((s) => s.toggle);
  return (
    <button
      onClick={() => toggle(id)}
      aria-pressed={done}
      aria-label={done ? `Mark “${label}” as not done` : `Mark “${label}” as done`}
      title={done ? 'Done. Click to undo' : 'Mark as done'}
      className="grid h-8 w-8 shrink-0 place-items-center rounded-full transition-colors hover:bg-slate-800"
    >
      {done ? <CheckCircle2 size={19} className="text-emerald-400" /> : <Circle size={19} className="text-slate-500" />}
    </button>
  );
}

function ProgressBackup() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const link = 'inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium text-slate-300 hover:bg-slate-800 hover:text-slate-50';
  return (
    <div className="mt-4 border-t border-slate-800 pt-3 text-xs text-slate-500">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="mr-auto">Saved in this browser. No account needed.</span>
        <button onClick={exportProgress} className={link}>
          <Download size={13} aria-hidden /> Export
        </button>
        <button onClick={() => fileRef.current?.click()} className={link}>
          <Upload size={13} aria-hidden /> Import
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="Import a progress backup file"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          const n = importProgress(await f.text());
          setMsg(n === null ? { ok: false, text: 'That file is not an Architect3D progress backup.' } : { ok: true, text: `Imported ${n} completed items.` });
        }}
      />
      {msg && (
        <p role="status" className={`mt-2 ${msg.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}

function ProgressCard({ completed, total }: { completed: number; total: number }) {
  const done = useProgress((s) => s.done);
  return (
    <div className={cardClass(false, 'p-5 shadow-card sm:p-6')}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-md font-semibold text-slate-100">Your progress</h2>
        <span className="font-mono text-sm text-slate-300">
          {completed}/{total} · {Math.round((completed / total) * 100)}%
        </span>
      </div>
      <ProgressBar className="mt-3" value={completed / total} label="Overall progress" />
      {completed === 0 && <p className="mt-3 text-sm text-slate-400">Nothing ticked off yet. Finish a topic and it will show up here.</p>}
      <ul className="mt-4 space-y-3">
        {STAGES.map((s) => {
          const ids = stageItemIds(s);
          const n = ids.filter((id) => done[id]).length;
          return (
            <li key={s.n}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate text-slate-300">
                  <span className="text-slate-500">Stage {s.n} · </span>
                  {s.title}
                </span>
                <span className="shrink-0 font-mono text-xs text-slate-400">
                  {n}/{ids.length}
                </span>
              </div>
              <ProgressBar className="mt-1.5" size="sm" value={n / ids.length} label={`Stage ${s.n} progress`} />
            </li>
          );
        })}
      </ul>
      <ProgressBackup />
    </div>
  );
}

function StageCard({ stage, open, onToggle, current }: { stage: Stage; open: boolean; onToggle: () => void; current: boolean }) {
  const done = useProgress((s) => s.done);
  const ids = stageItemIds(stage);
  const n = ids.filter((id) => done[id]).length;
  const complete = n === ids.length;
  const panelId = `stage-${stage.n}-items`;
  return (
    <li className={cardClass(false, `overflow-hidden ${current ? 'border-cyan-500/40' : ''}`)}>
      <button onClick={onToggle} aria-expanded={open} aria-controls={panelId} className="flex w-full items-start gap-4 p-5 text-left transition-colors hover:bg-slate-900/60 sm:p-6">
        <span
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl font-mono text-lg font-semibold ring-1 ${
            complete ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/40' : current ? 'bg-cyan-500/15 text-cyan-200 ring-cyan-500/40' : 'bg-slate-800 text-slate-300 ring-slate-700'
          }`}
        >
          {complete ? <CheckCircle2 size={20} aria-label="Complete" /> : stage.n}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="eyebrow text-slate-500">Stage {stage.n}</span>
            {current && !complete && <Badge tone="primary">You are here</Badge>}
            {complete && <Badge tone="success">Complete</Badge>}
          </span>
          <span className="mt-1 block text-lg font-semibold text-slate-50">{stage.title}</span>
          <span className="mt-1 block max-w-[66ch] text-md leading-[1.6] text-slate-400">{stage.goal}</span>
          <span className="mt-3 flex max-w-sm items-center gap-3">
            <ProgressBar size="sm" value={n / ids.length} label={`Stage ${stage.n} progress`} />
            <span className="shrink-0 font-mono text-xs text-slate-400">
              {n}/{ids.length}
            </span>
          </span>
        </span>
        <ChevronDown size={20} aria-hidden className={`mt-2 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div id={panelId} className="border-t border-slate-800 px-3 pb-4 pt-3 sm:px-5">
          <p className="px-2 pb-3 text-sm leading-[1.6] text-slate-500">Covers: {stage.covers}</p>
          <ul className="grid grid-cols-1 gap-x-4 md:grid-cols-2">
            {stageTopics(stage).map((r) => (
              <li key={r.topic.id} className="flex items-center gap-1.5 rounded-lg pr-2 hover:bg-slate-800/40">
                <Check id={r.topic.id} label={r.topic.title} />
                <Link
                  to={topicPath(r.module.id, r.topic.id)}
                  className={`min-w-0 flex-1 truncate py-2 text-md hover:text-cyan-200 ${done[r.topic.id] ? 'text-slate-400 line-through decoration-slate-600' : 'text-slate-200'}`}
                >
                  {r.topic.title}
                </Link>
                <span className="shrink-0 font-mono text-2xs text-slate-500" title={`Module ${r.module.number}`}>
                  M{r.module.number}
                </span>
              </li>
            ))}
            {stage.extras.map((x) => (
              <li key={x.id} className="flex items-center gap-1.5 rounded-lg pr-2 hover:bg-slate-800/40">
                <Check id={x.id} label={x.title} />
                <Link
                  to={x.to}
                  title={x.blurb}
                  className={`min-w-0 flex-1 truncate py-2 text-md hover:text-cyan-200 ${done[x.id] ? 'text-slate-400 line-through decoration-slate-600' : 'text-slate-200'}`}
                >
                  {x.title}
                </Link>
                <Badge tone="accent" className="shrink-0">
                  Lab
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

export function HomePage() {
  const done = useProgress((s) => s.done);
  const total = ALL_ROADMAP_IDS.length;
  const completed = ALL_ROADMAP_IDS.filter((id) => done[id]).length;
  // Continue with the first unfinished topic in roadmap order.
  const nextTopic = STAGES.flatMap(stageTopics).find((r) => !done[r.topic.id]) ?? ALL_TOPICS[0];
  const currentStage = (STAGES.find((s) => stageItemIds(s).some((id) => !done[id])) ?? STAGES[0]).n;
  const [openStages, setOpenStages] = useState<Set<number>>(() => new Set([currentStage]));
  const toggleStage = (n: number) =>
    setOpenStages((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });

  return (
    <main>
      {/* Hero: one message, one primary action, progress at a glance. */}
      <section className="border-b border-slate-800/80">
        <div className="mx-auto grid max-w-page grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
          <div>
            <p className="eyebrow text-cyan-300">Free · no sign-up · works offline</p>
            <h1 className="mt-4 max-w-[20ch] text-4xl font-semibold tracking-tight text-slate-50 md:text-[2.75rem] md:leading-[1.15]">Learn system design by seeing it work.</h1>
            <p className="mt-5 max-w-[56ch] text-lg leading-[1.75] text-slate-300">
              Cloud, networking, databases, caching and real-world architectures, explained in plain English. Then open each one as a live 3D model and watch requests flow,
              fail and recover.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <ButtonLink to={topicPath(nextTopic.module.id, nextTopic.topic.id)} size="lg" iconRight={<ArrowRight size={18} aria-hidden />} className="max-w-full shrink!">
                <span className="min-w-0 truncate">
                  {completed ? 'Continue' : 'Start learning'}: {nextTopic.topic.title}
                </span>
              </ButtonLink>
              <ButtonLink to="/dashboard" variant="secondary" size="lg" icon={<LayoutDashboard size={17} aria-hidden />}>
                All modules
              </ButtonLink>
            </div>
            <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
              {[
                [CURRICULUM.length, 'modules'],
                [ALL_TOPICS.length, 'topics with 3D labs'],
                [TOTAL_QUESTIONS, 'interview questions'],
              ].map(([v, l]) => (
                <div key={l} className="flex items-baseline gap-2">
                  <dt className="sr-only">{l}</dt>
                  <dd className="text-xl font-semibold text-slate-50">{v}</dd>
                  <span aria-hidden className="text-md text-slate-400">
                    {l}
                  </span>
                </div>
              ))}
            </dl>
          </div>
          <ProgressCard completed={completed} total={total} />
        </div>
      </section>

      {/* Roadmap: the main path. Current stage is open; others expand on demand. */}
      <section id="roadmap" aria-labelledby="roadmap-title" className="mx-auto max-w-page scroll-mt-20 px-4 pt-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="roadmap-title" data-tour="roadmap" className="text-2xl font-semibold tracking-tight text-slate-50">
              The Zero-to-Hero roadmap
            </h2>
            <p className="mt-2 max-w-[64ch] text-lg text-slate-400">Four stages in the order to study them. Tick items off as you go; each topic page also has a “Mark complete” button.</p>
          </div>
          <button
            onClick={() => setOpenStages((prev) => (prev.size === STAGES.length ? new Set([currentStage]) : new Set(STAGES.map((s) => s.n))))}
            className="text-sm font-medium text-cyan-300 hover:text-cyan-200"
          >
            {openStages.size === STAGES.length ? 'Collapse stages' : 'Expand all stages'}
          </button>
        </div>
        <ol className="mt-8 space-y-4">
          {STAGES.map((s) => (
            <StageCard key={s.n} stage={s} open={openStages.has(s.n)} onToggle={() => toggleStage(s.n)} current={s.n === currentStage} />
          ))}
        </ol>
      </section>

      <PathCards />
      <WhyArchitect3D />
    </main>
  );
}
