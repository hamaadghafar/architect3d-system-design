import { useEffect, useRef } from 'react';
import { useSystemStore } from '../store/useSystemStore';

type Handlers = Partial<Record<'Escape' | 'Delete' | 'c' | 'v' | 'z', () => void>>;

/**
 * Full-screen 3D page keyboard handling: locks page scroll, arrow keys orbit, +/- zoom,
 * plus page-specific shortcuts. Ignored while typing in inputs.
 */
export function useStudioKeys(handlers: Handlers) {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      const h = ref.current;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (h.z) {
          e.preventDefault();
          h.z();
        }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape' && h.Escape) return h.Escape();
      if ((e.key === 'Delete' || e.key === 'Backspace') && h.Delete) {
        e.preventDefault();
        return h.Delete();
      }
      if (e.key === 'c' && h.c) return h.c();
      if (e.key === 'v' && h.v) return h.v();
      const map: Record<string, [number, number, number]> = {
        ArrowLeft: [-0.4, 0, 1],
        ArrowRight: [0.4, 0, 1],
        ArrowUp: [0, -0.25, 1],
        ArrowDown: [0, 0.25, 1],
        '+': [0, 0, 0.82],
        '=': [0, 0, 0.82],
        '-': [0, 0, 1.22],
      };
      const m = map[e.key];
      if (!m) return;
      e.preventDefault();
      useSystemStore.getState().nudgeCamera(...m);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, []);
}
