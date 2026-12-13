import { CheckCircle2, Clock, Play, Siren } from 'lucide-react';
import { Link } from '../components/Link';
import { ProgressBar } from '../components/ui/Surface';
import { buttonClass } from '../components/ui/styles';
import { MISSIONS } from '../studio/chaos';
import { PILLAR_META } from '../studio/rules';
import { PILLAR_ICONS } from '../studio/ui/pillarIcons';
import { useProgress } from '../progress/useProgress';
import { GlossaryTerm } from '../glossary/GlossaryTerm';

export function ChaosLabsPage() {
  const done = useProgress((s) => s.done);
  const solved = MISSIONS.filter((m) => done[`mission:${m.id}`]).length;

  return (
    <main>
      <section className="relative overflow-hidden border-b border-slate-800/80">
        <div className="relative mx-auto max-w-page px-4 sm:px-6 py-14 md:py-16">
          <div className="flex items-center gap-2 eyebrow text-rose-300">
            <Siren size={15} /> Architecture Studio · Chaos Labs
          </div>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl md:leading-[1.15]">Fix the broken architecture.</h1>
          <p className="mt-6 max-w-[70ch] text-lg leading-[1.8] text-slate-300">
            Six guided incident missions, about five minutes each. Every mission loads a broken 3D topology with red warning indicators. Use the builder to fix it, then press{' '}
            <b className="text-slate-100">Verify Fix</b> to watch the traffic turn healthy green and learn why the fix works. Missions never touch your own builder canvas.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <ProgressBar className="max-w-48" value={solved / MISSIONS.length} label="Chaos Labs missions resolved" />
            <span className="text-md text-slate-400">
              {solved} / {MISSIONS.length} incidents resolved
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-page px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {MISSIONS.map((m, i) => {
            const ok = Boolean(done[`mission:${m.id}`]);
            const pillar = PILLAR_META[m.pillar];
            const Icon = PILLAR_ICONS[m.pillar];
            return (
              <article key={m.id} className={`flex flex-col rounded-2xl border bg-slate-900/50 p-6 ${ok ? 'border-emerald-500/40' : 'border-slate-800'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-500">Mission {i + 1}</span>
                  {ok ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 size={14} /> Resolved
                    </span>
                  ) : (
                    <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-2xs font-bold text-rose-200 ring-1 ring-rose-500/40">{m.sev}</span>
                  )}
                </div>
                <h2 className="mt-3 text-lg font-semibold leading-snug text-slate-100">{m.title}</h2>
                <p className="mt-2 text-md leading-[1.7] text-slate-300">{m.incident}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1" style={{ color: pillar.color }}>
                    <Icon size={13} /> {pillar.label}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={13} /> ~5 min
                  </span>
                  <span>{m.objectives.length} objectives</span>
                </div>
                <Link
                  to={`/studio/chaos/${m.id}`}
                  className={buttonClass(ok ? 'secondary' : 'primary', 'md', 'mt-5 self-start')}
                >
                  <Play size={15} aria-hidden /> {ok ? 'Play again' : 'Start mission'}
                </Link>
              </article>
            );
          })}
        </div>
        <p className="mt-10 max-w-[78ch] text-md leading-[1.75] text-slate-400">
          Every mission is about removing a <GlossaryTerm term="SPOF" />, a security gap or a bottleneck. The checks are the same rules the builder’s 6-pillar advisor uses, so if you get stuck, open{' '}
          <b className="text-slate-300">Suggest &amp; Analyze</b> inside the mission.
        </p>
      </section>
    </main>
  );
}
