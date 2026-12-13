import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useProgress } from '../progress/useProgress';
import { AlertTriangle, Calculator, CheckCircle2, DollarSign, PlusCircle } from 'lucide-react';
import { PRESETS, estimate, estimateCost, fmtBandwidth, fmtBytes, fmtNum, fmtUsd, type CapacityInput, type Recommendation } from '../calculator/estimate';
import { GlossaryTerm } from '../glossary/GlossaryTerm';

function Field({ label, hint, children }: { label: ReactNode; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-slate-200">{label}</span>
        {hint && <span className="text-xs text-slate-500">{hint}</span>}
      </span>
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

const inputCls = 'w-full rounded-lg bg-slate-950 px-3 py-2.5 font-mono text-md text-slate-100 ring-1 transition-shadow focus:outline-none focus-visible:outline-none';

/**
 * Number input that lets you clear the field and type freely. The estimate only updates on a valid
 * value; anything else shows an inline message instead of silently snapping to 0.
 */
function Num({ value, onChange, step = 1, min = 0 }: { value: number; onChange: (v: number) => void; step?: number; min?: number }) {
  const [draft, setDraft] = useState(String(value));
  const [synced, setSynced] = useState(value);
  // A preset changed the value from outside: adopt it (state adjustment during render, no effect).
  if (value !== synced) {
    setSynced(value);
    setDraft(String(value));
  }
  const n = Number(draft);
  const error = draft.trim() === '' ? 'Enter a number' : !Number.isFinite(n) ? 'Not a number' : n < min ? `Minimum is ${min}` : '';
  return (
    <span className="block">
      <input
        type="number"
        inputMode="decimal"
        value={draft}
        min={min}
        step={step}
        aria-invalid={Boolean(error)}
        onChange={(e) => {
          setDraft(e.target.value);
          const v = Number(e.target.value);
          if (e.target.value.trim() !== '' && Number.isFinite(v) && v >= min) {
            setSynced(v);
            onChange(v);
          }
        }}
        onBlur={() => {
          if (error) setDraft(String(value));
        }}
        className={`${inputCls} ${error ? 'ring-rose-400 focus:ring-2' : 'ring-slate-700 focus:ring-2 focus:ring-cyan-400'}`}
      />
      {error && (
        <span role="alert" className="mt-1 block text-xs text-rose-300">
          {error}. Using {fmtNum(value)}.
        </span>
      )}
    </span>
  );
}

function Stat({ label, value, sub }: { label: ReactNode; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-3">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="mt-1 font-mono text-xl font-semibold text-slate-50">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}
    </div>
  );
}

const REC_STYLE: Record<Recommendation['level'], { Icon: typeof CheckCircle2; cls: string }> = {
  ok: { Icon: CheckCircle2, cls: 'border-emerald-500/30 text-emerald-300' },
  add: { Icon: PlusCircle, cls: 'border-cyan-500/30 text-cyan-300' },
  critical: { Icon: AlertTriangle, cls: 'border-amber-500/40 text-amber-300' },
};

export function CalculatorPage() {
  const [preset, setPreset] = useState(PRESETS[0].id);
  const [input, setInput] = useState<CapacityInput>(PRESETS[0].input);
  const r = useMemo(() => estimate(input), [input]);
  const cost = useMemo(() => estimateCost(input, r), [input, r]);
  const set = (patch: Partial<CapacityInput>) => {
    setInput((i) => ({ ...i, ...patch }));
    setPreset('custom');
  };
  const note = PRESETS.find((p) => p.id === preset)?.note;

  // Visiting the estimator completes its roadmap milestone.
  useEffect(() => {
    useProgress.getState().mark('x:calculator');
  }, []);

  return (
    <main>
      <section className="border-b border-slate-800/80">
        <div className="mx-auto max-w-page px-4 sm:px-6 py-12 md:py-14">
          <div className="flex items-center gap-2 eyebrow text-cyan-300">
            <Calculator size={15} /> Back-of-the-envelope
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">Capacity & QPS Estimator</h1>
          <p className="mt-4 max-w-[72ch] text-lg leading-[1.8] text-slate-300">
            The first five minutes of every system design interview: turn users into <GlossaryTerm term="QPS" />, storage and bandwidth, then decide which components you actually need. Every number below shows
            its math.
          </p>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Start from a preset">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setPreset(p.id);
                  setInput(p.input);
                }}
                aria-pressed={preset === p.id}
                className={`rounded-lg px-4 py-2 text-md font-medium ring-1 transition-colors ${preset === p.id ? 'bg-cyan-500/15 text-cyan-100 ring-cyan-400/60' : 'bg-slate-900/50 text-slate-300 ring-slate-700 hover:text-slate-100 hover:ring-slate-500'}`}
              >
                {p.name}
              </button>
            ))}
          </div>
          {note && <p className="mt-3 text-md text-slate-500">{note}</p>}
        </div>
      </section>

      <section className="mx-auto grid max-w-page grid-cols-1 gap-8 px-4 sm:px-6 py-10 lg:grid-cols-[340px_1fr]">
        {/* inputs */}
        <div className="h-fit space-y-5 rounded-2xl border border-slate-800 bg-slate-900/50 p-6 lg:sticky lg:top-24">
          <Field label="Daily Active Users (DAU)" hint={fmtNum(input.dau)}>
            <Num value={input.dau} step={100_000} onChange={(dau) => set({ dau })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Reads / user / day">
              <Num value={input.readsPerUser} step={1} onChange={(readsPerUser) => set({ readsPerUser })} />
            </Field>
            <Field label="Writes / user / day">
              <Num value={input.writesPerUser} step={0.1} onChange={(writesPerUser) => set({ writesPerUser })} />
            </Field>
          </div>
          <Field label="Average payload size">
            <div className="flex gap-2">
              <Num value={input.payload} step={0.5} onChange={(payload) => set({ payload })} />
              <select value={input.unit} onChange={(e) => set({ unit: e.target.value as CapacityInput['unit'] })} aria-label="Payload unit" className="rounded-lg bg-slate-950 px-2 text-md text-slate-100 ring-1 ring-slate-700">
                <option>KB</option>
                <option>MB</option>
              </select>
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Retention (years)">
              <Num value={input.retentionYears} min={1} onChange={(retentionYears) => set({ retentionYears: Math.max(1, retentionYears) })} />
            </Field>
            <Field label="Copies stored">
              <Num value={input.replication} min={1} onChange={(replication) => set({ replication: Math.max(1, replication) })} />
            </Field>
          </div>
          <Field label="Peak factor" hint={`${input.peakFactor}× average`}>
            <input type="range" min={1} max={10} step={0.5} value={input.peakFactor} onChange={(e) => set({ peakFactor: Number(e.target.value) })} className="w-full cursor-pointer accent-[var(--color-primary)]" />
          </Field>
        </div>

        {/* outputs */}
        <div className="min-w-0 space-y-8">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Average QPS" value={fmtNum(r.avgQps)} sub={`${fmtNum(r.readQps)} reads · ${fmtNum(r.writeQps)} writes`} />
            <Stat label={`Peak QPS (${input.peakFactor}×)`} value={fmtNum(r.peakQps)} sub="size for this" />
            <Stat label="Read : write" value={Number.isFinite(r.readWriteRatio) ? `${fmtNum(r.readWriteRatio)} : 1` : 'reads only'} />
            <Stat label="App servers (N+1)" value={String(r.appServers)} sub="~1K req/s each" />
            <Stat label="Storage / day" value={fmtBytes(r.dailyStorageBytes)} />
            <Stat label={`Storage / ${input.retentionYears} yr`} value={fmtBytes(r.totalStorageBytes)} sub={`incl. ${input.replication} copies`} />
            <Stat label="Egress (avg → peak)" value={fmtBandwidth(r.egressBps)} sub={`peak ${fmtBandwidth(r.peakEgressBps)}`} />
            <Stat label="Ingress (avg)" value={fmtBandwidth(r.ingressBps)} />
          </div>

          <div>
            <h2 className="text-xl font-semibold text-slate-100">Automatic infrastructure sizing</h2>
            <ul className="mt-4 space-y-3">
              {r.recommendations.map((rec) => {
                const { Icon, cls } = REC_STYLE[rec.level];
                return (
                  <li key={rec.title} className={`rounded-xl border bg-slate-900/60 p-4 ${cls.split(' ')[0]}`}>
                    <div className={`flex items-center gap-2 text-md font-semibold ${cls.split(' ')[1]}`}>
                      <Icon size={17} /> {rec.title}
                    </div>
                    <p className="mt-1.5 text-md leading-[1.7] text-slate-300">{rec.why}</p>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="flex items-center gap-2 text-xl font-semibold text-slate-100">
                <DollarSign size={20} className="text-emerald-300" /> Monthly cloud cost
              </h2>
              <div className="rounded-xl bg-emerald-500/10 px-4 py-2 text-right ring-1 ring-emerald-500/30">
                <div className="text-2xs uppercase tracking-[0.14em] text-emerald-300">Rough total</div>
                <div className="font-mono text-2xl font-bold text-emerald-200">
                  {fmtUsd(cost.total)}
                  <span className="text-sm font-normal text-slate-400"> / month</span>
                </div>
              </div>
            </div>
            <div tabIndex={0} role="region" aria-label="Monthly cost breakdown (scrolls sideways)" className="mt-4 overflow-x-auto rounded-2xl border border-slate-800">
              <table className="w-full min-w-[520px] text-left text-md">
                <tbody>
                  {cost.lines.map((l, k) => (
                    <tr key={l.label} className={k % 2 ? 'bg-slate-900/40' : 'bg-slate-950/30'}>
                      <td className="px-4 py-2.5 font-semibold text-slate-200">{l.label}</td>
                      <td className="px-4 py-2.5 text-sm text-slate-400">{l.detail}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-emerald-200">{fmtUsd(l.usd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 rounded-xl border border-violet-500/30 bg-violet-500/5 px-4 py-3 text-sm leading-[1.65] text-slate-300">
              <b className="text-violet-300">Rough estimate only.</b> Uses ballpark on-demand list prices for one region. Real bills change with your cloud provider, region, reserved or spot discounts,
              free tiers and monitoring/logging costs. Use it to compare designs, not as a quote.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-slate-100">Show the math</h2>
            <div tabIndex={0} role="region" aria-label="Calculation steps, show the math (scrolls sideways)" className="mt-4 overflow-x-auto rounded-2xl border border-slate-800">
              <table className="w-full min-w-[560px] text-left text-md">
                <tbody>
                  {r.steps.map((s, k) => (
                    <tr key={s.label} className={k % 2 ? 'bg-slate-900/40' : 'bg-slate-950/30'}>
                      <td className="px-4 py-2.5 font-semibold text-slate-200">{s.label}</td>
                      <td className="px-4 py-2.5 font-mono text-sm text-slate-400">{s.math}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-cyan-200">{s.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm leading-[1.7] text-slate-500">
              Handy constants: 1 day ≈ 86,400 s ≈ 10⁵ s · 1 million requests/day ≈ 12 req/s · 1 Gbps ≈ 125 MB/s. Estimates are deliberately rough — the goal is the right order of magnitude.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
