import { Activity, Leaf, LifeBuoy, PiggyBank, ShieldCheck, Zap, type LucideIcon } from 'lucide-react';
import type { PillarId } from '../rules';

export const PILLAR_ICONS: Record<PillarId, LucideIcon> = {
  operational: Activity,
  security: ShieldCheck,
  reliability: LifeBuoy,
  performance: Zap,
  cost: PiggyBank,
  sustainability: Leaf,
};
