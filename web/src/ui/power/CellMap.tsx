/**
 * Time in cell (the old Map 3D, drawn flat): the RPM x MAP grid, each cell
 * coloured by the samples logged there (log scale) or by the mean injector
 * time, ignition or fuel trim. Grey = no samples in that cell yet.
 *
 * The colours come from the theme: a dim violet (low) through violet and
 * cyan to the warn yellow (high), each step lighter than the one before, so
 * the ramp reads by lightness alone (no green against orange); fuel trim runs
 * cyan (rich) to orange (lean) around a muted middle. The cell under the
 * pointer or the finger is outlined in the theme's live point colour and its
 * two axis labels light up with it.
 * The grid sits in a panel (kit) and the axis labels are never under
 * TYPE.label.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { INK, Seg, TYPE, panelStyle, useChrome } from '../kit';
import { DRACULA, FONTS, type Theme } from '../theme';
import { CELL_KEYS, cellValue, coverage, type CellKey, type CellMap } from './cells';

type RGB = [number, number, number];

function rgb(hex: string): RGB {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
}
function hex(c: RGB): string {
  return '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}
function mix(a: string, b: string, f: number): string {
  const x = rgb(a), y = rgb(b);
  return hex([0, 1, 2].map((k) => x[k]! + (y[k]! - x[k]!) * f) as RGB);
}

/** Low to high, lighter at every step: a dim violet, the theme's violet, its cyan, the warn yellow. */
export function seqStops(t: Theme): string[] {
  return [mix(t.panel, t.series[0], 0.45), t.series[0], t.series[2], t.warn];
}
/** Fuel trim: cyan = rich, a muted middle at 0, orange = lean. */
export function divStops(t: Theme): string[] {
  // the half steps keep most of their own colour: a small lean trim must still read as orange, not grey
  return [t.series[2], mix(t.series[2], t.rule, 0.38), t.rule, mix(t.series[4], t.rule, 0.38), t.series[4]];
}
/** A point on a ramp of colour stops, f in 0..1. */
function along(stops: string[], f: number): string {
  const x = Math.min(1, Math.max(0, Number.isFinite(f) ? f : 0)) * (stops.length - 1);
  const i = Math.min(Math.trunc(x), stops.length - 2);
  return mix(stops[i]!, stops[i + 1]!, x - i);
}

/** The fill for a cell's value on `stops` (null = nothing logged there): samples on a log scale, the rest over the key's range. */
function fillOf(v: number, key: CellKey, maxHits: number, stops: string[]): string | null {
  if (!Number.isFinite(v) || (key === 'hits' && v <= 0)) return null;
  if (key === 'hits') return along(stops, Math.log(v) / Math.log(Math.max(2, maxHits)));
  const range = CELL_KEYS.find((k) => k.key === key)?.range;
  return range ? along(stops, (v - range[0]) / (range[1] - range[0])) : null;
}
const stopsFor = (key: CellKey, t: Theme) => (key === 'trim' ? divStops(t) : seqStops(t));

export function cellColour(cells: CellMap, key: CellKey, j: number, i: number, maxHits: number, t: Theme = DRACULA): string | null {
  return fillOf(cellValue(cells, key, j, i), key, maxHits, stopsFor(key, t));
}

const rpmText = (r: number) => (r >= 1000 ? `${(r / 1000).toFixed(1)}k` : String(r));

