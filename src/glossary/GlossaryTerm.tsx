import { useId, type ReactNode } from 'react';
import { GLOSSARY } from './terms';

/**
 * Inline glossary term: dotted underline, plain-English tooltip on hover or keyboard focus.
 * Usage: <GlossaryTerm term="SPOF" /> or <GlossaryTerm term="hypervisor">hypervisors</GlossaryTerm>
 */
export function GlossaryTerm({ term, children }: { term: string; children?: ReactNode }) {
  const id = useId();
  const entry = GLOSSARY[term.toLowerCase()];
  if (!entry) return <>{children ?? term}</>;
  return (
    <span className="group/gloss relative inline-block">
      <span
        tabIndex={0}
        aria-describedby={id}
        className="cursor-help rounded-sm border-b border-dotted border-cyan-400/70 text-inherit outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
      >
        {children ?? entry.term}
      </span>
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-50 mb-2 w-[min(300px,80vw)] -translate-x-1/2 rounded-xl border border-cyan-500/30 bg-slate-950/95 p-3 text-left text-sm font-normal normal-case leading-[1.6] tracking-normal text-slate-300 opacity-0 shadow-2xl backdrop-blur-md transition-opacity duration-150 group-focus-within/gloss:visible group-focus-within/gloss:opacity-100 group-hover/gloss:visible group-hover/gloss:opacity-100"
      >
        <span className="mb-1 block eyebrow text-cyan-300">{entry.term}</span>
        {entry.text}
      </span>
    </span>
  );
}
