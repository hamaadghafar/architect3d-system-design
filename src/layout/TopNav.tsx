import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  BookOpen,
  Box,
  Calculator,
  ChevronDown,
  FileBarChart2,
  FlaskConical,
  GraduationCap,
  Hammer,
  LayoutDashboard,
  LayoutTemplate,
  ListChecks,
  Menu,
  Moon,
  Scale,
  Search,
  Shapes,
  Sun,
  Timer,
  TrendingUp,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useSearch } from '../search/useSearch';
import { useTheme } from '../theme/useTheme';
import { labPath, type Route } from '../router';
import { Link } from '../components/Link';
import { buttonClass } from '../components/ui/styles';
import { topicRef } from '../content/navigation';

/** Primary CTA to open a topic's full-screen 3D lab (header + topic pages). */
export function LaunchButton({ moduleId, topicId, size = 'md' }: { moduleId: string; topicId: string; size?: 'md' | 'lg' }) {
  const lg = size === 'lg';
  return (
    <Link to={labPath(moduleId, topicId)} className={buttonClass('primary', lg ? 'lg' : 'sm', 'group')}>
      <Box size={lg ? 19 : 15} className="transition-transform group-hover:rotate-12" aria-hidden />
      {lg ? 'Open the interactive 3D model' : (
        <>
          <span className="hidden lg:inline">Open 3D lab</span>
          <span className="lg:hidden">3D lab</span>
        </>
      )}
    </Link>
  );
}

type Item = { label: string; desc: string; Icon: LucideIcon } & ({ to: string } | { action: 'drawer' });
type Group = { id: 'learn' | 'build' | 'practice' | 'tools'; label: string; tour?: string; routes: Route['name'][]; items: Item[] };

/** Information architecture: four groups that match the learner's journey. */
const GROUPS: Group[] = [
  {
    id: 'learn',
    label: 'Learn',
    routes: ['home', 'dashboard', 'topic', 'evolution'],
    items: [
      { to: '/#roadmap', label: 'Roadmap', desc: 'Four stages, from zero to hero', Icon: ListChecks },
      { to: '/dashboard', label: 'All modules', desc: 'Every module and topic in one view', Icon: LayoutDashboard },
      { action: 'drawer', label: 'Browse topics', desc: 'Jump straight to any topic', Icon: BookOpen },
      { to: '/evolution', label: 'How systems scale', desc: '100 → 100M users, step by step in 3D', Icon: TrendingUp },
    ],
  },
  {
    id: 'build',
    label: 'Build',
    tour: 'studio',
    routes: ['studio', 'builder', 'blueprint', 'chaos', 'mission'],
    items: [
      { to: '/studio', label: 'Architecture Studio', desc: 'Guide to the 6 Well-Architected pillars', Icon: Shapes },
      { to: '/studio#blueprints', label: 'Reference blueprints', desc: 'Follow a request hop by hop', Icon: LayoutTemplate },
      { to: '/studio/builder', label: '3D Builder', desc: 'Design your own system, get advice', Icon: Hammer },
      { to: '/studio/chaos', label: 'Chaos Labs', desc: 'Fix broken architectures under pressure', Icon: FlaskConical },
    ],
  },
  {
    id: 'practice',
    label: 'Practice',
    tour: 'practice',
    routes: ['practice', 'mock', 'reports'],
    items: [
      { to: '/practice', label: 'Quiz & flashcards', desc: 'Check what you remember, by module', Icon: GraduationCap },
      { to: '/practice/mock-interview', label: 'Mock interview', desc: 'A timed, scored design interview', Icon: Timer },
      { to: '/reports', label: 'My reports', desc: 'Scores, pass/fail and history', Icon: FileBarChart2 },
    ],
  },
  {
    id: 'tools',
    label: 'Tools',
    routes: ['calculator', 'comparisons'],
    items: [
      { to: '/calculator', label: 'Capacity calculator', desc: 'Users → QPS, storage, bandwidth, cost', Icon: Calculator },
      { to: '/comparisons', label: 'When to use what', desc: 'Side-by-side trade-offs + “help me choose”', Icon: Scale },
      { to: '/comparisons#glossary', label: 'Glossary', desc: 'Plain-English definitions of key terms', Icon: BookOpen },
    ],
  },
];

function MenuItem({ item, onPick, onDrawer }: { item: Item; onPick: () => void; onDrawer: () => void }) {
  const { Icon } = item;
  const body = (
    <>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-800/80 text-cyan-300 ring-1 ring-slate-700/80 group-hover:text-cyan-200">
        <Icon size={17} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-md font-medium text-slate-100">{item.label}</span>
        <span className="block text-sm text-slate-400">{item.desc}</span>
      </span>
    </>
  );
  const cls = 'group flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-slate-800/70';
  if ('action' in item)
    return (
      <button
        className={cls}
        onClick={() => {
          onPick();
          onDrawer();
        }}
      >
        {body}
      </button>
    );
  return (
    <Link to={item.to} className={cls} onClick={onPick}>
      {body}
    </Link>
  );
}

