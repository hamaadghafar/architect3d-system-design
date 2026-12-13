import { create } from 'zustand';

/** Every test and lab uses the same pass mark. */
export const PASS_PERCENT = 70;
export const isPass = (score: number) => score >= PASS_PERCENT;

export type ResultKind = 'quiz' | 'mock' | 'build' | 'chaos';

export const KIND_META: Record<ResultKind, { label: string; color: string }> = {
  quiz: { label: 'Quiz', color: '#22c55e' },
  mock: { label: 'Mock interview', color: '#eab308' },
  build: { label: 'Build lab', color: '#3b82f6' },
  chaos: { label: 'Chaos Lab', color: '#f43f5e' },
};

export interface ResultItem {
  /** Line shown in the report, e.g. "Objectives met" or "Design score". */
  label: string;
  value: string;
  ok?: boolean;
}

export interface Attempt {
  id: string;
  kind: ResultKind;
  /** What was attempted, e.g. "Quiz · All modules" or "Build: CDN Edge Caching". */
  title: string;
  /** 0–100 */
  score: number;
  passed: boolean;
  at: number;
  /** Seconds spent, when known. */
  seconds?: number;
  items?: ResultItem[];
  /** Link back to where it can be retried. */
  retry?: string;
}

const KEY = 'architect3d.results.v1';
const MAX = 300;

function load(): Attempt[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as Attempt[]) : [];
  } catch {
    return [];
  }
}

function save(list: Attempt[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage full or blocked: results stay for this session only */
  }
}

interface ResultsState {
  attempts: Attempt[];
  record: (a: Omit<Attempt, 'id' | 'at' | 'passed'>) => Attempt;
  remove: (id: string) => void;
  clear: () => void;
}

export const useResults = create<ResultsState>()((set, get) => ({
  attempts: load(),
  record: (a) => {
    const score = Math.max(0, Math.min(100, Math.round(a.score)));
    const item: Attempt = { ...a, score, passed: isPass(score), id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, at: Date.now() };
    const attempts = [item, ...get().attempts].slice(0, MAX);
    save(attempts);
    set({ attempts });
    return item;
  },
  remove: (id) => {
    const attempts = get().attempts.filter((x) => x.id !== id);
    save(attempts);
    set({ attempts });
  },
  clear: () => {
    save([]);
    set({ attempts: [] });
  },
}));

/** Best attempt for a title (e.g. to show "Passed · 86%" on a lab). */
export function bestFor(attempts: Attempt[], title: string): Attempt | undefined {
  return attempts.filter((a) => a.title === title).sort((a, b) => b.score - a.score)[0];
}

export function toCsv(attempts: Attempt[]): string {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [['Date', 'Type', 'Activity', 'Score %', 'Result', 'Time (min)', 'Details']];
  for (const a of attempts) {
    rows.push([
      new Date(a.at).toLocaleString(),
      KIND_META[a.kind].label,
      a.title,
      String(a.score),
      a.passed ? 'PASS' : 'FAIL',
      a.seconds ? (a.seconds / 60).toFixed(1) : '',
      (a.items ?? []).map((i) => `${i.label}: ${i.value}`).join('; '),
    ]);
  }
  return rows.map((r) => r.map(esc).join(',')).join('\n');
}
