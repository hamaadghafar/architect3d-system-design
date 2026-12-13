import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { Vec3 } from '../../types';
import { C } from '../../three/palette';
import { CloudZoneBox } from '../../components/three/CloudZoneBox';
import { ServerNode, type NodeStatus } from '../../components/three/ServerNode';
import { NetworkLink } from '../../components/three/NetworkLink';
import { PacketFlow } from '../../components/three/PacketFlow';
import { def, displayLabel, roleOf, specLine, type BNode, type Graph } from '../model';
import { computeLayout, flowPaths, type Placement } from '../layout';
import { HypervisorRack } from './HypervisorRack';

export type PacketTone = 'normal' | 'healthy' | 'broken';

interface Props {
  graph: Graph;
  selectedId?: string | null;
  highlightIds?: string[];
  connectFrom?: string | null;
  onSelect?: (id: string) => void;
  packets?: boolean;
  /** Components shown with a red failure indicator. */
  alertIds?: string[];
  /** Step-by-step packet trace: only this hop is lit; everything else is dimmed. */
  trace?: { from: string; to: string } | null;
  tone?: PacketTone;
}

const REPLICATION = new Set(['standby', 'replica']);

const TONES: Record<PacketTone, { req: string; res: string }> = {
  normal: { req: C.request, res: C.response },
  healthy: { req: C.response, res: C.response },
  broken: { req: C.error, res: C.miss },
};

/** Glides a component group to its new place when the layout changes; new components drop in from above. */
function Glide({ anchor, sceneStart, children }: { anchor: Vec3; sceneStart: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const prev = useRef<Vec3 | null>(null);
  const key = anchor.join(',');
  useLayoutEffect(() => {
    const g = ref.current;
    if (!g) return;
    if (prev.current) {
      g.position.x += prev.current[0] - anchor[0];
      g.position.z += prev.current[2] - anchor[2];
    } else if (performance.now() - sceneStart > 400) {
      g.position.y = 7;
    }
    prev.current = anchor;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g || (g.position.x === 0 && g.position.y === 0 && g.position.z === 0)) return;
    const k = 1 - Math.exp(-delta * 5);
    g.position.multiplyScalar(1 - k);
    if (g.position.lengthSq() < 1e-5) g.position.set(0, 0, 0);
  });
  return <group ref={ref}>{children}</group>;
}

function GroupLabel({ n, p, active, source, status }: { n: BNode; p: Placement; active: boolean; source: boolean; status: NodeStatus }) {
  return (
    <Html position={[p.anchor[0], p.labelY, p.anchor[2]]} center distanceFactor={24} zIndexRange={[40, 0]} style={{ pointerEvents: 'none' }}>
      <div
        className={`node-label ${active ? 'is-active' : ''} ${status === 'failed' ? 'is-failed' : ''}`}
        style={{
          ...(source ? { borderColor: '#f472b6', boxShadow: '0 0 16px rgba(244,114,182,0.5)' } : {}),
          ...(status === 'idle' ? { opacity: 0.4 } : {}),
          transition: 'opacity 0.3s',
        }}
      >
        {status === 'failed' ? '⚠ ' : ''}
        {displayLabel(n)}
      </div>
    </Html>
  );
}

function NodeGroup({ n, p, active, source, status, onSelect }: { n: BNode; p: Placement; active: boolean; source: boolean; status: NodeStatus; onSelect?: (id: string) => void }) {
  const d = def(n);
  const select = onSelect ? () => onSelect(n.id) : undefined;
  const specs = specLine(n);
  return (
    <group>
      {n.type === 'hypervisor'
        ? p.instances.map((pos, k) => (
            <HypervisorRack
              key={k}
              id={`${n.id}#${k}`}
              position={pos}
              vmCount={n.vmCount ?? 0}
              label={n.label}
              specs={specs}
              description={d.description}
              color={status === 'failed' ? '#ef4444' : status === 'idle' ? '#334155' : d.color}
              highlighted={active}
              onSelect={select}
            />
          ))
        : p.instances.map((pos, k) => (
            <ServerNode
              key={k}
              id={`${n.id}#${k}`}
              kind={d.kind === 'hypervisor' ? 'server' : d.kind}
              position={pos}
              label={displayLabel(n)}
              sublabel={specs}
              description={d.description}
              color={d.color}
              status={status}
              scale={p.scale}
              showLabel={false}
              highlighted={active}
              onSelect={select}
            />
          ))}
      <GroupLabel n={n} p={p} active={active} source={source} status={status} />
    </group>
  );
}

