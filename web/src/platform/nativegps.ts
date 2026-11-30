/**
 * The device's own GPS in the standalone Android app (the car radio's
 * receiver): android/src/.../GpsBridge.java reports a fix about once a second
 * and its state through window.__hondalogGps(kind, json). An app older than
 * 0.2.2 has no gpsStart on its bridge: then there is no device GPS.
 */

/** What the receiver is doing: ok = fixes are (or will be) coming; asking = the permission dialog is up;
 *  denied = location not allowed for the app; off = the device's location switch is off; none = no GPS receiver. */
export type DeviceGpsState = 'ok' | 'asking' | 'denied' | 'off' | 'none' | 'stopped';

export interface DeviceFix {
  lat: number;
  lon: number;
  /** km/h, null when the receiver gave none. */
  speedKmh: number | null;
  /** Degrees from north, null when the receiver gave none (standing still). */
  heading: number | null;
  /** Satellites used, null when the receiver does not say. */
  sats: number | null;
  /** Horizontal accuracy, metres. */
  accuracyM: number | null;
  /** Height above the ellipsoid, metres. */
  altM: number | null;
  /** Satellite time, unix seconds. */
  utc: number | null;
  /** How old the fix was when it reached the page, seconds. */
  ageS: number;
}

export interface DeviceGps {
  /** Ask for fixes. Returns a function that stops them. */
  start(onFix: (fix: DeviceFix) => void, onState: (state: DeviceGpsState) => void): () => void;
}

interface GpsBridge {
  gpsStart(): void;
  gpsStop(): void;
  gpsState?(): string;
}

interface GpsWindow {
  HondalogAndroid?: Partial<GpsBridge>;
  __hondalogGps?: (kind: string, json: string) => void;
}

const STATES: readonly string[] = ['ok', 'asking', 'denied', 'off', 'none', 'stopped'];

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** A fix as GpsBridge.java sends it (lat, lon, speed m/s, bearing, accuracy, utc ms, sats, ageMs), or null if it has no position. */
export function parseDeviceFix(json: string): DeviceFix | null {
  let o: Record<string, unknown>;
  try { o = JSON.parse(json) as Record<string, unknown>; } catch { return null; }
  const lat = num(o.lat), lon = num(o.lon);
  if (lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  const speed = num(o.speed), utc = num(o.utc), age = num(o.ageMs);
  return {
    lat, lon,
    speedKmh: speed === null ? null : Math.max(0, speed) * 3.6,
    heading: num(o.bearing),
    sats: num(o.sats),
    accuracyM: num(o.accuracy),
    altM: num(o.altitude),
    utc: utc !== null && utc > 0 ? utc / 1000 : null,
    ageS: age === null ? 0 : Math.min(Math.max(age, 0), 10000) / 1000,
  };
}

/** The app's GPS bridge, or null (a browser, or an app without it). */
export function getDeviceGps(win: GpsWindow | undefined = typeof window === 'undefined' ? undefined : (window as unknown as GpsWindow)): DeviceGps | null {
  const b = win?.HondalogAndroid;
  if (!win || !b || typeof b.gpsStart !== 'function' || typeof b.gpsStop !== 'function') return null;
  const bridge = b as GpsBridge;
  return {
    start(onFix, onState) {
      win.__hondalogGps = (kind, json) => {
        if (kind === 'fix') {
          const fix = parseDeviceFix(json);
          if (fix) onFix(fix);
        } else if (kind === 'state') {
          let s = '';
          try { s = String((JSON.parse(json) as { state?: unknown }).state ?? ''); } catch { s = ''; }
          if (STATES.includes(s)) onState(s as DeviceGpsState);
        }
      };
      bridge.gpsStart();
      return () => {
        delete win.__hondalogGps;
        try { bridge.gpsStop(); } catch { /* the app is going away */ }
      };
    },
  };
}
