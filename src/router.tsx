import { useSyncExternalStore } from 'react';

/**
 * Minimal history-API router (no extra dependency).
 *   /                                  → home (curriculum grid)
 *   /topics/:moduleId/:topicId         → reading view
 *   /topics/:moduleId/:topicId/lab     → full-screen 3D lab
 *   /studio                            → Architecture Studio (guide + blueprint gallery)
 *   /studio/blueprints/:blueprintId    → full-screen reference blueprint
 *   /studio/builder                    → interactive 3D architecture builder
 *   /studio/chaos[/:missionId]         → Chaos Labs missions (list / play)
 *   /evolution                         → 100 → 100M users scale evolution (full-screen 3D)
 *   /calculator                        → back-of-the-envelope capacity estimator
 *   /comparisons                       → "when to use what" trade-offs + glossary
 *   /dashboard                         → all modules dashboard
 *   /reports                           → scores, pass/fail and history of tests and labs
 *   /studio/build/:topicId             → "Build it yourself" challenge for a 3D lab
 *   /practice                          → quiz & flashcards
 *   /practice/mock-interview           → timed mock system design interview
 */
export type Route =
  | { name: 'home' }
  | { name: 'topic'; moduleId: string; topicId: string }
  | { name: 'lab'; moduleId: string; topicId: string }
  | { name: 'studio' }
  | { name: 'blueprint'; blueprintId: string }
  | { name: 'builder' }
  | { name: 'chaos' }
  | { name: 'mission'; missionId: string }
  | { name: 'evolution' }
  | { name: 'calculator' }
  | { name: 'comparisons' }
  | { name: 'practice' }
  | { name: 'mock' }
  | { name: 'dashboard' }
  | { name: 'reports' };

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Reading position per path, so "Back to Reading" returns to the same spot. */
const scrollMemory = new Map<string, number>();

function restoreScroll(path: string) {
  const y = scrollMemory.get(path) ?? 0;
  // wait for the page to render before scrolling
  requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })));
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    notify();
    restoreScroll(window.location.pathname);
  });
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  const from = window.location.pathname;
  const [toPath, hash] = to.split('#');
  if (to === from + window.location.hash) return;
  scrollMemory.set(from, window.scrollY);
  window.history[opts.replace ? 'replaceState' : 'pushState'](null, '', to);
  notify();
  // In-page anchors (e.g. /#roadmap, /studio#blueprints): scroll to the section once it has rendered.
  if (hash) {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else if (toPath !== from) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }),
    );
    return;
  }
  // Returning from a topic's 3D lab restores the reading position; anything else starts at the top.
  if (from.startsWith(`${to}/`)) restoreScroll(to);
  else {
    scrollMemory.delete(to);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }
}

export function usePathname() {
  return useSyncExternalStore(subscribe, () => window.location.pathname);
}

export function matchRoute(pathname: string): Route {
  const parts = pathname.split('/').filter(Boolean);
  if (parts[0] === 'topics' && parts.length >= 3) {
    if (parts[3] === 'lab') return { name: 'lab', moduleId: parts[1], topicId: parts[2] };
    return { name: 'topic', moduleId: parts[1], topicId: parts[2] };
  }
  if (parts[0] === 'studio') {
    if (parts[1] === 'builder') return { name: 'builder' };
    if (parts[1] === 'build' && parts[2]) return { name: 'mission', missionId: `build:${parts[2]}` };
    if (parts[1] === 'chaos') return parts[2] ? { name: 'mission', missionId: parts[2] } : { name: 'chaos' };
    if (parts[1] === 'blueprints' && parts[2]) return { name: 'blueprint', blueprintId: parts[2] };
    return { name: 'studio' };
  }
  if (parts[0] === 'evolution') return { name: 'evolution' };
  if (parts[0] === 'calculator') return { name: 'calculator' };
  if (parts[0] === 'comparisons') return { name: 'comparisons' };
  if (parts[0] === 'dashboard') return { name: 'dashboard' };
  if (parts[0] === 'reports') return { name: 'reports' };
  if (parts[0] === 'practice') return parts[1] === 'mock-interview' ? { name: 'mock' } : { name: 'practice' };
  return { name: 'home' };
}

export const topicPath = (moduleId: string, topicId: string) => `/topics/${moduleId}/${topicId}`;
export const labPath = (moduleId: string, topicId: string) => `/topics/${moduleId}/${topicId}/lab`;
