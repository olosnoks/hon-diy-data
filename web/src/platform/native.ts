/**
 * The standalone Android app (android/): the web build runs inside the app's
 * own WebView and talks to the phone through window.HondalogAndroid, a Java
 * object the app adds before the page loads. USB goes through a navigator.usb
 * shim the app injects (android/assets/hondalog-android.js), so the WebUSB
 * drivers here work unchanged. This file only adds what the shim cannot: the
 * file store in the app's own storage (not the WebView's OPFS, so drives
 * survive a WebView update and can be exported as a real file).
 */
import type { FileStore } from '../core/store/filestore';

/** The Java side (android/src/.../Bridge.java). Base64 strings, sync calls; a
 *  failure is returned as "\u0001" + message, never thrown. */
export interface NativeFiles {
  fileRead(name: string): string | null;
  fileList(): string;
  fileRemove(name: string): string;
  fileWriteBegin(name: string): string;
  fileWriteChunk(token: string, b64: string): string;
  fileWriteCommit(token: string): string;
  fileWriteAbort(token: string): string;
  /** 0.2.5+: only the changed ranges of a file (crash safe through a journal). Absent in older apps. */
  filePatchBegin?(name: string, newLength: string): string;
  filePatchWrite?(token: string, offset: string, b64: string): string;
  filePatchCommit?(token: string): string;
  filePatchAbort?(token: string): string;
  appVersion(): string;
}

/** Compared in pages of this size (SQLite's default page size). */
export const PAGE = 4096;
/** More changed than this share of the file: write it whole. */
const PATCH_MAX_SHARE = 0.5;

/** The byte ranges [start, end) where ``next`` differs from ``prev`` (whole pages, adjacent ones merged). */
export function changedRanges(prev: Uint8Array, next: Uint8Array, page = PAGE): [number, number][] {
  const out: [number, number][] = [];
  const common = Math.min(prev.length, next.length);
  const aligned = prev.byteOffset % 4 === 0 && next.byteOffset % 4 === 0 && page % 4 === 0;
  const p32 = aligned ? new Uint32Array(prev.buffer, prev.byteOffset, Math.floor(prev.length / 4)) : null;
  const n32 = aligned ? new Uint32Array(next.buffer, next.byteOffset, Math.floor(next.length / 4)) : null;
  const add = (a: number, b: number) => {
    const last = out[out.length - 1];
    if (last && last[1] === a) last[1] = b;
    else out.push([a, b]);
  };
  for (let start = 0; start < common; start += page) {
    const end = Math.min(start + page, common);
    let same = true;
    if (p32 && n32 && end - start === page) {
      for (let i = start / 4, e = end / 4; i < e; i++) if (p32[i] !== n32[i]) { same = false; break; }
    } else {
      for (let i = start; i < end; i++) if (prev[i] !== next[i]) { same = false; break; }
    }
    if (!same) add(start, end);
  }
  if (next.length > common) add(common, next.length);
  return out;
}

const ERR = '\u0001';

/** The value of a bridge call, or throw its error. */
export function checked<T extends string | null | undefined>(v: T): T {
  if (typeof v === 'string' && v.startsWith(ERR)) throw new Error(v.slice(1) || 'app storage error');
  return v;
}

function bridge(): NativeFiles | null {
  if (typeof window === 'undefined') return null;
  const b = (window as unknown as { HondalogAndroid?: NativeFiles }).HondalogAndroid;
  return b && typeof b.fileRead === 'function' ? b : null;
}

/** Running inside the standalone Android app. */
export function isNativeApp(): boolean {
  return bridge() !== null;
}

/** The app's version (versionName), or null outside the app. */
export function nativeAppVersion(): string | null {
  const b = bridge();
  try {
    return b ? b.appVersion() : null;
  } catch {
    return null;
  }
}

export const CHUNK = 192 * 1024; // bytes per bridge call (a multiple of 3: no padding mid-stream)

