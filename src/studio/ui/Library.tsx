import { useMemo, useState } from 'react';
import { ChevronDown, GripVertical, PanelLeftClose, Plus, Search, SquareDashed } from 'lucide-react';
import { CATEGORY_META, RESOURCES, ZONE_ITEMS, type Category, type ResourceTypeId, type ZoneKey } from '../model';
import { useBuilderStore } from '../useBuilderStore';

export const DND_TYPE = 'application/x-architect3d';

export type DragPayload = { kind: 'resource'; type: ResourceTypeId } | { kind: 'zone'; zone: ZoneKey };

const CATEGORIES: Category[] = ['network', 'compute', 'data', 'ops'];

function startDrag(e: React.DragEvent, payload: DragPayload) {
  e.dataTransfer.setData(DND_TYPE, JSON.stringify(payload));
  e.dataTransfer.setData('text/plain', payload.kind === 'resource' ? RESOURCES[payload.type].name : payload.zone);
  e.dataTransfer.effectAllowed = 'copy';
}

function Item({ name, color, hint, onAdd, payload }: { name: string; color: string; hint: string; onAdd: () => void; payload: DragPayload }) {
  return (
    <li>
      <button
        draggable
        onDragStart={(e) => startDrag(e, payload)}
        onClick={onAdd}
        title={`${hint}\n\nClick to add · drag onto the 3D grid to place`}
        className="group flex w-full cursor-grab items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm text-slate-200 transition-colors hover:bg-slate-800/70 active:cursor-grabbing"
      >
        <GripVertical size={13} className="shrink-0 text-slate-600 group-hover:text-slate-400" />
        <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: color, boxShadow: `0 0 8px ${color}88` }} />
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <Plus size={14} className="shrink-0 text-slate-600 group-hover:text-cyan-300" />
      </button>
    </li>
  );
}

/** Collapsible resource palette: search / type-to-add, click to add, drag onto the canvas. */
export function Library() {
  const setOpen = useBuilderStore((s) => s.setLibraryOpen);
  const addResource = useBuilderStore((s) => s.addResource);
  const addZone = useBuilderStore((s) => s.addZone);
  const [q, setQ] = useState('');
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  const query = q.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!query) return [];
    return Object.values(RESOURCES).filter((d) => `${d.name} ${d.short} ${d.keywords ?? ''}`.toLowerCase().includes(query));
  }, [query]);
  const zoneMatches = query ? ZONE_ITEMS.filter((z) => z.name.toLowerCase().includes(query)) : [];

  const section = (key: string, label: string, body: React.ReactNode) => (
    <div key={key} className="border-t border-slate-800/80 first:border-t-0">
      <button
        onClick={() => setClosed((c) => ({ ...c, [key]: !c[key] }))}
        className="flex w-full items-center justify-between px-3 py-2 eyebrow text-slate-400 hover:text-slate-200"
      >
        {label}
        <ChevronDown size={14} className={`transition-transform ${closed[key] ? '-rotate-90' : ''}`} />
      </button>
      {!closed[key] && <ul className="px-1.5 pb-2">{body}</ul>}
    </div>
  );

  return (
    <div className="panel pointer-events-auto flex min-h-[220px] w-[288px] max-w-[calc(100vw-2rem)] flex-1 flex-col border-slate-700/70">
      <div className="flex items-center justify-between px-3 pb-2 pt-3">
        <div className="eyebrow text-slate-300">Resource Library</div>
        <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-200" aria-label="Collapse library" title="Collapse">
          <PanelLeftClose size={15} />
        </button>
      </div>
      <div className="px-3 pb-2">
        <label className="flex items-center gap-2 rounded-lg bg-slate-900 px-2.5 py-2 ring-1 ring-slate-700 focus-within:ring-cyan-500/60">
          <Search size={14} className="text-slate-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matches[0]) {
                addResource(matches[0].type);
                setQ('');
              }
              if (e.key === 'Escape') setQ('');
            }}
            placeholder="Type to add… (e.g. redis, waf)"
            className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            aria-label="Search components"
          />
        </label>
        {query && <div className="mt-1.5 px-1 text-2xs text-slate-500">{matches.length ? 'Enter adds the first match' : 'No match'}</div>}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        {query ? (
          <ul className="px-1.5">
            {zoneMatches.map((z) => (
              <Item key={z.zone} name={z.name} color="#94a3b8" hint={z.description} onAdd={() => addZone(z.zone)} payload={{ kind: 'zone', zone: z.zone }} />
            ))}
            {matches.map((d) => (
              <Item key={d.type} name={d.name} color={d.color} hint={d.description} onAdd={() => addResource(d.type)} payload={{ kind: 'resource', type: d.type }} />
            ))}
          </ul>
        ) : (
          <>
            {section(
              'zones',
              CATEGORY_META.zones.label,
              ZONE_ITEMS.map((z) => (
                <li key={z.zone}>
                  <button
                    draggable
                    onDragStart={(e) => startDrag(e, { kind: 'zone', zone: z.zone })}
                    onClick={() => addZone(z.zone)}
                    title={`${z.description}\n\nAdds an empty zone you can place components into`}
                    className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm text-slate-200 hover:bg-slate-800/70"
                  >
                    <SquareDashed size={14} className="shrink-0 text-slate-500 group-hover:text-slate-300" />
                    <span className="flex-1 truncate">{z.name}</span>
                    <Plus size={14} className="shrink-0 text-slate-600 group-hover:text-cyan-300" />
                  </button>
                </li>
              )),
            )}
            {CATEGORIES.map((c) =>
              section(
                c,
                CATEGORY_META[c].label,
                Object.values(RESOURCES)
                  .filter((d) => d.category === c)
                  .map((d) => <Item key={d.type} name={d.name} color={d.color} hint={d.description} onAdd={() => addResource(d.type)} payload={{ kind: 'resource', type: d.type }} />),
              ),
            )}
          </>
        )}
      </div>
      <div className="border-t border-slate-800 px-3 py-2 text-2xs leading-snug text-slate-500">Click to add · drag onto the grid to choose subnet &amp; AZ</div>
    </div>
  );
}
