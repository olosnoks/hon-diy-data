/**
 * Small building blocks of F5 Power and F6 GPS in the shared look (ui/kit,
 * taken from the Map view): a section heading, the style of an input, the
 * drive select, the empty state and a legend swatch. Inputs and the select
 * are as high as a finger needs on the radio (useChrome().hit) and stay
 * compact with a mouse; on touch the drive select sits under its label so it
 * gets the whole width. Theme tokens only (Dracula / Darker).
 */
import type { CSSProperties, ReactNode } from 'react';
import type { DriveInfo } from '../../core/types';
import { chromeFor, TYPE, useChrome, type Chrome } from '../kit';
import { isTouchOnly } from '../shell/touch';
import { FONTS, type Theme } from '../theme';

/** A section's caps title, as a kit panel's title. */
export function H2({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <h2 style={{ margin: 0, fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.07em', ...style }}>{children}</h2>;
}

/** Style of a text input or a select: sunk, mono, as high as the kit's buttons (52 on touch, 36 with a mouse).
 *  Pass `ch` from useChrome() where there is one; without it the device is asked on each call. */
export function inputStyle(t: Theme, width = 86, ch: Chrome = chromeFor(isTouchOnly())): CSSProperties {
  return {
    width, fontFamily: FONTS.mono, fontSize: ch.touch ? 16 : TYPE.label, fontWeight: 700, color: t.fg, background: t.sunk,
    border: `2px solid ${t.rule}`, borderRadius: 0, padding: ch.touch ? '4px 10px' : '3px 8px', textAlign: 'right', minHeight: ch.hit, boxSizing: 'border-box',
  };
}

const LIVE_OPTION = '__live__';

/** The drive list. With a drive being recorded (`recording`) the first entry is "Live": follow it (`onLive`). */
export function DriveSelect({ t, drives, value, onChange, label = 'Drive', live = false, recording = null, onLive }: {
  t: Theme; drives: DriveInfo[]; value: string | null; onChange(name: string): void; label?: string;
  live?: boolean; recording?: string | null; onLive?(): void;
}) {
  const ch = useChrome();
  const sorted = [...drives].sort((a, b) => b.startedUnix - a.startedUnix);
  const canLive = !!recording && !!onLive;
  return (
    <label style={{ display: 'flex', minWidth: 0, fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.04em',
      ...(ch.touch ? { flexDirection: 'column' as const, alignItems: 'stretch', gap: 4 } : { alignItems: 'center', gap: 10 }) }}>
      <span>{label}</span>
      <select aria-label={label} value={canLive && live ? LIVE_OPTION : value ?? ''} onChange={(e) => (e.target.value === LIVE_OPTION ? onLive?.() : onChange(e.target.value))}
        style={{ ...inputStyle(t, 0, ch), ...(ch.touch ? { width: '100%' } : { flex: 1 }), minWidth: 0, textAlign: 'left', cursor: 'pointer', touchAction: 'manipulation' }}>
        {canLive && <option value={LIVE_OPTION}>● Live: the drive being recorded</option>}
        {!value && <option value="">(none)</option>}
        {sorted.map((d) => <option key={d.name} value={d.name}>{d.name}{d.kind !== 'drive' ? ` · ${d.kind}` : ''}</option>)}
      </select>
    </label>
  );
}

export function Empty({ t, title, children }: { t: Theme; title: string; children?: ReactNode }) {
  return (
    <div style={{ padding: 24, color: t.fg2, fontSize: TYPE.body, lineHeight: 1.5 }}>
      <div style={{ color: t.fg, fontWeight: 800, fontSize: TYPE.title, marginBottom: 6, paddingLeft: 10, borderLeft: `4px solid ${t.accent}` }}>{title}</div>
      {children}
    </div>
  );
}

/** A legend entry: a line of the series' colour (dashed for a reference curve) and its name. */
export function Swatch({ color, dashed, label }: { color: string; dashed?: boolean; label: string }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: TYPE.label, fontWeight: 700, whiteSpace: 'nowrap' }}>
      <span style={dashed
        ? { width: 22, height: 0, borderTop: `3px dashed ${color}`, display: 'inline-block' }
        : { width: 22, height: 4, background: color, display: 'inline-block' }} />
      {label}
    </span>
  );
}
