import { ALL_TOPICS } from '../content/navigation';
import { GLOSSARY } from '../glossary/terms';
import { COMPARISONS } from '../comparisons/data';
import { BLUEPRINTS } from '../studio/blueprints';
import { MISSIONS } from '../studio/chaos';
import { topicPath } from '../router';

export type SearchKind = 'Page' | 'Topic' | 'Interview' | 'Glossary' | 'Compare' | 'Blueprint' | 'Chaos Lab';

export interface SearchItem {
  kind: SearchKind;
  title: string;
  subtitle: string;
  to: string;
  /** Lower-case haystack. */
  text: string;
}

const PAGES: Omit<SearchItem, 'text'>[] = [
  { kind: 'Page', title: 'Dashboard: all modules', subtitle: 'Every module and topic with your progress', to: '/dashboard' },
  { kind: 'Page', title: 'My reports', subtitle: 'Scores, pass/fail (70%) and history of quizzes, mock interviews and labs', to: '/reports' },
  { kind: 'Page', title: 'Home & roadmap', subtitle: 'Zero-to-Hero learning path and your progress', to: '/' },
  { kind: 'Page', title: 'Practice: quiz & flashcards', subtitle: 'Test yourself on every module', to: '/practice' },
  { kind: 'Page', title: 'Mock interview', subtitle: 'Timed system design interview with a checklist', to: '/practice/mock-interview' },
  { kind: 'Page', title: 'Architecture Studio', subtitle: 'Reference blueprints, builder and Chaos Labs', to: '/studio' },
  { kind: 'Page', title: '3D Architecture Builder', subtitle: 'Drag, connect and score your own design', to: '/studio/builder' },
  { kind: 'Page', title: 'Chaos Labs', subtitle: 'Fix broken systems in incident missions', to: '/studio/chaos' },
  { kind: 'Page', title: 'Scale evolution: 100 → 100M users', subtitle: 'Watch a system grow in 3D', to: '/evolution' },
  { kind: 'Page', title: 'Capacity & cost calculator', subtitle: 'DAU → QPS, storage, bandwidth and monthly cost', to: '/calculator' },
  { kind: 'Page', title: 'When to use what', subtitle: 'Trade-off comparisons and glossary', to: '/comparisons' },
];

let cache: SearchItem[] | null = null;

/** Built lazily the first time search opens. */
export function searchIndex(): SearchItem[] {
  if (cache) return cache;
  const items: SearchItem[] = PAGES.map((p) => ({ ...p, text: `${p.title} ${p.subtitle}`.toLowerCase() }));
  for (const { module, topic } of ALL_TOPICS) {
    const path = topicPath(module.id, topic.id);
    items.push({
      kind: 'Topic',
      title: topic.title,
      subtitle: `Module ${module.number} · ${topic.tagline}`,
      to: path,
      text: `${topic.title} ${topic.tagline} ${module.title} ${topic.fundamentals.what}`.toLowerCase(),
    });
    for (const q of topic.interview) {
      items.push({ kind: 'Interview', title: q.question, subtitle: `${topic.title} · ${q.difficulty}`, to: `${path}#interview`, text: `${q.question} ${topic.title}`.toLowerCase() });
    }
  }
  for (const [key, g] of Object.entries(GLOSSARY)) {
    items.push({ kind: 'Glossary', title: g.term, subtitle: g.text, to: '/comparisons#glossary', text: `${key} ${g.term} ${g.text}`.toLowerCase() });
  }
  for (const c of COMPARISONS) {
    items.push({ kind: 'Compare', title: c.title, subtitle: c.intro, to: `/comparisons#${c.id}`, text: `${c.title} ${c.intro} ${c.options.map((o) => o.name).join(' ')}`.toLowerCase() });
  }
  for (const b of BLUEPRINTS) {
    items.push({ kind: 'Blueprint', title: b.title, subtitle: b.summary, to: `/studio/blueprints/${b.id}`, text: `${b.title} ${b.summary}`.toLowerCase() });
  }
  for (const m of MISSIONS) {
    items.push({ kind: 'Chaos Lab', title: m.title, subtitle: m.incident, to: `/studio/chaos/${m.id}`, text: `${m.title} ${m.incident} ${m.brief}`.toLowerCase() });
  }
  cache = items;
  return items;
}

const KIND_WEIGHT: Record<SearchKind, number> = { Page: 3, Topic: 4, Compare: 2, Blueprint: 2, 'Chaos Lab': 2, Glossary: 1, Interview: 0 };

export function search(query: string, limit = 30): SearchItem[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words.length) return searchIndex().filter((i) => i.kind === 'Page');
  const scored: { item: SearchItem; score: number }[] = [];
  for (const item of searchIndex()) {
    if (!words.every((w) => item.text.includes(w))) continue;
    const title = item.title.toLowerCase();
    let score = KIND_WEIGHT[item.kind];
    for (const w of words) if (title.includes(w)) score += title.startsWith(w) ? 6 : 4;
    scored.push({ item, score });
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.item);
}
