/**
 * g-g diagram: lateral against longitudinal g at the cursor, with a 5 s trail.
 * Drawn on its panel's own fill (the 0.4.0 look): a sunk dial with rings at
 * 0.5 g and 1 g, the trail in the accent colour, the live dot in the theme's
 * livePoint with a light ring as on the map, and the two figures in mono in
 * the lower corners. The dot is held inside the box however hard the car pulls.
 *
 * Sizes are in the 200 x 200 drawing's units. The panel is about 175 px on
 * the radio, so the text is set larger than TYPE.label to come out at that
 * size on the screen.
 */
import type { LoadedDrive } from '../../core/types';
import { valueAt } from '../../core/analysis/cursors';
import { FONTS, type Theme } from '../theme';

export const TRAIL_S = 5;
const R = 70;                 // px per g
const CX = 100, CY = 112;     // the dial's centre in the 200 x 200 box
const LIMIT = 1.2;            // g shown before a point is held at the edge
const EDGE = 10;              // the dot (r 7 and its ring) stays this far inside the box
// text sizes in drawing units: words, small caps over the figures, the figures
const FS = 15.5, FS_SMALL = 14, FS_FIG = 18;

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
const inBox = (p: number) => Math.max(EDGE, Math.min(200 - EDGE, p));
/** Two decimals with the sign of the rounded figure: −0.004 reads +0.00, not −0.00. */
const signed = (v: number) => { const r = Number(v.toFixed(2)); return `${r < 0 ? '−' : '+'}${Math.abs(r).toFixed(2)}`; };

export function GG({ drive, t, theme: c }: { drive: LoadedDrive; t: number; theme: Theme }) {
  const pts = ggPoints(drive, t);
  const px = ([x, y]: [number, number]) => [inBox(CX + clamp(x) * R), inBox(CY - clamp(y) * R)];
  const now = pts.length ? pts[pts.length - 1]! : null;
  const last = now ? px(now) : null;
  // text sits on the trail at times: an outline in the colour behind it keeps it readable
  const halo = { stroke: c.panel, strokeWidth: 3.5, paintOrder: 'stroke', strokeLinejoin: 'round' } as const;
  const haloDial = { ...halo, stroke: c.sunk } as const;     // for words inside the dial
  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" role="img" aria-label="g-g diagram: lateral against longitudinal g, current point and the last 5 seconds"
      style={{ display: 'block' }}>
      <circle cx={CX} cy={CY} r={R} fill={c.sunk} stroke={c.rule} strokeWidth="1.5" />
      <circle cx={CX} cy={CY} r={R / 2} fill="none" stroke={c.line} strokeWidth="1" />
      <line x1={CX - R - 8} y1={CY} x2={CX + R + 8} y2={CY} stroke={c.line} />
      <line x1={CX} y1={CY - R - 8} x2={CX} y2={CY + R + 8} stroke={c.line} />

      {pts.length > 1 && <polyline data-testid="gg-trail" points={pts.map((p) => px(p).join(',')).join(' ')} fill="none" stroke={c.accent} strokeWidth="2.5"
        strokeLinejoin="round" strokeLinecap="round" />}

      <g fontFamily={FONTS.sans} fontSize={FS} fontWeight="800" fill={c.fg2} {...halo}>
        <text x="6" y="18" fill={c.fg} letterSpacing="0.04em">g-g · 5 s trail</text>
        <text x={CX + 5} y={CY - R - 5}>accel</text>
        {/* under the 0.5 g ring, clear of it and of the axes */}
        <text x={CX + 5} y={CY + R / 2 + 16} fontSize={FS_SMALL} {...haloDial}>0.5 g</text>
      </g>

      {last && <circle cx={last[0]} cy={last[1]} r="13" fill={c.livePoint} opacity="0.18" />}
      {last && <circle data-testid="gg-now" cx={last[0]} cy={last[1]} r="7" fill={c.livePoint} stroke={c.fg} strokeWidth="2.5" />}

      {now && (
        <g {...halo}>
          <text x="6" y="178" fontFamily={FONTS.sans} fontSize={FS_SMALL} fontWeight="800" letterSpacing="0.06em" fill={c.fg2}>LAT</text>
          <text x="6" y="196" fontFamily={FONTS.mono} fontSize={FS_FIG} fontWeight="800" letterSpacing="-0.03em" fill={c.fg}>{signed(now[0])}</text>
          <text x="194" y="178" textAnchor="end" fontFamily={FONTS.sans} fontSize={FS_SMALL} fontWeight="800" letterSpacing="0.06em" fill={c.fg2}>LONG</text>
          <text x="194" y="196" textAnchor="end" fontFamily={FONTS.mono} fontSize={FS_FIG} fontWeight="800" letterSpacing="-0.03em" fill={c.fg}>{signed(now[1])}</text>
        </g>
      )}
      {!pts.length && <text x={CX} y={CY - 14} textAnchor="middle" fontSize={FS} fontWeight="700" fill={c.fg2} fontFamily={FONTS.sans} {...haloDial}>no accel / GPS here</text>}
    </svg>
  );
}
