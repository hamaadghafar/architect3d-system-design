import { Box, CheckCircle2, Hammer } from 'lucide-react';
import { Link } from '../components/Link';
import { labPath } from '../router';
import { findMission } from '../studio/chaos';
import { hasBuildChallenge } from '../studio/labBuilds';
import { bestFor, useResults } from '../results/useResults';

const buildPath = (topicId: string) => `/studio/build/${topicId}`;

/** Best "Build it yourself" result for a topic, as a small badge. */
function BuildBadge({ topicId }: { topicId: string }) {
  const attempts = useResults((s) => s.attempts);
  const title = findMission(`build:${topicId}`)?.title;
  const best = title ? bestFor(attempts, title) : undefined;
  if (!best) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-1.5 py-px text-2xs font-bold ring-1 ${best.passed ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/40' : 'bg-amber-500/15 text-amber-300 ring-amber-500/40'}`}
      title={`Best build score: ${best.score}%`}
    >
      {best.passed && <CheckCircle2 size={10} />}
      {best.score}%
    </span>
  );
}

/**
 * The two ways to do every 3D lab: explore the ready-made system, or build it yourself
 * in the 3D Builder (scored, 70% to pass).
 */
export function LabModeSwitch({ moduleId, topicId, current, variant = 'pill' }: { moduleId: string; topicId: string; current?: 'explore' | 'build'; variant?: 'pill' | 'cards' }) {
  const canBuild = hasBuildChallenge(topicId);

  if (variant === 'cards') {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          to={labPath(moduleId, topicId)}
          className="group flex items-start gap-3 rounded-2xl bg-primary p-4 text-on-primary transition-colors hover:bg-primary-hover"
        >
          <Box size={22} className="mt-0.5 shrink-0 transition-transform group-hover:rotate-12" />
          <span>
            <span className="block text-base font-bold">Explore the ready-made system</span>
            <span className="mt-0.5 block text-sm font-medium text-slate-900/80">Full-screen 3D model. Watch traffic, simulate failures.</span>
          </span>
        </Link>
        {canBuild && (
          <Link to={buildPath(topicId)} className="group flex items-start gap-3 rounded-2xl border-2 border-violet-400/70 bg-violet-500/10 p-4 text-slate-100 transition hover:bg-violet-500/20">
            <Hammer size={22} className="mt-0.5 shrink-0 text-violet-300 transition-transform group-hover:-rotate-12" />
            <span>
              <span className="flex items-center gap-2 text-base font-bold">
                Build it yourself <BuildBadge topicId={topicId} />
              </span>
              <span className="mt-0.5 block text-sm text-slate-300">Start from an empty canvas. Scored: 70% to pass.</span>
            </span>
          </Link>
        )}
      </div>
    );
  }

  const tab = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${active ? 'btn btn-primary' : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'}`;
  return (
    <div className="pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-950/85 p-1 shadow-2xl backdrop-blur-md" role="tablist" aria-label="Lab mode">
      <Link to={labPath(moduleId, topicId)} className={tab(current === 'explore')} role="tab" aria-selected={current === 'explore'}>
        <Box size={14} /> Ready-made system
      </Link>
      {canBuild && (
        <Link to={buildPath(topicId)} className={tab(current === 'build')} role="tab" aria-selected={current === 'build'}>
          <Hammer size={14} /> Build it yourself <BuildBadge topicId={topicId} />
        </Link>
      )}
    </div>
  );
}
