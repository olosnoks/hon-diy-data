/**
 * Where the car is on the map between GPS fixes (one a second): it rolls on
 * along its heading at its speed, and the error against each new fix is taken
 * out smoothly instead of in a jump. Also the camera: closer in town, further
 * out and lower on the highway. Pure, so it can be tested.
 */
export interface Fix { lat: number; lon: number; heading: number | null; kmh: number; atMs: number }
export interface Pose { lat: number; lon: number; heading: number }

const M_PER_DEG = 111320;
/** Roll on for this long after the last fix at most (a tunnel, a lost fix). */
const ROLL_S = 3;
/** The error halves in this time. */
const SETTLE_S = 0.35;
/** Slower than this a GPS heading is noise. */
export const HEADING_MIN_KMH = 6;

export const angleDiff = (a: number, b: number): number => ((((a - b) % 360) + 540) % 360) - 180;

function moved(lat: number, lon: number, heading: number, m: number): [number, number] {
  const h = (heading * Math.PI) / 180;
  return [lat + (Math.cos(h) * m) / M_PER_DEG, lon + (Math.sin(h) * m) / (M_PER_DEG * Math.cos((lat * Math.PI) / 180))];
}

export class Follower {
  private fix: Fix | null = null;
  private pose: Pose | null = null;
  private lastMs = 0;

  get hasFix(): boolean { return this.fix !== null; }

  setFix(f: Fix): void {
    const heading = f.heading !== null && f.kmh >= HEADING_MIN_KMH ? f.heading : this.fix?.heading ?? f.heading;
    this.fix = { ...f, heading };
  }

  /** The car now; ``kmh``: the ECU's speed, fresher than the GPS's (null: use the fix's). */
  at(nowMs: number, kmh: number | null = null): Pose | null {
    const f = this.fix;
    if (!f) return null;
    const v = (kmh ?? f.kmh) / 3.6;
    const age = Math.min(ROLL_S, Math.max(0, (nowMs - f.atMs) / 1000));
    const h = f.heading ?? 0;
    const [lat, lon] = moved(f.lat, f.lon, h, v * age);
    const p = this.pose;
    const dt = Math.max(0, (nowMs - this.lastMs) / 1000);
    this.lastMs = nowMs;
    const far = p ? Math.hypot(lat - p.lat, lon - p.lon) * M_PER_DEG > 250 : true;
    if (!p || far || dt > 5) return (this.pose = { lat, lon, heading: h });
    // roll the shown pose on by itself, then take part of what is left of the error out
    const [rl, ro] = moved(p.lat, p.lon, p.heading, age < ROLL_S ? v * dt : 0);
    const k = 1 - 0.5 ** (dt / SETTLE_S);
    return (this.pose = {
      lat: rl + (lat - rl) * k, lon: ro + (lon - ro) * k,
      heading: (p.heading + angleDiff(h, p.heading) * k + 360) % 360,
    });
  }
}

/** Zoom and tilt for a speed: 17.2 parked, 14.4 at 120 km/h and over. */
export function cameraFor(kmh: number): { zoom: number; pitch: number } {
  const x = Math.min(1, Math.max(0, kmh / 120));
  return { zoom: 17.2 - 2.8 * Math.sqrt(x), pitch: 48 + 14 * x };
}

/** Milliseconds between map frames: a frame may take a quarter of the time at most, so the ECU reads keep their pace. */
export function frameGap(costMs: number): number {
  return Math.min(1000, Math.max(50, costMs * 4));
}
