/**
 * The small timeline of one event: RPM with the idle target, throttle and MAP
 * from 10 s before to 5 s after it (F3 Events, inside the chosen event's panel).
 * Lines keep one thickness and labels one readable size however the drawing is
 * stretched; each lane's name wears its line's colour; the event's moment is a
 * thick alarm line with an arrow head at both ends. Words that can lie on a
 * line are outlined in the figure's own ground (theme bg); the "no ECU data"
 * words sit to the left of the event's line, not across it.
 */
import { useEffect, useRef, useState, type RefObject, type SVGProps } from 'react';
import type { LoadedDrive } from '../../core/types';
import { valueAt } from '../../core/analysis/cursors';
import { searchSorted } from '../../core/analysis/series';
import { FONTS, type Theme } from '../theme';
import { TYPE } from '../kit';
import { num } from '../replay/channels';
import type { DriveEvent } from './detect';

export const BEFORE_S = 10;
export const AFTER_S = 5;
const VW = 760, VH = 330;
const X1 = 750;
const TICKS = [-10, -6, -3, 0, 3];

type S = { t: Float64Array; v: Float64Array };

/** Samples of s in [a, b], at most `max` of them (every k-th, keeping the extremes of each stride). */
export function windowPoints(s: S | undefined, a: number, b: number, max = 400): [number, number][] {
  if (!s) return [];
  const i0 = Math.max(0, searchSorted(s.t, a) - 1), i1 = Math.min(s.t.length, searchSorted(s.t, b, 'right') + 1);
  const n = i1 - i0;
  const stride = Math.max(1, Math.ceil(n / max));
  const out: [number, number][] = [];
  for (let i = i0; i < i1; i += stride) {
    let lo = i, hi = i;
    for (let j = i; j < Math.min(i + stride, i1); j++) {
      if (s.v[j]! < s.v[lo]!) lo = j;
      if (s.v[j]! > s.v[hi]!) hi = j;
    }
    const pick = lo === hi ? [lo] : lo < hi ? [lo, hi] : [hi, lo];
    for (const j of pick) if (Number.isFinite(s.v[j]!)) out.push([s.t[j]!, s.v[j]!]);
  }
  return out;
}

function extent(pts: [number, number][], extra: number[] = []): [number, number] {
  let lo = Infinity, hi = -Infinity;
  for (const [, v] of pts) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (const v of extra) if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  return Number.isFinite(lo) ? [lo, hi] : [0, 1];
}

/** The figure stretches the 760 x 330 drawing to its box (preserveAspectRatio
 *  none). This gives `f`, the vertical factor that puts text back to the
 *  horizontal scale so labels are never squashed, and `sx`, screen pixels per
 *  drawing unit across, so a label can be given a size in real pixels. */
function useStretch(): [RefObject<SVGSVGElement>, number, number] {
  const ref = useRef<SVGSVGElement>(null);
  const [m, setM] = useState<{ f: number; sx: number }>({ f: 1, sx: 1 });
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!(w > 0 && h > 0)) return;
      const sx = w / VW, f = sx / (h / VH);
      setM((p) => (Math.abs(p.f - f) < 0.002 && Math.abs(p.sx - sx) < 0.002 ? p : { f, sx }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, m.f, m.sx];
}

/** SVG text scaled by f vertically about its own baseline point. */
function Txt({ x, y, f, ...rest }: SVGProps<SVGTextElement> & { x: number; y: number; f: number }) {
  return <text x={x} y={y} transform={f === 1 ? undefined : `translate(0 ${y}) scale(1 ${f.toFixed(4)}) translate(0 ${-y})`} {...rest} />;
}

/** A line as thick on the screen as its strokeWidth says, whatever the stretch. */
const FIXED = { vectorEffect: 'non-scaling-stroke' } as const;

