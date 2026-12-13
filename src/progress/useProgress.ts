import { create } from 'zustand';

const KEY = 'architect3d.progress.v1';

/**
 * Lightweight learner progress, 100% client-side (localStorage).
 * Ids: topic ids (`dns`, `kafka` …), `mission:<id>` for Chaos Labs, `x:<id>` for milestones.
 */
interface ProgressState {
  done: Record<string, number>;
  isDone: (id: string) => boolean;
  toggle: (id: string) => void;
  mark: (id: string) => void;
  reset: () => void;
}

function load(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export const useProgress = create<ProgressState>()((set, get) => ({
  done: load(),
  isDone: (id) => Boolean(get().done[id]),
  toggle: (id) =>
    set((s) => {
      const next = { ...s.done };
      if (next[id]) delete next[id];
      else next[id] = Date.now();
      return { done: next };
    }),
  mark: (id) => {
    if (!get().done[id]) set((s) => ({ done: { ...s.done, [id]: Date.now() } }));
  },
  reset: () => set({ done: {} }),
}));

if (typeof window !== 'undefined') {
  useProgress.subscribe((s, prev) => {
    if (s.done === prev.done) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(s.done));
    } catch {
      /* storage unavailable — progress lives in memory for this visit */
    }
  });
}

/** Download progress as a JSON backup file. */
export function exportProgress() {
  const data = JSON.stringify({ app: 'architect3d', version: 1, exportedAt: new Date().toISOString(), done: useProgress.getState().done }, null, 2);
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `architect3d-progress-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Merge a backup into current progress. Returns the number of items imported, or null if the file is invalid. */
export function importProgress(json: string): number | null {
  try {
    const parsed = JSON.parse(json) as { app?: string; done?: unknown };
    const done = parsed && parsed.app === 'architect3d' ? parsed.done : null;
    if (!done || typeof done !== 'object') return null;
    const clean: Record<string, number> = {};
    for (const [k, v] of Object.entries(done as Record<string, unknown>)) if (typeof v === 'number' && Number.isFinite(v)) clean[k] = v;
    useProgress.setState((s) => ({ done: { ...s.done, ...clean } }));
    return Object.keys(clean).length;
  } catch {
    return null;
  }
}
