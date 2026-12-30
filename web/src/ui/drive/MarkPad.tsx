/**
 * The MARK pad of F2 Drive's gauges layout: one press, no aiming. The big
 * accent button is the Map view's MARK grown to fill the side column, with a
 * cut corner; under it the last few marks of this recording show as rows
 * (number, clock time, how long ago, its note) so the driver can see the press
 * was taken. A press while not recording is ignored and gets no row. The rows'
 * box is always there at its full height, so the button never changes size.
 */
import { useEffect, useState } from 'react';
import { useSession } from '../../core/session';
import { FONTS } from '../theme';
import { useTheme } from '../shell/useTheme';
import { TYPE, notch, panelStyle, useChrome } from '../kit';

export function markLine(active: boolean, marks: number, lastMarkMs: number | null, nowMs: number): string {
  if (!active) return 'not recording · Ctrl+R';
  if (lastMarkMs === null || marks === 0) return `${marks} marks`;
  return `${marks} mark${marks !== 1 ? 's' : ''} · last ${ago(lastMarkMs, nowMs)}`;
}

/** How many of the latest marks get a row. */
const RECENT = 3;
/** A row's height, and the box that always holds RECENT of them (rows, the hairlines between, the panel's border). */
const ROW_H = 30, LIST_H = RECENT * ROW_H + 2;

const two = (n: number) => String(n).padStart(2, '0');
/** Local clock time of a mark, "14:02:11". */
function clock(unixMs: number): string {
  const d = new Date(unixMs);
  return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
}
function ago(unixMs: number, nowMs: number): string {
  const age = Math.max(0, (nowMs - unixMs) / 1000);
  return age < 60 ? `${Math.floor(age)} s ago` : `${Math.floor(age / 60)} min ago`;
}

export function MarkPad() {
  const t = useTheme();
  const ch = useChrome();
  const active = useSession((s) => s.recording.active);
  const started = useSession((s) => s.recording.startedUnixMs);
  // the array is replaced only when a mark is dropped, so this does no work per ECU frame
  const all = useSession((s) => s.marks);
  const marks = all.length;
  const last = all[marks - 1]?.unixMs ?? null;
  const [now, setNow] = useState(() => Date.now());
  const [down, setDown] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const fill = down ? t.livePoint : t.accent;
  const ink = t.onAccent;
  // only marks the recorder took: dropped while recording, since this recording began; each keeps its number
  const recent = !active ? [] : all.map((m, i) => ({ m, n: i + 1 })).filter((r) => started === null || r.m.unixMs >= started).slice(-RECENT).reverse();
  return (
    <div style={{ flexGrow: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: ch.gap }}>
      <button
        type="button"
        data-testid="mark-pad"
        onPointerDown={() => setDown(true)}
        onPointerUp={() => setDown(false)}
        onPointerLeave={() => setDown(false)}
        onFocus={(e) => { let kb = true; try { kb = e.currentTarget.matches(':focus-visible'); } catch { /* no :focus-visible: show the cue */ } setFocused(kb); }}
        onBlur={() => setFocused(false)}
        onClick={() => { useSession.getState().mark(); setNow(Date.now()); }}
        style={{
          flexGrow: 1, flexShrink: 1, flexBasis: 0, minHeight: ch.hit * 2, boxSizing: 'border-box', padding: '6px 10px', overflow: 'hidden',
          border: `2px solid ${fill}`, borderLeft: `4px solid ${ink}`, background: fill, color: ink, cursor: 'pointer',
          fontFamily: FONTS.sans, clipPath: notch(22),
          // the cut corner clips an outline outside the box, so the focus cue is drawn inside it
          outline: focused ? `3px solid ${ink}` : 'none', outlineOffset: -9,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
          touchAction: 'manipulation',
        }}
      >
        <span style={{ fontSize: 96, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 0.95 }}>MARK</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: TYPE.title, fontWeight: 700 }}>
          {!ch.touch && <span style={{ fontFamily: FONTS.mono, fontSize: TYPE.body, fontWeight: 800, border: `2px solid ${ink}`, padding: '1px 6px' }}>Space</span>}
          it just stumbled
        </span>
        <span style={{ fontFamily: FONTS.mono, fontSize: TYPE.body, fontWeight: 800, letterSpacing: '-0.02em' }} data-testid="mark-line">
          {markLine(active, marks, last, now)}
        </span>
      </button>
      <div style={{ ...panelStyle(t, { cut: false }), height: LIST_H, flexShrink: 0, overflow: 'hidden' }}>
      {recent.length === 0 && (
        <div aria-hidden style={{ height: '100%', display: 'flex', alignItems: 'center', padding: '0 12px', fontSize: TYPE.label, fontWeight: 600, color: t.fg2 }}>
          {active ? 'Marks from this drive show here.' : 'Marks are kept while recording.'}
        </div>
      )}
      {recent.length > 0 && (
        <ol aria-label="Recent marks" data-testid="mark-recent" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {recent.map(({ m, n }, i) => {
            return (
              <li key={n} data-testid={`mark-row-${n}`}
                style={{ display: 'flex', alignItems: 'baseline', gap: 10, height: ROW_H, boxSizing: 'border-box', overflow: 'hidden', padding: '5px 12px',
                  borderTop: i === 0 ? undefined : `1px solid ${t.line}`, fontSize: TYPE.label, fontWeight: 700, whiteSpace: 'nowrap' }}>
                <span style={{ fontFamily: FONTS.mono, fontWeight: 800, color: t.accent, minWidth: 30 }}>#{n}</span>
                <span style={{ fontFamily: FONTS.mono, fontSize: TYPE.body, fontWeight: 800, letterSpacing: '-0.02em' }}>{clock(m.unixMs)}</span>
                {m.text ? <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', color: t.fg2 }}>{m.text}</span> : null}
                <span style={{ marginLeft: 'auto', flexShrink: 0, color: t.fg2 }}>{ago(m.unixMs, now)}</span>
              </li>
            );
          })}
        </ol>
      )}
      </div>
    </div>
  );
}
