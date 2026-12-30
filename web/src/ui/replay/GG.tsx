/**
 * g-g diagram: lateral against longitudinal g at the cursor, with a 5 s trail.
 * Drawn as one square panel (the 0.4.0 look): a soft panel fill, a sunk dial
 * with rings at 0.5 g and 1 g, the trail in the accent colour, the live dot
 * in the theme's livePoint with a light ring as on the map, and the two
 * figures in mono in the lower corners.
 */
import type { LoadedDrive } from '../../core/types';
import { valueAt } from '../../core/analysis/cursors';
import { FONTS, type Theme } from '../theme';
import { TYPE } from '../kit';

export const TRAIL_S = 5;
const R = 70;                 // px per g
const CX = 100, CY = 112;     // the dial's centre in the 200 x 200 box
const LIMIT = 1.2;            // g shown before a point is held at the edge

/** [lat g, long g] every 0.1 s over the trail ending at t (drive time); NaN skipped. */
export function ggPoints(drive: LoadedDrive, t: number, trail = TRAIL_S): [number, number][] {
  const lat = drive.series.lat_g, lon = drive.series.accel_g;
  if (!lat || !lon) return [];
  const out: [number, number][] = [];
  for (let k = Math.round(trail * 10); k >= 0; k--) {
    const tt = t - k / 10;
    const x = valueAt(lat, tt, 'linear'), y = valueAt(lon, tt, 'linear');
    if (Number.isFinite(x) && Number.isFinite(y)) out.push([x, y]);
  }
  return out;
}

const clamp = (v: number) => Math.max(-LIMIT, Math.min(LIMIT, v));
const signed = (v: number) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`;

export function GG({ drive, t, theme: c }: { drive: LoadedDrive; t: number; theme: Theme }) {
  const pts = ggPoints(drive, t);
  const px = ([x, y]: [number, number]) => [CX + clamp(x) * R, CY - clamp(y) * R];
  const now = pts.length ? pts[pts.length - 1]! : null;
  const last = now ? px(now) : null;
  // text sits on the trail at times: a panel-coloured outline keeps it readable
  const halo = { stroke: c.panel, strokeWidth: 3.5, paintOrder: 'stroke', strokeLinejoin: 'round' } as const;
  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" role="img" aria-label="g-g diagram: lateral against longitudinal g, current point and the last 5 seconds"
      style={{ display: 'block' }}>
      <defs>
        <linearGradient id="gg-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.sunk} /><stop offset="0.46" stopColor={c.panel} />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="200" height="200" fill="url(#gg-fill)" />
      <rect x="6" y="22" width="24" height="2.5" fill={c.accent} />

      <circle cx={CX} cy={CY} r={R} fill={c.sunk} stroke={c.rule} strokeWidth="1.5" />
      <circle cx={CX} cy={CY} r={R / 2} fill="none" stroke={c.line} strokeWidth="1" />
      <line x1={CX - R - 8} y1={CY} x2={CX + R + 8} y2={CY} stroke={c.line} />
      <line x1={CX} y1={CY - R - 8} x2={CX} y2={CY + R + 8} stroke={c.line} />

      {pts.length > 1 && <polyline data-testid="gg-trail" points={pts.map((p) => px(p).join(',')).join(' ')} fill="none" stroke={c.accent} strokeWidth="2.5"
        strokeLinejoin="round" strokeLinecap="round" />}

      <g fontFamily={FONTS.sans} fontSize={TYPE.label} fontWeight="800" fill={c.fg2} {...halo}>
        <text x="6" y="17" fill={c.fg} letterSpacing="0.04em">g-g · 5 s trail</text>
        <text x={CX + R / 2 + 3} y={CY - 4}>0.5 g</text>
        <text x={CX + 5} y={CY - R - 5}>accel</text>
      </g>

      {last && <circle cx={last[0]} cy={last[1]} r="13" fill={c.livePoint} opacity="0.18" />}
      {last && <circle data-testid="gg-now" cx={last[0]} cy={last[1]} r="7" fill={c.livePoint} stroke={c.fg} strokeWidth="2.5" />}

      {now && (
        <g {...halo}>
          <text x="6" y="181" fontFamily={FONTS.sans} fontSize={TYPE.tiny} fontWeight="800" letterSpacing="0.06em" fill={c.fg2}>LAT</text>
          <text x="6" y="196" fontFamily={FONTS.mono} fontSize="15" fontWeight="800" letterSpacing="-0.03em" fill={c.fg}>{signed(now[0])}</text>
          <text x="194" y="181" textAnchor="end" fontFamily={FONTS.sans} fontSize={TYPE.tiny} fontWeight="800" letterSpacing="0.06em" fill={c.fg2}>LONG</text>
          <text x="194" y="196" textAnchor="end" fontFamily={FONTS.mono} fontSize="15" fontWeight="800" letterSpacing="-0.03em" fill={c.fg}>{signed(now[1])}</text>
        </g>
      )}
      {!pts.length && <text x={CX} y={CY + 38} textAnchor="middle" fontSize={TYPE.label} fontWeight="700" fill={c.fg2} fontFamily={FONTS.sans} {...halo}>no accel / GPS here</text>}
    </svg>
  );
}
