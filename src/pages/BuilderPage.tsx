import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ArrowLeft, ChevronLeft, ChevronRight, Eraser, LayoutTemplate, Link2, MousePointer2, PanelLeftOpen, Share2, Sparkles, Undo2, Wand2, X } from 'lucide-react';
import { SavePanel } from '../studio/ui/SavePanel';
import { decodeGraph } from '../studio/share';
import { HelpButton } from '../components/ui/HelpButton';
import { useShallow } from 'zustand/react/shallow';
import { SceneStage } from '../components/three/SceneStage';
import { Link } from '../components/Link';
import { navigate } from '../router';
import { useBuilderStore } from '../studio/useBuilderStore';
import { GraphScene } from '../studio/three/GraphScene';
import { GroundProjector, type Projector } from '../studio/three/GroundProjector';
import { computeLayout, laneAt } from '../studio/layout';
import { RESOURCES, byId } from '../studio/model';
import { findBlueprint } from '../studio/blueprints';
import { fitCamera } from '../studio/camera';
import { useStudioKeys } from '../studio/useStudioKeys';
import { DND_TYPE, Library, type DragPayload } from '../studio/ui/Library';
import { Inspector } from '../studio/ui/Inspector';
import { Advisor, StarterTemplates } from '../studio/ui/Advisor';
import { HoverPill, ViewDock } from '../studio/ui/ViewDock';
import { MissionCard } from '../studio/ui/MissionCard';
import { findMission, missionAlerts } from '../studio/chaos';

