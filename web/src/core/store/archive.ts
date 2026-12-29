/**
 * Day files: drives from earlier days, moved out of hondalog.db so that the
 * file the app keeps in memory and saves every few seconds holds only today.
 *
 * Each local day is one database file, ``days/YYYY-MM-DD.db``, in the same
 * format as hondalog.db. ``days/index.json`` lists what every day file holds
 * (the drive list rows), so the drive list shows old drives without opening
 * their files. A day file is opened only when one of its drives is loaded,
 * changed or deleted, and only one is held in memory at a time.
 *
 * Moving is crash safe: the day file is written first, then the drives leave
 * hondalog.db. A power cut in between leaves the drives in both, and the next
 * move skips the copies that are already there (same name and start time).
 */

import { HondalogDb, deleteDrives, vacuum } from './db';
import type { FileStore } from './filestore';
import { type DriveEntry, listEntries } from './library';
import { copyDrives } from './transfer';

export const DAYS_DIR = 'days';
export const DAY_INDEX = `${DAYS_DIR}/index.json`;
const DAY_FILE = /^days\/(\d{4}-\d{2}-\d{2})\.db$/;

interface DaySummary {
  file: string;
  /** size of the file, bytes */
  bytes: number;
  /** its drive list rows (thumbnails left out) */
  entries: DriveEntry[];
}

interface IndexFile {
  version: 1;
  days: Record<string, DaySummary>;
}

