import { CURRICULUM } from '../content/curriculum';
import { GLOSSARY } from '../glossary/terms';
import { topicPath } from '../router';
import { SCENARIOS } from './scenarioQuestions';

/** Strip **bold** / `code` markers and keep the first sentence (max ~220 chars). */
export function plain(text: string, maxSentences = 1): string {
  const t = text.replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
  const parts = t.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [t];
  let out = parts.slice(0, maxSentences).join('').trim();
  if (out.length > 240) out = `${out.slice(0, 237).trimEnd()}…`;
  return out;
}

export interface QuizQuestion {
  id: string;
  moduleId: string;
  prompt: string;
  kind: 'concept' | 'interview' | 'scenario';
  options: string[];
  correct: number;
  explain: string;
  link: string;
}

export interface Flashcard {
  id: string;
  moduleId: string | 'glossary';
  front: string;
  back: string;
  source: string;
  link: string;
}

function shuffle<T>(arr: T[], rnd = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pick<T>(pool: T[], n: number, exclude: (t: T) => boolean): T[] {
  return shuffle(pool.filter((t) => !exclude(t))).slice(0, n);
}

/** Build a fresh randomised quiz. moduleId 'all' mixes every module. */
export function buildQuiz(moduleId: string, count = 10): QuizQuestion[] {
  const modules = moduleId === 'all' ? CURRICULUM : CURRICULUM.filter((m) => m.id === moduleId);
  const allTopics = CURRICULUM.flatMap((m) => m.topics.map((t) => ({ m, t })));
  const out: QuizQuestion[] = [];

  for (const m of modules) {
    for (const t of m.topics) {
      // Concept: "Which topic does this describe?"
      const sameModule = allTopics.filter((x) => x.m.id === m.id);
      const distract = pick(sameModule.length >= 4 ? sameModule : allTopics, 3, (x) => x.t.id === t.id).map((x) => x.t.title);
      const opts = shuffle([t.title, ...distract]);
      out.push({
        id: `c:${t.id}`,
        moduleId: m.id,
        kind: 'concept',
        prompt: `Which concept is this? “${plain(t.fundamentals.what, 2).replace(new RegExp(t.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '___')}”`,
        options: opts,
        correct: opts.indexOf(t.title),
        explain: plain(t.fundamentals.why, 2),
        link: topicPath(m.id, t.id),
      });
      // Interview: "Which answer fits this question best?"
      const others = allTopics.filter((x) => x.t.id !== t.id).flatMap((x) => x.t.interview.map((q) => plain(q.answer[0])));
      t.interview.forEach((q, qi) => {
        const right = plain(q.answer[0]);
        const wrong = pick(others, 3, (a) => a === right);
        const o = shuffle([right, ...wrong]);
        out.push({
          id: `i:${t.id}:${qi}`,
          moduleId: m.id,
          kind: 'interview',
          prompt: q.question,
          options: o,
          correct: o.indexOf(right),
          explain: plain(q.answer[0], 3),
          link: `${topicPath(m.id, t.id)}#interview`,
        });
      });
    }
  }
  // Hand-written "what would you do?" scenarios.
  SCENARIOS.forEach((s, k) => {
    if (moduleId !== 'all' && s.m !== moduleId) return;
    const o = shuffle([...s.o]);
    out.push({ id: `s:${k}`, moduleId: s.m, kind: 'scenario', prompt: s.q, options: o, correct: o.indexOf(s.o[0]), explain: s.why, link: topicPath(s.m, s.t) });
  });
  // Mix: about 30% concept, 35% scenario, 35% interview (topped up from the others when one runs short).
  const concepts = shuffle(out.filter((q) => q.kind === 'concept'));
  const scenarios = shuffle(out.filter((q) => q.kind === 'scenario'));
  const interviews = shuffle(out.filter((q) => q.kind === 'interview'));
  const picked = [...concepts.slice(0, Math.round(count * 0.3)), ...scenarios.slice(0, Math.round(count * 0.35))];
  const rest = shuffle([...concepts.slice(Math.round(count * 0.3)), ...scenarios.slice(Math.round(count * 0.35))]);
  picked.push(...interviews.slice(0, count - picked.length));
  picked.push(...rest.slice(0, count - picked.length));
  return shuffle(picked);
}

/** How many quiz questions exist for a module ('all' = every module). */
export function quizPoolSize(moduleId: string): number {
  const modules = moduleId === 'all' ? CURRICULUM : CURRICULUM.filter((m) => m.id === moduleId);
  const fromLessons = modules.reduce((n, m) => n + m.topics.reduce((k, t) => k + 1 + t.interview.length, 0), 0);
  return fromLessons + SCENARIOS.filter((s) => moduleId === 'all' || s.m === moduleId).length;
}

let deck: Flashcard[] | null = null;
export function allFlashcards(): Flashcard[] {
  if (deck) return deck;
  const cards: Flashcard[] = [];
  for (const m of CURRICULUM) {
    for (const t of m.topics) {
      cards.push({
        id: `f:what:${t.id}`,
        moduleId: m.id,
        front: `What is ${t.title}, and why use it?`,
        back: `${plain(t.fundamentals.what, 2)} ${plain(t.fundamentals.why, 1)}`,
        source: t.title,
        link: topicPath(m.id, t.id),
      });
      t.interview.forEach((q, i) =>
        cards.push({ id: `f:${t.id}:${i}`, moduleId: m.id, front: q.question, back: plain(q.answer.join(' '), 3), source: `${t.title} · ${q.difficulty}`, link: `${topicPath(m.id, t.id)}#interview` }),
      );
    }
  }
  for (const [k, g] of Object.entries(GLOSSARY)) cards.push({ id: `f:g:${k}`, moduleId: 'glossary', front: `Define: ${g.term}`, back: g.text, source: 'Glossary', link: '/comparisons#glossary' });
  deck = cards;
  return cards;
}
