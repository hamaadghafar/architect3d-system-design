import { EMPTY_GRAPH, RESOURCES, type Graph } from './model';

/** Validate an unknown value as a builder graph (drops unknown resource types). */
export function toGraph(v: unknown): Graph | null {
  const g = (v && typeof v === 'object' && 'graph' in (v as object) ? (v as { graph: unknown }).graph : v) as Graph | null;
  if (!g || !Array.isArray(g.nodes) || !Array.isArray(g.links)) return null;
  const nodes = g.nodes.filter((n) => n && typeof n.id === 'string' && RESOURCES[n.type]);
  const ids = new Set(nodes.map((n) => n.id));
  return { ...EMPTY_GRAPH, ...g, nodes, links: g.links.filter((l) => l && ids.has(l.from) && ids.has(l.to)) };
}

const b64url = (bytes: Uint8Array) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64url = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** Encode a graph into a compact, URL-safe string (deflate when the browser supports it). */
export async function encodeGraph(g: Graph): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify({ nodes: g.nodes, links: g.links, laneLabels: g.laneLabels, extraZones: g.extraZones }));
  if (typeof CompressionStream !== 'undefined') {
    try {
      return `z${b64url(await pipe(raw, new CompressionStream('deflate-raw')))}`;
    } catch {
      /* fall through */
    }
  }
  return `j${b64url(raw)}`;
}

export async function decodeGraph(s: string): Promise<Graph | null> {
  try {
    const bytes = fromB64url(s.slice(1));
    const raw = s[0] === 'z' ? await pipe(bytes, new DecompressionStream('deflate-raw')) : bytes;
    return toGraph(JSON.parse(new TextDecoder().decode(raw)));
  } catch {
    return null;
  }
}

export async function shareUrl(g: Graph): Promise<string> {
  return `${window.location.origin}/studio/builder?design=${await encodeGraph(g)}`;
}

/* ---------------- named saves (localStorage) ---------------- */

const KEY = 'architect3d.designs.v1';
export interface SavedDesign {
  name: string;
  savedAt: number;
  graph: Graph;
}

export function listDesigns(): SavedDesign[] {
  try {
    const all = JSON.parse(window.localStorage.getItem(KEY) ?? '[]') as SavedDesign[];
    return Array.isArray(all) ? all.sort((a, b) => b.savedAt - a.savedAt) : [];
  } catch {
    return [];
  }
}

export function saveDesign(name: string, graph: Graph): SavedDesign[] {
  const all = listDesigns().filter((d) => d.name !== name);
  all.unshift({ name, savedAt: Date.now(), graph });
  window.localStorage.setItem(KEY, JSON.stringify(all.slice(0, 50)));
  return listDesigns();
}

export function deleteDesign(name: string): SavedDesign[] {
  window.localStorage.setItem(KEY, JSON.stringify(listDesigns().filter((d) => d.name !== name)));
  return listDesigns();
}

export function download(filename: string, href: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.click();
}

export function exportJson(g: Graph, name = 'architecture') {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'architect3d', kind: 'design', name, graph: g }, null, 2)], { type: 'application/json' }));
  download(`${name.replace(/[^\w-]+/g, '-').toLowerCase() || 'architecture'}.json`, url);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Screenshot the first WebGL canvas on the page (needs preserveDrawingBuffer). */
export function exportPng(name = 'architecture') {
  const canvas = document.querySelector('canvas');
  if (!canvas) return false;
  download(`${name.replace(/[^\w-]+/g, '-').toLowerCase() || 'architecture'}.png`, canvas.toDataURL('image/png'));
  return true;
}
