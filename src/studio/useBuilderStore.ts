import { create } from 'zustand';
import {
  EMPTY_GRAPH,
  RESOURCES,
  SUBNET_LANES,
  addLink,
  addNode,
  byId,
  removeLink,
  removeNode,
  uid,
  updateNode,
  type AzMode,
  type BNode,
  type Graph,
  type Lane,
  type ResourceTypeId,
  type ZoneKey,
} from './model';
import { applyStep, buildBlueprint, findBlueprint } from './blueprints';
import { findMission } from './chaos';

export type MissionResult = 'idle' | 'pass' | 'fail';

interface MissionState {
  id: string;
  result: MissionResult;
  startedAt: number;
}

const STORAGE_KEY = 'architect3d.builder.v1';
const HISTORY = 40;

export type Tool = 'select' | 'connect';

interface Tour {
  blueprintId: string;
  /** Number of steps applied so far. */
  applied: number;
}

interface BuilderState {
  graph: Graph;
  past: Graph[];
  selectedId: string | null;
  tool: Tool;
  connectFrom: string | null;
  highlightIds: string[];
  advisorOpen: boolean;
  libraryOpen: boolean;
  tour: Tour | null;
  /** Bumped when the camera should re-frame the topology. */
  fitNonce: number;
  /** Active Chaos Labs mission; the learner's own canvas is stashed meanwhile. */
  mission: MissionState | null;
  stash: Graph | null;
  startMission: (id: string) => void;
  resetMission: () => void;
  endMission: () => void;
  setMissionResult: (r: MissionResult) => void;

  /** Replace the graph, recording undo history. */
  commit: (g: Graph, opts?: { select?: string | null; fit?: boolean }) => void;
  undo: () => void;
  clear: () => void;
  addResource: (type: ResourceTypeId, at?: { lane: Lane; az: AzMode }) => void;
  addZone: (zone: ZoneKey) => void;
  patchNode: (id: string, patch: Partial<BNode>) => void;
  deleteNode: (id: string) => void;
  duplicateNode: (id: string) => void;
  connect: (from: string, to: string) => void;
  disconnect: (from: string, to: string) => void;
  select: (id: string | null) => void;
  /** Click on a node: selects it, or completes a connection in Connect mode. */
  pickNode: (id: string) => void;
  setTool: (tool: Tool) => void;
  setHighlight: (ids: string[]) => void;
  setAdvisorOpen: (open: boolean) => void;
  setLibraryOpen: (open: boolean) => void;
  loadBlueprint: (id: string) => void;
  startTour: (id: string) => void;
  tourNext: () => void;
  tourBack: () => void;
  endTour: () => void;
  requestFit: () => void;
}

function load(): Graph {
  if (typeof window === 'undefined') return EMPTY_GRAPH;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_GRAPH;
    const g = JSON.parse(raw) as Graph;
    if (!Array.isArray(g.nodes) || !Array.isArray(g.links)) return EMPTY_GRAPH;
    return { ...EMPTY_GRAPH, ...g, nodes: g.nodes.filter((n) => n && RESOURCES[n.type]) };
  } catch {
    return EMPTY_GRAPH;
  }
}

/** Sensible default AZ for a resource dropped into a lane. */
function azFor(type: ResourceTypeId, lane: Lane, requested?: AzMode): AzMode {
  const d = RESOURCES[type];
  if (!SUBNET_LANES.includes(lane) || !d.azAware) return 'regional';
  if (requested === 'multi' && !d.scalable && d.az !== 'multi') return d.az === 'regional' ? 'az1' : d.az;
  return requested ?? d.az;
}

