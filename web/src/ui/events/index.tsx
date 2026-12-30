/**
 * F3 Events: one list of stalls, dropouts, near-stalls, key-offs, VTEC,
 * harsh driving and marks across the day's drives (design canvas "F3 Events").
 * Filter chips; the selected event gets its verdict, a "why" from the signals
 * around it and a small timeline; Open in Replay (Enter), Show on GPS map,
 * a note and the owner's own verdict. ↑ / ↓ move through the list; ◀ ▶
 * (PgUp / PgDn) and the dropdown pick the day.
 *
 * Looks (0.4.0, docs/design/UI-REFRESH.md): the list's rows carry a stripe in
 * the event kind's colour, the day buttons, filter chips and actions are as
 * high as a finger needs (useChrome().hit), and the chosen event is one large
 * panel with its timeline. The filter chips wrap onto a second line when one
 * will not hold them (on touch they are narrower at the sides so two lines
 * do), so none is ever off the screen. On touch, where no tooltip shows, a
 * Show on GPS map button that cannot work says why in its own words.
 */
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { LoadedDrive } from '../../core/types';
import { useTheme } from '../shell/useTheme';
import { FONTS, type Theme } from '../theme';
import { useDriveSource } from '../replay/source';
import { openInReplay, showOnMap } from '../../core/session';
import { clock, day, length } from '../replay/fmt';
import { autoVerdict, eventsOf, KIND_ALWAYS, KIND_FILTER, KIND_LABEL, KIND_ORDER, KIND_QUIET, VERDICTS, type DriveEvent, type EventKind } from './detect';
import { useEventNotes } from './notes';
import { Timeline } from './Timeline';
import { Btn, btnStyle, panelFill, panelStyle, rowStyle, TYPE, useChrome } from '../kit';

/** The colour of an event kind: the row's stripe and the chosen event's rail. */
function kindColour(t: Theme, kind: EventKind): string {
  switch (kind) {
    case 'stall': return t.alarm;
    case 'near_stall': return t.warn;
    case 'vtec': return t.ok;
    case 'dropout': return t.accent;
    case 'harsh_accel':
    case 'harsh_brake':
    case 'corner':
    case 'knock': return t.unverified;
    case 'mark': return t.fg;
    case 'key_off': return t.rule;
  }
}

function badge(t: Theme, kind: EventKind, touch: boolean) {
  const base = { fontSize: touch ? TYPE.label : TYPE.tiny, fontWeight: 800, letterSpacing: '0.02em', padding: touch ? '5px 4px' : '3px 4px', width: touch ? 128 : 112,
    textAlign: 'center' as const, whiteSpace: 'nowrap' as const, flexShrink: 0, boxSizing: 'border-box' as const };
  const filled = (bg: string, fg: string) => ({ ...base, background: bg, color: fg, border: `2px solid ${bg}` });
  const outline = (c: string, fg = c) => ({ ...base, border: `2px solid ${c}`, color: fg });
  switch (kind) {
    case 'stall': return filled(t.alarm, t.onAlarm);
    case 'near_stall': return filled(t.warn, t.onWarn);
    case 'vtec': return filled(t.ok, t.bg);
    case 'dropout': return outline(t.accent);
    case 'harsh_accel':
    case 'harsh_brake':
    case 'corner':
    case 'knock': return outline(t.unverified);
    case 'mark': return outline(t.fg);
    case 'key_off': return outline(t.line, t.fg2);
  }
}

interface Loaded { drives: LoadedDrive[]; events: DriveEvent[] }

