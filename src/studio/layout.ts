import type { Vec3 } from '../types';
import { LANE_META, LANE_ORDER, SUBNET_LANES, type AzMode, type BNode, type Graph, type Lane } from './model';

/* ------------------------------------------------------------------ */
/*  Deterministic 3D layout: lanes along X, Availability Zones along Z */
/* ------------------------------------------------------------------ */

export const LINK_Y = 0.75;
const SLOT = 4.4; // z distance between groups in a lane
const INST = 1.3; // distance between instances inside a group
export const RACK = 2.4; // distance between hypervisor racks
const LANE_GAP = 3.2;
const SMALL = 0.62; // scale of instances inside multi-instance groups

export interface Placement {
  anchor: Vec3;
  instances: Vec3[];
  scale: number;
  labelY: number;
}

export interface ZoneSpec {
  key: string;
  position: Vec3;
  size: Vec3;
  color: string;
  label: string;
  dashed?: boolean;
  opacity?: number;
}

export interface LaneSpan {
  lane: Lane;
  x: number;
  half: number;
}

export interface Layout {
  placements: Map<string, Placement>;
  zones: ZoneSpec[];
  lanes: LaneSpan[];
}

const isSubnet = (lane: Lane) => SUBNET_LANES.includes(lane);
const multiRows = (n: BNode) => n.az === 'multi' && isSubnet(n.lane) && n.count > 1;

function footprint(n: BNode): { w: number; d: number } {
  if (n.type === 'hypervisor') return { w: n.count * RACK, d: 1.8 };
  if (n.count <= 1) return { w: 1.8, d: 1.8 };
  const cols = multiRows(n) ? Math.ceil(n.count / 2) : Math.min(n.count, 4);
  const rows = multiRows(n) ? 2 : Math.ceil(n.count / 4);
  return { w: cols * INST + 0.4, d: rows * INST + 0.4 };
}

function instancesOf(n: BNode, a: Vec3): { instances: Vec3[]; scale: number; labelY: number } {
  if (n.type === 'hypervisor') {
    return {
      instances: Array.from({ length: n.count }, (_, k) => [a[0] + (k - (n.count - 1) / 2) * RACK, 0, a[2]] as Vec3),
      scale: 1,
      labelY: 3.5,
    };
  }
  if (n.count <= 1) return { instances: [[a[0], 0.75, a[2]]], scale: 1, labelY: 2.15 };
  const y = 0.7 * SMALL + 0.05;
  const out: Vec3[] = [];
  if (multiRows(n)) {
    // Row 0 = AZ-1 (toward −z), row 1 = AZ-2 (toward +z).
    const first = Math.ceil(n.count / 2);
    for (let k = 0; k < n.count; k++) {
      const row = k < first ? 0 : 1;
      const inRow = row === 0 ? first : n.count - first;
      const col = row === 0 ? k : k - first;
      out.push([a[0] + (col - (inRow - 1) / 2) * INST, y, a[2] + (row === 0 ? -INST / 2 : INST / 2)]);
    }
  } else {
    const rows = Math.ceil(n.count / 4);
    for (let k = 0; k < n.count; k++) {
      const row = Math.floor(k / 4);
      const inRow = Math.min(4, n.count - row * 4);
      out.push([a[0] + ((k % 4) - (inRow - 1) / 2) * INST, y, a[2] + (row - (rows - 1) / 2) * INST]);
    }
  }
  return { instances: out, scale: SMALL, labelY: 1.75 };
}

const bucket = (n: BNode): AzMode => (isSubnet(n.lane) && (n.az === 'az1' || n.az === 'az2') ? n.az : 'regional');

