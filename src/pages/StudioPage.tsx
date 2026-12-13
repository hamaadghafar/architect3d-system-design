import { useEffect } from 'react';
import { ArrowRight, Box, ChevronRight, Hammer, Layers, Maximize2, Siren, Wand2 } from 'lucide-react';
import { GlossaryTerm } from '../glossary/GlossaryTerm';
import { Link } from '../components/Link';
import { Button, ButtonLink } from '../components/ui/Button';
import { Card, Section } from '../components/lesson/Lesson';
import { navigate } from '../router';
import { LAYERS, MATRIX, PILLARS, REQUEST_PATH } from '../studio/content';
import { BLUEPRINTS } from '../studio/blueprints';
import { PILLAR_META, PILLAR_ORDER, RULES, type PillarId } from '../studio/rules';
import { PILLAR_ICONS } from '../studio/ui/pillarIcons';
import { useBuilderStore } from '../studio/useBuilderStore';

const STUDIO_SECTIONS = [
  { id: 'placement', label: 'Placement Guide' },
  { id: 'matrix', label: 'Decision Matrix' },
  { id: 'pillars', label: '6 Pillars' },
  { id: 'blueprints', label: 'Reference Blueprints' },
  { id: 'builder', label: '3D Builder' },
  { id: 'chaos', label: 'Chaos Labs' },
];

function jump(id: string) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', `#${id}`);
}

function PillarChip({ id }: { id: PillarId }) {
  const m = PILLAR_META[id];
  const Icon = PILLAR_ICONS[id];
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium" style={{ color: m.color, background: `${m.color}14`, boxShadow: `inset 0 0 0 1px ${m.color}45` }}>
      <Icon size={11} /> {m.short}
    </span>
  );
}

function openInBuilder(id: string, guided: boolean) {
  const s = useBuilderStore.getState();
  if (guided) s.startTour(id);
  else s.loadBlueprint(id);
  navigate('/studio/builder');
}

