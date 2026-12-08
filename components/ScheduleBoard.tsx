'use client';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getBrowserClient } from '@/lib/supabase/client';
import { PHASES, WEEKS, wk, type ScheduleItem } from '@/lib/schedule';
import { SCHEDULE_SEED } from '@/lib/schedule-seed';

const sortItems = (list: ScheduleItem[]) => [...list].sort((a, b) => a.week - b.week || a.position - b.position);

// Film phases shown as bands in "At a glance"; each band spans the first to
// the last week that holds an item of that phase.
const BANDS: { label: string; phases: string[]; bar: string }[] = [
  { label: 'Casting, Narrative R&D, Bidding', phases: ['rd', 'greenlight'], bar: 'rd' },
  { label: 'Pre-production', phases: ['prep'], bar: 'prep' },
  { label: 'Production', phases: ['prod'], bar: 'prod' },
  { label: 'Post-production', phases: ['post'], bar: 'post' },
  { label: 'Book', phases: ['book'], bar: 'book' },
];

export default function ScheduleBoard() {
  const supabase = getBrowserClient();
  const [items, setItems] = useState<ScheduleItem[]>(SCHEDULE_SEED);
  const [live, setLive] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [roots, setRoots] = useState<{ grid: Element | null; gantt: Element | null }>({ grid: null, gantt: null });
  const [dragId, setDragId] = useState('');
  const [over, setOver] = useState<{ week: number; before: string | null } | null>(null);
  const [moving, setMoving] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setRoots({ grid: document.getElementById('schedule-root'), gantt: document.getElementById('schedule-gantt') });
  }, []);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from('schedule_items')
      .select('id,week,position,phase,body,link_href,link_label').order('week').order('position');
    if (error) return setError('Showing the saved starting schedule; the live schedule could not be loaded.');
    if (data) { setItems(data as ScheduleItem[]); setLive(true); }
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;
    refresh();
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      const { data: role } = await supabase.rpc('my_role');
      setIsOwner(role === 'owner');
    })();
    const channel = supabase.channel('schedule')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedule_items' }, refresh).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [supabase, refresh]);

  async function move(id: string, week: number, before: string | null) {
    setDragId(''); setOver(null);
    const item = items.find((i) => i.id === id);
    if (!supabase || !item || before === id) return;
    const previous = items;
    // Show the move at once; the database confirms or we put it back.
    const target = before ? items.find((i) => i.id === before) : null;
    const end = Math.max(0, ...items.filter((i) => i.week === week && i.id !== id).map((i) => i.position)) + 10;
    setItems(sortItems(items.map((i) => (i.id === id ? { ...i, week, position: target ? target.position - 1 : end } : i))));
    setMoving('');
    const { error } = await supabase.rpc('move_schedule_item', { p_id: id, p_week: week, p_before: before });
    if (error) { setItems(previous); setError(`That move was not saved: ${error.message}`); }
    else setError('');
    refresh();
  }

  const canMove = isOwner && live;

  const grid = (
    <>
      {canMove && <p className="sched-hint">Drag an item by its handle <span aria-hidden="true">⠿</span> to another week, or use “Move” on a touch screen. Changes save at once for everyone.</p>}
      {error && <p className="sched-hint err">{error}</p>}
      {WEEKS.map((dates, idx) => {
        const week = idx + 1;
        const list = items.filter((i) => i.week === week);
        return (
          <div key={week} className={`cal-card${over?.week === week && dragId ? ' over' : ''}`}
            onDragOver={canMove ? (e) => { e.preventDefault(); if (over?.week !== week) setOver({ week, before: null }); } : undefined}
            onDrop={canMove ? (e) => { e.preventDefault(); move(e.dataTransfer.getData('text/plain') || dragId, week, null); } : undefined}>
            <span className="week">{wk(week)} · {dates}</span>
            {list.length === 0 && <p className="sched-empty">{canMove ? 'Nothing scheduled. Drop an item here.' : 'Nothing scheduled.'}</p>}
            <ul className="sched-list">
              {list.map((it) => (
                <li key={it.id} className={`sched-item${dragId === it.id ? ' dragging' : ''}${over?.before === it.id && dragId && dragId !== it.id ? ' before' : ''}`}
                  onDragOver={canMove ? (e) => { e.preventDefault(); e.stopPropagation(); setOver({ week, before: it.id }); } : undefined}
                  onDrop={canMove ? (e) => { e.preventDefault(); e.stopPropagation(); move(e.dataTransfer.getData('text/plain') || dragId, week, it.id); } : undefined}>
                  {canMove && (
                    <span className="handle" draggable role="button" tabIndex={-1} aria-label="Drag to move" title="Drag to another week"
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', it.id); e.dataTransfer.effectAllowed = 'move';
                        const li = e.currentTarget.closest('li'); if (li) e.dataTransfer.setDragImage(li, 12, 12);
                        setDragId(it.id);
                      }}
                      onDragEnd={() => { setDragId(''); setOver(null); }}>⠿</span>
                  )}
                  <div>
                    <span className={`phase p-${PHASES[it.phase]?.bar ?? 'rd'}`}>{PHASES[it.phase]?.label ?? it.phase}</span>
                    <p>{it.body}{it.link_href && <> <a className="xref" href={it.link_href}>{it.link_label ?? 'See more'}</a></>}</p>
                    {canMove && (moving === it.id ? (
                      <select className="sched-move" autoFocus aria-label="Move to week" value={week}
                        onChange={(e) => move(it.id, Number(e.target.value), null)} onBlur={() => setMoving('')}>
                        {WEEKS.map((d, i) => <option key={i} value={i + 1}>{wk(i + 1)} · {d}</option>)}
                      </select>
                    ) : (
                      <button className="sched-movebtn" onClick={() => setMoving(it.id)}>Move</button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </>
  );

  const gantt = (
    <>
      {BANDS.map((b) => {
        const weeks = items.filter((i) => b.phases.includes(i.phase)).map((i) => i.week);
        if (!weeks.length) return <div className="timeline-row" key={b.label}><b>{b.label}</b></div>;
        const from = Math.min(...weeks), to = Math.max(...weeks), n = to - from + 1;
        return (
          <div className="timeline-row" key={b.label}><b>{b.label}</b>
            <span className={`bar ${b.bar}`} style={{ gridColumn: `${from + 1} / span ${n}` }}>
              {from === to ? wk(from) : `${wk(from)}–${wk(to)}`} · from {WEEKS[from - 1]?.split('–')[0]} · {n} {n === 1 ? 'week' : 'weeks'}
            </span>
          </div>
        );
      })}
    </>
  );

  return (
    <>
      {roots.grid && createPortal(grid, roots.grid)}
      {roots.gantt && createPortal(gantt, roots.gantt)}
    </>
  );
}