export default function CellView({ t, cells, title }: { t: Theme; cells: CellMap; title: string }) {
  const ch = useChrome();
  const [key, setKey] = useState<CellKey>('hits');
  const [hover, setHover] = useState<[number, number] | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 400 });
  const maxHits = useMemo(() => Math.max(1, ...cells.hits.flat()), [cells]);
  const cov = useMemo(() => coverage(cells), [cells]);
  const ny = cells.mapAxis.length, nx = cells.rpmAxis.length;
  // room for the axis labels: bigger letters for a finger's screen
  const tick = ch.touch ? TYPE.body : TYPE.label;
  const padL = ch.touch ? 68 : 60, padR = 12, padT = 10, padB = ch.touch ? 52 : 46;

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth || 800, h: el.clientHeight || 400 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext?.('2d');
    if (!c || !ctx) return;
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
    c.width = size.w * dpr; c.height = size.h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    const cw = (size.w - padL - padR) / nx, chh = (size.h - padT - padB) / ny;
    const stops = stopsFor(key, t);
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const x = padL + i * cw, y = padT + (ny - 1 - j) * chh;
        ctx.fillStyle = fillOf(cellValue(cells, key, j, i), key, maxHits, stops) ?? t.sunk;
        ctx.fillRect(x + 1, y + 1, cw - 2, chh - 2);
      }
    }
    // the cell under the pointer: a dark line under the live point colour so it shows on any fill
    if (hover) {
      const x = padL + hover[1] * cw, y = padT + (ny - 1 - hover[0]) * chh;
      ctx.strokeStyle = INK; ctx.lineWidth = 5;
      ctx.strokeRect(x + 0.5, y + 0.5, cw - 1, chh - 1);
      ctx.strokeStyle = t.livePoint; ctx.lineWidth = 3;
      ctx.strokeRect(x + 0.5, y + 0.5, cw - 1, chh - 1);
    }
    const plain = `700 ${tick}px ${FONTS.mono}`, lit = `800 ${tick}px ${FONTS.mono}`;
    // rpm labels: as many as fit without touching; the pointed column always shows
    ctx.font = plain;
    ctx.textAlign = 'center';
    const widest = Math.max(...cells.rpmAxis.map((r) => ctx.measureText(rpmText(r)).width), 1);
    const step = Math.max(1, Math.ceil((widest + 10) / Math.max(1, cw)));
    const hi = hover ? hover[1] : -1, hj = hover ? hover[0] : -1;
    cells.rpmAxis.forEach((r, i) => {
      const on = i === hi;
      if (!on && (i % step !== 0 || (hi >= 0 && Math.abs(i - hi) < step))) return;
      ctx.font = on ? lit : plain;
      ctx.fillStyle = on ? t.livePoint : t.fg;
      ctx.fillText(rpmText(r), padL + (i + 0.5) * cw, size.h - padB + tick + 5);
    });
    ctx.textAlign = 'right';
    const rowStep = Math.max(1, Math.ceil((tick + 2) / Math.max(1, chh)));
    cells.mapAxis.forEach((m, j) => {
      const on = j === hj;
      if (!on && (j % rowStep !== 0 || (hj >= 0 && Math.abs(j - hj) < rowStep))) return;
      ctx.font = on ? lit : plain;
      ctx.fillStyle = on ? t.livePoint : t.fg;
      ctx.fillText(String(m), padL - 8, padT + (ny - 1 - j + 0.5) * chh + tick * 0.36);
    });
    ctx.fillStyle = t.fg2;
    ctx.font = `800 ${TYPE.label}px ${FONTS.sans}`;
    ctx.textAlign = 'center';
    ctx.fillText('engine rpm', padL + (size.w - padL - padR) / 2, size.h - 7);
    ctx.save();
    ctx.translate(TYPE.label + 2, padT + (size.h - padT - padB) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('MAP kPa', 0, 0);
    ctx.restore();
  }, [cells, key, hover, size, t, maxHits, nx, ny, tick, padB, padL, padR, padT]);

  // a mouse points, a finger taps or slides: both show the cell's figures
  const onPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const cw = (size.w - padL - padR) / nx, chh = (size.h - padT - padB) / ny;
    const i = Math.floor((e.clientX - r.left - padL) / cw);
    const j = ny - 1 - Math.floor((e.clientY - r.top - padT) / chh);
    setHover(i >= 0 && i < nx && j >= 0 && j < ny ? [j, i] : null);
  };

  const spec = CELL_KEYS.find((k) => k.key === key)!;
  const ramp = stopsFor(key, t);
  const legend = key === 'hits' ? ['1', String(Math.round(Math.sqrt(maxHits))), String(maxHits)]
    : key === 'trim' ? ['−12 % rich', '0', '+12 % lean'] : [String(spec.range![0]), String((spec.range![0] + spec.range![1]) / 2), String(spec.range![1])];
  const hv = hover ? cellValue(cells, key, hover[0], hover[1]) : NaN;
  const hits = hover ? cells.hits[hover[0]]![hover[1]]! : 0;
  const pill = { display: 'flex', alignItems: 'center', gap: 8, minHeight: ch.touch ? 40 : 30, padding: '2px 12px', background: t.sunk, boxSizing: 'border-box' as const };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: ch.gap, height: '100%', minHeight: 0 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <Seg t={t} tabs wrap label="Colour cells by" items={CELL_KEYS.map((k) => [k.key, k.label] as [CellKey, string])} value={key} onChange={setKey} />
        <div style={{ flexGrow: 1 }} />
        <span style={{ ...pill, fontSize: TYPE.label, fontWeight: 700, borderLeft: `4px solid ${t.accent}` }} data-testid="cell-coverage">Cells with data <b style={{ fontFamily: FONTS.mono, fontSize: TYPE.body, fontWeight: 800, letterSpacing: '-0.02em' }}>{cov.seen} / {cov.total}</b></span>
      </div>
      <figure ref={box} style={{ ...panelStyle(t, { cut: false }), margin: 0, flexGrow: 1, minHeight: 0, position: 'relative' }}>
        <canvas ref={canvas} role="img" aria-label={`${title}: ${spec.label} per RPM × MAP cell`} onPointerDown={onPoint} onPointerMove={onPoint}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHover(null); }}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'manipulation' }} />
      </figure>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', fontSize: TYPE.label, fontWeight: 600, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, width: 280 }}>
          <div style={{ height: 16, background: `linear-gradient(90deg, ${ramp.join(', ')})`, border: `1px solid ${t.line}` }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: TYPE.label, fontWeight: 700 }}>{legend.map((l, k) => <span key={k}>{l}</span>)}</div>
        </div>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: t.fg2 }}><span style={{ width: 16, height: 16, background: t.sunk, border: `1px solid ${t.rule}`, flexShrink: 0 }} />grey = no samples logged in that cell yet</span>
        <div style={{ flexGrow: 1 }} />
        <span style={{ ...pill, fontFamily: FONTS.mono, fontSize: TYPE.body, fontWeight: 800, letterSpacing: '-0.02em', color: hover ? t.fg : t.fg2, borderLeft: `4px solid ${hover ? t.livePoint : t.line}` }} aria-live="polite">
          {hover ? `${cells.rpmAxis[hover[1]]} rpm · ${cells.mapAxis[hover[0]]} kPa · ${hits} samples${key !== 'hits' ? ` · ${Number.isFinite(hv) ? hv.toFixed(spec.decimals) : '---'} ${spec.units}` : ''}` : 'point at a cell'}
        </span>
      </div>
    </div>
  );
}
