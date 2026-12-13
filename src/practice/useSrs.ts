import { create } from 'zustand';

/** Simple Leitner spaced repetition: box 1..5, interval doubles each box. */
const KEY = 'architect3d.srs.v1';
const DAY = 86_400_000;
const INTERVALS = [0, 1, 2, 4, 8, 16].map((d) => d * DAY);

export interface CardState {
  box: number;
  due: number;
}
export type Grade = 'again' | 'good' | 'easy';

function load(): Record<string, CardState> {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as Record<string, CardState>;
  } catch {
    return {};
  }
}

export const useSrs = create<{ cards: Record<string, CardState>; grade: (id: string, g: Grade) => void; reset: () => void }>()((set) => ({
  cards: typeof window === 'undefined' ? {} : load(),
  grade: (id, g) =>
    set((s) => {
      const cur = s.cards[id]?.box ?? 0;
      const box = g === 'again' ? 1 : Math.min(5, cur + (g === 'easy' ? 2 : 1));
      const due = g === 'again' ? Date.now() + 60_000 : Date.now() + INTERVALS[box];
      return { cards: { ...s.cards, [id]: { box, due } } };
    }),
  reset: () => set({ cards: {} }),
}));

if (typeof window !== 'undefined') {
  useSrs.subscribe((s) => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(s.cards));
    } catch {
      /* ignore */
    }
  });
}

export const QUIZ_KEY = 'architect3d.quiz.v1';
export function saveBest(moduleId: string, pct: number) {
  try {
    const all = JSON.parse(window.localStorage.getItem(QUIZ_KEY) ?? '{}') as Record<string, number>;
    if ((all[moduleId] ?? -1) < pct) {
      all[moduleId] = pct;
      window.localStorage.setItem(QUIZ_KEY, JSON.stringify(all));
    }
    return all;
  } catch {
    return {};
  }
}
export function loadBest(): Record<string, number> {
  try {
    return JSON.parse(window.localStorage.getItem(QUIZ_KEY) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}