export function StudioPage() {
  // Deep link: /studio#blueprints opens straight at that section.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id && STUDIO_SECTIONS.some((s) => s.id === id)) requestAnimationFrame(() => jump(id));
  }, []);

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-800/80">
        <div className="relative mx-auto max-w-page px-4 sm:px-6 py-16 md:py-20">
          <div className="eyebrow text-violet-300">Architecture Studio · Well-Architected</div>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl md:leading-[1.15]">Design secure, highly available, high-performance systems — from scratch, in 3D.</h1>
          <p className="mt-6 max-w-[70ch] text-lg leading-[1.8] text-slate-300">
            Every topic in the curriculum is one building block. This studio puts them together: learn where and why each component goes, inspect complete reference architectures, then
            build your own and have it reviewed against the six Well-Architected pillars.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink to="/studio/builder" size="lg" icon={<Hammer size={18} aria-hidden />}>
              Open the 3D Builder
            </ButtonLink>
            <Button variant="secondary" size="lg" onClick={() => jump('blueprints')} icon={<Layers size={17} aria-hidden />}>
              Browse blueprints
            </Button>
            <ButtonLink to="/studio/chaos" variant="ghost" size="lg" icon={<Siren size={17} aria-hidden className="text-rose-300" />}>
              Chaos Labs
            </ButtonLink>
          </div>
          <nav aria-label="Jump to section" className="mt-10 flex flex-wrap gap-2">
            {STUDIO_SECTIONS.map((s, i) => (
              <button key={s.id} onClick={() => jump(s.id)} className="rounded-lg border border-slate-800 bg-slate-900/60 px-3.5 py-2 text-md text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100">
                <span className="mr-1.5 font-mono text-xs text-slate-500">{i + 1}.</span>
                {s.label}
              </button>
            ))}
          </nav>
        </div>
      </section>

      {/* Part 1 — placement guide */}
      <Section id="placement" eyebrow="Part 1 · Blueprint guide" title="Where, when & why to place every component" wide>
        <p className="mb-6 max-w-[78ch] text-lg leading-[1.8] text-slate-300">
          Production architectures are built in layers, from the outside in. Each layer has one job, sits in a specific network zone, and protects the layer behind it — and no layer may be a{' '}
          <GlossaryTerm term="SPOF" />. <GlossaryTerm term="TLS termination" /> happens at the edge, the <GlossaryTerm term="WAF" /> filters attacks, and data stays in isolated subnets. A request’s
          journey:
        </p>
        <ol className="mb-10 flex flex-wrap items-center gap-2">
          {REQUEST_PATH.map((step, i) => (
            <li key={step} className="flex items-center gap-2">
              <span className="rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-md text-slate-200">{step}</span>
              {i < REQUEST_PATH.length - 1 && <ChevronRight size={16} className="text-slate-600" />}
            </li>
          ))}
        </ol>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {LAYERS.map((l) => (
            <article key={l.n} className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/50 p-6 md:p-7">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-500/10 font-mono text-md font-bold text-violet-200 ring-1 ring-violet-500/30">{l.n}</span>
                <h3 className="text-xl font-semibold text-slate-100">{l.title}</h3>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {l.pillars.map((p) => (
                  <PillarChip key={p} id={p} />
                ))}
              </div>
              <dl className="mt-4 space-y-3 text-md leading-[1.7]">
                <div>
                  <dt className="eyebrow text-cyan-300">Where</dt>
                  <dd className="text-slate-200">{l.where}</dd>
                </div>
                <div>
                  <dt className="eyebrow text-cyan-300">When</dt>
                  <dd className="text-slate-300">{l.when}</dd>
                </div>
                <div>
                  <dt className="eyebrow text-cyan-300">Why</dt>
                  <dd className="text-slate-300">{l.why}</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {l.components.map((c) => (
                  <span key={c} className="rounded-md bg-slate-800/80 px-2 py-1 text-xs text-slate-300">
                    {c}
                  </span>
                ))}
              </div>
              <p className="mt-auto border-t border-slate-800 pt-4 text-md leading-[1.65] text-slate-400">
                <span className="font-semibold text-emerald-300">Rule of thumb: </span>
                {l.rule}
              </p>
            </article>
          ))}
        </div>
      </Section>

      {/* Decision matrix */}
      <Section id="matrix" eyebrow="Part 1 · Decision matrix" title="Component placement & decision matrix" wide>
        <div tabIndex={0} role="region" aria-label="Decision matrix (scrolls sideways)" className="overflow-x-auto rounded-2xl border border-slate-800">
          <table className="w-full min-w-[760px] border-collapse text-left text-md">
            <thead className="bg-slate-900/90 text-xs uppercase tracking-[0.12em] text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Component</th>
                <th className="px-4 py-3 font-semibold">Where it goes</th>
                <th className="px-4 py-3 font-semibold">When to add it</th>
                <th className="px-4 py-3 font-semibold">Pillars served</th>
              </tr>
            </thead>
            <tbody>
              {MATRIX.map((r, i) => (
                <tr key={r.component} className={i % 2 ? 'bg-slate-900/40' : 'bg-slate-950/30'}>
                  <td className="px-4 py-3 font-semibold text-slate-100">{r.component}</td>
                  <td className="px-4 py-3 text-slate-300">{r.placement}</td>
                  <td className="px-4 py-3 text-slate-300">{r.when}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {r.pillars.map((p) => (
                        <PillarChip key={p} id={p} />
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* Pillars */}
      <Section id="pillars" eyebrow="Part 1 · Well-Architected" title="The 6 Well-Architected pillars" wide>
        <p className="mb-8 max-w-[78ch] text-lg leading-[1.8] text-slate-300">
          Every design decision trades between these six concerns. The builder’s <b className="text-slate-100">Suggest &amp; Analyze</b> advisor scores your architecture against each one using the checks listed
          under every pillar.
        </p>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {PILLAR_ORDER.map((id) => {
            const p = PILLARS.find((x) => x.id === id)!;
            const m = PILLAR_META[id];
            const Icon = PILLAR_ICONS[id];
            const checks = RULES.filter((r) => r.pillar === id);
            return (
              <article key={id} className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: `${m.color}18`, boxShadow: `inset 0 0 0 1px ${m.color}55` }}>
                    <Icon size={19} style={{ color: m.color }} />
                  </span>
                  <h3 className="text-lg font-semibold text-slate-100">{m.label}</h3>
                </div>
                <p className="mt-3 text-md italic text-slate-400">{p.question}</p>
                <ul className="mt-4 space-y-2 text-md leading-[1.6] text-slate-200">
                  {p.conditions.map((c) => (
                    <li key={c} className="flex gap-2">
                      <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: m.color }} />
                      {c}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-5 text-xs text-slate-500">
                  <Wand2 size={12} className="mr-1 inline" /> Advisor runs {checks.length} automated checks for this pillar
                </div>
              </article>
            );
          })}
        </div>
      </Section>

      {/* Part 2 — blueprints */}
      <Section id="blueprints" eyebrow="Part 2 · Reference 3D blueprints" title="Complete reference architectures in 3D" wide>
        <p className="mb-8 max-w-[78ch] text-lg leading-[1.8] text-slate-300">
          Four end-to-end designs that combine everything from the curriculum. Launch any of them full-screen to watch traffic flow, or open it in the builder to modify it and run the advisor.
        </p>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {BLUEPRINTS.map((b, i) => (
            <article key={b.id} className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/50 p-6 md:p-7">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500/10 ring-1 ring-cyan-500/30">
                  <Box size={18} className="text-cyan-300" />
                </span>
                <span className="font-mono text-sm text-slate-500">Blueprint {i + 1}</span>
              </div>
              <h3 className="mt-4 text-xl font-semibold leading-snug text-slate-100">{b.title}</h3>
              <p className="mt-2 text-md leading-[1.75] text-slate-300">{b.summary}</p>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-sm">
                {b.flow.map((f, k) => (
                  <span key={f} className="flex items-center gap-1.5">
                    <span className="rounded-md bg-slate-800/80 px-2 py-1 text-slate-200">{f}</span>
                    {k < b.flow.length - 1 && <ArrowRight size={13} className="text-slate-600" />}
                  </span>
                ))}
              </div>
              <ul className="mt-5 space-y-2 border-t border-slate-800 pt-4">
                {(Object.keys(b.pillars) as PillarId[]).map((p) => (
                  <li key={p} className="flex flex-col gap-1 text-md leading-[1.6] text-slate-300 sm:flex-row sm:items-start sm:gap-3">
                    <span className="shrink-0">
                      <PillarChip id={p} />
                    </span>
                    <span>{b.pillars[p]}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to={`/studio/blueprints/${b.id}`}
                  className="inline-flex items-center gap-2 rounded-xl btn btn-primary px-4 py-2.5 text-md font-semibold"
                >
                  <Maximize2 size={15} /> Launch Full-Screen 3D View
                </Link>
                <button onClick={() => openInBuilder(b.id, false)} className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-md font-semibold text-slate-200 hover:border-violet-400/60">
                  <Hammer size={15} /> Open in Builder
                </button>
              </div>
            </article>
          ))}
        </div>
      </Section>

      {/* Part 3 — builder */}
      <Section id="builder" eyebrow="Part 3 · Interactive" title="Build your own architecture in 3D">
        <Card>
          <ul className="space-y-3 text-base leading-[1.75] text-slate-200">
            <li>
              <b className="text-slate-100">Add components</b> by clicking them in the Resource Library, typing their name, or dragging them onto the 3D grid. Where you drop them decides the subnet and
              Availability Zone.
            </li>
            <li>
              <b className="text-slate-100">Configure</b> any component in the inspector: instance count, Multi-AZ placement, subnet, encryption, WAF, and for hypervisors how many VMs run inside
              (rendered live in the rack).
            </li>
            <li>
              <b className="text-slate-100">Connect</b> components (A → B) and watch request packets travel your topology.
            </li>
            <li>
              <b className="text-slate-100">Suggest &amp; Analyze</b> only when you ask: a rule-based advisor scores all six pillars, explains each issue and can apply the fix in one click.
            </li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/studio/builder"
              className="inline-flex items-center gap-2 rounded-xl btn btn-primary px-5 py-3 text-md font-semibold"
            >
              <Hammer size={17} /> Open the builder
            </Link>
            {BLUEPRINTS.slice(0, 2).map((b) => (
              <button key={b.id} onClick={() => openInBuilder(b.id, true)} className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-md font-medium text-slate-200 hover:border-violet-400/60">
                <Wand2 size={15} /> {b.starter} (guided)
              </button>
            ))}
          </div>
        </Card>
      </Section>

      {/* Chaos Labs */}
      <Section id="chaos" eyebrow="Part 4 · Practice" title="Chaos Labs: fix the broken architecture">
        <Card>
          <p className="text-base leading-[1.8] text-slate-200">
            Six guided ~5-minute incident missions — a viral read spike melting the database, an <GlossaryTerm term="Availability Zone" /> outage, a database exposed to the Internet, synchronous
            uploads timing out, an overloaded <GlossaryTerm term="hypervisor" /> without <GlossaryTerm term="N+1" /> failover, and a Direct Connect fibre cut. Each loads a broken 3D topology with red
            warnings; fix it in the builder and press <b className="text-slate-100">Verify Fix</b> to turn the traffic green.
          </p>
          <Link
            to="/studio/chaos"
            className="mt-6 inline-flex items-center gap-2 rounded-xl btn btn-danger px-5 py-3 text-md font-semibold"
          >
            <Siren size={17} /> Open Chaos Labs
          </Link>
        </Card>
      </Section>
    </main>
  );
}
