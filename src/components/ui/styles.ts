/** Shared class-name builders for the design system (kept separate from components for fast refresh). */

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'success' | 'accent' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 rounded-lg px-3 text-sm',
  md: 'h-10 gap-2 rounded-xl px-4 text-md',
  lg: 'h-12 gap-2 rounded-xl px-5 text-base',
};

/** Class list for the standard button look; use on any element (e.g. a <Link>). */
export const buttonClass = (variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = '') =>
  `btn btn-${variant} inline-flex shrink-0 items-center justify-center font-semibold whitespace-nowrap ${SIZES[size]} ${extra}`.trim();

/** Standard card surface: one border, one radius, one background across the app. */
export const cardClass = (interactive = false, extra = '') =>
  `rounded-2xl border border-slate-800 bg-slate-900/50 ${interactive ? 'transition-colors hover:border-slate-600 hover:bg-slate-900/80' : ''} ${extra}`.trim();

