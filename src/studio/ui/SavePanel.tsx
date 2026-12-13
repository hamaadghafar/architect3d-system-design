import { useRef, useState } from 'react';
import { Check, Copy, Download, FileJson, FolderOpen, Image, Save, Trash2, Upload, X } from 'lucide-react';
import { useBuilderStore } from '../useBuilderStore';
import { deleteDesign, exportJson, exportPng, listDesigns, saveDesign, shareUrl, toGraph, type SavedDesign } from '../share';

/** Save / load named designs, share a link, export JSON / PNG and import JSON. */
export function SavePanel({ onClose }: { onClose: () => void }) {
  const graph = useBuilderStore((s) => s.graph);
  const commit = useBuilderStore((s) => s.commit);
  const [name, setName] = useState('My architecture');
  const [designs, setDesigns] = useState<SavedDesign[]>(listDesigns);
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const empty = graph.nodes.length === 0;

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 2500);
  };

  return (
    <div className="panel pointer-events-auto w-[360px] max-w-[calc(100vw-2rem)] border-slate-700/70 p-4" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between">
        <div className="eyebrow text-violet-300">Save &amp; share</div>
        <button onClick={onClose} aria-label="Close" className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-200">
          <X size={14} />
        </button>
      </div>

      <div className="mt-3 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="Design name"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
        />
        <button
          disabled={empty || !name.trim()}
          onClick={() => {
            setDesigns(saveDesign(name.trim(), graph));
            flash(`Saved “${name.trim()}”`);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg btn btn-accent px-3 py-2 text-sm font-semibold disabled:opacity-40"
        >
          <Save size={14} /> Save
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          disabled={empty}
          onClick={async () => {
            const url = await shareUrl(graph);
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              window.prompt('Copy this link:', url);
            }
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500/15 px-3 py-2 text-sm font-medium text-cyan-100 ring-1 ring-cyan-400/40 disabled:opacity-40"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Link copied!' : 'Copy share link'}
        </button>
        <button disabled={empty} onClick={() => (exportPng(name) ? flash('PNG downloaded') : flash('Could not capture the 3D view'))} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-sm text-slate-200 ring-1 ring-slate-700 disabled:opacity-40">
          <Image size={14} /> Export PNG
        </button>
        <button disabled={empty} onClick={() => exportJson(graph, name)} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-sm text-slate-200 ring-1 ring-slate-700 disabled:opacity-40">
          <FileJson size={14} /> Export JSON
        </button>
        <button onClick={() => fileRef.current?.click()} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-sm text-slate-200 ring-1 ring-slate-700">
          <Upload size={14} /> Import JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            try {
              const g = toGraph(JSON.parse(await f.text()));
              if (!g) throw new Error('bad');
              commit(g, { select: null, fit: true });
              flash('Design imported');
            } catch {
              flash('That file is not an Architect3D design.');
            }
          }}
        />
      </div>

      {msg && (
        <div role="status" className="mt-3 rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-200">
          {msg}
        </div>
      )}

      <div className="mt-4 eyebrow text-slate-500">Saved designs ({designs.length})</div>
      {designs.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">Nothing saved yet. Designs are stored in this browser.</p>
      ) : (
        <ul className="mt-2 max-h-56 space-y-1.5 overflow-y-auto pr-1">
          {designs.map((d) => (
            <li key={d.name} className="flex items-center gap-2 rounded-lg bg-slate-900/80 px-3 py-2">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-slate-100">{d.name}</div>
                <div className="text-2xs text-slate-500">
                  {d.graph.nodes.length} components · {new Date(d.savedAt).toLocaleDateString()}
                </div>
              </div>
              <button
                onClick={() => {
                  commit(d.graph, { select: null, fit: true });
                  setName(d.name);
                  flash(`Loaded “${d.name}”`);
                }}
                title="Load"
                aria-label={`Load ${d.name}`}
                className="rounded p-1.5 text-slate-300 hover:bg-slate-800 hover:text-cyan-200"
              >
                <FolderOpen size={14} />
              </button>
              <button onClick={() => setDesigns(deleteDesign(d.name))} title="Delete" aria-label={`Delete ${d.name}`} className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-300">
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
        <Download size={12} /> Share links contain the whole design, so anyone with the link can open a copy.
      </p>
    </div>
  );
}
