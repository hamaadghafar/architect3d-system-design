import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Circle, FileBarChart2, Hammer, Lightbulb, RotateCcw, ShieldCheck, Siren, Timer, XCircle } from 'lucide-react';
import { Link } from '../../components/Link';
import { MISSIONS, findMission, missionStatus } from '../chaos';
import { useBuilderStore } from '../useBuilderStore';
import { useProgress } from '../../progress/useProgress';
import { PASS_PERCENT, useResults } from '../../results/useResults';

function useElapsed(since: number, running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [running]);
  const s = Math.max(0, Math.floor((now - since) / 1000));
  return { seconds: s, text: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` };
}

/** Score bar with the 70% pass line marked. */
function ScoreBar({ score }: { score: number }) {
  const ok = score >= PASS_PERCENT;
  return (
    <div className="mt-3">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-semibold text-slate-300">Score</span>
        <span className={`font-mono font-semibold ${ok ? 'text-emerald-300' : 'text-amber-300'}`}>
          {score}% <span className="font-normal text-slate-500">/ pass {PASS_PERCENT}%</span>
        </span>
      </div>
      <div className="relative mt-1 h-2 rounded-full bg-slate-800">
        <div className={`h-full rounded-full transition-all ${ok ? 'bg-emerald-400' : 'bg-amber-400'}`} style={{ width: `${score}%` }} />
        <span className="absolute -top-0.5 h-3 w-0.5 rounded bg-slate-200/80" style={{ left: `${PASS_PERCENT}%` }} title="Pass mark" />
      </div>
    </div>
  );
}

/** Brief, objectives, score and "Verify" for a Chaos Labs mission or a "Build it yourself" lab challenge. */
export function MissionCard({ collapsed = false, onToggle }: { collapsed?: boolean; onToggle?: () => void }) {
  const mission = useBuilderStore((s) => s.mission);
  const graph = useBuilderStore((s) => s.graph);
  const setResult = useBuilderStore((s) => s.setMissionResult);
  const reset = useBuilderStore((s) => s.resetMission);
  const mark = useProgress((s) => s.mark);
  const record = useResults((s) => s.record);
  const [hint, setHint] = useState(false);
  const m = mission ? findMission(mission.id) : undefined;
  const elapsed = useElapsed(mission?.startedAt ?? 0, Boolean(mission && mission.result !== 'pass'));
  if (!mission || !m) return null;

  const build = m.kind === 'build';
  const { results, score, pass } = missionStatus(m, graph);
  const verified = mission.result !== 'idle';
  // Build challenges tick requirements off live; incidents reveal results only after "Verify Fix".
  const live = build || verified;
  const met = results.filter(Boolean).length;
  const idx = MISSIONS.findIndex((x) => x.id === m.id);
  const next = idx >= 0 ? MISSIONS[idx + 1] : undefined;

  const verify = () => {
    setResult(pass ? 'pass' : 'fail');
    record({
      kind: build ? 'build' : 'chaos',
      title: m.title,
      score,
      seconds: elapsed.seconds,
      retry: build ? `/studio/build/${m.id.slice('build:'.length)}` : `/studio/chaos/${m.id}`,
      items: m.objectives.map((o, i) => ({ label: o.text, value: results[i] ? 'Met' : 'Not met', ok: results[i] })),
    });
    if (!pass) return;
    mark(`mission:${m.id}`);
    if (!build && MISSIONS.every((x) => useProgress.getState().isDone(`mission:${x.id}`))) mark('x:chaos');
  };

  const accent = build ? 'border-cyan-500/40' : 'border-rose-500/40';
  const toggle = onToggle && (
    <button
      onClick={onToggle}
      title={collapsed ? 'Open panel' : 'Minimize panel'}
      aria-label={collapsed ? 'Open mission' : 'Minimize mission'}
      aria-expanded={!collapsed}
      className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
    >
      {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
    </button>
  );

  if (collapsed) {
    return (
      <div className={`panel pointer-events-auto flex w-[300px] max-w-[calc(100vw-2rem)] items-center gap-2 py-2 pl-3 pr-2 ${accent}`}>
        {build ? <Hammer size={15} className="shrink-0 text-cyan-300" /> : <Siren size={15} className="shrink-0 text-rose-300" />}
        <button onClick={onToggle} className="min-w-0 flex-1 text-left">
          <div className="truncate text-sm font-semibold text-slate-100">{m.title}</div>
          <div className="text-xs text-slate-400">
            {mission.result === 'pass' ? `Passed ✓ ${score}%` : live ? `${met}/${m.objectives.length} done · ${score}%` : `${m.objectives.length} objectives`} · <Timer size={11} className="inline" />{' '}
            {elapsed.text}
          </div>
        </button>
        {toggle}
      </div>
    );
  }

  return (
    <div className={`panel pointer-events-auto flex min-h-0 w-[340px] max-w-[calc(100vw-2rem)] shrink flex-col ${accent}`}>
      <div className="min-h-0 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-2">
          {build ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-2 py-0.5 text-2xs font-bold uppercase tracking-wide text-cyan-200 ring-1 ring-cyan-500/40">
              <Hammer size={12} /> Build it yourself
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2 py-0.5 text-2xs font-bold uppercase tracking-wide text-rose-200 ring-1 ring-rose-500/40">
              <Siren size={12} /> {m.sev} · Chaos Lab {idx + 1}/{MISSIONS.length}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-400" title="Time spent">
              <Timer size={12} /> {elapsed.text}
            </span>
            {toggle}
          </span>
        </div>
        <div className="mt-2 text-base font-semibold text-slate-100">{m.title}</div>
        <p className={`mt-1 text-sm leading-[1.6] ${build ? 'text-cyan-50/90' : 'text-rose-100/90'}`}>{m.incident}</p>
        {!build && <p className="mt-2 text-sm leading-[1.6] text-slate-300">{m.brief}</p>}

        <div className="mt-3 flex items-baseline justify-between">
          <span className="eyebrow text-slate-400">{build ? 'Requirements' : 'Objectives'}</span>
          <span className="text-2xs text-slate-500">Pass: {PASS_PERCENT}%</span>
        </div>
        <ul className="mt-1.5 space-y-1.5">
          {m.objectives.map((o, i) => {
            const Icon = !live ? Circle : results[i] ? CheckCircle2 : build ? Circle : XCircle;
            const tone = !live ? 'text-slate-500' : results[i] ? 'text-emerald-400' : build ? 'text-slate-500' : 'text-rose-400';
            return (
              <li key={o.text} className={`flex gap-2 text-sm leading-[1.5] ${live && results[i] ? 'text-slate-400 line-through decoration-slate-600' : 'text-slate-200'}`}>
                <Icon size={15} className={`mt-0.5 shrink-0 ${tone}`} />
                {o.text}
              </li>
            );
          })}
        </ul>
        {live && <ScoreBar score={score} />}

        <button onClick={() => setHint((h) => !h)} className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-amber-200 hover:text-amber-100">
          <Lightbulb size={13} /> {hint ? 'Hide hint' : 'Show hint'}
          <ChevronDown size={13} className={`transition-transform ${hint ? 'rotate-180' : ''}`} />
        </button>
        {hint && <p className="mt-1.5 rounded-lg bg-amber-500/5 p-2.5 text-xs leading-[1.6] text-amber-100/90 ring-1 ring-amber-500/20">{m.hint}</p>}

        {mission.result === 'fail' && (
          <div className="mt-3 rounded-lg bg-rose-500/10 p-2.5 text-xs leading-[1.6] text-rose-100 ring-1 ring-rose-500/30">
            <b>Not passed yet: {score}%.</b> You need {PASS_PERCENT}%. {m.objectives.length - met} {build ? 'requirement' : 'objective'}
            {m.objectives.length - met === 1 ? '' : 's'} still open{build ? '.' : '. Components with a red ⚠ are still part of the problem.'}{' '}
            <Link to="/reports" className="font-semibold underline">
              See report
            </Link>
          </div>
        )}
        {mission.result === 'pass' && (
          <div className="mt-3 rounded-xl bg-emerald-500/10 p-3 ring-1 ring-emerald-500/40">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-emerald-200">
              <ShieldCheck size={15} /> Passed with {score}% in {elapsed.text}
            </div>
            <p className="mt-1.5 text-xs leading-[1.65] text-emerald-50/90">{m.explanation}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {next && (
                <Link
                  to={`/studio/chaos/${next.id}`}
                  className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-100 ring-1 ring-emerald-400/50 hover:bg-emerald-500/30"
                >
                  Next mission →
                </Link>
              )}
              {build && m.backTo && (
                <Link to={m.backTo} className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-100 ring-1 ring-emerald-400/50 hover:bg-emerald-500/30">
                  Compare with the ready-made lab →
                </Link>
              )}
              <Link to="/reports" className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/10">
                <FileBarChart2 size={13} /> My reports
              </Link>
            </div>
          </div>
        )}
      </div>
      <div className="flex gap-2 border-t border-slate-800 p-3">
        <button
          onClick={reset}
          title={build ? 'Clear the canvas and start again' : 'Reload the broken topology'}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm text-slate-300 ring-1 ring-slate-700 hover:text-slate-100"
        >
          <RotateCcw size={14} /> {build ? 'Start over' : 'Reset'}
        </button>
        <button
          onClick={verify}
          disabled={mission.result === 'pass'}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg btn btn-success px-3 py-2 text-sm font-semibold disabled:opacity-60"
        >
          <ShieldCheck size={15} /> {mission.result === 'pass' ? 'Passed' : build ? 'Check my build' : 'Verify Fix'}
        </button>
      </div>
    </div>
  );
}
