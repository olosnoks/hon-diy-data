/**
 * Which drives have gone to Google Drive (Setup > Files > Send to Drive), so
 * the app can send only the new ones and say how many are waiting. Kept in
 * sent.json next to hondalog.db.
 *
 * A send is "pending" from the moment Drive's screen opens until Drive has
 * read the file to its end (or the owner says it arrived). Until then its
 * drives still count as not sent: a cancelled send loses nothing. Drive having
 * the file is not the same as the upload being finished, so the last send can
 * be undone.
 */
import type { DriveSendView } from '../core/session';
import { startOfDay } from '../core/store/archive';
import type { FileStore } from '../core/store/filestore';
import type { DriveEntry } from '../core/store/library';
import type { FileSharer, ShareEvent } from '../platform/nativeshare';
import type { Packer, PackProgress } from '../platform/nativepack';

export const SENT_FILE = 'sent.json';

interface Batch { keys: string[]; atMs: number }
interface SentFile {
  version: 1;
  sent: string[];
  pending: (Batch & { token: string }) | null;
  /** The newest send that went: what an undo takes back. */
  last: Batch | null;
}

/** What the sender needs of the drive store. */
export interface SendStore {
  finishedDrives(): DriveEntry[];
  withFiles<T>(names: Iterable<string> | null, fn: (files: string[]) => Promise<T>): Promise<T>;
}

export interface SenderOptions {
  files: FileStore;
  store: SendStore;
  sharer: FileSharer;
  packer: Packer;
  publish: (v: DriveSendView) => void;
  /** Date.now() */
  now?: () => number;
}

/** A drive's name can be used again after a delete; with its start time it is one drive. */
export function driveKey(e: { name: string; startedUnix: number }): string {
  return `${e.name}@${Math.round(e.startedUnix)}`;
}

/** Drives that started today, or in the last 7 calendar days. */
export function namesSince(drives: DriveEntry[], range: 'today' | 'week', nowUnix: number): string[] {
  const from = new Date(startOfDay(nowUnix) * 1000);
  if (range === 'week') from.setDate(from.getDate() - 6);
  return drives.filter((e) => e.startedUnix >= from.getTime() / 1000).map((e) => e.name);
}

/** "skondata-new-2026-12-22-0203.zip" */
export function sendName(which: 'new' | 'all', ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `skondata-${which}-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.zip`;
}

export class DriveSender {
  private data: SentFile = { version: 1, sent: [], pending: null, last: null };
  private busy = false;
  private progress: PackProgress | null = null;
  private error = '';

  constructor(private readonly o: SenderOptions) {}

  async start(): Promise<void> {
    try {
      const raw = await this.o.files.read(SENT_FILE);
      const f = raw ? JSON.parse(new TextDecoder().decode(raw)) as SentFile : null;
      if (f && f.version === 1 && Array.isArray(f.sent)) this.data = { version: 1, sent: f.sent, pending: f.pending ?? null, last: f.last ?? null };
    } catch {
      /* unreadable: every drive counts as not sent, which only means sending it again */
    }
    this.o.sharer.onEvent((e) => void this.onEvent(e).catch((x: unknown) => this.fail(x)));
    const p = this.data.pending;
    if (p && this.o.sharer.taken(p.token)) await this.settle();     // Drive read it while this app was closed
    this.refresh();
  }

  /** Count again and tell the screens. */
  refresh(): void {
    const sent = new Set(this.data.sent);
    const drives = this.o.store.finishedDrives();
    const { pending, last } = this.data;
    this.o.publish({
      unsent: drives.filter((e) => !sent.has(driveKey(e))).length,
      total: drives.length,
      busy: this.busy,
      progress: this.progress,
      pending: pending ? { drives: pending.keys.length, atMs: pending.atMs } : null,
      last: last ? { drives: last.keys.length, atMs: last.atMs } : null,
      error: this.error,
    });
  }

  async send(which: 'new' | 'all'): Promise<void> {
    if (this.busy) return;
    const sent = new Set(this.data.sent);
    const drives = this.o.store.finishedDrives().filter((e) => which === 'all' || !sent.has(driveKey(e)));
    if (!drives.length) return;
    this.busy = true;
    this.error = '';
    this.refresh();
    try {
      const atMs = this.now();
      const names = drives.map((e) => e.name);
      const { result: token } = await this.o.store.withFiles(names, (files) => this.o.packer(
        { files, names, to: 'share', name: sendName(which, atMs) },
        (p) => { this.progress = p; this.refresh(); },
      ));
      this.data.pending = { token, keys: drives.map(driveKey), atMs };
      await this.save();
      this.o.sharer.open(token);
    } catch (e) {
      this.data.pending = null;
      this.error = `Not sent: ${(e as Error).message}`;
      await this.save().catch(() => undefined);
    } finally {
      this.busy = false;
      this.progress = null;
      this.refresh();
    }
  }

  async confirm(): Promise<void> {
    await this.settle();
    this.refresh();
  }

  async undo(): Promise<void> {
    const last = this.data.last;
    if (!last) return;
    const back = new Set(last.keys);
    this.data.sent = this.data.sent.filter((k) => !back.has(k));
    this.data.last = null;
    await this.save();
    this.refresh();
  }

  async markAll(): Promise<void> {
    this.data.sent = this.o.store.finishedDrives().map(driveKey);
    this.data.pending = null;
    this.data.last = null;
    await this.save();
    this.refresh();
  }

  private now(): number {
    return (this.o.now ?? Date.now)();
  }

  private async onEvent(e: ShareEvent): Promise<void> {
    if (e.token !== this.data.pending?.token) return;     // an older send
    if (e.kind === 'taken') {
      await this.settle();
    } else {
      this.data.pending = null;
      this.error = e.message;
      await this.save();
    }
    this.refresh();
  }

  /** The pending drives went. */
  private async settle(): Promise<void> {
    const p = this.data.pending;
    if (!p) return;
    const sent = new Set(this.data.sent);
    const fresh = p.keys.filter((k) => !sent.has(k));      // an undo must not take back what an earlier send brought over
    this.data = { version: 1, sent: [...this.data.sent, ...fresh], pending: null, last: { keys: fresh, atMs: p.atMs } };
    this.error = '';
    await this.save();
  }

  private async save(): Promise<void> {
    const here = new Set(this.o.store.finishedDrives().map(driveKey));
    this.data.sent = this.data.sent.filter((k) => here.has(k));      // deleted drives are forgotten
    await this.o.files.write(SENT_FILE, new TextEncoder().encode(JSON.stringify(this.data)));
  }

  private fail(e: unknown): void {
    this.error = String((e as Error)?.message ?? e);
    this.refresh();
  }
}