/** The local calendar day of a unix time, "YYYY-MM-DD". */
export function dayKey(unix: number): string {
  const d = new Date(unix * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Unix time of local midnight at the start of the day ``unix`` falls in. */
export function startOfDay(unix: number): number {
  const d = new Date(unix * 1000);
  d.setHours(0, 0, 0, 0);
  return d.getTime() / 1000;
}

function slim(e: DriveEntry): DriveEntry {
  return { ...e, thumbLo: [], thumbHi: [] };
}

export class DayArchive {
  private days = new Map<string, DaySummary>();
  /** the one day file held in memory */
  private open_: { day: string; hdb: HondalogDb } | null = null;
  /** day files and the index are written one at a time */
  private queue: Promise<unknown> = Promise.resolve();

  private constructor(readonly files: FileStore) {}

  /** Read the index; a day file it does not list (a crash before the index was written) is read and added. */
  static async open(files: FileStore): Promise<DayArchive> {
    const out = new DayArchive(files);
    try {
      const raw = await files.read(DAY_INDEX);
      if (raw) {
        const idx = JSON.parse(new TextDecoder().decode(raw)) as IndexFile;
        if (idx && idx.version === 1 && idx.days) for (const [day, s] of Object.entries(idx.days)) out.days.set(day, s);
      }
    } catch {
      out.days.clear();     // unreadable: rebuilt from the files below
    }
    const present = new Map<string, string>();
    for (const name of await files.list()) {
      const m = DAY_FILE.exec(name);
      if (m) present.set(m[1]!, name);
    }
    let changed = false;
    for (const day of [...out.days.keys()]) {
      if (!present.has(day)) {
        out.days.delete(day);
        changed = true;
      }
    }
    for (const [day, file] of present) {
      if (out.days.has(day)) continue;
      const bytes = await files.read(file);
      if (!bytes) continue;
      try {
        const hdb = await HondalogDb.open(bytes, { fileName: file });
        try {
          out.days.set(day, { file, bytes: bytes.length, entries: listEntries(hdb.conn).map(slim) });
        } finally {
          hdb.close();
        }
        changed = true;
      } catch {
        /* not a hondalog database: leave it alone */
      }
    }
    if (changed) await out.writeIndex();
    return out;
  }

  /** The days held, newest first. */
  dayList(): string[] {
    return [...this.days.keys()].sort().reverse();
  }

  /** Every drive and capture in the day files, newest first. */
  entries(): DriveEntry[] {
    const all: DriveEntry[] = [];
    for (const s of this.days.values()) all.push(...s.entries);
    return all.sort((a, b) => b.startedUnix - a.startedUnix || b.driveId - a.driveId);
  }

  /** The day a drive or capture name is in, or null. */
  dayOf(name: string): string | null {
    for (const [day, s] of this.days) if (s.entries.some((e) => e.name === name)) return day;
    return null;
  }

  /** What the day files take, bytes. */
  totalBytes(): number {
    let n = 0;
    for (const s of this.days.values()) n += s.bytes;
    return n;
  }

  /**
   * Run ``fn`` on a day's database. ``write``: then save the file and its
   * index row (a day with no drives left is removed). Serialised.
   */
  withDay<T>(day: string, fn: (hdb: HondalogDb) => T | Promise<T>, write = false): Promise<T> {
    const run = async (): Promise<T> => {
      const hdb = await this.load(day);
      const out = await fn(hdb);
      if (write) await this.save(day, hdb);
      return out;
    };
    const p = this.queue.then(run, run);
    this.queue = p.catch(() => undefined);
    return p;
  }

  /**
   * Move every finished drive of ``active`` that started before ``beforeUnix``
   * (local midnight today) into its day's file, then out of ``active``
   * (which is saved). Returns the names moved.
   */
  async moveFrom(active: HondalogDb, beforeUnix: number): Promise<string[]> {
    const rows = active.conn.all("SELECT id, name, coalesce(started_at, 0) FROM drives WHERE status != 'recording' AND coalesce(started_at, 0) < ? ORDER BY id", [beforeUnix])
      .map(([id, name, t]) => ({ id: Number(id), name: String(name), t: Number(t) }))
      .filter((r) => !active.active.has(r.id));
    if (!rows.length) return [];
    const byDay = new Map<string, typeof rows>();
    for (const r of rows) {
      const day = dayKey(r.t);
      byDay.set(day, [...(byDay.get(day) ?? []), r]);
    }
    for (const [day, list] of [...byDay].sort(([a], [b]) => a.localeCompare(b))) {
      await this.withDay(day, (hdb) => copyDrives(active, hdb, list.map((r) => r.id)), true);
      this.release();     // one day at a time in memory
    }
    const moved = deleteDrives(active.conn, rows.map((r) => r.name));
    vacuum(active.conn, true);
    active.dirty = true;
    await active.persist();
    return moved;
  }

  /** The day files that hold any of these names (null: all of them), oldest first. */
  filesOf(names: Set<string> | null): string[] {
    return [...this.days].filter(([, s]) => !names || s.entries.some((e) => names.has(e.name)))
      .sort(([a], [b]) => a.localeCompare(b)).map(([, s]) => s.file);
  }

  /** Run ``fn`` while no day file is read or written here (the app reads the files themselves). */
  hold<T>(fn: () => Promise<T>): Promise<T> {
    const p = this.queue.then(fn, fn);
    this.queue = p.catch(() => undefined);
    return p;
  }

  /** Copy every day file into ``out`` (an export of everything). Returns the drives copied. */
  async copyAllInto(out: HondalogDb): Promise<number> {
    let n = 0;
    for (const day of this.dayList().reverse()) {
      n += await this.withDay(day, (hdb) => copyDrives(hdb, out));
      this.release();
    }
    return n;
  }

  /** Delete drives by name from whichever day files hold them. Returns the names deleted. */
  async deleteNames(names: string[]): Promise<string[]> {
    const byDay = new Map<string, string[]>();
    for (const name of names) {
      const day = this.dayOf(name);
      if (day) byDay.set(day, [...(byDay.get(day) ?? []), name]);
    }
    const gone: string[] = [];
    for (const [day, list] of byDay) {
      gone.push(...await this.withDay(day, (hdb) => {
        const out = deleteDrives(hdb.conn, list);
        vacuum(hdb.conn, true);
        hdb.dirty = true;
        return out;
      }, true));
    }
    return gone;
  }

  /** Let go of the day file held in memory. */
  release(): void {
    if (this.open_) {
      this.open_.hdb.close();
      this.open_ = null;
    }
  }

  private async load(day: string): Promise<HondalogDb> {
    if (this.open_?.day === day) return this.open_.hdb;
    this.release();
    const file = `${DAYS_DIR}/${day}.db`;
    // No fileStore: the archive saves day files itself (save below), never on a timer.
    const hdb = await HondalogDb.open(await this.files.read(file), { fileName: file });
    this.open_ = { day, hdb };
    return hdb;
  }

  private async save(day: string, hdb: HondalogDb): Promise<void> {
    const file = `${DAYS_DIR}/${day}.db`;
    const entries = listEntries(hdb.conn);
    if (!entries.some((e) => e.kind === 'drive')) {
      if (this.open_?.day === day) this.release();
      await this.files.remove(file);
      this.days.delete(day);
    } else {
      const bytes = hdb.export();
      await this.files.write(file, bytes);
      hdb.dirty = false;
      this.days.set(day, { file, bytes: bytes.length, entries: entries.map(slim) });
    }
    await this.writeIndex();
  }

  private async writeIndex(): Promise<void> {
    const idx: IndexFile = { version: 1, days: Object.fromEntries([...this.days].sort(([a], [b]) => a.localeCompare(b))) };
    await this.files.write(DAY_INDEX, new TextEncoder().encode(JSON.stringify(idx)));
  }
}
