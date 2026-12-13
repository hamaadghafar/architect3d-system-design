import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ArrowLeft, ChevronLeft, ChevronRight, PanelRightClose, PanelRightOpen, TrendingUp, TriangleAlert, Wrench } from 'lucide-react';
import { SceneStage } from '../components/three/SceneStage';
import { Link } from '../components/Link';
import { navigate } from '../router';
import { EVOLUTION } from '../evolution/stages';
import { GraphScene } from '../studio/three/GraphScene';
import { HoverPill, ViewDock } from '../studio/ui/ViewDock';
import { fitCamera } from '../studio/camera';
import { useStudioKeys } from '../studio/useStudioKeys';
import { GlossaryTerm } from '../glossary/GlossaryTerm';
import { useProgress } from '../progress/useProgress';

function readStage() {
  const n = Number(new URLSearchParams(window.location.search).get('stage'));
  return Number.isInteger(n) && n >= 1 && n <= EVOLUTION.length ? n - 1 : 0;
}

export function EvolutionPage() {
  const [i, setI] = useState(readStage);
  // On phones start with the details collapsed so the 3D view is visible.
  const [cardOpen, setCardOpen] = useState(() => window.innerWidth >= 1024);
  const stage = EVOLUTION[i];
  const mark = useProgress((s) => s.mark);

  const go = (next: number) => {
    const v = Math.max(0, Math.min(EVOLUTION.length - 1, next));
    setI(v);
    history.replaceState(null, '', `/evolution?stage=${v + 1}`);
    if (v === EVOLUTION.length - 1) mark('x:evolution');
  };

  useStudioKeys({ Escape: () => navigate('/') });

  useEffect(() => {
    // Let the new components register (and the canvas resize) before framing them.
    const t = window.setTimeout(() => fitCamera(), 120);
    return () => window.clearTimeout(t);
  }, [i, cardOpen]);

  // The 3D view lives between the left control rail and the right info panel, so nothing covers it.
  const stageInset = `lg:left-[120px] ${cardOpen ? 'lg:right-[400px]' : 'lg:right-0'}`;

  return (
    <div className="fixed inset-0 z-[60] h-screen w-screen bg-canvas">
      <div className={`absolute inset-0 top-[76px] bottom-[130px] transition-[left,right] duration-300 lg:top-0 lg:bottom-0 ${stageInset}`}>
        <Canvas camera={{ position: [0, 26, 34], fov: 45, near: 0.1, far: 600 }} dpr={[1, 2]} gl={{ antialias: true, powerPreference: 'high-performance' }}>
          <Suspense fallback={null}>
            <SceneStage spread={1}>
              <GraphScene graph={stage.graph} />
            </SceneStage>
          </Suspense>
        </Canvas>
      </div>

      {/* top-left */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-3">
        <Link to="/" className="pointer-events-auto inline-flex items-center gap-2 rounded-xl bg-slate-950/80 px-4 py-2.5 text-md font-semibold text-slate-100 ring-1 ring-slate-700 backdrop-blur-md hover:ring-cyan-400/60">
          <ArrowLeft size={16} aria-hidden /> Home
        </Link>
      </div>

      {/* right: what broke & why we added this */}
      <div className={`pointer-events-none absolute right-3 top-3 flex flex-col lg:bottom-3 lg:top-3 ${cardOpen ? 'max-lg:left-3 max-lg:top-16 max-lg:max-h-[45vh]' : 'max-lg:left-[112px] max-lg:items-end'}`}>
        <div className={`panel pointer-events-auto flex min-h-0 flex-col border-slate-700/70 ${cardOpen ? 'w-[380px] max-w-[calc(100vw-1.5rem)] lg:h-full' : 'w-auto max-w-full'}`}>
          <button onClick={() => setCardOpen((o) => !o)} className="flex items-start justify-between gap-3 px-4 py-3 text-left" aria-expanded={cardOpen} title={cardOpen ? 'Hide details (more room for 3D)' : 'Show details'}>
            <div>
              <div className="eyebrow text-emerald-300">
                <span className="hidden sm:inline">Scale evolution · </span>Stage {i + 1} · {stage.users}
              </div>
              <div className="mt-0.5 text-base font-semibold text-slate-100">{cardOpen ? stage.title : 'Show details'}</div>
            </div>
            {cardOpen ? <PanelRightClose size={17} className="mt-1 text-slate-400" /> : <PanelRightOpen size={17} className="mt-1 text-slate-400" />}
          </button>
          {cardOpen && (
            <div className="min-h-0 overflow-y-auto border-t border-slate-800 px-4 pb-4 pt-3">
              <dl className="grid grid-cols-3 gap-2 text-xs">
                {[
                  ['Load', stage.qps],
                  ['Fleet', stage.servers],
                  ['Cost', stage.cost],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-slate-900/80 px-2 py-1.5 ring-1 ring-slate-800">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="mt-0.5 font-medium leading-snug text-slate-200">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                Complexity
                <span className="sr-only">{stage.complexity} out of 4</span>
                <span aria-hidden className="flex gap-1">
                  {[1, 2, 3, 4].map((k) => (
                    <span key={k} className={`h-1.5 w-6 rounded-full ${k <= stage.complexity ? 'bg-amber-400' : 'bg-slate-800'}`} />
                  ))}
                </span>
              </div>

              <h3 className="mt-4 flex items-center gap-1.5 eyebrow text-rose-300">
                <TriangleAlert size={13} /> {i === 0 ? 'Starting point' : 'What broke'}
              </h3>
              <p className="mt-1 text-sm leading-[1.65] text-slate-300">{stage.broke}</p>

              <h3 className="mt-4 flex items-center gap-1.5 eyebrow text-emerald-300">
                <Wrench size={13} /> {i === 0 ? 'What we run' : 'Why we added this'}
              </h3>
              <ul className="mt-1.5 space-y-2">
                {stage.added.map((a) => (
                  <li key={a.what} className="text-sm leading-[1.6]">
                    <span className="font-semibold text-slate-100">{a.what}.</span> <span className="text-slate-300">{a.why}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 rounded-lg bg-amber-500/5 px-3 py-2 text-xs leading-[1.6] text-amber-100/90 ring-1 ring-amber-500/20">{stage.tradeoff}</p>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-400">
                Key terms:
                {stage.terms.map((t) => (
                  <GlossaryTerm key={t} term={t} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* left rail: camera & traffic controls (outside the 3D view on large screens) */}
      <div className="pointer-events-none absolute left-3 top-1/2 hidden -translate-y-1/2 lg:block">
        <ViewDock orientation="vertical" onFit={() => fitCamera()} />
      </div>

      {/* hover readout: top centre of the 3D view */}
      <div className={`pointer-events-none absolute top-4 hidden justify-center transition-[left,right] duration-300 lg:flex ${stageInset}`}>
        <HoverPill />
      </div>

      {/* bottom: compact scale stepper (centred under the 3D view) */}
      <div className={`pointer-events-none absolute bottom-3 flex flex-col items-center gap-2 px-3 transition-[left,right] duration-300 max-lg:inset-x-0 ${stageInset}`}>
        <div className="lg:hidden">
          <ViewDock onFit={() => fitCamera()} />
        </div>
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-emerald-500/30 bg-slate-950/85 p-1 shadow-xl backdrop-blur-md" role="group" aria-label="Number of users">
          <span className="flex items-center gap-1.5 pl-2.5 pr-1 eyebrow text-emerald-300" title="Scale the system">
            <TrendingUp size={13} />
            <span className="hidden sm:inline">Users</span>
          </span>
          <button onClick={() => go(i - 1)} disabled={i === 0} aria-label="Fewer users" className="grid h-7 w-7 place-items-center rounded-full text-slate-300 hover:bg-slate-800 disabled:opacity-30">
            <ChevronLeft size={15} />
          </button>
          {EVOLUTION.map((st, k) => (
            <button
              key={st.users}
              onClick={() => go(k)}
              aria-pressed={k === i}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${k === i ? 'btn btn-success' : k < i ? 'text-emerald-300 hover:bg-slate-800' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
            >
              {st.users.replace(' users', '')}
            </button>
          ))}
          <button onClick={() => go(i + 1)} disabled={i === EVOLUTION.length - 1} aria-label="More users" className="grid h-7 w-7 place-items-center rounded-full text-slate-300 hover:bg-slate-800 disabled:opacity-30">
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
