import { useMemo, useState } from 'react';
import { CheckCircle2, Hammer, Sparkles, Wand2, X } from 'lucide-react';
import { BLUEPRINTS } from '../blueprints';
import { PILLAR_META, PILLAR_ORDER, RULES, analyze, applyAll, type Finding, type PillarId, type Severity } from '../rules';
import { useBuilderStore } from '../useBuilderStore';
import { PILLAR_ICONS } from './pillarIcons';

const SEV: Record<Severity, { label: string; cls: string }> = {
  high: { label: 'High', cls: 'bg-rose-500/15 text-rose-200 ring-rose-500/40' },
  medium: { label: 'Medium', cls: 'bg-amber-500/15 text-amber-200 ring-amber-500/40' },
  low: { label: 'Low', cls: 'bg-sky-500/15 text-sky-200 ring-sky-500/40' },
};

const scoreTone = (s: number) => (s >= 90 ? 'text-emerald-300' : s >= 70 ? 'text-amber-300' : 'text-rose-300');

/** Starter templates offered on an empty canvas (and at the bottom of every review). */
export function StarterTemplates({ compact = false }: { compact?: boolean }) {
  const startTour = useBuilderStore((s) => s.startTour);
  const loadBlueprint = useBuilderStore((s) => s.loadBlueprint);
  return (
    <ul className="space-y-2">
      {BLUEPRINTS.map((b) => (
        <li key={b.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <div className="text-md font-semibold text-slate-100">{b.starter}</div>
          {!compact && <p className="mt-1 text-xs leading-[1.55] text-slate-400">{b.summary}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            <button onClick={() => startTour(b.id)} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500/15 px-2.5 py-1.5 text-xs font-medium text-violet-100 ring-1 ring-violet-400/40 hover:bg-violet-500/25">
              <Wand2 size={13} /> Build step-by-step
            </button>
            <button onClick={() => loadBlueprint(b.id)} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 ring-1 ring-slate-700 hover:text-cyan-200">
              <Hammer size={13} /> Load complete
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function FindingCard({ f }: { f: Finding }) {
  const graph = useBuilderStore((s) => s.graph);
  const commit = useBuilderStore((s) => s.commit);
  const setHighlight = useBuilderStore((s) => s.setHighlight);
  const select = useBuilderStore((s) => s.select);
  const affected = f.nodeIds.map((id) => graph.nodes.find((n) => n.id === id)).filter((n): n is NonNullable<typeof n> => Boolean(n));
  return (
    <li className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition-colors hover:border-slate-700" onMouseEnter={() => setHighlight(f.nodeIds)}
      onMouseLeave={() => setHighlight([])}
      onFocus={() => setHighlight(f.nodeIds)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHighlight([]);
      }}
    >
      <div className="flex items-start gap-2.5">
        <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-2xs font-semibold uppercase tracking-wide ring-1 ${SEV[f.severity].cls}`}>{SEV[f.severity].label}</span>
        <div className="text-md font-semibold leading-snug text-slate-100">{f.title}</div>
      </div>
      <p className="mt-2 text-sm leading-[1.65] text-slate-300">{f.why}</p>
      {affected.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {affected.map((n) => (
            <button key={n.id} onClick={() => select(n.id)} className="rounded-md bg-slate-800 px-2 py-0.5 text-xs text-slate-300 hover:text-cyan-200" title="Select in 3D">
              {n.label}
            </button>
          ))}
        </div>
      )}
      {f.fix && (
        <button
          onClick={() => {
            commit(f.fix!(graph), { fit: true });
            setHighlight([]);
          }}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-500/40 hover:bg-emerald-500/25"
        >
          <Sparkles size={13} /> Apply: {f.fixLabel}
        </button>
      )}
    </li>
  );
}

/** Slide-over Well-Architected review — only opened on demand. */
export function Advisor() {
  const graph = useBuilderStore((s) => s.graph);
  const commit = useBuilderStore((s) => s.commit);
  const setOpen = useBuilderStore((s) => s.setAdvisorOpen);
  const inMission = useBuilderStore((s) => Boolean(s.mission));
  const analysis = useMemo(() => analyze(graph), [graph]);
  const [tab, setTab] = useState<PillarId>(() => PILLAR_ORDER.find((p) => analysis.byPillar[p].length) ?? 'security');
  const empty = graph.nodes.length === 0;
  const findings = analysis.byPillar[tab];
  const meta = PILLAR_META[tab];
  const fixable = findings.filter((f) => f.fix).length;

  return (
    <aside className="pointer-events-auto flex h-full w-[460px] max-w-[100vw] flex-col border-l border-slate-700/80 bg-slate-950/95 shadow-2xl backdrop-blur-md">
      <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
        <div>
          <div className="eyebrow text-violet-300">Well-Architected review</div>
          <div className="mt-0.5 text-lg font-semibold text-slate-100">{empty ? 'Start with a template' : 'Suggestions for your architecture'}</div>
        </div>
        <div className="flex items-center gap-3">
          {!empty && (
            <div className="text-right">
              <div className={`font-mono text-2xl font-bold leading-none ${scoreTone(analysis.overall)}`}>{analysis.overall}</div>
              <div className="text-2xs uppercase tracking-wide text-slate-500">overall</div>
            </div>
          )}
          <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-slate-200" aria-label="Close advisor">
            <X size={16} />
          </button>
        </div>
      </div>

      {empty ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <p className="mb-4 text-md leading-[1.7] text-slate-300">
            Your canvas is empty. Pick a starter and the builder will place it on the 3D grid one step at a time, explaining why each component goes where it does — or load a finished reference
            design and modify it.
          </p>
          <StarterTemplates />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-1.5 border-b border-slate-800 p-3">
            {PILLAR_ORDER.map((p) => {
              const Icon = PILLAR_ICONS[p];
              const m = PILLAR_META[p];
              const count = analysis.byPillar[p].length;
              const active = p === tab;
              return (
                <button
                  key={p}
                  onClick={() => setTab(p)}
                  className={`flex flex-col items-start gap-1 rounded-lg px-2.5 py-2 text-left ring-1 transition-colors ${active ? 'bg-slate-800/90 ring-slate-500' : 'bg-slate-900/60 ring-slate-800 hover:ring-slate-600'}`}
                >
                  <span className="flex w-full items-center gap-1.5 text-xs font-medium text-slate-200">
                    <Icon size={13} style={{ color: m.color }} />
                    <span className="truncate">{m.short}</span>
                  </span>
                  <span className="flex w-full items-baseline justify-between">
                    <span className={`font-mono text-md font-bold ${scoreTone(analysis.score[p])}`}>{analysis.score[p]}</span>
                    <span className={`text-2xs ${count ? 'text-amber-300' : 'text-emerald-400'}`}>{count ? `${count} issue${count > 1 ? 's' : ''}` : '✓'}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-md font-semibold" style={{ color: meta.color }}>
                {meta.label}
              </h3>
              {fixable > 1 && (
                <button
                  onClick={() => commit(applyAll(graph, tab), { fit: true })}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-500/40 hover:bg-emerald-500/25"
                >
                  <Sparkles size={13} /> Apply all {fixable}
                </button>
              )}
            </div>
            {findings.length ? (
              <ul className="space-y-3">
                {findings.map((f) => (
                  <FindingCard key={f.key} f={f} />
                ))}
              </ul>
            ) : (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                <div className="flex items-center gap-2 text-md font-semibold text-emerald-200">
                  <CheckCircle2 size={16} /> No {meta.short.toLowerCase()} issues found
                </div>
                <ul className="mt-3 space-y-1.5 text-xs leading-[1.55] text-slate-400">
                  {RULES.filter((r) => r.pillar === tab).map((r) => (
                    <li key={r.id} className="flex gap-2">
                      <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-500/70" />
                      {r.check}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!inMission && (
            <details className="mt-8 rounded-xl border border-slate-800 bg-slate-900/40 p-3">
              <summary className="cursor-pointer text-sm font-medium text-slate-300">Start over from a template</summary>
              <div className="mt-3">
                <StarterTemplates compact />
              </div>
            </details>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