export function Timeline({ drive, event: e, theme: c }: { drive: LoadedDrive; event: DriveEvent; theme: Theme }) {
  const [ref, f, sx] = useStretch();
  // label size in drawing units for TYPE.label on the screen; the lane names get the room they need
  const fs = TYPE.label / sx, fsBig = TYPE.body / sx;
  const X0 = Math.max(90, Math.round(12 + fs * 4.7));
  const a = e.t - BEFORE_S, b = e.t + AFTER_S;
  const x = (tt: number) => X0 + ((tt - a) / (b - a)) * (X1 - X0);
  const s = drive.series;
  const rpm = windowPoints(s.rpm, a, b), tps = windowPoints(s.tps, a, b), map = windowPoints(s.map, a, b);
  const target = s.idle_target ? valueAt(s.idle_target, e.t) : NaN;
  const [rlo0, rhi0] = extent(rpm, [target]);
  const rlo = Math.max(0, rlo0 - 100), rhi = rhi0 + 100;
  const yr = (v: number) => 140 - ((v - rlo) / (rhi - rlo || 1)) * 120;
  const tmax = Math.max(20, extent(tps)[1]);
  const yt = (v: number) => 200 - (v / tmax) * 40;
  const [mlo, mhi] = extent(map);
  const ym = (v: number) => 290 - ((v - (mlo - 5)) / (mhi - mlo + 10 || 1)) * 60;
  const line = (pts: [number, number][], y: (v: number) => number) =>
    pts.filter(([tt]) => tt >= a && tt <= b).map(([tt, v]) => `${x(tt).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const danger = [Math.max(rlo, 400), Math.min(rhi, 600)];
  const low = rpm.reduce<[number, number] | null>((m, p) => (p[0] >= e.t - 1.5 && p[0] <= e.t + 1.5 && (!m || p[1] < m[1]) ? p : m), null);
  const lowPt = e.kind === 'near_stall' || e.kind === 'stall' ? low : null;

  // sizes of the marks in drawing units, so they are the same shape on the screen at any stretch
  const ux = 1 / sx, uy = f / sx;
  const xe = x(e.t);
  const head = (y: number, dir: 1 | -1) => `M ${xe - 7 * ux} ${y} L ${xe + 7 * ux} ${y} L ${xe} ${y + dir * 11 * uy} Z`;
  const halo = { stroke: c.bg, strokeWidth: 4 * ux, paintOrder: 'stroke', strokeLinejoin: 'round' } as const;
  const series = { fill: 'none', strokeWidth: 3.5, strokeLinejoin: 'round', strokeLinecap: 'round', ...FIXED } as const;
  const lanes: [string, number, string][] = [['RPM', 40, c.series[0]], ['Throttle', 175, c.series[1]], ['MAP', 255, c.series[2]]];

  return (
    <svg ref={ref} viewBox={`0 0 ${VW} ${VH}`} width="100%" height="100%" preserveAspectRatio="none" role="img"
      aria-label={`RPM, idle target, throttle and MAP from ${BEFORE_S} s before to ${AFTER_S} s after the event`}>
      <g stroke={c.line} strokeWidth="1">
        {TICKS.map((k) => (k === 0 ? null : <line key={k} x1={x(e.t + k)} y1="10" x2={x(e.t + k)} y2="300" {...FIXED} />))}
      </g>
      {e.t1 > e.t + 0.2 && e.kind === 'dropout' && (
        <rect data-testid="silence" x={xe} y="10" width={Math.max(2, x(Math.min(b, e.t1)) - xe)} height="290" fill={c.series[2]} opacity="0.18" />
      )}
      {danger[1]! > danger[0]! && <rect x={X0} y={yr(danger[1]!)} width={X1 - X0} height={yr(danger[0]!) - yr(danger[1]!)} fill={c.warn} opacity="0.3" />}
      {/* each lane's name in its line's colour, with a bar of that colour before it */}
      {lanes.map(([name, y, colour]) => (
        <g key={name}>
          <rect x={0} y={y - fs * f * 0.82} width={4 * ux} height={fs * f * 0.95} fill={colour} />
          <Txt f={f} x={10 * ux} y={y} fontFamily={FONTS.sans} fontSize={fs} fontWeight="800" fill={colour}>{name}</Txt>
        </g>
      ))}
      <line x1={X0} y1="200" x2={X1} y2="200" stroke={c.rule} strokeWidth="1" {...FIXED} />
      <line x1={X0} y1="290" x2={X1} y2="290" stroke={c.rule} strokeWidth="1" {...FIXED} />
      {Number.isFinite(target) && <line x1={X0} y1={yr(target)} x2={X1} y2={yr(target)} stroke={c.fg} strokeWidth="2" strokeDasharray="7 5" {...FIXED} />}
      {/* the event's moment */}
      <line x1={xe} y1="10" x2={xe} y2="300" stroke={c.alarm} strokeWidth="3" {...FIXED} />
      <path d={head(4, 1)} fill={c.alarm} />
      <path d={head(306, -1)} fill={c.alarm} />
      <polyline data-testid="tl-rpm" points={line(rpm, yr)} stroke={c.series[0]} {...series} />
      <polyline data-testid="tl-tps" points={line(tps, yt)} stroke={c.series[1]} {...series} />
      <polyline data-testid="tl-map" points={line(map, ym)} stroke={c.series[2]} {...series} />
      {Number.isFinite(target) && (
        <Txt f={f} x={X1 - 2} y={yr(target) - 6 * uy} textAnchor="end" fontFamily={FONTS.mono} fontSize={fs} fontWeight="700" fill={c.fg} {...halo}>target {num(target)}</Txt>
      )}
      {lowPt && (
        <>
          <ellipse cx={x(lowPt[0])} cy={yr(lowPt[1])} rx={5 * ux} ry={5 * uy} fill={c.alarm} stroke={c.bg} strokeWidth="2" {...FIXED} />
          <Txt f={f} x={x(lowPt[0]) + 9 * ux} y={yr(lowPt[1]) + fs * f * 1.1} fontFamily={FONTS.mono} fontSize={fs} fontWeight="800" fill={c.alarm} {...halo}>{num(lowPt[1])}</Txt>
        </>
      )}
      <g fontFamily={FONTS.mono} fontSize={fs}>
        {TICKS.map((k) => (
          <Txt f={f} key={k} x={x(e.t + k)} y={VH - 5} textAnchor="middle" fontWeight={k === 0 ? 800 : 600} fill={k === 0 ? c.alarm : c.fg}>
            {k === -10 ? '−10 s' : k < 0 ? `−${-k}` : k > 0 ? `+${k}` : '0'}
          </Txt>
        ))}
      </g>
      {!rpm.length && <Txt f={f} x={xe - 12 * ux} y={90} textAnchor="end" fontFamily={FONTS.sans} fontSize={fsBig} fontWeight="700" fill={c.fg2} {...halo}>no ECU data around this moment</Txt>}
    </svg>
  );
}
