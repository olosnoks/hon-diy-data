/**
 * The shared look (0.4.0), taken from F2 Drive's Map view (drive/Hud.tsx) so
 * every screen matches it: dark glass panels with an accent rail and a cut
 * corner, big mono figures with a thin bar under them, a value that fills
 * with its alarm colour, the edge of the screen's area (between the top bar
 * and the bottom strip) that glows with the worst alarm,
 * and controls a finger can hit on the 1280 x 720 radio.
 *
 * Rules for the radio's WebView (docs/ui-performance.md): no backdrop-filter,
 * no blurred shadows that animate, no layout work per ECU frame.
 */
import { useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { useSession } from '../../core/session';
import { FONTS, type Theme } from '../theme';
import { useTouchOnly } from '../shell/touch';
import { useTheme } from '../shell/useTheme';

/** Glass over a map or a picture (the Map view's panels). */
export const GLASS = 'rgba(20,21,31,0.80)';
/** The darkest ink: outlines of text over a map, the tach's bed. */
export const INK = '#0E0F16';

/** 0 none, 1 warn, 2 alarm (core/session alarmLevel). */
export type Level = 0 | 1 | 2;

/** Sizes that change between a finger (radio, phone) and a mouse (laptop). */
export interface Chrome { touch: boolean; topH: number; stripH: number; hit: number; gap: number; pad: number }
export function chromeFor(touch: boolean): Chrome {
  return touch ? { touch, topH: 56, stripH: 34, hit: 52, gap: 10, pad: 10 } : { touch, topH: 40, stripH: 32, hit: 36, gap: 8, pad: 8 };
}
export function useChrome(): Chrome {
  return chromeFor(useTouchOnly());
}

/** Text sizes in design pixels (1366 x 768; the radio shows them at 0.94). Nothing a driver reads is under `label`. */
export const TYPE = { tiny: 12, label: 13.5, body: 15, title: 17, value: 30, big: 44, huge: 72 } as const;

/** A panel's fill on a plain screen: a soft top light on the theme's panel colour (works in Dracula and Darker). */
export function panelFill(t: Theme): string {
  return `linear-gradient(180deg, ${t.sunk} 0%, ${t.panel} 46%)`;
}

/** Fill, ink and second ink for a level; level 0 gives `normal` (default: the panel fill). */
export function levelColours(t: Theme, level: Level, normal?: string): { bg: string; ink: string; ink2: string; rail: string } {
  if (level === 2) return { bg: t.alarm, ink: t.onAlarm, ink2: t.onAlarm, rail: t.onAlarm };
  if (level === 1) return { bg: t.warn, ink: t.onWarn, ink2: t.onWarn, rail: t.onWarn };
  return { bg: normal ?? panelFill(t), ink: t.fg, ink2: t.fg2, rail: t.accent };
}

/** The cut corner of the Map view's chips: bottom right, or bottom left with 'left'. `px` is the cut's size. */
export function notch(px = 14, corner: 'right' | 'left' = 'right'): string {
  return corner === 'right'
    ? `polygon(0 0, 100% 0, 100% calc(100% - ${px}px), calc(100% - ${px}px) 100%, 0 100%)`
    : `polygon(0 0, 100% 0, 100% 100%, ${px}px 100%, 0 calc(100% - ${px}px))`;
}

/** Style of a panel: fill, hairline, accent rail on the left. Use it on your own element when <Panel> does not fit. */
export function panelStyle(t: Theme, opts: { level?: Level; rail?: string | false; glass?: boolean; cut?: number | false } = {}): CSSProperties {
  const c = levelColours(t, opts.level ?? 0, opts.glass ? GLASS : undefined);
  return {
    background: c.bg, color: c.ink, boxSizing: 'border-box', minWidth: 0, minHeight: 0,
    border: opts.glass ? undefined : `1px solid ${opts.level ? c.bg : t.line}`,
    ...(opts.rail === false ? {} : { borderLeft: `4px solid ${opts.rail ?? c.rail}` }),
    ...(opts.cut === false ? {} : { clipPath: notch(opts.cut ?? 14) }),
  };
}

/** A titled panel: caps title, a second line, something on the right, then the body. */
export function Panel({ t, title, sub, right, level = 0, rail, glass, cut = false, grow, style, bodyStyle, children, testId, label }: {
  t: Theme; title?: ReactNode; sub?: ReactNode; right?: ReactNode; level?: Level; rail?: string | false; glass?: boolean; cut?: number | false;
  grow?: number; style?: CSSProperties; bodyStyle?: CSSProperties; children?: ReactNode; testId?: string; label?: string;
}) {
  const c = levelColours(t, level);
  return (
    <section aria-label={label ?? (typeof title === 'string' ? title : undefined)} data-testid={testId} data-level={level || undefined}
      style={{ ...panelStyle(t, { level, rail, glass, cut }), display: 'flex', flexDirection: 'column', overflow: 'hidden',
        ...(grow !== undefined ? { flexGrow: grow, flexShrink: 1, flexBasis: 0 } : {}), ...style }}>
      {(title || right) && (
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, padding: '7px 12px 5px', flexShrink: 0, borderBottom: `1px solid ${level ? c.ink : t.line}` }}>
          {title && <h2 style={{ margin: 0, fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{title}</h2>}
          {sub && <span style={{ fontSize: TYPE.tiny, fontWeight: 600, color: c.ink2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{sub}</span>}
          {right && <span style={{ marginLeft: 'auto', flexShrink: 0 }}>{right}</span>}
        </div>
      )}
      <div style={{ flexGrow: 1, minHeight: 0, ...bodyStyle }}>{children}</div>
    </section>
  );
}

/** The thin bar under a figure: `frac` 0..1 of the channel's range, `zero` where 0 sits for a trim (0 = bar from the left). */
export function Meter({ t, frac, zero = 0, level = 0, stale, height = 6, color }: {
  t: Theme; frac: number | null; zero?: number; level?: Level; stale?: boolean; height?: number; color?: string;
}) {
  const ink = level === 2 ? t.onAlarm : level === 1 ? t.onWarn : t.fg;
  const f = frac === null || !Number.isFinite(frac) ? null : Math.min(1, Math.max(0, frac));
  return (
    <div aria-hidden data-meter style={{ position: 'relative', height, background: level ? 'rgba(0,0,0,0.25)' : t.line, flexShrink: 0 }}>
      {!stale && f !== null && (
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${Math.min(zero, f) * 100}%`, width: `${Math.max(1.5, Math.abs(f - zero) * 100)}%`, background: level ? ink : color ?? t.accent }} />
      )}
      {zero > 0 && <div style={{ position: 'absolute', top: -2, bottom: -2, left: `${zero * 100}%`, width: 2, background: ink }} />}
    </div>
  );
}

/** A figure with its label: mono value, small unit, caps label, optional note (label and note at TYPE.label). `size` is the value's font size. */
export function Stat({ t, label, value, unit, note, size = TYPE.value, level = 0, align = 'left', testId }: {
  t: Theme; label: ReactNode; value: ReactNode; unit?: ReactNode; note?: ReactNode; size?: number; level?: Level; align?: 'left' | 'right' | 'center'; testId?: string;
}) {
  const c = levelColours(t, level, 'transparent');
  return (
    <div data-testid={testId} style={{ minWidth: 0, textAlign: align, color: c.ink, background: level ? c.bg : undefined, padding: level ? '2px 6px' : undefined }}>
      <div style={{ fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: c.ink2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</div>
      <div style={{ fontFamily: FONTS.mono, fontSize: size, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>
        {value}{unit ? <span style={{ fontFamily: FONTS.sans, fontSize: Math.max(TYPE.tiny, size * 0.36), fontWeight: 700, letterSpacing: 0, color: c.ink2 }}> {unit}</span> : null}
      </div>
      {note ? <div style={{ fontSize: TYPE.label, fontWeight: 600, color: c.ink2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{note}</div> : null}
    </div>
  );
}

/** Style of a button: `hit` high (useChrome().hit), accent fill when primary or pressed, alarm fill when danger. */
export function btnStyle(t: Theme, o: { hit: number; primary?: boolean; pressed?: boolean; danger?: boolean; disabled?: boolean; glass?: boolean }): CSSProperties {
  const fill = o.primary || o.pressed;
  const bg = o.danger ? t.alarm : fill ? t.accent : o.glass ? GLASS : t.sunk;
  const fg = o.danger ? t.onAlarm : fill ? t.onAccent : t.fg;
  return {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxSizing: 'border-box',
    minHeight: o.hit, minWidth: o.hit, padding: `0 ${o.hit >= 48 ? 18 : 12}px`,
    fontFamily: FONTS.sans, fontSize: o.hit >= 48 ? 17 : 13.5, fontWeight: 800, whiteSpace: 'nowrap',
    background: bg, color: fg, border: `2px solid ${o.danger ? t.alarm : fill ? t.accent : t.rule}`,
    cursor: o.disabled ? 'default' : 'pointer', opacity: o.disabled ? 0.45 : 1, touchAction: 'manipulation',
  };
}

export function Btn({ t, children, onClick, primary, pressed, danger, disabled, title, testId, style, label, hit }: {
  t: Theme; children: ReactNode; onClick?(): void; primary?: boolean; pressed?: boolean; danger?: boolean; disabled?: boolean;
  title?: string; testId?: string; style?: CSSProperties; label?: string; hit?: number;
}) {
  const ch = useChrome();
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={title} aria-label={label} aria-pressed={pressed} data-testid={testId}
      style={{ ...btnStyle(t, { hit: hit ?? ch.hit, primary, pressed, danger, disabled }), ...style }}>{children}</button>
  );
}

/** Tabs or a pick-one row: joined segments, the chosen one filled and on top (its border whole). `tabs` gives them the tab roles. */
export function Seg<K extends string>({ t, items, value, onChange, label, tabs, wrap, hit }: {
  t: Theme; items: Array<[NoInfer<K>, ReactNode]>; value: K; onChange(k: NoInfer<K>): void; label: string; tabs?: boolean; wrap?: boolean; hit?: number;
}) {
  const ch = useChrome();
  const h = hit ?? ch.hit;
  return (
    <div role={tabs ? 'tablist' : 'group'} aria-label={label} style={{ display: 'flex', flexWrap: wrap ? 'wrap' : 'nowrap', gap: wrap ? 6 : 0, minWidth: 0 }}>
      {items.map(([k, text], i) => {
        const on = k === value;
        return (
          <button key={k} type="button" role={tabs ? 'tab' : undefined} aria-selected={tabs ? on : undefined} aria-pressed={tabs ? undefined : on} onClick={() => onChange(k)}
            style={{ ...btnStyle(t, { hit: h, pressed: on }), minWidth: 0, ...(on ? { position: 'relative', zIndex: 1 } : {}), ...(wrap || i === 0 ? {} : { marginLeft: -2 }) }}>{text}</button>
        );
      })}
    </div>
  );
}

/** An on / off switch with its label on the left; the whole row is the target. */
export function Toggle({ t, label, checked, onChange, note, disabled, testId }: {
  t: Theme; label: ReactNode; checked: boolean; onChange(v: boolean): void; note?: ReactNode; disabled?: boolean; testId?: string;
}) {
  const ch = useChrome();
  const w = ch.touch ? 60 : 44, h = ch.touch ? 32 : 24;
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} data-testid={testId} onClick={() => onChange(!checked)}
      style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: ch.hit, padding: '4px 0', border: 0, background: 'transparent', color: t.fg,
        fontFamily: FONTS.sans, fontSize: TYPE.body, fontWeight: 700, textAlign: 'left', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.45 : 1, touchAction: 'manipulation' }}>
      <span style={{ flexGrow: 1, minWidth: 0 }}>
        {label}
        {note ? <span style={{ display: 'block', fontSize: TYPE.tiny, fontWeight: 600, color: t.fg2 }}>{note}</span> : null}
      </span>
      <span aria-hidden style={{ position: 'relative', width: w, height: h, flexShrink: 0, background: checked ? t.accent : t.line, border: `2px solid ${checked ? t.accent : t.rule}`, boxSizing: 'border-box' }}>
        <span style={{ position: 'absolute', top: 2, bottom: 2, width: h - 8, left: checked ? w - h + 2 : 2, background: checked ? t.onAccent : t.fg2 }} />
      </span>
    </button>
  );
}

/** A row of a list a finger can pick: stripe of `colour` on the left; when selected, filled with an accent line drawn inside (the focus ring stays free). */
export function rowStyle(t: Theme, o: { hit: number; selected?: boolean; colour?: string }): CSSProperties {
  return {
    display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: o.hit, boxSizing: 'border-box', padding: '4px 12px',
    background: o.selected ? t.sunk : 'transparent', color: t.fg, border: 0, borderLeft: `5px solid ${o.colour ?? (o.selected ? t.accent : 'transparent')}`,
    borderBottom: `1px solid ${t.line}`, boxShadow: o.selected ? `inset 0 0 0 2px ${t.accent}` : undefined,
    fontFamily: FONTS.sans, fontSize: TYPE.body, fontWeight: 600, textAlign: 'left', cursor: 'pointer', touchAction: 'manipulation',
  };
}

/** The worst active alarm as a theme colour, or null: the alarm colour for an alarm, the warn colour for a warning. */
export function useAlarmGlow(): { colour: string; pulse: boolean } | null {
  const t = useTheme();
  const worst = useSession((s) => s.alarms.find((a) => a.level === 'alarm') ?? s.alarms[0]);
  if (!worst) return null;
  return { colour: worst.level === 'alarm' ? t.alarm : t.warn, pulse: !worst.acked };
}

// True while F2 Drive shows its Map view (drive/Hud.tsx), which covers the screen and draws its own edge.
let mapView = false;
const mapViewSubs = new Set<() => void>();
const subMapView = (f: () => void) => { mapViewSubs.add(f); return () => { mapViewSubs.delete(f); }; };
const getMapView = () => mapView;

/** F2 Drive says when its Map view is up (and false again when it leaves), so EdgeGlow stays out of its way. */
export function setMapViewShowing(on: boolean): void {
  if (mapView === on) return;
  mapView = on;
  mapViewSubs.forEach((f) => f());
}

/**
 * The edge of the screen's area glows with the worst alarm. It fills its parent (shell/Router puts it in the
 * area between the top bar and the bottom strip, so the haze stays off their text) and draws nothing while
 * the Map view is up, which has its own edge.
 */
export function EdgeGlow() {
  const glow = useAlarmGlow();
  const hidden = useSyncExternalStore(subMapView, getMapView, getMapView);
  if (!glow || hidden) return null;
  return (
    <>
      <style>{'@keyframes kit-pulse { 50% { opacity: 0.35 } }'}</style>
      <div data-testid="edge-glow" aria-hidden style={{ position: 'absolute', inset: 0, zIndex: 15, pointerEvents: 'none',
        boxShadow: `inset 0 0 0 4px ${glow.colour}, inset 0 0 70px ${glow.colour}`, animation: glow.pulse ? 'kit-pulse 1s ease-in-out infinite' : undefined }} />
    </>
  );
}
