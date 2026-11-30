/**
 * Update from inside the standalone Android app (android/src/.../UpdateBridge.java):
 * the app downloads a release APK, checks it against the release's SHA256SUMS
 * and hands it to Android's installer. Also the device's free space
 * (Bridge.storageInfo). An app older than 0.2.2 has neither.
 */

export type UpdateEvent =
  | { kind: 'state'; state: 'downloading' | 'checking' | 'confirm' | 'installing' }
  | { kind: 'progress'; done: number; total: number }
  | { kind: 'error'; message: string };

export interface AppUpdater {
  /** Download and install. `sumsUrl` '' = no checksum check. Events until an error or the app is replaced. */
  start(apkUrl: string, sumsUrl: string, onEvent: (e: UpdateEvent) => void): void;
}

interface UpdateWindow {
  HondalogAndroid?: { updateStart?: (apkUrl: string, sumsUrl: string) => void; storageInfo?: () => string };
  __hondalogUpdate?: (kind: string, json: string) => void;
}

const win = (): UpdateWindow | undefined => (typeof window === 'undefined' ? undefined : (window as unknown as UpdateWindow));

const STATES = ['downloading', 'checking', 'confirm', 'installing'];

/** One bridge event as an UpdateEvent, or null if it is not one. */
export function parseUpdateEvent(kind: string, json: string): UpdateEvent | null {
  let o: Record<string, unknown>;
  try { o = JSON.parse(json) as Record<string, unknown>; } catch { return null; }
  if (kind === 'state' && typeof o.state === 'string' && STATES.includes(o.state)) return { kind, state: o.state as 'downloading' };
  if (kind === 'progress' && typeof o.done === 'number') return { kind, done: o.done, total: typeof o.total === 'number' ? o.total : -1 };
  if (kind === 'error') return { kind, message: String(o.message ?? 'the update failed') };
  return null;
}

/** The app's updater, or null (a browser, or an app without it). */
export function getAppUpdater(w: UpdateWindow | undefined = win()): AppUpdater | null {
  const b = w?.HondalogAndroid;
  if (!w || !b || typeof b.updateStart !== 'function') return null;
  return {
    start(apkUrl, sumsUrl, onEvent) {
      w.__hondalogUpdate = (kind, json) => {
        const e = parseUpdateEvent(kind, json);
        if (e) onEvent(e);
      };
      b.updateStart!(apkUrl, sumsUrl);
    },
  };
}

/** Bytes the app can still write on this device, or null where it cannot be asked. */
export function deviceFreeBytes(w: UpdateWindow | undefined = win()): number | null {
  try {
    const s = w?.HondalogAndroid?.storageInfo?.();
    const free = s ? (JSON.parse(s) as { free?: unknown }).free : null;
    return typeof free === 'number' && Number.isFinite(free) ? free : null;
  } catch {
    return null;
  }
}
