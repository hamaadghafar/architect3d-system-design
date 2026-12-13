import { useMemo, useState } from 'react';
import { CheckCircle2, ChevronDown, Download, FileBarChart2, Printer, RotateCcw, Trash2, XCircle } from 'lucide-react';
import { Link } from '../components/Link';
import { Button } from '../components/ui/Button';
import { PageHeader } from '../components/ui/Surface';
import { buttonClass } from '../components/ui/styles';
import { KIND_META, PASS_PERCENT, toCsv, useResults, type Attempt, type ResultKind } from '../results/useResults';

type KindFilter = 'all' | ResultKind;
type StatusFilter = 'all' | 'pass' | 'fail';

const fmtDate = (t: number) => new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const fmtTime = (s?: number) => (s ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : '—');

const WHERE: Record<ResultKind, { to: string; text: string }> = {
  quiz: { to: '/practice', text: 'Take a quiz' },
  mock: { to: '/practice/mock-interview', text: 'Start a mock interview' },
  build: { to: '/dashboard', text: 'Open any 3D lab → “Build it yourself”' },
  chaos: { to: '/studio/chaos', text: 'Play a Chaos Lab' },
};

function PassBadge({ passed }: { passed: boolean }) {
  return passed ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/40">
      <CheckCircle2 size={12} /> PASS
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-xs font-bold text-rose-300 ring-1 ring-rose-500/40">
      <XCircle size={12} /> FAIL
    </span>
  );
}

function Bar({ score }: { score: number }) {
  return (
    <div className="relative h-2 w-full rounded-full bg-slate-800">
      <div className={`h-full rounded-full ${score >= PASS_PERCENT ? 'bg-emerald-400' : 'bg-amber-400'}`} style={{ width: `${score}%` }} />
      <span className="absolute -top-0.5 h-3 w-0.5 rounded bg-slate-300/70" style={{ left: `${PASS_PERCENT}%` }} />
    </div>
  );
}

/** Opens a clean, white, printable report in a new tab (use "Save as PDF" in the print dialog). */
function printReport(list: Attempt[]) {
  const esc = (v: string) => v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);
  const passed = list.filter((a) => a.passed).length;
  const avg = list.length ? Math.round(list.reduce((s, a) => s + a.score, 0) / list.length) : 0;
  const rows = list
    .map(
      (a) =>
        `<tr><td>${esc(fmtDate(a.at))}</td><td>${esc(KIND_META[a.kind].label)}</td><td>${esc(a.title)}${
          a.items?.length ? `<ul>${a.items.map((i) => `<li class="${i.ok === false ? 'no' : i.ok ? 'ok' : ''}">${esc(i.label)}: <b>${esc(i.value)}</b></li>`).join('')}</ul>` : ''
        }</td><td class="num">${a.score}%</td><td class="${a.passed ? 'pass' : 'fail'}">${a.passed ? 'PASS' : 'FAIL'}</td><td>${esc(fmtTime(a.seconds))}</td></tr>`,
    )
    .join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Architect3D report</title><style>