/** Give the page a turn between bridge calls: a save never holds up the ECU polling for long. */
export const yieldToPage = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

export function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    out += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000) as unknown as number[]);
  }
  return btoa(out);
}

export function fromBase64(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function checkName(name: string): string {
  const parts = name.split('/').filter((p) => p.length > 0);
  if (parts.length === 0 || parts.some((p) => p === '.' || p === '..')) throw new Error(`bad file name: ${name}`);
  return parts.join('/');
}

/** Files in the app's private storage on the phone (written atomically: temp file, then rename). */
export class NativeFileStore implements FileStore {
  readonly description = 'App storage on this device';
  readonly persistent = true;

  /** What each file holds on disk now, as far as this page knows (read or written here): the base for patches. */
  private onDisk = new Map<string, Uint8Array>();
  /** Bytes sent to the app by the last write (for tests and the status line). */
  lastWriteBytes = 0;

  constructor(private readonly b: NativeFiles = bridge()!) {
    if (!b) throw new Error('not running inside the SkonData app');
  }

  async read(name: string): Promise<Uint8Array | null> {
    const s = checked(this.b.fileRead(checkName(name)));
    const bytes = s === null || s === undefined ? null : fromBase64(s);
    if (bytes && this.canPatch()) this.onDisk.set(name, bytes);
    else this.onDisk.delete(name);
    return bytes;
  }

  private canPatch(): boolean {
    return typeof this.b.filePatchBegin === 'function';
  }

  async write(name: string, bytes: Uint8Array): Promise<void> {
    checkName(name);
    const prev = this.onDisk.get(name);
    this.onDisk.delete(name);           // unknown until this write completes
    if (prev && this.canPatch()) {
      const ranges = changedRanges(prev, bytes);
      const sent = ranges.reduce((n, [a, e]) => n + e - a, 0);
      if (sent <= bytes.length * PATCH_MAX_SHARE) {
        try {
          if (ranges.length || prev.length !== bytes.length) await this.patch(name, bytes, ranges);
          this.lastWriteBytes = sent;
          this.onDisk.set(name, bytes);
          return;
        } catch {
          /* the whole file below */
        }
      }
    }
    await this.writeWhole(name, bytes);
    this.lastWriteBytes = bytes.length;
    if (this.canPatch()) this.onDisk.set(name, bytes);
  }

  /** Only the changed ranges, in pieces with a turn for the page between them; applied at commit. */
  private async patch(name: string, bytes: Uint8Array, ranges: [number, number][]): Promise<void> {
    const b = this.b as Required<NativeFiles>;
    const token = checked(b.filePatchBegin(name, String(bytes.length)));
    try {
      for (const [start, end] of ranges) {
        for (let i = start; i < end; i += CHUNK) {
          checked(b.filePatchWrite(token, String(i), toBase64(bytes.subarray(i, Math.min(i + CHUNK, end)))));
          await yieldToPage();
        }
      }
      checked(b.filePatchCommit(token));
    } catch (e) {
      try {
        b.filePatchAbort(token);
      } catch {
        /* already gone */
      }
      throw e;
    }
  }

  private async writeWhole(name: string, bytes: Uint8Array): Promise<void> {
    const token = checked(this.b.fileWriteBegin(checkName(name)));
    try {
      for (let i = 0; i < bytes.length; i += CHUNK) {
        checked(this.b.fileWriteChunk(token, toBase64(bytes.subarray(i, i + CHUNK))));
        if (i + CHUNK < bytes.length) await yieldToPage();
      }
      checked(this.b.fileWriteCommit(token));
    } catch (e) {
      try {
        this.b.fileWriteAbort(token);
      } catch {
        /* already gone */
      }
      throw e;
    }
  }

  async list(): Promise<string[]> {
    return (JSON.parse(this.b.fileList()) as string[]).sort();
  }

  async remove(name: string): Promise<void> {
    this.onDisk.delete(name);
    checked(this.b.fileRemove(checkName(name)));
  }
}
