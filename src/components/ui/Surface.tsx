import type { HTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cardClass } from './styles';

export function Card({ interactive, className = '', ...rest }: { interactive?: boolean } & HTMLAttributes<HTMLDivElement>) {
  return <div className={cardClass(interactive, className)} {...rest} />;
}

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'accent' | 'warning' | 'danger' | 'info';

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-800/80 text-slate-300 ring-slate-700',
  primary: 'bg-cyan-500/10 text-cyan-200 ring-cyan-500/30',
  success: 'bg-emerald-500/10 text-emerald-200 ring-emerald-500/30',
  accent: 'bg-violet-500/10 text-violet-200 ring-violet-500/30',
  warning: 'bg-amber-500/10 text-amber-200 ring-amber-500/30',
  danger: 'bg-rose-500/10 text-rose-200 ring-rose-500/30',
  info: 'bg-sky-500/10 text-sky-200 ring-sky-500/30',
};

/** Small status / category label. Pair colour with text or an icon — never colour alone. */
export function Badge({ tone = 'neutral', icon: Icon, children, className = '' }: { tone?: BadgeTone; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${TONES[tone]} ${className}`}>
      {Icon && <Icon size={12} aria-hidden />}
      {children}
    </span>
  );
}

/** Accessible progress bar (value 0–1). */
export function ProgressBar({ value, label, color, size = 'md', className = '' }: { value: number; label: string; color?: string; size?: 'sm' | 'md'; className?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={`w-full overflow-hidden rounded-full bg-slate-800 ${size === 'sm' ? 'h-1.5' : 'h-2'} ${className}`}
    >
      <div className={`h-full rounded-full transition-[width] duration-500 ${color ? '' : 'bg-emerald-400'}`} style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

/** Consistent page title block for every navbar page. */
export function PageHeader({
  eyebrow,
  icon: Icon,
  title,
  description,
  actions,
  children,
}: {
  eyebrow?: string;
  icon?: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <div className="eyebrow flex items-center gap-2 text-cyan-300">
            {Icon && <Icon size={14} aria-hidden />} {eyebrow}
          </div>
        )}
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">{title}</h1>
        {description && <p className="mt-3 max-w-[64ch] text-lg text-slate-400">{description}</p>}
        {children}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </header>
  );
}
