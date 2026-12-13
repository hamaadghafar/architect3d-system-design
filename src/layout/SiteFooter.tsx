import { Box } from 'lucide-react';
import { Link } from '../components/Link';

const COLS: { title: string; links: [string, string][] }[] = [
  { title: 'Learn', links: [['/#roadmap', 'Roadmap'], ['/dashboard', 'All modules'], ['/evolution', 'Scale evolution'], ['/comparisons', 'When to use what'], ['/comparisons#glossary', 'Glossary']] },
  { title: 'Build', links: [['/studio', 'Architecture Studio'], ['/studio/builder', '3D Builder'], ['/calculator', 'Capacity & cost calculator']] },
  { title: 'Practice', links: [['/practice', 'Quiz & flashcards'], ['/practice/mock-interview', 'Mock interview'], ['/reports', 'My reports'], ['/studio/chaos', 'Chaos Labs']] },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-800/80">
      <div className="mx-auto grid max-w-page grid-cols-2 gap-8 px-4 sm:px-6 py-12 md:grid-cols-4">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2 text-md font-bold text-slate-100">
            <Box size={16} className="text-cyan-300" /> Architect3D
          </div>
          <p className="mt-2 text-sm leading-[1.6] text-slate-400">System design & cloud infrastructure, explained and explored in 3D. Free, no account needed.</p>
          <p className="mt-3 text-xs text-slate-500">
            Tip: press <kbd className="rounded bg-slate-800 px-1.5 font-mono text-slate-300">Ctrl K</kbd> to search.
          </p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <h2 className="eyebrow text-slate-400">{c.title}</h2>
            <ul className="mt-3 space-y-2">
              {c.links.map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="text-md text-slate-300 hover:text-cyan-300">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-800/60 py-4 text-center text-xs text-slate-500">
        Architect3D · free and open for every learner · your progress stays in your browser
      </div>
    </footer>
  );
}
