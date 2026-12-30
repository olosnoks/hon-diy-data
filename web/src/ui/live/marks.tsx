/**
 * Small marks shared by the tiles (paint.py marker / shape): the verified /
 * unverified box, the warn triangle and alarm octagon (shape + colour, never
 * colour alone), and the sparkline (a line with a soft fill of its own
 * colour under it). Drawing only: no state, no work beyond one pass over
 * the history.
 */
import type { CSSProperties } from 'react';
import type { History } from '../../core/session';

export function VerifiedMark({ verified, size = 9, ink, okColor, unvColor }: {
  verified: boolean; size?: number; ink?: string; okColor: string; unvColor: string;
}) {
  const base: CSSProperties = { flexShrink: 0, display: 'inline-block' };
  if (verified) {
    return <span role="img" aria-label="verified" title="address verified" data-mark="verified"
      style={{ ...base, width: size, height: size, background: ink ?? okColor }} />;
  }
  // Hollow box, a little smaller than the filled one; its line is inside the size (border-box) and gets
  // heavier on the big tiles.
  const s = Math.round(size * 0.78);
  const line = size >= 16 ? 2 : 1;
  return <span role="img" aria-label="unverified" title="address unverified" data-mark="unverified"
    style={{ ...base, boxSizing: 'border-box', width: s, height: s, border: `${line}px solid ${ink ?? unvColor}` }} />;
}

/** Warn = triangle, alarm = octagon. From 16 px up an exclamation mark is cut out of the shape (the fill behind shows through). */
export function LevelIcon({ level, size = 12, color, blink }: { level: 1 | 2; size?: number; color: string; blink?: boolean }) {
  const shape = level === 2 ? 'M5 0H11L16 5V11L11 16H5L0 11V5Z' : 'M8 0L16 15H0Z';
  // The mark: a stem and a dot, drawn as holes (evenodd). Too fine to read under 16 px, so left out there.
  const mark = level === 2 ? 'M7 3.5H9V9.5H7ZM7 11H9V13H7Z' : 'M7.1 5.5H8.9V10.5H7.1ZM7.1 11.6H8.9V13.4H7.1Z';
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" role="img" aria-label={level === 2 ? 'alarm' : 'warning'}
      className={blink ? 'hl-blink' : undefined} style={{ flexShrink: 0 }} shapeRendering="geometricPrecision">
      <path d={size >= 16 ? `${shape}${mark}` : shape} fill={color} fillRule="evenodd" />
    </svg>
  );
}

/** Last 60 s as a polyline over a soft fill of the same colour; gaps (null) hold the previous point. */
export function Sparkline({ history, width = 100, height = 14, color, flag = false, fill = false }: {
  history: History | undefined; width?: number; height?: number; color: string; flag?: boolean;
  /** Stretch to the parent's height (the parent must be position: relative with a height). */
  fill?: boolean;
}) {
  const v = history?.v ?? [];
  const good = v.filter((x): x is number => x !== null && Number.isFinite(x));
  const box: CSSProperties = fill ? { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' } : {};
  if (good.length < 2) return <svg width="100%" height={fill ? '100%' : height} aria-hidden style={box} />;
  let lo = Math.min(...good);
  let hi = Math.max(...good);
  if (flag) { lo = 0; hi = 1; }
  const span = hi - lo || 1;
  const n = Math.max(v.length - 1, 1);
  let last = good[0]!;
  const pts = v.map((x, i) => {
    if (x !== null && Number.isFinite(x)) last = x;
    const y = height - 2 - ((last - lo) / span) * (height - 4);
    return `${((i / n) * width).toFixed(1)},${y.toFixed(1)}`;
  });
  const line = pts.join(' ');
  return (
    <svg width="100%" height={fill ? '100%' : height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden
      style={{ display: 'block', overflow: 'visible', ...box }}>
      <polygon points={`0,${height} ${line} ${width},${height}`} fill={color} fillOpacity={0.14} stroke="none" />
      <polyline points={line} fill="none" stroke={color} strokeWidth={1.5}
        strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** 45 degree hatch for stale / no data (paint.py hatch_brush). */
export function hatch(panel: string, sunk: string): string {
  return `repeating-linear-gradient(135deg, ${panel} 0 8px, ${sunk} 8px 16px)`;
}