export const useBuilderStore = create<BuilderState>()((set, get) => ({
  graph: load(),
  past: [],
  selectedId: null,
  tool: 'select',
  connectFrom: null,
  highlightIds: [],
  advisorOpen: false,
  libraryOpen: true,
  tour: null,
  fitNonce: 1,
  mission: null,
  stash: null,

  commit: (g, opts = {}) => {
    const { graph, past, selectedId, fitNonce, mission } = get();
    if (g === graph) return;
    const sel = opts.select !== undefined ? opts.select : selectedId && byId(g, selectedId) ? selectedId : null;
    const sizeChanged = g.nodes.length !== graph.nodes.length;
    set({
      graph: g,
      past: [...past.slice(-HISTORY + 1), graph],
      selectedId: sel,
      fitNonce: opts.fit || sizeChanged ? fitNonce + 1 : fitNonce,
      // Any edit after "Verify Fix" needs re-verifying.
      mission: mission && mission.result !== 'idle' ? { ...mission, result: 'idle' } : mission,
    });
  },
  startMission: (id) => {
    const m = findMission(id);
    if (!m) return;
    const { mission, stash, graph, fitNonce } = get();
    set({
      stash: mission ? stash : graph,
      graph: m.setup,
      past: [],
      mission: { id, result: 'idle', startedAt: Date.now() },
      selectedId: null,
      connectFrom: null,
      tool: 'select',
      tour: null,
      advisorOpen: false,
      highlightIds: [],
      fitNonce: fitNonce + 1,
    });
  },
  resetMission: () => {
    const { mission, fitNonce } = get();
    const m = mission && findMission(mission.id);
    if (!m) return;
    set({ graph: m.setup, past: [], mission: { ...mission, result: 'idle', startedAt: Date.now() }, selectedId: null, connectFrom: null, highlightIds: [], fitNonce: fitNonce + 1 });
  },
  endMission: () => {
    const { mission, stash, fitNonce } = get();
    if (!mission) return;
    set({ graph: stash ?? EMPTY_GRAPH, stash: null, mission: null, past: [], selectedId: null, connectFrom: null, highlightIds: [], advisorOpen: false, fitNonce: fitNonce + 1 });
  },
  setMissionResult: (result) => {
    const { mission } = get();
    if (mission) set({ mission: { ...mission, result } });
  },
  undo: () => {
    const { past, fitNonce } = get();
    if (!past.length) return;
    const prev = past[past.length - 1];
    set({ graph: prev, past: past.slice(0, -1), connectFrom: null, fitNonce: fitNonce + 1, selectedId: null, highlightIds: [] });
  },
  clear: () => {
    get().commit(EMPTY_GRAPH, { select: null, fit: true });
    set({ tour: null, highlightIds: [], connectFrom: null });
  },
  addResource: (type, at) => {
    const d = RESOURCES[type];
    const lane = at?.lane ?? d.lane;
    const id = uid(type);
    const same = get().graph.nodes.filter((n) => n.type === type).length;
    const g = addNode(get().graph, { id, type, lane, az: azFor(type, lane, at?.az), label: same ? `${d.short} ${same + 1}` : d.short });
    get().commit(g, { select: id });
  },
  addZone: (zone) => {
    const g = get().graph;
    if (g.extraZones.includes(zone)) return;
    get().commit({ ...g, extraZones: [...g.extraZones, zone] }, { fit: true });
  },
  patchNode: (id, patch) => get().commit(updateNode(get().graph, id, patch)),
  deleteNode: (id) => {
    get().commit(removeNode(get().graph, id), { select: null });
    set({ connectFrom: get().connectFrom === id ? null : get().connectFrom });
  },
  duplicateNode: (id) => {
    const src = byId(get().graph, id);
    if (!src) return;
    const copy = uid(src.type);
    get().commit(addNode(get().graph, { ...src, id: copy, label: `${src.label} copy` }), { select: copy });
  },
  connect: (from, to) => get().commit(addLink(get().graph, from, to)),
  disconnect: (from, to) => get().commit(removeLink(get().graph, from, to)),
  select: (id) => set({ selectedId: id }),
  pickNode: (id) => {
    const { tool, connectFrom } = get();
    if (tool !== 'connect') {
      set({ selectedId: id });
      return;
    }
    if (!connectFrom) {
      set({ connectFrom: id, selectedId: id });
      return;
    }
    if (connectFrom === id) {
      set({ connectFrom: null });
      return;
    }
    get().connect(connectFrom, id);
    // Chain: the destination becomes the next source (A → B → C …).
    set({ connectFrom: id, selectedId: id });
  },
  setTool: (tool) => set({ tool, connectFrom: null }),
  setHighlight: (highlightIds) => set({ highlightIds }),
  setAdvisorOpen: (advisorOpen) => set({ advisorOpen, highlightIds: advisorOpen ? get().highlightIds : [] }),
  setLibraryOpen: (libraryOpen) => set({ libraryOpen }),
  loadBlueprint: (id) => {
    const bp = findBlueprint(id);
    if (!bp) return;
    get().commit(buildBlueprint(bp), { select: null, fit: true });
    set({ tour: null, highlightIds: [] });
  },
  startTour: (id) => {
    const bp = findBlueprint(id);
    if (!bp) return;
    const first = applyStep({ ...EMPTY_GRAPH, laneLabels: bp.laneLabels, laneOrder: bp.laneOrder }, bp.steps[0]);
    get().commit(first, { select: null, fit: true });
    set({ tour: { blueprintId: id, applied: 1 }, advisorOpen: false, highlightIds: [] });
  },
  tourNext: () => {
    const { tour, graph } = get();
    const bp = tour && findBlueprint(tour.blueprintId);
    if (!tour || !bp || tour.applied >= bp.steps.length) return;
    const step = bp.steps[tour.applied];
    get().commit(applyStep(graph, step), { fit: true });
    set({ tour: { ...tour, applied: tour.applied + 1 }, highlightIds: step.nodes.map((n) => n.id) });
  },
  tourBack: () => {
    const { tour } = get();
    if (!tour || tour.applied <= 1) return;
    get().undo();
    set({ tour: { ...tour, applied: tour.applied - 1 } });
  },
  endTour: () => set({ tour: null, highlightIds: [] }),
  requestFit: () => set({ fitNonce: get().fitNonce + 1 }),
}));

// Persist the canvas between visits.
if (typeof window !== 'undefined') {
  useBuilderStore.subscribe((s, prev) => {
    // Mission topologies are never saved over the learner's own canvas.
    if (s.graph === prev.graph || s.mission) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s.graph));
    } catch {
      /* storage full or disabled — the builder still works in memory */
    }
  });
}