export function computeLayout(g: Graph): Layout {
  const order = g.laneOrder ?? LANE_ORDER;
  const used = order.filter((l) => g.nodes.some((n) => n.lane === l) || g.extraZones.includes(l));
  const showAz = {
    az1: g.extraZones.includes('az1') || g.nodes.some((n) => isSubnet(n.lane) && (n.az === 'az1' || n.az === 'multi')),
    az2: g.extraZones.includes('az2') || g.nodes.some((n) => isSubnet(n.lane) && (n.az === 'az2' || n.az === 'multi')),
  };
  // AZ boxes need subnet lanes to live in.
  if ((showAz.az1 || showAz.az2) && !used.some(isSubnet)) {
    const at = used.findIndex((l) => order.indexOf(l) > order.indexOf('private'));
    if (at < 0) used.push('private');
    else used.splice(at, 0, 'private');
  }
  const relPos = new Map<string, [number, number]>();
  const spans: { lane: Lane; half: number; zMin: number; zMax: number }[] = [];

  for (const lane of used) {
    const items = g.nodes.filter((n) => n.lane === lane);
    const az1 = items.filter((n) => bucket(n) === 'az1');
    const az2 = items.filter((n) => bucket(n) === 'az2');
    const center = items.filter((n) => bucket(n) === 'regional');
    const hasAz = az1.length + az2.length > 0;
    let inner = 0;
    let zMin = Infinity;
    let zMax = -Infinity;
    const put = (n: BNode, x: number, z: number) => {
      const f = footprint(n);
      relPos.set(n.id, [x, z]);
      zMin = Math.min(zMin, z - f.d / 2);
      zMax = Math.max(zMax, z + f.d / 2);
    };
    az1.forEach((n, i) => {
      inner = Math.max(inner, footprint(n).w);
      put(n, 0, -(1.4 + SLOT / 2) - i * SLOT);
    });
    az2.forEach((n, i) => {
      inner = Math.max(inner, footprint(n).w);
      put(n, 0, 1.4 + SLOT / 2 + i * SLOT);
    });
    if (hasAz) {
      // Regional / Multi-AZ groups straddle the AZ boundary, side by side along x.
      const widths = center.map((n) => footprint(n).w);
      const total = widths.reduce((s, w) => s + w, 0) + Math.max(0, center.length - 1) * 1.2;
      let x = -total / 2;
      center.forEach((n, i) => {
        put(n, x + widths[i] / 2, 0);
        x += widths[i] + 1.2;
      });
      inner = Math.max(inner, total);
    } else {
      center.forEach((n, i) => {
        inner = Math.max(inner, footprint(n).w);
        put(n, 0, (i - (center.length - 1) / 2) * SLOT);
      });
    }
    if (!items.length) {
      zMin = -3;
      zMax = 3;
    }
    if (isSubnet(lane) && (showAz.az1 || showAz.az2)) {
      zMin = Math.min(zMin, showAz.az1 ? -5 : -2);
      zMax = Math.max(zMax, showAz.az2 ? 5 : 2);
    }
    spans.push({ lane, half: Math.max(2.4, inner / 2 + 1.3), zMin: zMin - 1, zMax: zMax + 1 });
  }

  // Lay lanes out left → right, then centre the whole topology on x = 0.
  let cursor = 0;
  const xs: number[] = [];
  spans.forEach((s, i) => {
    if (i > 0) cursor += LANE_GAP;
    xs.push(cursor + s.half);
    cursor += s.half * 2;
  });
  const shift = cursor / 2;
  const lanes: LaneSpan[] = spans.map((s, i) => ({ lane: s.lane, x: xs[i] - shift, half: s.half }));
  const laneX = new Map(lanes.map((l) => [l.lane, l.x]));

  const placements = new Map<string, Placement>();
  for (const n of g.nodes) {
    const rel = relPos.get(n.id);
    const lx = laneX.get(n.lane);
    if (!rel || lx === undefined) continue;
    const anchor: Vec3 = [lx + rel[0], LINK_Y, rel[1]];
    placements.set(n.id, { anchor, ...instancesOf(n, anchor) });
  }

  const zones: ZoneSpec[] = [];
  spans.forEach((s, i) => {
    if (s.lane === 'internet') return;
    const meta = LANE_META[s.lane];
    zones.push({
      key: `lane-${s.lane}`,
      position: [lanes[i].x, 1.5, (s.zMin + s.zMax) / 2],
      size: [s.half * 2, 3, s.zMax - s.zMin],
      color: meta.color,
      label: g.laneLabels[s.lane] ?? meta.label,
    });
  });

  const subnetSpans = spans.map((s, i) => ({ ...s, x: lanes[i].x })).filter((s) => isSubnet(s.lane));
  if (subnetSpans.length && (showAz.az1 || showAz.az2)) {
    const left = Math.min(...subnetSpans.map((s) => s.x - s.half)) - 0.9;
    const right = Math.max(...subnetSpans.map((s) => s.x + s.half)) + 0.9;
    const zMin = Math.min(...subnetSpans.map((s) => s.zMin)) - 0.9;
    const zMax = Math.max(...subnetSpans.map((s) => s.zMax)) + 0.9;
    const box = (key: 'az1' | 'az2', z0: number, z1: number, label: string): ZoneSpec => ({
      key,
      position: [(left + right) / 2, 2.2, (z0 + z1) / 2],
      size: [right - left, 4.4, z1 - z0],
      color: '#94a3b8',
      label,
      dashed: true,
      opacity: 0.012,
    });
    if (showAz.az1) zones.push(box('az1', zMin, -0.35, 'Availability Zone 1'));
    if (showAz.az2) zones.push(box('az2', 0.35, zMax, 'Availability Zone 2'));
  }

  return { placements, zones, lanes };
}

/** Which lane / AZ a ground-plane point falls into (for drag-and-drop). */
export function laneAt(layout: Layout, x: number, z: number, fallback: Lane): { lane: Lane; az: AzMode } {
  let best: LaneSpan | undefined;
  let bestD = Infinity;
  for (const l of layout.lanes) {
    const d = Math.abs(l.x - x);
    if (d < bestD) {
      bestD = d;
      best = l;
    }
  }
  const lane = best && bestD <= best.half + LANE_GAP ? best.lane : fallback;
  const az: AzMode = z < -1.6 ? 'az1' : z > 1.6 ? 'az2' : 'multi';
  return { lane, az };
}

/* ------------------------------------------------------------------ */
/*  Traffic paths for packet animation                                 */
/* ------------------------------------------------------------------ */

/** Request paths from every entry node to every leaf, plus any link not covered by those paths. */
export function flowPaths(g: Graph, maxPaths = 16): string[][] {
  const out: string[][] = [];
  const covered = new Set<string>();
  const next = new Map<string, string[]>();
  for (const l of g.links) next.set(l.from, [...(next.get(l.from) ?? []), l.to]);
  const hasIncoming = new Set(g.links.map((l) => l.to));
  const sources = g.nodes.filter((n) => !hasIncoming.has(n.id) && next.has(n.id)).map((n) => n.id);

  const walk = (path: string[]) => {
    if (out.length >= maxPaths) return;
    const tail = path[path.length - 1];
    const options = (next.get(tail) ?? []).filter((t) => !path.includes(t));
    if (!options.length || path.length >= 9) {
      if (path.length >= 2) {
        out.push(path);
        for (let i = 0; i < path.length - 1; i++) covered.add(`${path[i]}>${path[i + 1]}`);
      }
      return;
    }
    for (const t of options) walk([...path, t]);
  };
  for (const s of sources) walk([s]);
  for (const l of g.links) {
    if (out.length >= maxPaths + 8) break;
    if (!covered.has(`${l.from}>${l.to}`)) out.push([l.from, l.to]);
  }
  return out;
}
