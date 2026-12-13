import { useEffect, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

export interface HelpRow {
  keys: string;
  action: string;
}

/** Floating "?" button that opens a small controls cheat-sheet. Also opens with the "?" key. */
export function HelpButton({ title, rows, tips = [], className = '', placement = 'up-left' }: { title: string; rows: HelpRow[]; tips?: string[]; className?: string; placement?: 'up-left' | 'down-right' }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (e.key === '?') setOpen((o) => !o);
      if (e.key === 'Escape' && open) {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open]);

  return (
    <div className={`pointer-events-auto relative ${className}`}>
      <button
        onClick={() => setOpen(!open)}
        aria-label="Help: controls"
        aria-expanded={open}
        title="Help (?)"
        className="grid h-10 w-10 place-items-center rounded-full btn btn-accent"
      >
        <HelpCircle size={20} />
      </button>
      {open && (
        <div role="dialog" aria-label={title} className={`animate-pop absolute ${placement === 'up-left' ? 'bottom-12 right-0' : 'left-0 top-12'} panel w-[320px] max-w-[calc(100vw-2rem)] border-slate-700/70 p-4 text-left`}>
          <div className="flex items-center justify-between">
            <div className="eyebrow text-violet-300">{title}</div>
            <button onClick={() => setOpen(false)} aria-label="Close help" className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-200">
              <X size={14} />
            </button>
          </div>
          <table className="mt-3 w-full text-sm">
            <tbody>
              {rows.map((r) => (
                <tr key={r.keys} className="border-t border-slate-800/80">
                  <td className="py-1.5 pr-3 align-top">
                    <kbd className="whitespace-nowrap rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-slate-200">{r.keys}</kbd>
                  </td>
                  <td className="py-1.5 text-slate-300">{r.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {tips.length > 0 && (
            <ul className="mt-3 space-y-1 text-xs leading-[1.55] text-slate-400">
              {tips.map((t) => (
                <li key={t}>• {t}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
