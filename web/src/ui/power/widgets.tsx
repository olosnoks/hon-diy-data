/**
 * Small building blocks of F5 Power and F6 GPS in the shared look (ui/kit,
 * taken from the Map view): section headings, tabs, buttons, result cards,
 * read-out rows, inputs, a drive select. Buttons, tabs, inputs and the select
 * are as high as a finger needs on the radio (useChrome().hit) and stay
 * compact with a mouse. Theme tokens only (Dracula / Darker).
 */
import type { CSSProperties, ReactNode } from 'react';
import type { DriveInfo } from '../../core/types';
import { btnStyle, chromeFor, panelStyle, TYPE, useChrome } from '../kit';
import { isTouchOnly } from '../shell/touch';
import { FONTS, type Theme } from '../theme';

/** A section's caps title, as a kit panel's title. */
export function H2({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <h2 style={{ margin: 0, fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.07em', ...style }}>{children}</h2>;
}

export function Section({ t, children, last, style }: { t: Theme; children: ReactNode; last?: boolean; style?: CSSProperties }) {
  const ch = useChrome();
  return (
    <div style={{ padding: `${ch.pad + 2}px 12px`, borderBottom: last ? undefined : `1px solid ${t.line}`, display: 'flex', flexDirection: 'column', gap: ch.touch ? 8 : 6, ...style }}>
      {children}
    </div>
  );
}

export function Tabs<K extends string>({ t, items, value, onChange, label }: {
  t: Theme; items: Array<[NoInfer<K>, string]>; value: K; onChange(k: NoInfer<K>): void; label: string;
}) {
  const ch = useChrome();
  return (
    <div role="tablist" aria-label={label} style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}>
      {items.map(([k, text]) => {
        const on = k === value;
        return (
          <button key={k} type="button" role="tab" aria-selected={on} onClick={() => onChange(k)}
            style={{ ...btnStyle(t, { hit: ch.hit, pressed: on }), minWidth: 0 }}>{text}</button>
        );
      })}
    </div>
  );
}

export function Button({ t, children, onClick, primary, disabled, title, pressed }: {
  t: Theme; children: ReactNode; onClick?(): void; primary?: boolean; disabled?: boolean; title?: string; pressed?: boolean;
}) {
  const ch = useChrome();
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={title} aria-pressed={pressed}
      style={{ ...btnStyle(t, { hit: ch.hit, primary, pressed, disabled }), minWidth: 0, whiteSpace: 'normal' }}>{children}</button>
  );
}

/** One figure of a result: a small panel with the accent rail and a cut corner. */
export function ResultCard({ t, label, value, note }: { t: Theme; label: string; value: string; note: string }) {
  const ch = useChrome();
  return (
    <div style={{ ...panelStyle(t, { cut: 10 }), padding: '6px 8px 7px', overflow: 'hidden' }}>
      <div style={{ fontSize: TYPE.tiny, fontWeight: 800, letterSpacing: '0.06em', color: t.fg2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</div>
      <div style={{ fontFamily: FONTS.mono, fontSize: ch.touch ? 26 : 22, fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>{value}</div>
      <div style={{ fontSize: TYPE.tiny, fontWeight: 600, color: t.fg2 }}>{note}</div>
    </div>
  );
}

/** A label on the left and its value (or its input) on the right. */
export function Row({ label, children, color }: { label: ReactNode; children: ReactNode; color?: string }) {
  const ch = useChrome();
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: ch.touch ? 34 : 24, fontSize: ch.touch ? TYPE.body : TYPE.label }}>
      <span style={{ fontWeight: 600, minWidth: 0 }}>{label}</span>
      <span style={{ fontFamily: FONTS.mono, fontWeight: 800, letterSpacing: '-0.01em', color }}>{children}</span>
    </div>
  );
}

/** Style of a text input or a select: sunk, mono, as high as the kit's buttons (52 on touch, 36 with a mouse). */
export function inputStyle(t: Theme, width = 86): CSSProperties {
  const ch = chromeFor(isTouchOnly());
  return {
    width, fontFamily: FONTS.mono, fontSize: ch.touch ? 16 : TYPE.label, fontWeight: 700, color: t.fg, background: t.sunk,
    border: `2px solid ${t.rule}`, borderRadius: 0, padding: ch.touch ? '4px 10px' : '3px 8px', textAlign: 'right', minHeight: ch.hit, boxSizing: 'border-box',
  };
}

export const LIVE_OPTION = '__live__';

/** The drive list. With a drive being recorded (`recording`) the first entry is "Live": follow it (`onLive`). */
export function DriveSelect({ t, drives, value, onChange, label = 'Drive', live = false, recording = null, onLive }: {
  t: Theme; drives: DriveInfo[]; value: string | null; onChange(name: string): void; label?: string;
  live?: boolean; recording?: string | null; onLive?(): void;
}) {
  const ch = useChrome();
  const sorted = [...drives].sort((a, b) => b.startedUnix - a.startedUnix);
  const canLive = !!recording && !!onLive;
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.04em' }}>
      <span>{label}</span>
      <select aria-label={label} value={canLive && live ? LIVE_OPTION : value ?? ''} onChange={(e) => (e.target.value === LIVE_OPTION ? onLive?.() : onChange(e.target.value))}
        style={{ ...inputStyle(t, 0), flex: 1, minWidth: 0, minHeight: ch.hit, textAlign: 'left', fontFamily: FONTS.mono, cursor: 'pointer', touchAction: 'manipulation' }}>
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
