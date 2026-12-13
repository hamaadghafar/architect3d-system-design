import type { ReactNode } from 'react';
import { ArrowRight, Copy, Link2, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  HOST_RAM,
  HOST_VCPU,
  LANE_META,
  LANE_ORDER,
  SUBNET_LANES,
  byId,
  def,
  incoming,
  outgoing,
  roleOf,
  type AzMode,
  type BNode,
  type Lane,
  type Rollout,
} from '../model';
import { MAX_VMS } from '../three/HypervisorRack';
import { useBuilderStore } from '../useBuilderStore';

const VCPU = [1, 2, 4, 8, 16, 32];
const RAM = [2, 4, 8, 16, 32, 64, 128];
const ENCRYPTABLE = new Set(['db', 'replica', 'standby', 'cache', 'queue', 'dlq', 'storage']);
const SIZED = new Set(['app', 'service', 'k8s', 'worker', 'vm', 'hypervisor']);

function Row({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="py-2">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="eyebrow text-slate-400">{label}</span>
        {hint && <span className="text-2xs text-slate-500">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function Stepper({ value, min, max, onChange, unit }: { value: number; min: number; max: number; onChange: (v: number) => void; unit?: string }) {
  return (
    <div className="flex items-center gap-2">
      <button disabled={value <= min} onClick={() => onChange(value - 1)} className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-slate-200 ring-1 ring-slate-700 hover:text-cyan-200 disabled:opacity-30" aria-label="Decrease">
        <Minus size={14} />
      </button>
      <span className="min-w-[4.5rem] text-center font-mono text-md text-slate-100">
        {value}
        {unit ? ` ${unit}` : ''}
      </span>
      <button disabled={value >= max} onClick={() => onChange(value + 1)} className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-slate-200 ring-1 ring-slate-700 hover:text-cyan-200 disabled:opacity-30" aria-label="Increase">
        <Plus size={14} />
      </button>
    </div>
  );
}

function Toggle({ label, on, onChange, hint }: { label: string; on: boolean; onChange: (v: boolean) => void; hint: string }) {
  return (
    <button onClick={() => onChange(!on)} role="switch" aria-checked={on} className="flex w-full items-center justify-between gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-slate-900/80" title={hint}>
      <span>
        <span className="block text-sm text-slate-200">{label}</span>
        <span className="block text-2xs leading-snug text-slate-500">{hint}</span>
      </span>
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? 'bg-emerald-500/80' : 'bg-slate-700'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} />
      </span>
    </button>
  );
}

function Select<T extends string | number>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <select
      value={String(value)}
      onChange={(e) => {
        const o = options.find((x) => String(x.id) === e.target.value);
        if (o) onChange(o.id);
      }}
      className="w-full rounded-lg bg-slate-900 px-2.5 py-2 text-sm text-slate-100 ring-1 ring-slate-700 focus:outline-none focus:ring-cyan-500/60"
    >
      {options.map((o) => (
        <option key={String(o.id)} value={String(o.id)}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function HypervisorControls({ n, patch }: { n: BNode; patch: (p: Partial<BNode>) => void }) {
  const vms = n.vmCount ?? 0;
  const vcpu = n.vcpu ?? 4;
  const ram = n.ramGb ?? 16;
  const cpuUtil = Math.round(((vms * vcpu) / (HOST_VCPU * n.count)) * 100);
  const ramUtil = Math.round(((vms * ram) / (HOST_RAM * n.count)) * 100);
  const bar = (pct: number) => (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
      <div className={`h-full rounded-full ${pct > 85 ? 'bg-rose-400' : pct > 65 ? 'bg-amber-400' : 'bg-emerald-400'}`} style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  );
  return (
    <>
      <Row label="Virtual machines per host" hint="rendered in the rack">
        <input type="range" min={1} max={MAX_VMS} value={vms} onChange={(e) => patch({ vmCount: Number(e.target.value) })} className="h-1 w-full cursor-pointer accent-cyan-400" aria-label="VMs per host" />
        <div className="mt-1 flex justify-between font-mono text-2xs text-slate-500">
          <span>1</span>
          <span className="text-sm text-cyan-200">{vms} VMs</span>
          <span>{MAX_VMS}</span>
        </div>
      </Row>
      <div className="grid grid-cols-2 gap-2">
        <Row label="vCPU / VM">
          <Select value={vcpu} options={VCPU.map((v) => ({ id: v, label: `${v} vCPU` }))} onChange={(v) => patch({ vcpu: v })} />
        </Row>
        <Row label="RAM / VM">
          <Select value={ram} options={RAM.map((v) => ({ id: v, label: `${v} GB` }))} onChange={(v) => patch({ ramGb: v })} />
        </Row>
      </div>
      <Row label="Host utilisation" hint={`${HOST_VCPU} vCPU / ${HOST_RAM} GB per host`}>
        <div className="space-y-1.5 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-9">CPU</span>
            {bar(cpuUtil)}
            <span className="w-10 text-right font-mono">{cpuUtil}%</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-9">RAM</span>
            {bar(ramUtil)}
            <span className="w-10 text-right font-mono">{ramUtil}%</span>
          </div>
        </div>
      </Row>
    </>
  );
}

/** Properties of the selected component. */
export function Inspector() {
  const graph = useBuilderStore((s) => s.graph);
  const selectedId = useBuilderStore((s) => s.selectedId);
  const patchNode = useBuilderStore((s) => s.patchNode);
  const deleteNode = useBuilderStore((s) => s.deleteNode);
  const duplicateNode = useBuilderStore((s) => s.duplicateNode);
  const connect = useBuilderStore((s) => s.connect);
  const disconnect = useBuilderStore((s) => s.disconnect);
  const select = useBuilderStore((s) => s.select);
  const setTool = useBuilderStore((s) => s.setTool);
  const pickNode = useBuilderStore((s) => s.pickNode);

  const n = selectedId ? byId(graph, selectedId) : undefined;
  if (!n) return null;
  const d = def(n);
  const role = roleOf(n);
  const patch = (p: Partial<BNode>) => patchNode(n.id, p);
  const subnet = SUBNET_LANES.includes(n.lane);
  const outs = outgoing(graph, n.id);
  const ins = incoming(graph, n.id);
  const others = graph.nodes.filter((o) => o.id !== n.id && !outs.includes(o));
  const laneLabel = (l: Lane) => graph.laneLabels[l] ?? LANE_META[l].label;
  const azOptions: { id: AzMode; label: string }[] = [
    { id: 'az1', label: 'AZ-1' },
    { id: 'az2', label: 'AZ-2' },
    ...(d.scalable || d.az === 'multi' ? [{ id: 'multi' as AzMode, label: 'Multi-AZ' }] : []),
  ];

  return (
    <div className="panel pointer-events-auto flex max-h-full w-[320px] max-w-[calc(100vw-2rem)] flex-col border-slate-700/70">
      <div className="flex items-start justify-between gap-2 border-b border-slate-800 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 eyebrow" style={{ color: d.color }}>
            <span className="h-2 w-2 rounded-sm" style={{ background: d.color }} />
            {d.name}
          </div>
          <input
            value={n.label}
            onChange={(e) => patch({ label: e.target.value.slice(0, 32) })}
            className="mt-1 w-full rounded-md bg-transparent px-1 py-0.5 text-base font-semibold text-slate-100 ring-1 ring-transparent hover:ring-slate-700 focus:outline-none focus:ring-cyan-500/60"
            aria-label="Component name"
          />
        </div>
        <button onClick={() => select(null)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-slate-200" aria-label="Close inspector">
          <X size={15} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
        <p className="pb-1 text-xs leading-[1.6] text-slate-400">{d.description}</p>

        <Row label="Subnet / zone">
          <Select value={n.lane} options={LANE_ORDER.map((l) => ({ id: l, label: laneLabel(l) }))} onChange={(lane) => patch({ lane, az: SUBNET_LANES.includes(lane) && d.azAware ? (n.az === 'regional' ? (d.az === 'regional' ? 'az1' : d.az) : n.az) : 'regional' })} />
        </Row>

        {subnet && d.azAware && (
          <Row label="Availability Zone">
            <div className="flex rounded-lg bg-slate-900 p-1 ring-1 ring-slate-700">
              {azOptions.map((o) => (
                <button
                  key={o.id}
                  onClick={() => patch({ az: o.id, ...(o.id === 'multi' && n.count < 2 && d.scalable ? { count: 2 } : {}) })}
                  className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${n.az === o.id ? 'bg-cyan-500/20 text-cyan-100 ring-1 ring-cyan-400/50' : 'text-slate-400 hover:text-slate-100'}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </Row>
        )}

        {d.scalable && (
          <Row label={n.type === 'hypervisor' ? 'Physical hosts' : 'Instances'} hint={n.type === 'hypervisor' ? 'N+1 needs ≥ 2' : n.az === 'multi' ? 'split across AZs' : undefined}>
            <Stepper value={n.count} min={1} max={n.type === 'hypervisor' ? 4 : 8} onChange={(count) => patch({ count })} />
          </Row>
        )}

        {n.type === 'hypervisor' && <HypervisorControls n={n} patch={patch} />}

        {SIZED.has(n.type) && n.type !== 'hypervisor' && (
          <div className="grid grid-cols-2 gap-2">
            <Row label="vCPU">
              <Select value={n.vcpu ?? 2} options={VCPU.map((v) => ({ id: v, label: `${v} vCPU` }))} onChange={(v) => patch({ vcpu: v })} />
            </Row>
            <Row label="RAM">
              <Select value={n.ramGb ?? 8} options={RAM.map((v) => ({ id: v, label: `${v} GB` }))} onChange={(v) => patch({ ramGb: v })} />
            </Row>
          </div>
        )}

        {(['app', 'service', 'k8s'].includes(n.type) || n.type === 'worker' || n.type === 'vm') && (
          <Row label="Scaling & deploys">
            <Toggle label="Auto-scaling" on={Boolean(n.autoscale)} onChange={(v) => patch({ autoscale: v })} hint="Add / remove instances with load; replace unhealthy ones" />
            {['app', 'service', 'k8s'].includes(n.type) && (
              <div className="mt-1.5">
                <Select<Rollout>
                  value={n.rollout ?? 'manual'}
                  options={[
                    { id: 'manual', label: 'Deploys: manual' },
                    { id: 'rolling', label: 'Deploys: rolling' },
                    { id: 'blue-green', label: 'Deploys: blue-green' },
                  ]}
                  onChange={(v) => patch({ rollout: v })}
                />
              </div>
            )}
          </Row>
        )}

        {(['alb', 'apigw', 'cdn'].includes(n.type) || n.type === 'nlb' || ENCRYPTABLE.has(role)) && (
          <Row label="Security & health">
            {['alb', 'apigw', 'cdn'].includes(n.type) && (
              <>
                <Toggle label="WAF attached" on={Boolean(n.waf)} onChange={(v) => patch({ waf: v })} hint="OWASP rules, bot & rate filtering" />
                <Toggle label="TLS (HTTPS)" on={Boolean(n.tls)} onChange={(v) => patch({ tls: v })} hint="Encryption in transit" />
              </>
            )}
            {(n.type === 'alb' || n.type === 'nlb') && <Toggle label="Health checks" on={n.healthChecks !== false} onChange={(v) => patch({ healthChecks: v })} hint="Remove failed targets automatically" />}
            {ENCRYPTABLE.has(role) && <Toggle label="Encryption at rest (KMS)" on={Boolean(n.encrypted)} onChange={(v) => patch({ encrypted: v })} hint="Disks, snapshots and backups encrypted" />}
            {n.type === 'object' && <Toggle label="Lifecycle tiering" on={Boolean(n.lifecycle)} onChange={(v) => patch({ lifecycle: v })} hint="Move cold data to archive tiers" />}
          </Row>
        )}

        <Row label="Connections">
          {outs.length + ins.length === 0 && <div className="text-xs text-slate-500">Not connected yet.</div>}
          <ul className="space-y-1">
            {ins.map((o) => (
              <li key={`in-${o.id}`} className="flex items-center gap-2 rounded-md bg-slate-900/70 px-2 py-1 text-xs text-slate-300">
                <button onClick={() => select(o.id)} className="truncate hover:text-cyan-200">
                  {o.label}
                </button>
                <ArrowRight size={12} className="shrink-0 text-slate-500" />
                <span className="truncate text-slate-400">this</span>
                <button onClick={() => disconnect(o.id, n.id)} className="ml-auto rounded p-0.5 text-slate-500 hover:text-rose-300" aria-label={`Remove link from ${o.label}`}>
                  <X size={12} />
                </button>
              </li>
            ))}
            {outs.map((o) => (
              <li key={`out-${o.id}`} className="flex items-center gap-2 rounded-md bg-slate-900/70 px-2 py-1 text-xs text-slate-300">
                <span className="truncate text-slate-400">this</span>
                <ArrowRight size={12} className="shrink-0 text-slate-500" />
                <button onClick={() => select(o.id)} className="truncate hover:text-cyan-200">
                  {o.label}
                </button>
                <button onClick={() => disconnect(n.id, o.id)} className="ml-auto rounded p-0.5 text-slate-500 hover:text-rose-300" aria-label={`Remove link to ${o.label}`}>
                  <X size={12} />
                </button>
              </li>
            ))}
          </ul>
          {others.length > 0 && (
            <select
              value=""
              onChange={(e) => e.target.value && connect(n.id, e.target.value)}
              className="mt-2 w-full rounded-lg bg-slate-900 px-2.5 py-2 text-sm text-slate-300 ring-1 ring-slate-700 focus:outline-none focus:ring-cyan-500/60"
              aria-label="Connect to"
            >
              <option value="">Connect this → …</option>
              {others.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => {
              setTool('connect');
              pickNode(n.id);
            }}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-pink-300 hover:text-pink-200"
          >
            <Link2 size={13} /> Draw a link from here in 3D
          </button>
        </Row>
      </div>

      <div className="flex gap-2 border-t border-slate-800 px-4 py-3">
        <button onClick={() => duplicateNode(n.id)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm text-slate-200 ring-1 ring-slate-700 hover:text-cyan-200">
          <Copy size={14} /> Duplicate
        </button>
        <button onClick={() => deleteNode(n.id)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-200 ring-1 ring-rose-500/40 hover:bg-rose-500/20">
          <Trash2 size={14} /> Delete
        </button>
      </div>
    </div>
  );
}
