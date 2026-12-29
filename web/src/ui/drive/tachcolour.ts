/**
 * The tach arc's colour says where the revs are: it warms up as they climb,
 * turns green where to shift, red from the redline.
 */
import type { Theme } from '../theme';

/** D16Y8: most power at about 6600 rpm, redline 6800. */
export const SHIFT_FROM = 6200;
export const REDLINE = 6800;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function mix(a: string, b: string, f: number): string {
  const x = rgb(a), y = rgb(b);
  return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * f).toString(16).padStart(2, '0')).join('')}`;
}

export function tachColour(rpm: number, t: Theme): string {
  if (rpm >= REDLINE) return t.alarm;
  if (rpm >= SHIFT_FROM) return t.ok;
  const stops: [number, string][] = [[800, t.series[2]!], [3000, t.accent], [4500, t.livePoint], [5600, t.warn]];
  if (rpm <= stops[0]![0]) return stops[0]![1];
  for (let i = 1; i < stops.length; i++) {
    const [r0, c0] = stops[i - 1]!, [r1, c1] = stops[i]!;
    if (rpm < r1) return mix(c0, c1, (rpm - r0) / (r1 - r0));
  }
  return t.warn;
}
