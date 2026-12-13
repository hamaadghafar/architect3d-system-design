import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, Gauge, MousePointerClick, Pause, Play, RefreshCw, SlidersHorizontal, Minus, ZoomIn, ZoomOut } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useSystemStore, type ViewPreset } from '../../store/useSystemStore';

/** Button that repeats while held (continuous rotation). */
function Hold({ title, step, children }: { title: string; step: () => void; children: ReactNode }) {
  const timer = useRef<number | null>(null);
  const stop = () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  return (
    <button
      title={title}
      aria-label={title}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        stop();
        step();
        timer.current = window.setInterval(step, 70);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          step();
        }
      }}
      className="grid h-8 w-8 select-none place-items-center rounded-lg bg-slate-900/80 text-slate-300 ring-1 ring-slate-700/80 transition-colors hover:text-cyan-200 active:bg-cyan-500/20"
    >
      {children}
    </button>
  );
}

const PRESETS: { id: ViewPreset; label: string }[] = [
  { id: 'top', label: 'Top' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'below', label: 'Below' },
];

const sep = <span className="mx-0.5 hidden h-6 w-px bg-slate-700/80 sm:block" />;

/** Slim bottom dock for studio 3D views: traffic, rotation, zoom, view presets, fit. */
export function ViewDock({
  onFit,
  children,
  orientation = 'horizontal',
  trafficLabel = 'Traffic',
  collapsible = false,
}: {
  onFit: () => void;
  children?: ReactNode;
  orientation?: 'horizontal' | 'vertical';
  trafficLabel?: string;
  collapsible?: boolean;
}) {
  const [min, setMin] = useState(false);
  const s = useSystemStore(
    useShallow((st) => ({
      trafficRate: st.trafficRate,
      setTrafficRate: st.setTrafficRate,
      paused: st.paused,
      togglePaused: st.togglePaused,
      autoRotate: st.autoRotate,
      toggleAutoRotate: st.toggleAutoRotate,
      setViewPreset: st.setViewPreset,
      nudge: st.nudgeCamera,
    })),
  );
  if (orientation === 'vertical') {
    const label = 'text-center eyebrow text-slate-500';
    if (collapsible && min) {
      return (
        <button
          onClick={() => setMin(false)}
          title="Show view controls"
          aria-label="Show view controls"
          className="panel pointer-events-auto flex w-[64px] flex-col items-center gap-1 border-slate-700/70 px-2 py-2.5 eyebrow text-slate-300 hover:text-cyan-200"
        >
          <SlidersHorizontal size={16} /> Controls
        </button>
      );
    }
    return (
      <div className="panel pointer-events-auto flex max-h-full w-[84px] flex-col items-center gap-2 overflow-y-auto border-slate-700/70 p-2">
        {collapsible && (
          <button
            onClick={() => setMin(true)}
            title="Minimize controls"
            aria-label="Minimize controls"
            className="-mb-1 self-end rounded-md p-0.5 text-slate-300 ring-1 ring-slate-700/80 hover:bg-slate-800 hover:text-slate-100"
          >
            <Minus size={14} />
          </button>
        )}
        {children}
        <div className={label}>{trafficLabel}</div>
        <button
          onClick={s.togglePaused}
          title={s.paused ? 'Resume traffic' : 'Pause traffic'}
          aria-label={s.paused ? 'Resume traffic' : 'Pause traffic'}
          className="grid h-8 w-full place-items-center rounded-lg bg-slate-900/80 text-slate-200 ring-1 ring-slate-700/80 hover:text-cyan-200"
        >
          {s.paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
        <input
          type="range"
          min={1}
          max={100}
          value={s.trafficRate}
          onChange={(e) => s.setTrafficRate(Number(e.target.value))}
          aria-label={`${trafficLabel} level`}
          title={`${trafficLabel}: ${s.trafficRate}%`}
          className="h-1 w-full cursor-pointer accent-cyan-400"
        />
        <span className="-mt-1 font-mono text-2xs text-cyan-200">{s.trafficRate}%</span>
        <span className="h-px w-full bg-slate-800" />
        <div className={label}>Rotate</div>
        <div className="grid grid-cols-2 gap-1">
          <Hold title="Rotate left" step={() => s.nudge(-0.12, 0)}>
            <ArrowLeft size={15} />
          </Hold>
          <Hold title="Rotate right" step={() => s.nudge(0.12, 0)}>
            <ArrowRight size={15} />
          </Hold>
          <Hold title="Rotate up (view from above)" step={() => s.nudge(0, -0.08)}>
            <ArrowUp size={15} />
          </Hold>
          <Hold title="Rotate down (view from below)" step={() => s.nudge(0, 0.08)}>
            <ArrowDown size={15} />
          </Hold>
          <Hold title="Zoom in" step={() => s.nudge(0, 0, 0.94)}>
            <ZoomIn size={15} />
          </Hold>
          <Hold title="Zoom out" step={() => s.nudge(0, 0, 1.06)}>
            <ZoomOut size={15} />
          </Hold>
        </div>
        <span className="h-px w-full bg-slate-800" />
        <div className={label}>View</div>
        <div className="grid w-full grid-cols-1 gap-1">
          {PRESETS.map((p) => (
            <button key={p.id} onClick={() => s.setViewPreset(p.id)} className="rounded-lg bg-slate-900/80 py-1 text-xs font-medium text-slate-300 ring-1 ring-slate-700/80 hover:text-cyan-200">
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1">
          <button
            onClick={s.toggleAutoRotate}
            aria-pressed={s.autoRotate}
            title="Auto-rotate"
            aria-label="Auto-rotate"
            className={`grid h-8 w-8 place-items-center rounded-lg ring-1 ${s.autoRotate ? 'bg-cyan-500/25 text-cyan-100 ring-cyan-400/60' : 'bg-slate-900/80 text-slate-300 ring-slate-700/80 hover:text-cyan-200'}`}
          >
            <RefreshCw size={14} className={s.autoRotate ? 'animate-spin [animation-duration:3s]' : ''} />
          </button>
          <button
            onClick={onFit}
            title="Fit whole architecture in view"
            aria-label="Fit in view"
            className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900/80 text-slate-300 ring-1 ring-slate-700/80 hover:text-cyan-200"
          >
            <Crosshair size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="panel pointer-events-auto mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-1.5 border-slate-700/70 p-2">
      {children}
      <button
        onClick={s.togglePaused}
        title={s.paused ? 'Resume traffic' : 'Pause traffic'}
        className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900/80 text-slate-200 ring-1 ring-slate-700/80 hover:text-cyan-200"
      >
        {s.paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
      <label className="flex items-center gap-2 rounded-lg bg-slate-900/80 px-2.5 py-1.5 ring-1 ring-slate-700/80" title={`${trafficLabel}: ${s.trafficRate}%`}>
        <Gauge size={14} className="text-cyan-300" />
        <span className="text-xs text-slate-400">{trafficLabel}</span>
        <input type="range" min={1} max={100} value={s.trafficRate} onChange={(e) => s.setTrafficRate(Number(e.target.value))} className="h-1 w-20 cursor-pointer accent-cyan-400 md:w-28" />
      </label>
      {sep}
      <Hold title="Rotate left" step={() => s.nudge(-0.12, 0)}>
        <ArrowLeft size={15} />
      </Hold>
      <Hold title="Rotate up (view from above)" step={() => s.nudge(0, -0.08)}>
        <ArrowUp size={15} />
      </Hold>
      <Hold title="Rotate down (view from below)" step={() => s.nudge(0, 0.08)}>
        <ArrowDown size={15} />
      </Hold>
      <Hold title="Rotate right" step={() => s.nudge(0.12, 0)}>
        <ArrowRight size={15} />
      </Hold>
      <Hold title="Zoom in" step={() => s.nudge(0, 0, 0.94)}>
        <ZoomIn size={15} />
      </Hold>
      <Hold title="Zoom out" step={() => s.nudge(0, 0, 1.06)}>
        <ZoomOut size={15} />
      </Hold>
      {sep}
      {PRESETS.map((p) => (
        <button key={p.id} onClick={() => s.setViewPreset(p.id)} className="rounded-lg bg-slate-900/80 px-2 py-1.5 text-xs font-medium text-slate-300 ring-1 ring-slate-700/80 hover:text-cyan-200">
          {p.label}
        </button>
      ))}
      <button
        onClick={s.toggleAutoRotate}
        aria-pressed={s.autoRotate}
        title="Auto-rotate"
        className={`grid h-8 w-8 place-items-center rounded-lg ring-1 ${s.autoRotate ? 'bg-cyan-500/25 text-cyan-100 ring-cyan-400/60' : 'bg-slate-900/80 text-slate-300 ring-slate-700/80 hover:text-cyan-200'}`}
       aria-label="Auto-rotate">
        <RefreshCw size={14} className={s.autoRotate ? 'animate-spin [animation-duration:3s]' : ''} />
      </button>
      <button
        onClick={onFit}
        title="Fit whole architecture in view"
        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 ring-1 ring-slate-700/80 hover:text-cyan-200"
      >
        <Crosshair size={14} /> Fit
      </button>
    </div>
  );
}

/** Small hover readout: name + specs of the component under the pointer. */
export function HoverPill({ quiet = false }: { quiet?: boolean }) {
  const node = useSystemStore((s) => s.hoveredNode);
  if (!node) {
    if (quiet) return null;
    return (
      <div className="pointer-events-none flex items-center gap-2 rounded-xl bg-slate-950/70 px-3 py-1.5 text-xs text-slate-500 ring-1 ring-slate-800 backdrop-blur-md">
        <MousePointerClick size={13} /> Hover or click a component
      </div>
    );
  }
  return (
    <div className="pointer-events-none flex max-w-[min(560px,90vw)] items-center gap-2 rounded-xl bg-slate-950/85 px-3 py-1.5 text-xs ring-1 ring-cyan-500/40 backdrop-blur-md">
      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
      <span className="shrink-0 font-semibold text-slate-100">{node.label}</span>
      {node.specs.length > 0 && <span className="truncate font-mono text-xs text-slate-400">{node.specs.join(' · ')}</span>}
    </div>
  );
}
