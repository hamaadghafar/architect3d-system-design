import { navigate } from '../router';

/** Go to a path, then scroll to its #hash once the page has rendered. */
export function goTo(to: string) {
  const [path, hash] = to.split('#');
  navigate(path || '/');
  if (hash) {
    window.history.replaceState(null, '', `${path}#${hash}`);
    let tries = 0;
    const tick = () => {
      const el = document.getElementById(hash);
      if (el) el.scrollIntoView({ block: 'start' });
      else if (tries++ < 20) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
