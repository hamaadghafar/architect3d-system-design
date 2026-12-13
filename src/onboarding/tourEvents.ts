export const TOUR_KEY = 'architect3d.tour.v1';
export const TOUR_EVENT = 'architect3d:tour';

/** Re-open the welcome tour from anywhere (e.g. a "Take the tour" button). */
export function restartTour() {
  try {
    window.localStorage.removeItem(TOUR_KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(TOUR_EVENT));
}
