/**
 * One database file out of many (Export, Send to Drive) made by the Android
 * app itself (android/src/.../PackBridge.java): SQLite copies file to file on
 * a thread of its own, so the page neither waits nor holds the drives in
 * memory. The page's own way (SqliteDriveStore.exportDb) stays for the browser.
 */
import { checked } from './native';

/** Drives copied, then (a .zip) bytes compressed. */
export interface PackProgress { done: number; total: number; stage?: 'zip' }
export interface PackResult {
  /** 'share': the token for FileSharer.open; 'download': where the file went. */
  result: string;
  bytes: number;
  drives: number;
}
export interface PackSpec {
  /** hondalog.db first, then day files (SqliteDriveStore.withFiles) */
  files: string[];
  /** finished drives by name; null: everything */
  names: string[] | null;
  to: 'share' | 'download';
  /** ends in .zip: compressed (about a third of the size) */
  name: string;
}
export type Packer = (spec: PackSpec, onProgress?: (p: PackProgress) => void) => Promise<PackResult>;

interface PackWindow {
  HondalogAndroid?: { packStart?(job: string, spec: string): string };
  __hondalogPack?: (job: string, kind: string, json: string) => void;
}

const win = (): PackWindow | undefined => (typeof window === 'undefined' ? undefined : (window as unknown as PackWindow));
let nextJob = 1;

export function getPacker(w: PackWindow | undefined = win()): Packer | null {
  const b = w?.HondalogAndroid;
  if (!w || typeof b?.packStart !== 'function') return null;
  const jobs = new Map<string, (kind: string, data: never) => void>();
  w.__hondalogPack = (job, kind, json) => jobs.get(job)?.(kind, JSON.parse(json) as never);
  return (spec, onProgress) => new Promise((resolve, reject) => {
    const job = `${Date.now()}-${nextJob++}`;
    const end = (fn: () => void) => { jobs.delete(job); fn(); };
    jobs.set(job, (kind, data) => {
      if (kind === 'progress') onProgress?.(data);
      else if (kind === 'done') end(() => resolve(data));
      else end(() => reject(new Error((data as { message: string }).message)));
    });
    try {
      checked(b.packStart!(job, JSON.stringify(spec)));
    } catch (e) {
      end(() => reject(e as Error));
    }
  });
}
