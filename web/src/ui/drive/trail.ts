/** Where this session has driven, for the HUD's trail: position and rpm, a point every 8 m, the last 1500. */
import { useSession } from '../../core/session';

export interface TrailPoint { lat: number; lon: number; rpm: number }
export const TRAIL_MAX = 1500;
const STEP_M = 8;
const points: TrailPoint[] = [];
let version = 0;
let on = false;

export function addTrail(lat: number, lon: number, rpm: number): boolean {
  const p = points[points.length - 1];
  if (p && Math.hypot((lat - p.lat) * 111320, (lon - p.lon) * 111320 * Math.cos((lat * Math.PI) / 180)) < STEP_M) return false;
  points.push({ lat, lon, rpm });
  if (points.length > TRAIL_MAX) points.shift();
  version++;
  return true;
}
export const trailVersion = (): number => version;
export function clearTrail(): void { points.length = 0; version++; }

/** From the first Drive screen on, also while other screens are up. */
export function recordTrail(): void {
  if (on) return;
  on = true;
  useSession.subscribe((s, prev) => {
    if (s.gps !== prev.gps && s.gps.source !== '' && s.gps.lat !== null && s.gps.lon !== null) addTrail(s.gps.lat, s.gps.lon, s.channels.rpm?.value ?? 0);
  });
}

/** Lines of one colour band each: 0 cruising, 1 working, 2 pulling, 3 near the redline. */
export const band = (rpm: number): number => (rpm < 2500 ? 0 : rpm < 4000 ? 1 : rpm < 5500 ? 2 : 3);

export function trailGeojson(pts: readonly TrailPoint[] = points): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  let line: [number, number][] = [];
  let at = -1;
  const end = () => { if (line.length > 1) features.push({ type: 'Feature', properties: { band: at }, geometry: { type: 'LineString', coordinates: line } }); };
  pts.forEach((p, i) => {
    const prev = pts[i - 1];
    const jump = prev && Math.hypot(p.lat - prev.lat, p.lon - prev.lon) > 0.005;      // a lost fix: no line across town
    const b = band(p.rpm);
    if (b !== at || jump) {
      end();
      line = prev && !jump ? [[prev.lon, prev.lat]] : [];
      at = b;
    }
    line.push([p.lon, p.lat]);
  });
  end();
  return { type: 'FeatureCollection', features };
}