function ToolButton({ active, onClick, title, children }: { active?: boolean; onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium ring-1 transition-colors max-sm:[&>span]:sr-only ${active ? 'bg-cyan-500/20 text-cyan-100 ring-cyan-400/50' : 'bg-slate-900/80 text-slate-300 ring-slate-700/80 hover:text-slate-100'}`}
    >
      {children}
    </button>
  );
}

function TourCard() {
  const tour = useBuilderStore((s) => s.tour);
  const next = useBuilderStore((s) => s.tourNext);
  const back = useBuilderStore((s) => s.tourBack);
  const end = useBuilderStore((s) => s.endTour);
  const setAdvisorOpen = useBuilderStore((s) => s.setAdvisorOpen);
  const bp = tour ? findBlueprint(tour.blueprintId) : undefined;
  if (!tour || !bp) return null;
  const step = bp.steps[tour.applied - 1];
  const done = tour.applied >= bp.steps.length;
  return (
    <div className="panel pointer-events-auto w-[320px] max-w-[calc(100vw-2rem)] shrink-0 border-violet-500/40 p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="eyebrow text-violet-300">
          Guided build · step {tour.applied} / {bp.steps.length}
        </div>
        <button onClick={end} className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-200" aria-label="End guided build">
          <X size={14} />
        </button>
      </div>
      <div className="mt-1 text-md font-semibold text-slate-100">{step.title}</div>
      <p className="mt-1.5 text-sm leading-[1.65] text-slate-300">{step.text}</p>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-slate-800">
        <div className="h-full rounded-full bg-violet-400" style={{ width: `${(tour.applied / bp.steps.length) * 100}%` }} />
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <button disabled={tour.applied <= 1} onClick={back} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-30">
          <ChevronLeft size={15} /> Back
        </button>
        {done ? (
          <button
            onClick={() => {
              end();
              setAdvisorOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500/20 px-3 py-1.5 text-sm font-semibold text-violet-100 ring-1 ring-violet-400/50 hover:bg-violet-500/30"
          >
            <Sparkles size={14} /> Finish &amp; analyze
          </button>
        ) : (
          <button
            onClick={next}
            className="inline-flex items-center gap-1 rounded-lg bg-violet-500/20 px-3 py-1.5 text-sm font-semibold text-violet-100 ring-1 ring-violet-400/50 hover:bg-violet-500/30"
          >
            Next step <ChevronRight size={15} />
          </button>
        )}
      </div>
    </div>
  );
}

export function BuilderPage() {
  const s = useBuilderStore(
    useShallow((st) => ({
      graph: st.graph,
      selectedId: st.selectedId,
      highlightIds: st.highlightIds,
      tool: st.tool,
      connectFrom: st.connectFrom,
      advisorOpen: st.advisorOpen,
      libraryOpen: st.libraryOpen,
      tour: st.tour,
      fitNonce: st.fitNonce,
      canUndo: st.past.length > 0,
      mission: st.mission,
    })),
  );
  const mission = s.mission ? findMission(s.mission.id) : undefined;
  const alertIds = useMemo(() => (mission && s.mission?.result !== 'pass' ? missionAlerts(mission, s.graph) : []), [mission, s.mission?.result, s.graph]);
  const isBuild = mission?.kind === 'build';
  const tone = !mission || isBuild ? (s.mission?.result === 'pass' ? 'healthy' : 'normal') : s.mission?.result === 'pass' ? 'healthy' : 'broken';
  const home = isBuild ? (mission?.backTo ?? '/') : mission ? '/studio/chaos' : '/studio';
  const actions = useBuilderStore.getState();
  const projector = useRef<Projector | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  // Phones / tablets: start with the mission card minimized so the 3D view is visible.
  const [missionMin, setMissionMin] = useState(() => typeof window !== 'undefined' && window.innerWidth < 1024);
  const empty = s.graph.nodes.length === 0;
  // Large screens: keep the 3D view out from under the side panels.
  const leftWide = (mission && !missionMin) || s.libraryOpen || (!mission && Boolean(s.tour));
  const stageInset = `${leftWide ? 'lg:left-[372px]' : 'lg:left-0'} ${s.advisorOpen ? 'lg:right-[460px]' : 'lg:right-[112px]'}`;
  const source = s.connectFrom ? byId(s.graph, s.connectFrom) : undefined;

  useEffect(() => {
    fitCamera();
  }, [s.fitNonce]);

  // Re-frame after the canvas is resized by a panel opening or closing.
  useEffect(() => {
    const t = window.setTimeout(() => fitCamera(), 80);
    return () => window.clearTimeout(t);
  }, [leftWide, s.advisorOpen]);

  // Missions start with the library tucked away, so the incident and the 3D view are what you see first.
  const missionId = s.mission?.id;
  useEffect(() => {
    // Build challenges need the library; incidents start with it tucked away.
    if (missionId) useBuilderStore.getState().setLibraryOpen(missionId.startsWith('build:'));
  }, [missionId]);

  // Open a shared design from ?design=… (then clean the URL).
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('design');
    if (!code) return;
    void decodeGraph(code).then((g) => {
      if (g && !useBuilderStore.getState().mission) useBuilderStore.getState().commit(g, { select: null, fit: true });
      window.history.replaceState(null, '', window.location.pathname);
    });
  }, []);

  useStudioKeys({
    Escape: () => {
      const st = useBuilderStore.getState();
      if (templatesOpen) setTemplatesOpen(false);
      else if (st.connectFrom) useBuilderStore.setState({ connectFrom: null });
      else if (st.tool === 'connect') st.setTool('select');
      else if (st.advisorOpen) st.setAdvisorOpen(false);
      else if (st.selectedId) st.select(null);
      else navigate(home);
    },
    Delete: () => {
      const st = useBuilderStore.getState();
      if (st.selectedId) st.deleteNode(st.selectedId);
    },
    c: () => {
      const st = useBuilderStore.getState();
      st.setTool(st.tool === 'connect' ? 'select' : 'connect');
    },
    v: () => useBuilderStore.getState().setTool('select'),
    z: () => useBuilderStore.getState().undo(),
  });

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const raw = e.dataTransfer.getData(DND_TYPE);
    if (!raw) return;
    let payload: DragPayload;
    try {
      payload = JSON.parse(raw) as DragPayload;
    } catch {
      return;
    }
    if (payload.kind === 'zone') {
      actions.addZone(payload.zone);
      return;
    }
    if (!RESOURCES[payload.type]) return;
    const hit = projector.current?.(e.clientX, e.clientY);
    const at = hit ? laneAt(computeLayout(useBuilderStore.getState().graph), hit[0], hit[1], RESOURCES[payload.type].lane) : undefined;
    actions.addResource(payload.type, at);
  };

  const builderHelp = (
    <HelpButton
      title="Builder controls"
      rows={[
        { keys: 'Drag', action: 'Rotate the view (left mouse)' },
        { keys: 'Right-drag', action: 'Pan the view' },
        { keys: 'Scroll', action: 'Zoom in / out' },
        { keys: 'Click', action: 'Add from the library or select a component' },
        { keys: 'C', action: 'Connect mode: click source, then destination' },
        { keys: 'V', action: 'Back to select mode' },
        { keys: 'Delete', action: 'Remove the selected component' },
        { keys: 'Ctrl+Z', action: 'Undo' },
        { keys: 'Esc', action: 'Cancel / close panels / leave' },
      ]}
      tips={[
        'New here? Click “Templates” and choose “Build step-by-step”.',
        'Press “Analyze” to score your design on 6 pillars.',
        'Panels can be minimized: use the arrow on the mission card, the collapse icon on the library and the – on the side controls.',
        'Use “Save & share” to keep or send your design.',
      ]}
    />
  );

  return (
    <div className="fixed inset-0 z-[60] h-screen w-screen bg-canvas">
      <div
        className={`absolute inset-0 ${stageInset}`}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes(DND_TYPE)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
          if (!dragOver) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <Canvas
          camera={{ position: [0, 30, 40], fov: 45, near: 0.1, far: 600 }}
          dpr={[1, 2]}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            preserveDrawingBuffer: true,
          }}
          onPointerMissed={() => {
            const st = useBuilderStore.getState();
            if (st.tool === 'connect') useBuilderStore.setState({ connectFrom: null });
            else st.select(null);
          }}
        >
          <Suspense fallback={null}>
            <SceneStage spread={1}>
              <GraphScene graph={s.graph} selectedId={s.selectedId} highlightIds={s.highlightIds} connectFrom={s.connectFrom} onSelect={actions.pickNode} alertIds={alertIds} tone={tone} />
            </SceneStage>
            <GroundProjector apiRef={projector} />
          </Suspense>
        </Canvas>
        {dragOver && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center border-2 border-dashed border-cyan-400/50 bg-cyan-500/5">
            <div className="rounded-xl bg-slate-950/85 px-4 py-2 text-md text-cyan-100 ring-1 ring-cyan-500/40">Drop to place — left/right picks the subnet, front/back picks the AZ</div>
          </div>
        )}
      </div>

      {/* ---------- top toolbar ---------- */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-center justify-between gap-2 p-3 md:p-4">
        <div className="pointer-events-auto flex items-center gap-2">
          <Link
            to={home}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-950/80 px-3.5 py-2 text-md font-semibold text-slate-100 ring-1 ring-slate-700 backdrop-blur-md hover:ring-slate-500"
          >
            <ArrowLeft size={16} aria-hidden /> {isBuild ? 'Back to lab' : mission ? 'Chaos Labs' : 'Studio'}
          </Link>
          <div className={`hidden rounded-xl bg-slate-950/60 px-3 py-1.5 backdrop-blur-md ${mission ? '' : 'xl:block'}`}>
            <div className={`eyebrow ${mission ? 'text-rose-300/90' : 'text-violet-300/90'}`}>
              {mission ? 'Chaos Labs · incident mission' : 'Architecture Studio'}
            </div>
            <div className="text-sm font-semibold text-slate-100">{mission ? mission.title : '3D Architecture Builder'}</div>
          </div>
        </div>

        <div className="panel pointer-events-auto relative flex flex-wrap items-center gap-1.5 border-slate-700/70 p-1.5">
          <ToolButton active={s.tool === 'select'} onClick={() => actions.setTool('select')} title="Select & inspect (V)">
            <MousePointer2 size={14} aria-hidden /> <span>Select</span>
          </ToolButton>
          <ToolButton active={s.tool === 'connect'} onClick={() => actions.setTool(s.tool === 'connect' ? 'select' : 'connect')} title="Connect components A → B (C)">
            <Link2 size={14} aria-hidden /> <span>Connect</span>
          </ToolButton>
          <span className="mx-0.5 h-6 w-px bg-slate-700/80" />
          <ToolButton onClick={actions.undo} title="Undo (Ctrl+Z)">
            <Undo2 size={14} />
            <span className={s.canUndo ? '' : 'opacity-40'}>Undo</span>
          </ToolButton>
          {!mission && (
            <>
              <ToolButton active={templatesOpen} onClick={() => setTemplatesOpen((o) => !o)} title="Starter templates & reference blueprints">
                <LayoutTemplate size={14} aria-hidden /> <span>Templates</span>
              </ToolButton>
              <ToolButton onClick={actions.clear} title="Clear the canvas (undo-able)">
                <Eraser size={14} aria-hidden /> <span>Clear</span>
              </ToolButton>
              <ToolButton active={saveOpen} onClick={() => setSaveOpen((o) => !o)} title="Save, share link, export PNG / JSON">
                <Share2 size={14} aria-hidden /> <span>Save &amp; share</span>
              </ToolButton>
            </>
          )}
          {saveOpen && !mission && (
            <div className="absolute right-0 top-full z-30 mt-2">
              <SavePanel onClose={() => setSaveOpen(false)} />
            </div>
          )}
          {templatesOpen && !mission && (
            <div
              className="panel absolute left-1/2 top-full mt-2 max-h-[70vh] w-[380px] max-w-[calc(100vw-2rem)] -translate-x-1/2 overflow-y-auto border-slate-700/70 p-3"
              onClick={() => setTemplatesOpen(false)}
              onKeyDown={(e) => e.key === 'Escape' && setTemplatesOpen(false)}
              role="presentation"
            >
              <StarterTemplates />
            </div>
          )}
        </div>

        <button
          onClick={() => actions.setAdvisorOpen(!s.advisorOpen)}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-xl btn btn-primary px-4 py-2.5 text-md font-semibold"
        >
          <Sparkles size={16} /> <span className="hidden xl:inline">Suggest &amp; Analyze Architecture</span>
          <span className="xl:hidden">Analyze</span>
        </button>
      </div>

      {/* connect-mode hint */}
      {s.tool === 'connect' && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 z-10 -translate-x-1/2 lg:bottom-14">
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl bg-slate-950/90 py-1.5 pl-3 pr-1.5 text-xs text-pink-100 ring-1 ring-pink-400/50 backdrop-blur-md">
            <Link2 size={13} className="shrink-0 text-pink-300" />
            {source ? (
              <span>
                From <b>{source.label}</b>: now click the destination
              </span>
            ) : (
              <span>Click a source, then its destination</span>
            )}
            <button
              onClick={() => actions.setTool('select')}
              className="rounded-md p-1 text-pink-200/70 hover:bg-slate-800 hover:text-pink-100"
              aria-label="Exit connect mode"
              title="Exit connect mode (Esc)"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {/* ---------- left column: guided build + library ---------- */}
      <div className="pointer-events-none absolute bottom-40 left-3 top-[9.5rem] flex flex-col gap-3 md:left-4 md:top-20 lg:bottom-4">
        {mission ? <MissionCard collapsed={missionMin} onToggle={() => setMissionMin((v) => !v)} /> : <TourCard />}
        {s.libraryOpen ? (
          <Library />
        ) : (
          <button
            onClick={() => actions.setLibraryOpen(true)}
            className="pointer-events-auto inline-flex items-center gap-2 self-start rounded-xl bg-slate-950/80 px-3.5 py-2.5 text-sm font-medium text-slate-200 ring-1 ring-slate-700 backdrop-blur-md hover:text-cyan-200"
          >
            <PanelLeftOpen size={15} /> Resource Library
          </button>
        )}
      </div>

      {/* ---------- right: inspector ---------- */}
      {!s.advisorOpen && s.selectedId && (
        <div className="pointer-events-none absolute bottom-28 right-3 top-[4.5rem] flex flex-col md:right-4 md:top-20 lg:bottom-4 lg:right-[112px]">
          <Inspector />
        </div>
      )}

      {/* ---------- empty state ---------- */}
      {empty && !mission && !s.tour && !s.advisorOpen && !saveOpen && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center px-4">
          <div className="panel pointer-events-auto w-full max-w-[460px] border-slate-700/70 p-5">
            <div className="flex items-center gap-2 eyebrow text-violet-300">
              <Wand2 size={14} /> Empty canvas
            </div>
            <p className="mt-2 text-md leading-[1.7] text-slate-300">
              Add components from the <b className="text-slate-100">Resource Library</b> (click, type or drag onto the grid) — or start from a guided template:
            </p>
            <div className="mt-4 max-h-[46vh] overflow-y-auto pr-1">
              <StarterTemplates compact />
            </div>
          </div>
        </div>
      )}

      {/* ---------- bottom: hover readout (all sizes) + view dock (phones / tablets) ---------- */}
      <div className={`pointer-events-none absolute bottom-0 left-0 flex flex-col items-center gap-2 px-3 pb-3 md:pb-4 ${stageInset} ${s.advisorOpen ? 'right-[460px] max-sm:right-0' : 'right-0'}`}>
        <HoverPill quiet />
        <div className="lg:hidden">
          <ViewDock onFit={() => actions.requestFit()} trafficLabel="Users" />
        </div>
      </div>

      {/* ---------- right rail: users / traffic, camera, help (large screens) ---------- */}
      {!s.advisorOpen && (
        <div className="pointer-events-none absolute bottom-4 right-3 top-20 z-10 hidden flex-col items-end justify-between gap-3 md:right-4 lg:flex">
          <ViewDock orientation="vertical" trafficLabel="Users" collapsible onFit={() => actions.requestFit()} />
          {builderHelp}
        </div>
      )}
      {!s.advisorOpen && <div className="pointer-events-none absolute bottom-4 right-4 z-10 lg:hidden">{builderHelp}</div>}

      {/* ---------- advisor drawer ---------- */}
      {s.advisorOpen && (
        <div className="absolute inset-y-0 right-0 z-10 flex">
          <Advisor />
        </div>
      )}
    </div>
  );
}
