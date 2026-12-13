import { useEffect, useMemo, useRef, useState } from 'react';
import { BookA, BookOpen, CornerDownLeft, FileText, FlaskConical, LayoutGrid, MessageSquareText, Scale, Search, X } from 'lucide-react';
import { goTo } from './goTo';
import { search, type SearchKind } from './searchIndex';
import { useSearch } from './useSearch';

const KIND_STYLE: Record<SearchKind, { Icon: typeof Search; cls: string }> = {
  Page: { Icon: LayoutGrid, cls: 'text-sky-300 bg-sky-500/10' },
  Topic: { Icon: BookOpen, cls: 'text-cyan-300 bg-cyan-500/10' },
  Interview: { Icon: MessageSquareText, cls: 'text-emerald-300 bg-emerald-500/10' },
  Glossary: { Icon: BookA, cls: 'text-slate-300 bg-slate-500/10' },
  Compare: { Icon: Scale, cls: 'text-sky-300 bg-sky-500/10' },
  Blueprint: { Icon: FileText, cls: 'text-violet-300 bg-violet-500/10' },
  'Chaos Lab': { Icon: FlaskConical, cls: 'text-emerald-300 bg-emerald-500/10' },
};

/** Global Ctrl+K / Cmd+K search across pages, topics, interview questions, glossary and labs. */
export function SearchModal() {
  const open = useSearch((s) => s.open);
  const setOpen = useSearch((s) => s.setOpen);

  // Global shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useSearch.getState().open);
      } else if (e.key === '/' && !useSearch.getState().open) {
        const t = e.target as HTMLElement | null;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  return open ? <SearchDialog setOpen={setOpen} /> : null;
}

function SearchDialog({ setOpen }: { setOpen: (open: boolean) => void }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const results = useMemo(() => search(q), [q]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const choose = (i: number) => {
    const r = results[i];
    if (!r) return;
    setOpen(false);
    goTo(r.to);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/55 p-4 pt-[10vh] backdrop-blur-sm" onMouseDown={() => setOpen(false)}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search Architect3D"
        className="animate-pop w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-800 px-4">
          <Search size={18} className="shrink-0 text-cyan-300" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                choose(active);
              } else if (e.key === 'Escape') setOpen(false);
            }}
            placeholder="Search topics, interview questions, terms, labs…"
            aria-label="Search"
            aria-controls="search-results"
            aria-activedescendant={results[active] ? `sr-${active}` : undefined}
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:outline-none"
          />
          <button onClick={() => setOpen(false)} aria-label="Close search" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100">
            <X size={16} />
          </button>
        </div>
        <ul ref={listRef} id="search-results" role="listbox" className="max-h-[60vh] overflow-y-auto p-2">
          {!q && <li className="px-3 pb-1 pt-2 eyebrow text-slate-500">Jump to</li>}
          {results.map((r, i) => {
            const { Icon, cls } = KIND_STYLE[r.kind];
            return (
              <li
                key={`${r.kind}-${r.to}-${r.title}`}
                id={`sr-${i}`}
                data-idx={i}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => choose(i)}
                className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${i === active ? 'bg-slate-800' : ''}`}
              >
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${cls}`}>
                  <Icon size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-md font-medium text-slate-100">{r.title}</span>
                  <span className="block truncate text-xs text-slate-400">{r.subtitle}</span>
                </span>
                <span className="hidden shrink-0 rounded-md bg-slate-800/80 px-2 py-0.5 text-2xs text-slate-400 sm:inline">{r.kind}</span>
                {i === active && <CornerDownLeft size={14} className="shrink-0 text-slate-500" />}
              </li>
            );
          })}
          {q && !results.length && <li className="px-3 py-10 text-center text-md text-slate-400">No results for “{q}”. Try a shorter word like “cache” or “kafka”.</li>}
        </ul>
        <div className="flex items-center gap-4 border-t border-slate-800 px-4 py-2 text-xs text-slate-500">
          <span>
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono">↑</kbd> <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono">↓</kbd> move
          </span>
          <span>
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono">Enter</kbd> open
          </span>
          <span>
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono">Esc</kbd> close
          </span>
          <span className="ml-auto">
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono">Ctrl K</kbd> anywhere
          </span>
        </div>
      </div>
    </div>
  );
}
