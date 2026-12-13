import { Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ArrowLeft, ChevronLeft, ChevronRight, ChevronUp, Hammer, ListOrdered, Pause, Play, Route, X } from 'lucide-react';
import { useProgress } from '../progress/useProgress';
import { SceneStage } from '../components/three/SceneStage';
import { Link } from '../components/Link';
import { navigate } from '../router';
import { TRACES, buildBlueprint, findBlueprint } from '../studio/blueprints';
import { def, specLine } from '../studio/model';
import { GraphScene } from '../studio/three/GraphScene';
import { HoverPill, ViewDock } from '../studio/ui/ViewDock';
import { fitCamera } from '../studio/camera';
import { useStudioKeys } from '../studio/useStudioKeys';
import { useBuilderStore } from '../studio/useBuilderStore';

export function BlueprintViewPage({ id }: { id: string }) {
  const bp = findBlueprint(id);
  const total = bp?.steps.length ?? 0;
  const [shown, setShown] = useState(total);
  const [playing, setPlaying] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 1024);
  const [selected, setSelected] = useState<string | null>(null);
  const [traceOn, setTraceOn] = useState(false);
  const [hop, setHop] = useState(0);
  const hops = TRACES[id] ?? [];
  const mark = useProgress((s) => s.mark);
  const visible = traceOn ? total : shown;
  const graph = useMemo(() => (bp ? buildBlueprint(bp, visible) : null), [bp, visible]);
  const stepNodes = bp && shown > 0 && shown < total + 1 ? bp.steps[shown - 1].nodes.map((n) => n.id) : [];

  const goHop = (h: number) => {
    const v = Math.max(0, Math.min(hops.length - 1, h));
    setHop(v);
    if (v === hops.length - 1) mark('x:blueprints');
  };
  const toggleTrace = () => {
    setPlaying(false);
    setHop(0);
    setTraceOn((t) => !t);
  };

  useStudioKeys({
    Escape: () => (selected ? setSelected(null) : traceOn ? setTraceOn(false) : navigate('/studio')),
  });

  useEffect(() => {
    fitCamera();
  }, [visible]);

  // Large screens: keep the 3D view out from under the side panels, and re-frame when they open or close.
  const leftWide = (traceOn && Boolean(hops[hop])) || stepsOpen;
  const stageInset = `${leftWide ? 'lg:left-[380px]' : 'lg:left-0'} lg:right-[112px]`;
  useEffect(() => {
    const t = window.setTimeout(() => fitCamera(), 80);
    return () => window.clearTimeout(t);
  }, [leftWide]);

  // Auto-play the build, one step every few seconds (stops by itself at the last step).
  const isPlaying = playing && shown < total;
  useEffect(() => {
    if (!isPlaying) return;
    const t = window.setTimeout(() => setShown((s) => s + 1), 3800);
    return () => window.clearTimeout(t);
  }, [isPlaying, shown]);

  if (!bp || !graph) return null;
  const node = selected ? graph.nodes.find((n) => n.id === selected) : undefined;
  const step = bp.steps[Math.max(0, shown - 1)];

  return (
    <div className="fixed inset-0 z-[60] h-screen w-screen bg-canvas">
      <div className={`absolute inset-0 ${stageInset}`}>
        <Canvas camera={{ position: [0, 30, 40], fov: 45, near: 0.1, far: 600 }} dpr={[1, 2]} gl={{ antialias: true, powerPreference: 'high-performance' }} onPointerMissed={() => setSelected(null)}>
          <Suspense fallback={null}>
            <SceneStage spread={1}>
              <GraphScene graph={graph} selectedId={selected} highlightIds={!traceOn && shown < total ? stepNodes : []} onSelect={setSelected} trace={traceOn ? hops[hop] : null} />
            </SceneStage>
          </Suspense>
        </Canvas>
      </div>

      {/* top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 md:p-6">
        <div className="flex items-center gap-3">
          <Link
            to="/studio"
            className="pointer-events-auto inline-flex items-center gap-2 rounded-xl bg-slate-950/80 px-4 py-2.5 text-md font-semibold text-slate-100 ring-1 ring-slate-700 backdrop-blur-md hover:ring-cyan-400/60"
          >
            <ArrowLeft size={16} /> Back to Studio
          </Link>
          <div className="hidden max-w-[52ch] rounded-xl bg-slate-950/60 px-3 py-2 backdrop-blur-md md:block">
            <div className="eyebrow text-cyan-300/80">Reference blueprint · 3D</div>
            <div className="truncate text-md font-semibold text-slate-100">{bp.title}</div>
          </div>
        </div>
        <div className="pointer-events-auto flex flex-wrap justify-end gap-2">
          {hops.length > 0 && (
            <button
              onClick={toggleTrace}
              aria-pressed={traceOn}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-md font-semibold ring-1 backdrop-blur-md transition-colors ${traceOn ? 'bg-cyan-500/25 text-cyan-50 ring-cyan-300/70' : 'bg-slate-950/80 text-cyan-200 ring-cyan-500/50 hover:bg-cyan-500/10'}`}
            >
              <Route size={15} /> {traceOn ? 'Exit Packet Trace' : 'Step-by-Step Packet Trace'}
            </button>
          )}
          <button
            onClick={() => {
              useBuilderStore.getState().loadBlueprint(bp.id);
              navigate('/studio/builder');
            }}
            className="inline-flex items-center gap-2 rounded-xl btn btn-primary px-4 py-2.5 text-md font-semibold"
          >
            <Hammer size={15} /> Open in Builder
          </button>
        </div>
      </div>

      {/* left: packet trace or build steps */}
      <div className="pointer-events-none absolute bottom-40 left-4 top-[8rem] flex flex-col md:left-6 md:top-24 lg:bottom-4">
        {traceOn && hops[hop] ? (
          <div className="panel pointer-events-auto w-[340px] max-w-[calc(100vw-2rem)] border-cyan-500/40 p-4">
            <div className="flex items-center justify-between">
              <div className="eyebrow text-cyan-300">
                Packet trace · hop {hop + 1} of {hops.length}
              </div>
              <button onClick={toggleTrace} className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-200" aria-label="Exit packet trace">
                <X size={14} />
              </button>
            </div>
            <div className="mt-2 text-base font-semibold text-slate-100">{hops[hop].title}</div>
            <div className="mt-1 font-mono text-xs text-slate-400">
              {graph.nodes.find((n) => n.id === hops[hop].from)?.label} → {graph.nodes.find((n) => n.id === hops[hop].to)?.label}
            </div>
            <p className="mt-2 text-md leading-[1.7] text-slate-300">{hops[hop].text}</p>
            <div className="mt-3 flex gap-1">
              {hops.map((h, k) => (
                <button
                  key={h.title}
                  onClick={() => goHop(k)}
                  aria-label={`Hop ${k + 1}`}
                  className={`h-1.5 flex-1 rounded-full ${k === hop ? 'bg-cyan-300' : k < hop ? 'bg-cyan-700' : 'bg-slate-800'}`}
                />
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <button
                disabled={hop === 0}
                onClick={() => goHop(hop - 1)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-30"
              >
                <ChevronLeft size={15} /> Previous
              </button>
              {hop < hops.length - 1 ? (
                <button
                  onClick={() => goHop(hop + 1)}
                  className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/20 px-3 py-1.5 text-sm font-semibold text-cyan-100 ring-1 ring-cyan-400/50 hover:bg-cyan-500/30"
                >
                  Next Hop <ChevronRight size={15} />
                </button>
              ) : (
                <button onClick={() => goHop(0)} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-cyan-200 hover:bg-slate-800">
                  Restart trace
                </button>
              )}
            </div>
          </div>
        ) : stepsOpen ? (
          <div className="panel pointer-events-auto flex max-h-full w-[340px] max-w-[calc(100vw-2rem)] flex-col border-slate-700/70">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <div className="eyebrow text-slate-400">
                Step {shown} of {total}
              </div>
              <div className="flex items-center gap-1">
                <button
                  disabled={shown <= 1}
                  onClick={() => setShown((s) => Math.max(1, s - 1))}
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                  aria-label="Previous step"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() => {
                    if (isPlaying) return setPlaying(false);
                    if (shown >= total) setShown(1);
                    setPlaying(true);
                  }}
                  className="rounded-lg p-1.5 text-cyan-300 hover:bg-slate-800"
                  aria-label={isPlaying ? 'Pause build' : 'Play build'}
                  title={isPlaying ? 'Pause' : 'Play the build step by step'}
                >
                  {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <button
                  disabled={shown >= total}
                  onClick={() => setShown((s) => Math.min(total, s + 1))}
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                  aria-label="Next step"
                >
                  <ChevronRight size={16} />
                </button>
                <button onClick={() => setStepsOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-slate-200" aria-label="Minimize steps" title="Minimize">
                  <ChevronUp size={15} />
                </button>
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-md font-semibold text-slate-100">{step.title}</div>
              <p className="mt-1.5 text-sm leading-[1.65] text-slate-300">{step.text}</p>
            </div>
            <ol className="min-h-0 flex-1 space-y-0.5 overflow-y-auto border-t border-slate-800 p-2">
              {bp.steps.map((s, i) => (
                <li key={s.title}>
                  <button
                    onClick={() => {
                      setPlaying(false);
                      setShown(i + 1);
                    }}
                    className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${i + 1 === shown ? 'bg-cyan-500/10 text-cyan-100' : i + 1 < shown ? 'text-slate-300 hover:bg-slate-800/60' : 'text-slate-500 hover:bg-slate-800/60'}`}
                  >
                    <span className="mt-px w-4 shrink-0 font-mono text-2xs">{i + 1}</span>
                    {s.title}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <button
            onClick={() => setStepsOpen(true)}
            className="pointer-events-auto inline-flex items-center gap-2 self-start rounded-xl bg-slate-950/80 px-3.5 py-2.5 text-sm font-medium text-slate-300 ring-1 ring-slate-700 backdrop-blur-md hover:text-slate-100"
          >
            <ListOrdered size={15} /> Build steps
          </button>
        )}
      </div>

      {/* bottom: selected card + dock */}
      <div className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-3 pb-4 md:pb-6 ${stageInset}`}>
        {node && (
          <div className="panel pointer-events-auto w-full max-w-xl border-cyan-500/30 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="eyebrow text-cyan-300/80">{def(node).name}</div>
                <div className="text-base font-semibold text-slate-100">{node.label}</div>
                {specLine(node) && <div className="mt-0.5 font-mono text-xs text-slate-400">{specLine(node)}</div>}
              </div>
              <button onClick={() => setSelected(null)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-slate-200" aria-label="Close">
                <X size={15} />
              </button>
            </div>
            <p className="mt-2 text-md leading-[1.7] text-slate-300">{def(node).description}</p>
          </div>
        )}
        <HoverPill quiet />
        <div className="lg:hidden">
          <ViewDock onFit={() => fitCamera()} />
        </div>
      </div>

      {/* right rail: traffic + camera (large screens) */}
      <div className="pointer-events-none absolute bottom-4 right-4 top-24 hidden flex-col items-end lg:flex">
        <ViewDock orientation="vertical" collapsible onFit={() => fitCamera()} />
      </div>
    </div>
  );
}