/** Renders any architecture graph: lane / AZ zones, component groups, links and request packets. */
export function GraphScene({ graph, selectedId = null, highlightIds = [], connectFrom = null, onSelect, packets = true, alertIds = [], trace = null, tone = 'normal' }: Props) {
  const layout = useMemo(() => computeLayout(graph), [graph]);
  const paths = useMemo(() => (packets && !trace ? flowPaths(graph) : []), [graph, packets, trace]);
  const [sceneStart] = useState(() => performance.now());
  const anchor = (id: string): Vec3 | undefined => layout.placements.get(id)?.anchor;
  const colors = TONES[tone];

  const statusOf = (n: BNode): NodeStatus => {
    if (alertIds.includes(n.id)) return 'failed';
    if (trace && n.id !== trace.from && n.id !== trace.to) return 'idle';
    return n.type === 'standby' ? 'standby' : 'healthy';
  };

  const traceA = trace ? anchor(trace.from) : undefined;
  const traceB = trace ? anchor(trace.to) : undefined;

  return (
    <group>
      {layout.zones.map((z) => (
        <CloudZoneBox key={z.key} position={z.position} size={z.size} color={z.color} label={z.label} dashed={z.dashed} opacity={z.opacity} />
      ))}

      {graph.nodes.map((n) => {
        const p = layout.placements.get(n.id);
        if (!p) return null;
        const inTrace = Boolean(trace && (n.id === trace.from || n.id === trace.to));
        const active = inTrace || n.id === selectedId || n.id === connectFrom || highlightIds.includes(n.id);
        return (
          <Glide key={n.id} anchor={p.anchor} sceneStart={sceneStart}>
            <NodeGroup n={n} p={p} active={active} source={n.id === connectFrom} status={statusOf(n)} onSelect={onSelect} />
          </Glide>
        );
      })}

      {graph.links.map((l) => {
        const a = anchor(l.from);
        const b = anchor(l.to);
        const to = graph.nodes.find((n) => n.id === l.to);
        if (!a || !b || !to) return null;
        const replication = REPLICATION.has(to.type);
        const traced = trace && l.from === trace.from && l.to === trace.to;
        const broken = alertIds.includes(l.from) && alertIds.includes(l.to);
        const status = trace ? (traced ? 'active' : 'idle') : broken ? 'degraded' : 'active';
        return (
          <NetworkLink
            key={l.id}
            from={a}
            to={b}
            color={traced ? C.request : replication ? C.replicate : def(to).color}
            dashed={replication || roleOf(to) === 'dlq'}
            status={status}
            width={traced ? 3 : 1.6}
          />
        );
      })}

      {traceA && traceB && <PacketFlow key={`trace-${trace!.from}>${trace!.to}`} waypoints={[traceA, traceB]} color={C.request} max={5} speed={0.7} size={0.17} />}

      {paths.map((path) => {
        const pts = path.map(anchor).filter((p): p is Vec3 => Boolean(p));
        if (pts.length < 2) return null;
        const last = graph.nodes.find((n) => n.id === path[path.length - 1]);
        const replication = tone === 'normal' && path.length === 2 && last && REPLICATION.has(last.type);
        const round = [...pts, ...pts.slice(0, -1).reverse()];
        return (
          <PacketFlow
            key={`${tone}:${path.join('>')}`}
            waypoints={round}
            turnAt={pts.length - 1}
            color={replication ? C.replicate : colors.req}
            returnColor={replication ? C.replicate : colors.res}
            max={Math.min(6, 2 + pts.length)}
            speed={tone === 'broken' ? 0.6 : 1.1}
            seed={path.length}
          />
        );
      })}
    </group>
  );
}
