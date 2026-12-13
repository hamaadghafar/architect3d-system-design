import { create } from 'zustand';

export type ThemeMode = 'dark' | 'light';
const KEY = 'architect3d.theme.v1';

function initial(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    /* ignore */
  }
  return 'dark';
}

interface ThemeState {
  mode: ThemeMode;
  toggle: () => void;
}

/** Light / dark reading theme. 3D labs always stay dark. Saved in localStorage; defaults to dark (the brand look). */
export const useTheme = create<ThemeState>()((set) => ({
  mode: initial(),
  toggle: () =>
    set((s) => {
      const mode: ThemeMode = s.mode === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(KEY, mode);
      } catch {
        /* ignore */
      }
      return { mode };
    }),
}));

/** Keep <body> background in sync so overscroll areas match the theme. */
if (typeof window !== 'undefined') {
  const apply = (m: ThemeMode) => document.documentElement.classList.toggle('page-light', m === 'light');
  apply(useTheme.getState().mode);
  useTheme.subscribe((s) => apply(s.mode));
}