export default function EventsScreen() {
  const t = useTheme();
  const ch = useChrome();
  const { source, version } = useDriveSource();
  const [days, setDays] = useState<string[]>([]);
  const [dayKey, setDayKey] = useState<string | null>(null);
  const [data, setData] = useState<Loaded | null>(null);
  const [status, setStatus] = useState('Loading…');
  const [filter, setFilter] = useState<EventKind | 'all'>('all');
  const [selId, setSelId] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [verdictMenu, setVerdictMenu] = useState(false);
  const { verdicts, notes, setVerdict, setNote, error: noteError } = useEventNotes();

  // which days have drives; default the newest
  useEffect(() => {
    let live = true;
    source.listDrives().then((all) => {
      if (!live) return;
      const ds = [...new Set(all.filter((d) => d.kind === 'drive').sort((a, b) => b.startedUnix - a.startedUnix).map((d) => day(d.startedUnix)))];
      setDays(ds);
      setDayKey((k) => (k && ds.includes(k) ? k : ds[0] ?? null));
      if (!ds.length) { setData({ drives: [], events: [] }); setStatus('No drives recorded yet.'); }
    }, (e: unknown) => setStatus(`Cannot list drives: ${String(e)}`));
    return () => { live = false; };
  }, [source, version]);

  // that day's drives and their events
  useEffect(() => {
    if (!dayKey) return;
    let live = true;
    setStatus('Loading…');
    (async () => {
      const all = await source.listDrives();
      const names = all.filter((d) => d.kind === 'drive' && day(d.startedUnix) === dayKey).map((d) => d.name);
      const drives: LoadedDrive[] = [];
      for (const n of names) {
        try { drives.push(await source.loadDrive(n)); } catch (e) { console.error('cannot load', n, e); }
      }
      const events = drives.flatMap(eventsOf).sort((a, b) => b.unix - a.unix);
      await useEventNotes.getState().load(source, events);
      if (live) { setData({ drives, events }); setStatus(''); }
    })().catch((e: unknown) => live && setStatus(`Cannot load drives: ${String(e)}`));
    return () => { live = false; };
  }, [dayKey, source, version]);

  const events = data?.events ?? [];
  // "All" leaves the many knock retards to their own chip, as the desktop does
  const shown = useMemo(() => (filter === 'all' ? events.filter((e) => !KIND_QUIET.includes(e.kind)) : events.filter((e) => e.kind === filter)), [events, filter]);
  const sel = shown.find((e) => e.id === selId) ?? shown[0] ?? null;
  const drive = sel ? data?.drives.find((d) => d.info.name === sel.drive) ?? null : null;
  const counts = useMemo(() => {
    const c = {} as Record<EventKind, number>;
    for (const k of KIND_ORDER) c[k] = 0;
    for (const e of events) c[e.kind]++;
    return c;
  }, [events]);

  // days are newest first: the previous day is the next one in the list
  const dayIndex = dayKey ? days.indexOf(dayKey) : -1;
  const stepDay = (direction: number) => {
    const i = dayIndex - direction;
    if (dayIndex >= 0 && i >= 0 && i < days.length) { setDayKey(days[i]!); setSelId(null); }
  };
  const dayBtn: CSSProperties = { width: ch.hit, padding: 0, flexShrink: 0 };

  // keys: ↑ ↓ through the list, Enter opens in Replay, PgUp / PgDn the previous / next day
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'PageUp' || e.key === 'PageDown') { stepDay(e.key === 'PageUp' ? -1 : 1); e.preventDefault(); return; }
      if (!shown.length) return;
      const i = sel ? shown.indexOf(sel) : -1;
      if (e.key === 'ArrowDown') { setSelId(shown[Math.min(shown.length - 1, i + 1)]!.id); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { setSelId(shown[Math.max(0, i - 1)]!.id); e.preventDefault(); }
      else if (e.key === 'Enter' && sel) { openInReplay(sel.drive, sel.t); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, sel, days, dayKey]);

  const totalS = (data?.drives ?? []).reduce((s, d) => s + d.info.durationS, 0);
  // the four actions share one row on the radio: less padding at the sides there
  const act: CSSProperties | undefined = ch.touch ? { padding: '0 12px' } : undefined;
  // chips: as high as a finger needs, but narrower than a full button so a row holds more of them
  const chip: CSSProperties = { padding: '0 10px', fontSize: ch.touch ? TYPE.body : TYPE.label, flexShrink: 0 };
  const hasGps = !!drive && drive.gps.t.length > 0;
  const menuItem = (on: boolean, last = false): CSSProperties => ({
    display: 'flex', alignItems: 'center', minHeight: ch.hit, boxSizing: 'border-box', textAlign: 'left', padding: '4px 14px',
    background: on ? t.accent : 'transparent', color: on ? t.onAccent : last ? t.fg2 : t.fg, border: 0, borderBottom: last ? 0 : `1px solid ${t.line}`,
    fontFamily: FONTS.sans, fontSize: ch.touch ? TYPE.body : TYPE.label, fontWeight: 700, cursor: 'pointer', touchAction: 'manipulation',
  });
  const verdict = sel ? verdicts[sel.id] ?? autoVerdict(sel, events) : '';
  const own = sel ? !!verdicts[sel.id] : false;
  const hot = sel && !own && (sel.kind === 'stall' || verdict === 'closest call of the night');

  return (
    <div style={{ flexGrow: 1, minHeight: 0, display: 'flex', background: t.bg, color: t.fg, fontFamily: FONTS.sans }}>
      <section style={{ width: ch.touch ? 'clamp(320px, 46%, 620px)' : 'clamp(320px, 41%, 560px)', flexShrink: 0, borderRight: `1px solid ${t.line}`, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <div style={{ flexShrink: 0, background: panelFill(t), borderBottom: `1px solid ${t.line}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: ch.gap, padding: `${ch.pad}px 12px 0`, fontSize: TYPE.label, fontWeight: 700, color: t.fg2 }}>
            <Btn t={t} label="Previous day" title="Previous day (PgUp)" disabled={dayIndex < 0 || dayIndex >= days.length - 1}
              onClick={() => stepDay(-1)} style={dayBtn}>◀</Btn>
            <Btn t={t} label="Next day" title="Next day (PgDn)" disabled={dayIndex <= 0}
              onClick={() => stepDay(1)} style={dayBtn}>▶</Btn>
            <select aria-label="Day" value={dayKey ?? ''} disabled={!days.length} onChange={(e) => { setDayKey(e.target.value); setSelId(null); }}
              style={{ background: t.sunk, color: t.fg, border: `2px solid ${t.rule}`, fontFamily: FONTS.mono, fontSize: ch.touch ? TYPE.title : TYPE.label, fontWeight: 700,
                minHeight: ch.hit, boxSizing: 'border-box', padding: '0 8px', minWidth: 0 }}>
              {days.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <span data-testid="summary" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>· {data?.drives.length ?? 0} drive{data?.drives.length === 1 ? '' : 's'} · {Math.round(totalS / 60)} min</span>
          </div>
          <div role="group" aria-label="Filter" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', padding: `${ch.pad}px 12px` }}>
            <Btn t={t} pressed={filter === 'all'} style={chip} onClick={() => setFilter('all')}>All {events.filter((e) => !KIND_QUIET.includes(e.kind)).length}</Btn>
            {KIND_ORDER.filter((k) => counts[k] || KIND_ALWAYS.includes(k)).map((k) => (
              <Btn key={k} t={t} pressed={filter === k} style={{ ...chip, boxShadow: `inset 0 -3px 0 ${kindColour(t, k)}` }} onClick={() => setFilter(filter === k ? 'all' : k)}>
                {KIND_FILTER[k]} {counts[k]}
              </Btn>
            ))}
          </div>
        </div>
        <div role="listbox" aria-label="Events" style={{ flexGrow: 1, minHeight: 0, overflowY: 'auto' }}>
          {!shown.length && <div style={{ padding: 16, color: t.fg2, fontSize: TYPE.body, fontWeight: 600 }}>{status || (events.length ? 'None of this kind.' : 'No events in these drives.')}</div>}
          {shown.map((e) => {
            const on = e === sel;
            return (
              <div key={e.id} role="option" aria-selected={on} data-event={e.kind}
                onClick={() => { setSelId(e.id); setEditing(null); setVerdictMenu(false); }} onDoubleClick={() => openInReplay(e.drive, e.t)}
                style={rowStyle(t, { hit: ch.hit, selected: on, colour: kindColour(t, e.kind) })}>
                <span style={{ fontFamily: FONTS.mono, fontSize: ch.touch ? TYPE.body : TYPE.label, fontWeight: 800, letterSpacing: '-0.02em', width: ch.touch ? 78 : 70, flexShrink: 0 }}>{clock(e.unix)}</span>
                <span style={badge(t, e.kind, ch.touch)}>{KIND_LABEL[e.kind]}</span>
                <span style={{ fontSize: ch.touch ? TYPE.body : TYPE.label, color: on ? t.fg : t.fg2, flex: '1 1 0', minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {e.text}{notes[e.id] ? ` · ✎ ${notes[e.id]}` : ''}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', padding: ch.pad, minHeight: 0 }}>
        {sel && drive ? (
          <div style={{ ...panelStyle(t, { rail: kindColour(t, sel.kind), cut: false }), flexGrow: 1, display: 'flex', flexDirection: 'column', gap: ch.gap, padding: '10px 14px 12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', paddingBottom: 8, borderBottom: `1px solid ${t.line}` }}>
              <span style={{ fontFamily: FONTS.mono, fontSize: ch.touch ? TYPE.value : 22, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05 }}>{clock(sel.unix)}</span>
              <span data-testid="title" style={{ fontSize: ch.touch ? 24 : 20, fontWeight: 800 }}>{sel.title}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: ch.touch ? TYPE.body : TYPE.label, fontWeight: 800,
                ...(hot ? { background: t.alarm, color: t.onAlarm, padding: '3px 10px' } : own ? { color: t.accent, border: `2px solid ${t.accent}`, padding: '1px 8px' } : { color: t.fg2 }) }}>
                {hot && <svg aria-hidden width="14" height="13" viewBox="0 0 14 13"><path d="M7 0 L14 13 L0 13 Z" fill={t.onAlarm} /></svg>}
                <span data-testid="verdict">{verdict}{own ? ' (yours)' : ''}</span>
              </span>
              <span style={{ fontFamily: FONTS.mono, fontSize: ch.touch ? TYPE.label : TYPE.tiny, fontWeight: 700, color: t.fg2, marginLeft: 'auto' }}>{sel.drive} · {length(drive.info.durationS)}</span>
            </div>
            {sel.why && (
              <div data-testid="why" style={{ background: t.sunk, padding: '10px 12px', fontSize: ch.touch ? TYPE.title : TYPE.body, lineHeight: 1.4 }}>
                <strong>Why:</strong> {sel.why}
              </div>
            )}
            {notes[sel.id] && editing !== sel.id && (
              <div data-testid="note" style={{ borderLeft: `4px solid ${t.accent}`, padding: '4px 10px', fontSize: ch.touch ? TYPE.title : TYPE.body }}><strong>Note:</strong> {notes[sel.id]}</div>
            )}
            {editing === sel.id && (
              <NoteEditor theme={t} initial={notes[sel.id] ?? ''} onCancel={() => setEditing(null)}
                onSave={(text) => { setNote(sel, text); setEditing(null); }} />
            )}
            {noteError && <div role="alert" style={{ background: t.alarm, color: t.onAlarm, padding: '6px 10px', fontSize: TYPE.body, fontWeight: 800 }}>{noteError}</div>}
            <figure style={{ margin: 0, flexGrow: 1, minHeight: 120, background: t.bg, border: `1px solid ${t.line}` }}>
              <Timeline drive={drive} event={sel} theme={t} />
            </figure>
            <div style={{ display: 'flex', gap: ch.gap, flexWrap: 'wrap', position: 'relative', flexShrink: 0 }}>
              {/* no F4 on the radio: the key's name shows only where there is a keyboard */}
              <Btn t={t} primary style={act} onClick={() => openInReplay(sel.drive, sel.t)}>{ch.touch ? 'Open in Replay' : 'Open in Replay (F4)'}</Btn>
              {/* a finger gets no tooltip: there the button itself says why it is off */}
              <Btn t={t} style={act} onClick={() => showOnMap(sel.drive, sel.t)} disabled={!hasGps}
                title={hasGps ? '' : 'No GPS in this drive'}>{ch.touch && !hasGps ? 'Show on GPS map (no GPS)' : 'Show on GPS map'}</Btn>
              <Btn t={t} style={act} onClick={() => { setEditing(sel.id); setVerdictMenu(false); }}>{notes[sel.id] ? 'Edit the note' : 'Add a note'}</Btn>
              <button type="button" style={{ ...btnStyle(t, { hit: ch.hit, pressed: verdictMenu }), ...act }} aria-expanded={verdictMenu} onClick={() => setVerdictMenu((v) => !v)}>Change verdict</button>
              {verdictMenu && (
                <div role="menu" aria-label="Verdict" style={{ position: 'absolute', bottom: ch.hit + 8, right: 0, background: t.panel, border: `1px solid ${t.rule}`, borderLeft: `4px solid ${t.accent}`,
                  display: 'flex', flexDirection: 'column', minWidth: 220, maxHeight: '70vh', overflowY: 'auto', zIndex: 10 }}>
                  {VERDICTS.map((v) => (
                    <button key={v} type="button" role="menuitemradio" aria-checked={verdicts[sel.id] === v}
                      onClick={() => { setVerdict(sel, v); setVerdictMenu(false); }}
                      style={menuItem(verdicts[sel.id] === v)}>{v}</button>
                  ))}
                  <button type="button" role="menuitemradio" aria-checked={!own} onClick={() => { setVerdict(sel, null); setVerdictMenu(false); }}
                    style={menuItem(false, true)}>
                    automatic: {autoVerdict(sel, events)}
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={{ ...panelStyle(t), padding: '14px 16px', color: t.fg2, fontSize: ch.touch ? TYPE.title : TYPE.body, fontWeight: 600 }}>{status || 'Pick an event on the left.'}</div>
        )}
      </section>
    </div>
  );
}

function NoteEditor({ theme: t, initial, onSave, onCancel }: { theme: Theme; initial: string; onSave(text: string): void; onCancel(): void }) {
  const ch = useChrome();
  const [text, setText] = useState(initial);
  return (
    <div style={{ display: 'flex', gap: ch.gap, alignItems: 'flex-start', flexShrink: 0 }}>
      <textarea aria-label="Note" value={text} autoFocus rows={2} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) onSave(text); if (e.key === 'Escape') { e.stopPropagation(); onCancel(); } }}
        style={{ flexGrow: 1, minWidth: 0, minHeight: ch.hit, boxSizing: 'border-box', background: t.bg, color: t.fg, border: `2px solid ${t.accent}`, fontFamily: FONTS.sans,
          fontSize: ch.touch ? TYPE.title : TYPE.body, padding: 8, resize: 'vertical' }} />
      <Btn t={t} primary onClick={() => onSave(text)}>Save</Btn>
      <Btn t={t} onClick={onCancel}>Cancel</Btn>
    </div>
  );
}
