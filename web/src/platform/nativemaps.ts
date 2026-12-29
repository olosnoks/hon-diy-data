/**
 * Offline map files on the radio (android/src/.../MapBridge.java): which
 * states are there, downloading and deleting them. One download at a time;
 * the rest wait in the queue. Goes on while other screens are up.
 */
import { create } from 'zustand';
import { checked } from './native';

/** One state's file, from maps.json (made with the "maps-" release). */
export interface MapPack { id: string; name: string; bytes: number; sha256: string }
export interface MapCatalog { release: string; packs: MapPack[] }

const RELEASES = 'https://github.com/olosnoks/hon-diy-data/releases/download/';
const SITE_CATALOG = 'https://olosnoks.github.io/hon-diy-data/maps.json';

interface MapsBridge {
  mapList(): string;
  mapDownload(id: string, url: string, bytes: string, sha256: string): string;
  mapCancel(): void;
  mapRemove(id: string): string;
}
interface MapsWindow {
  HondalogAndroid?: Partial<MapsBridge>;
  __hondalogMaps?: (kind: string, json: string) => void;
}

const bridge = (): MapsBridge | null => {
  const b = typeof window === 'undefined' ? undefined : (window as unknown as MapsWindow).HondalogAndroid;
  return b && typeof b.mapList === 'function' ? (b as MapsBridge) : null;
};

/** Offline maps can be kept here (the Android app). */
export const canKeepMaps = (): boolean => bridge() !== null;

export interface MapsState {
  /** id -> bytes */
  installed: Record<string, number>;
  /** Being downloaded now. */
  active: { id: string; done: number; total: number } | null;
  queue: MapPack[];
  error: string;
  /** Goes up when the files change: open maps read them again. */
  version: number;
}

export const useMaps = create<MapsState>()(() => ({ installed: readInstalled(), active: null, queue: [], error: '', version: 0 }));

function readInstalled(): Record<string, number> {
  try {
    const list = JSON.parse(bridge()?.mapList() ?? '[]') as { id: string; bytes: number }[];
    return Object.fromEntries(list.map((m) => [m.id, m.bytes]));
  } catch {
    return {};
  }
}

/** Look at the files again. */
export function refreshMaps(): void {
  useMaps.setState((s) => ({ installed: readInstalled(), version: s.version + 1 }));
}

let release = '';

function next(): void {
  const { queue, active } = useMaps.getState();
  const b = bridge();
  const p = queue[0];
  if (!b || active || !p) return;
  useMaps.setState({ queue: queue.slice(1), active: { id: p.id, done: 0, total: p.bytes }, error: '' });
  listen();
  try {
    checked(b.mapDownload(p.id, `${RELEASES}${release}/map-${p.id}.pmtiles`, String(p.bytes), p.sha256));
  } catch (e) {
    useMaps.setState({ active: null, queue: [], error: `${p.name}: ${(e as Error).message}` });
  }
}

function listen(): void {
  (window as unknown as MapsWindow).__hondalogMaps = (kind, json) => {
    const e = JSON.parse(json) as { id: string; done: number; total: number; message?: string };
    if (kind === 'progress') useMaps.setState({ active: { id: e.id, done: e.done, total: e.total } });
    else {
      // a failure stops the queue: the next one would only fail the same way
      if (kind === 'error') useMaps.setState({ active: null, queue: [], error: e.message === 'stopped' ? '' : `${e.id.toUpperCase()}: ${e.message ?? 'failed'}` });
      else useMaps.setState({ active: null });
      refreshMaps();
      next();
    }
  };
}

/** Download these, one after the other (what is there, waiting or running is left out). */
export function downloadMaps(catalog: MapCatalog, packs: MapPack[]): void {
  release = catalog.release;
  const s = useMaps.getState();
  const have = new Set([...Object.keys(s.installed), ...s.queue.map((p) => p.id), s.active?.id]);
  useMaps.setState({ queue: [...s.queue, ...packs.filter((p) => !have.has(p.id))], error: '' });
  next();
}

/** Stop the running download (what came so far is kept) and forget the rest. */
export function cancelMaps(): void {
  useMaps.setState({ queue: [] });
  bridge()?.mapCancel();
}

export function removeMap(id: string): void {
  bridge()?.mapRemove(id);
  refreshMaps();
}

/** The states on offer: the site's list when it can be reached, else the one this build came with. */
export async function loadCatalog(get: typeof fetch = fetch): Promise<MapCatalog> {
  for (const url of [SITE_CATALOG, new URL('maps.json', document.baseURI).href]) {
    try {
      const c = await (await get(url)).json() as MapCatalog;
      if (typeof c.release === 'string' && c.release.startsWith('maps-') && Array.isArray(c.packs) && c.packs.length) return c;
    } catch { /* offline: the next one */ }
  }
  throw new Error('the list of maps could not be read');
}
