import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Calculator,
  ChevronDown,
  Code2,
  FileBarChart2,
  FlaskConical,
  GraduationCap,
  Hammer,
  LayoutDashboard,
  MousePointerClick,
  Presentation,
  Scale,
  Shapes,
  Timer,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { Link } from '../components/Link';
import { Button } from '../components/ui/Button';
import { cardClass } from '../components/ui/styles';
import { restartTour } from '../onboarding/tourEvents';

type PathLink = { to: string; label: string; Icon: LucideIcon };
type Path = { title: string; text: string; tone: string; links: PathLink[] };

/** The four things you can do here, matching the Learn / Build / Practice / Tools navigation. */
const PATHS: Path[] = [
  {
    title: 'Learn',
    text: 'Plain-English lessons in five short sections, each with a live 3D model.',
    tone: 'text-cyan-300',
    links: [
      { to: '/dashboard', label: 'All modules', Icon: LayoutDashboard },
      { to: '/evolution', label: 'How systems scale (3D)', Icon: TrendingUp },
    ],
  },
  {
    title: 'Build',
    text: 'Design your own architecture in 3D and get advice on all six Well-Architected pillars.',
    tone: 'text-violet-300',
    links: [
      { to: '/studio', label: 'Architecture Studio', Icon: Shapes },
      { to: '/studio/builder', label: '3D Builder', Icon: Hammer },
    ],
  },
  {
    title: 'Practice',
    text: 'Check what you remember, then rehearse a real interview against the clock.',
    tone: 'text-emerald-300',
    links: [
      { to: '/practice', label: 'Quiz & flashcards', Icon: GraduationCap },
      { to: '/practice/mock-interview', label: 'Mock interview', Icon: Timer },
      { to: '/studio/chaos', label: 'Chaos Labs', Icon: FlaskConical },
    ],
  },
  {
    title: 'Tools',
    text: 'Quick references for when you are designing or answering a question.',
    tone: 'text-sky-300',
    links: [
      { to: '/calculator', label: 'Capacity calculator', Icon: Calculator },
      { to: '/comparisons', label: 'When to use what', Icon: Scale },
      { to: '/reports', label: 'My reports', Icon: FileBarChart2 },
    ],
  },
];

const STEPS = [
  { title: 'Start with Stage 1', text: 'The roadmap lists every topic in the order to learn it.', Icon: MousePointerClick },
  { title: 'Read, then open the 3D lab', text: 'Five short sections per topic. Then explore the system in 3D.', Icon: BookOpen },
  { title: 'Practice', text: 'A quiz, flashcards, a Chaos Lab or a timed mock interview.', Icon: GraduationCap },
  { title: 'Build your own', text: 'Design it in the 3D Builder and share the link with a mentor.', Icon: Hammer },
];

const AUDIENCE = [
  { Icon: GraduationCap, title: 'Students', text: 'Understand the cloud beyond the textbook.' },
  { Icon: Briefcase, title: 'Job seekers', text: 'Prepare for system design interviews.' },
  { Icon: Code2, title: 'Developers', text: 'Move into backend, cloud or DevOps roles.' },
  { Icon: Presentation, title: 'Teachers', text: 'Show architectures live in class.' },
];

const FAQ = [
  { q: 'Is it free?', a: 'Yes. Every lesson, 3D lab, quiz and tool is free to use. No ads, no paywall.' },
  { q: 'Do I need an account?', a: 'No. Open a topic and start. There is nothing to sign up for.' },
  { q: 'Where is my progress saved?', a: 'In this browser only. Use “Export” on the progress card to back it up or move it to another device.' },
  { q: 'Do I need to know programming?', a: 'No. Lessons start from first principles. Some interview answers mention code, but you can follow the ideas without it.' },
  { q: 'Does it work on mobile?', a: 'Lessons, quizzes and tools work well on phones. The 3D labs and Builder are best on a laptop or desktop.' },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="border-b border-slate-800 last:border-b-0">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 py-4 text-left text-md font-medium text-slate-100 hover:text-cyan-200">
        {q}
        <ChevronDown size={17} aria-hidden className={`shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <p className="-mt-1 pb-4 pr-8 text-md leading-[1.7] text-slate-400">{a}</p>}
    </li>
  );
}

/** Learn · Build · Practice · Tools: one card each, mirroring the main navigation. */
export function PathCards() {
  return (
    <section aria-labelledby="paths-title" className="mx-auto max-w-page px-4 py-16 sm:px-6">
      <h2 id="paths-title" className="text-2xl font-semibold tracking-tight text-slate-50">
        Four ways to use Architect3D
      </h2>
      <p className="mt-2 max-w-[64ch] text-lg text-slate-400">Follow the roadmap, or jump to whatever you need today.</p>
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PATHS.map((p) => (
          <div key={p.title} className={cardClass(false, 'flex flex-col p-5')}>
            <h3 className={`text-lg font-semibold ${p.tone}`}>{p.title}</h3>
            <p className="mt-1.5 text-md leading-[1.6] text-slate-400">{p.text}</p>
            <ul className="mt-4 space-y-1 border-t border-slate-800 pt-3">
              {p.links.map(({ to, label, Icon }) => (
                <li key={to}>
                  <Link to={to} className="group -mx-2 flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-md text-slate-200 transition-colors hover:bg-slate-800/60 hover:text-slate-50">
                    <Icon size={16} aria-hidden className="shrink-0 text-slate-400 group-hover:text-slate-200" />
                    <span className="flex-1">{label}</span>
                    <ArrowRight size={15} aria-hidden className="text-slate-600 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** How it works, who it's for, FAQ. */
export function WhyArchitect3D() {
  return (
    <section aria-labelledby="how-title" className="border-t border-slate-800/80 bg-slate-950/40">
      <div className="mx-auto max-w-page px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="how-title" className="text-2xl font-semibold tracking-tight text-slate-50">
              How it works
            </h2>
            <p className="mt-2 text-lg text-slate-400">Four steps from zero to confident.</p>
          </div>
          <Button variant="secondary" size="sm" onClick={restartTour}>
            Take the 1-minute tour
          </Button>
        </div>
        <ol className="mt-8 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ title, text, Icon }, i) => (
            <li key={title}>
              <div className="flex items-center gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cyan-500/15 font-mono text-sm font-semibold text-cyan-200 ring-1 ring-cyan-500/40">{i + 1}</span>
                <Icon size={17} aria-hidden className="text-slate-500" />
              </div>
              <h3 className="mt-3 text-md font-semibold text-slate-100">{title}</h3>
              <p className="mt-1 text-md leading-[1.6] text-slate-400">{text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div>
            <h2 className="text-xl font-semibold text-slate-50">Who it is for</h2>
            <ul className="mt-5 space-y-4">
              {AUDIENCE.map(({ Icon, title, text }) => (
                <li key={title} className="flex gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-800/80 ring-1 ring-slate-700/80">
                    <Icon size={17} aria-hidden className="text-sky-300" />
                  </span>
                  <div>
                    <div className="text-md font-semibold text-slate-100">{title}</div>
                    <div className="text-md text-slate-400">{text}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-50">Frequently asked questions</h2>
            <ul className="mt-2">
              {FAQ.map((f) => (
                <FaqItem key={f.q} {...f} />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