/** Desktop drop-down (disclosure pattern): click or Enter/Space to open, Esc or outside click to close. */
function NavMenu({ group, active, open, setOpen, onDrawer }: { group: Group; active: boolean; open: boolean; setOpen: (v: boolean) => void; onDrawer: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);

  return (
    <div ref={ref} className="relative">
      <button
        ref={btnRef}
        data-tour={group.tour}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className={`relative flex h-9 items-center gap-1 rounded-lg px-3 text-md font-medium transition-colors ${
          active || open ? 'text-slate-50' : 'text-slate-300 hover:text-slate-50'
        } ${open ? 'bg-slate-800/80' : 'hover:bg-slate-800/50'}`}
      >
        {group.label}
        <ChevronDown size={14} aria-hidden className={`text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
        {active && <span aria-hidden className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-primary" />}
        {active && <span className="sr-only">(current section)</span>}
      </button>
      {open && (
        <div id={id} className="animate-menu absolute left-0 top-full z-50 mt-2 w-[340px] rounded-2xl border border-slate-700/80 bg-slate-950 p-2 shadow-pop">
          {group.items.map((it) => (
            <MenuItem key={it.label} item={it} onPick={() => setOpen(false)} onDrawer={onDrawer} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Phone / small-tablet navigation: one full-height sheet with every destination, grouped. */
function MobileMenu({ route, onClose, onDrawer }: { route: Route; onClose: () => void; onDrawer: () => void }) {
  const openSearch = useSearch((s) => s.setOpen);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Site menu">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="animate-menu absolute inset-x-0 top-0 max-h-full overflow-y-auto border-b border-slate-800 bg-canvas px-4 pb-8 pt-3 shadow-pop">
        <div className="flex h-10 items-center justify-between">
          <span className="text-md font-semibold text-slate-100">Menu</span>
          <button onClick={onClose} aria-label="Close menu" className="grid h-10 w-10 place-items-center rounded-lg text-slate-300 hover:bg-slate-800">
            <X size={20} />
          </button>
        </div>
        <button
          onClick={() => {
            onClose();
            openSearch(true);
          }}
          className="mt-3 flex h-11 w-full items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/60 px-3 text-md text-slate-400"
        >
          <Search size={16} aria-hidden /> Search topics, questions, terms…
        </button>
        {GROUPS.map((g) => (
          <section key={g.id} className="mt-6">
            <h2 className={`eyebrow px-2.5 ${g.routes.includes(route.name) ? 'text-cyan-300' : 'text-slate-500'}`}>{g.label}</h2>
            <div className="mt-1.5">
              {g.items.map((it) => (
                <MenuItem key={it.label} item={it} onPick={onClose} onDrawer={onDrawer} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export function TopNav({ route, onOpenDrawer }: { route: Route; onOpenDrawer: () => void }) {
  const ref = route.name === 'topic' ? topicRef(route.topicId) : undefined;
  const openSearch = useSearch((s) => s.setOpen);
  const mode = useTheme((s) => s.mode);
  const toggleTheme = useTheme((s) => s.toggle);
  const [openMenu, setOpenMenu] = useState<Group['id'] | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const iconBtn = 'grid h-9 w-9 place-items-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-slate-50';

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-slate-800/80 bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-page items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="mr-2 flex shrink-0 items-center gap-2.5 rounded-lg" aria-label="Architect3D, home">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-cyan-500/15 ring-1 ring-cyan-400/40">
            <Box size={16} className="text-cyan-300" aria-hidden />
          </span>
          <span className="text-md font-semibold tracking-tight text-slate-50">Architect3D</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-0.5 md:flex">
          {GROUPS.map((g) => (
            <NavMenu
              key={g.id}
              group={g}
              active={g.routes.includes(route.name)}
              open={openMenu === g.id}
              setOpen={(v) => setOpenMenu(v ? g.id : null)}
              onDrawer={onOpenDrawer}
            />
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <button
            onClick={() => openSearch(true)}
            data-tour="search"
            aria-label="Search (Ctrl+K)"
            className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm text-slate-400 transition-colors hover:bg-slate-800/70 hover:text-slate-100 lg:w-52 lg:border lg:border-slate-700/80 lg:bg-slate-900/50"
          >
            <Search size={16} aria-hidden />
            <span className="hidden lg:inline">Search…</span>
            <kbd className="ml-auto hidden rounded border border-slate-700 px-1.5 font-mono text-2xs text-slate-400 lg:inline">Ctrl K</kbd>
          </button>
          <button
            onClick={toggleTheme}
            data-tour="theme"
            aria-label={mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={mode === 'dark' ? 'Light theme' : 'Dark theme'}
            className={iconBtn}
          >
            {mode === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          {ref && (
            <span className="ml-1 hidden sm:inline-flex">
              <LaunchButton moduleId={ref.module.id} topicId={ref.topic.id} />
            </span>
          )}
          <button onClick={() => setMobileOpen(true)} aria-label="Open menu" aria-expanded={mobileOpen} className={`${iconBtn} md:hidden`}>
            <Menu size={20} />
          </button>
        </div>
      </div>
      {mobileOpen && <MobileMenu route={route} onClose={closeMobile} onDrawer={onOpenDrawer} />}
    </header>
  );
}
