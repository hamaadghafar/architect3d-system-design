import { CheckCircle2, Circle } from 'lucide-react';
import { useProgress } from '../../progress/useProgress';
import { STAGES } from '../../progress/roadmap';
import { Button } from '../ui/Button';

/** Bottom-of-topic completion toggle (saved in localStorage). */
export function MarkComplete({ topicId }: { topicId: string }) {
  const done = useProgress((s) => Boolean(s.done[topicId]));
  const toggle = useProgress((s) => s.toggle);
  const stage = STAGES.find((s) => s.topicIds.includes(topicId));
  return (
    <div className="mx-auto box-content max-w-[78ch] px-4 pt-10 sm:px-6">
      <div className={`flex flex-col items-start gap-4 rounded-2xl border p-6 sm:flex-row sm:items-center sm:justify-between ${done ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-slate-800 bg-slate-900/60'}`}>
        <div>
          <div className="text-base font-semibold text-slate-100">{done ? 'Topic complete. Nice work!' : 'Finished this topic?'}</div>
          <p className="mt-1 text-md text-slate-400">{stage ? `Counts toward Stage ${stage.n}: ${stage.title}.` : 'Tracks your progress on the home roadmap.'}</p>
        </div>
        <Button
          onClick={() => toggle(topicId)}
          aria-pressed={done}
          variant={done ? 'secondary' : 'success'}
          size="lg"
          icon={done ? <CheckCircle2 size={18} className="text-emerald-400" aria-hidden /> : <Circle size={18} aria-hidden />}
        >
          {done ? 'Completed · undo' : 'Mark topic complete'}
        </Button>
      </div>
    </div>
  );
}