body{font:14px/1.5 system-ui,sans-serif;color:#0f172a;margin:32px}h1{margin:0 0 4px}p.sub{color:#475569;margin:0 0 20px}
.stats{display:flex;gap:12px;margin-bottom:20px}.stat{border:1px solid #cbd5e1;border-radius:10px;padding:10px 16px}.stat b{display:block;font-size:22px}
table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #e2e8f0;padding:8px;text-align:left;vertical-align:top}th{background:#f1f5f9}
td.num{font-family:monospace}.pass{color:#15803d;font-weight:700}.fail{color:#be123c;font-weight:700}ul{margin:4px 0 0 16px;padding:0;color:#475569;font-size:12px}li.ok b{color:#15803d}li.no b{color:#be123c}
</style></head><body><h1>Architect3D · Results report</h1><p class="sub">Generated ${esc(new Date().toLocaleString())} · Pass mark ${PASS_PERCENT}%</p>
<div class="stats"><div class="stat"><b>${list.length}</b>attempts</div><div class="stat"><b>${passed}</b>passed</div><div class="stat"><b>${list.length ? Math.round((passed / list.length) * 100) : 0}%</b>pass rate</div><div class="stat"><b>${avg}%</b>average score</div></div>
<table><thead><tr><th>Date</th><th>Type</th><th>Activity</th><th>Score</th><th>Result</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table>
<script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`;
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(html);
  w.document.close();
}

function downloadCsv(list: Attempt[]) {
  const blob = new Blob([toCsv(list)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `architect3d-report-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Reports: every quiz, mock interview and lab attempt with its score, pass/fail and details. */
export function ReportsPage() {
  const attempts = useResults((s) => s.attempts);
  const remove = useResults((s) => s.remove);
  const clear = useResults((s) => s.clear);
  const [kind, setKind] = useState<KindFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [open, setOpen] = useState<string | null>(null);

  const list = useMemo(() => attempts.filter((a) => (kind === 'all' || a.kind === kind) && (status === 'all' || (status === 'pass' ? a.passed : !a.passed))), [attempts, kind, status]);
  const passed = list.filter((a) => a.passed).length;
  const avg = list.length ? Math.round(list.reduce((s, a) => s + a.score, 0) / list.length) : 0;
  const best = list.reduce((m, a) => Math.max(m, a.score), 0);

  const byKind = (Object.keys(KIND_META) as ResultKind[]).map((k) => {
    const xs = attempts.filter((a) => a.kind === k);
    return { k, n: xs.length, passed: xs.filter((a) => a.passed).length, last: xs[0] };
  });

  return (
    <main className="mx-auto max-w-page px-4 py-10 sm:px-6 md:py-14">
      <PageHeader
        eyebrow="Practice"
        icon={FileBarChart2}
        title="My reports"
        description={
          <>
            Every quiz, mock interview, build lab and Chaos Lab you finish is saved here. You pass with <b className="font-semibold text-slate-200">{PASS_PERCENT}% or more</b>. Results stay in this
            browser only.
          </>
        }
        actions={
          <>
            <Button disabled={!list.length} onClick={() => printReport(list)} icon={<Printer size={16} aria-hidden />}>
              Print / save as PDF
            </Button>
            <Button variant="secondary" disabled={!list.length} onClick={() => downloadCsv(list)} icon={<Download size={16} aria-hidden />}>
              Download CSV
            </Button>
          </>
        }
      />

      {/* summary */}
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          [String(list.length), 'attempts', 'text-slate-50'],
          [String(passed), 'passed', 'text-emerald-300'],
          [`${list.length ? Math.round((passed / list.length) * 100) : 0}%`, 'pass rate', 'text-slate-50'],
          [`${avg}%`, `average · best ${best}%`, 'text-slate-50'],
        ].map(([v, l, c]) => (
          <div key={l} className="rounded-2xl border border-slate-800 bg-slate-900/50 px-5 py-4">
            <div className={`font-mono text-3xl font-semibold ${c}`}>{v}</div>
            <div className="text-sm text-slate-400">{l}</div>
          </div>
        ))}
      </div>

      {/* per type */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {byKind.map(({ k, n, passed: p, last }) => (
          <button
            key={k}
            onClick={() => setKind(kind === k ? 'all' : k)}
            aria-pressed={kind === k}
            className={`rounded-2xl border p-4 text-left transition-colors ${kind === k ? 'border-cyan-400/60 bg-cyan-500/5' : 'border-slate-800 bg-slate-900/40 hover:border-slate-600'}`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: KIND_META[k].color }} />
              {KIND_META[k].label}
            </div>
            <div className="mt-1 text-xs text-slate-400">{n ? `${p} of ${n} passed · last ${last.score}%` : 'No attempts yet'}</div>
          </button>
        ))}
      </div>

      {/* filters */}
      <div className="mt-8 flex flex-wrap items-center gap-2" role="group" aria-label="Filter results">
        {(['all', 'pass', 'fail'] as StatusFilter[]).map((f) => (
          <button
            key={f}
            onClick={() => setStatus(f)}
            aria-pressed={status === f}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ${status === f ? 'bg-slate-100 text-slate-950 ring-slate-100' : 'text-slate-300 ring-slate-700 hover:ring-slate-500'}`}
          >
            {f === 'all' ? 'All results' : f === 'pass' ? 'Passed' : 'Not passed'}
          </button>
        ))}
        {kind !== 'all' && (
          <button onClick={() => setKind('all')} className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm text-cyan-300 hover:bg-slate-900">
            <RotateCcw size={13} /> Show all types
          </button>
        )}
        {attempts.length > 0 && (
          <button
            onClick={() => {
              if (window.confirm('Delete all saved results? This cannot be undone.')) clear();
            }}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-slate-500 hover:bg-rose-500/10 hover:text-rose-300"
          >
            <Trash2 size={13} /> Clear history
          </button>
        )}
      </div>

      {/* list */}
      {list.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-700 px-6 py-12 text-center">
          <FileBarChart2 size={32} aria-hidden className="mx-auto text-slate-500" />
          <p className="mt-3 text-base text-slate-300">{attempts.length ? 'No results match these filters.' : 'No results yet. Finish a test or lab and your report appears here.'}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {(Object.keys(WHERE) as ResultKind[]).map((k) => (
              <Link key={k} to={WHERE[k].to} className={buttonClass('secondary', 'sm')}>
                {WHERE[k].text}
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <ul className="mt-5 space-y-2.5">
          {list.map((a) => {
            const isOpen = open === a.id;
            return (
              <li key={a.id} className={`rounded-2xl border bg-slate-900/50 ${a.passed ? 'border-emerald-500/25' : 'border-rose-500/25'}`}>
                <button
                  onClick={() => setOpen(isOpen ? null : a.id)}
                  aria-expanded={isOpen}
                  className="grid w-full grid-cols-[1fr_auto] items-center gap-4 p-4 text-left md:grid-cols-[1fr_200px_auto_auto]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: KIND_META[a.kind].color }}>
                        <span className="h-2 w-2 rounded-full" style={{ background: KIND_META[a.kind].color }} />
                        {KIND_META[a.kind].label}
                      </span>
                      · {fmtDate(a.at)}
                    </div>
                    <div className="mt-0.5 truncate text-md font-semibold text-slate-100">{a.title}</div>
                  </div>
                  <div className="hidden md:block">
                    <Bar score={a.score} />
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`font-mono text-lg font-bold ${a.passed ? 'text-emerald-300' : 'text-amber-300'}`}>{a.score}%</span>
                    <PassBadge passed={a.passed} />
                  </div>
                  <ChevronDown size={16} className={`hidden text-slate-500 transition-transform md:block ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-800 px-4 pb-4 pt-3">
                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-400">
                      <span>
                        Score <b className="text-slate-200">{a.score}%</b> (pass {PASS_PERCENT}%)
                      </span>
                      <span>
                        Time <b className="text-slate-200">{fmtTime(a.seconds)}</b>
                      </span>
                    </div>
                    {a.items && a.items.length > 0 && (
                      <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                        {a.items.map((i) => (
                          <li key={i.label} className="flex items-start gap-2 rounded-lg bg-slate-950/60 px-3 py-2 text-sm text-slate-300">
                            {i.ok === undefined ? (
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                            ) : i.ok ? (
                              <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-400" />
                            ) : (
                              <XCircle size={15} className="mt-0.5 shrink-0 text-rose-400" />
                            )}
                            <span className="min-w-0 flex-1">{i.label}</span>
                            <b className="shrink-0 text-slate-100">{i.value}</b>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {a.retry && (
                        <Link
                          to={a.retry}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 px-3 py-1.5 text-sm font-semibold text-cyan-200 ring-1 ring-cyan-500/40 hover:bg-cyan-500/25"
                        >
                          <RotateCcw size={13} /> {a.passed ? 'Try again' : 'Retry to pass'}
                        </Link>
                      )}
                      <button onClick={() => remove(a.id)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-slate-500 hover:bg-slate-800 hover:text-slate-200">
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
