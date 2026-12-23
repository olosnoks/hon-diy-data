/**
 * ``DriveStore`` (src/core/types.ts) on one hondalog.db held by sql.js and
 * saved through a ``FileStore``. The recorder writes into the same database
 * (``new Recorder(driveStore.hdb, map)``), so a drive being recorded is listed
 * and can be opened (what has been committed so far).
 */

import type { AddressMap, DriveInfo, DriveStore, EcuRead, EventNote, LoadedDrive } from '../types';
import { loadEventNotes, saveEventNote, type SaveNote } from './eventnotes';
import { importLogFile } from './importlog';
import { DayArchive, startOfDay } from './archive';
import { DB_NAME, HondalogDb } from './db';
import type { CaptureRow } from './export/track';
import { Track } from './export/track';
import type { FileStore } from './filestore';
import { type DriveEntry, type RetentionPolicy, deleteEntry, listEntries, planEntries, usedBytes as dbUsedBytes, vacuumAfter } from './library';
import { type Log, readDrive } from './reader';
import { copyDrives, importDatabase } from './transfer';
import { Store, annotate } from './writer';

export interface DriveStoreOptions {
  fileName?: string;
  /** Parse a drive's stored address map text (agent #2's parser); default: no map. */
  parseMap?: (text: string) => AddressMap | null;
  /** Keep earlier days in day files (days/YYYY-MM-DD.db) and only today in hondalog.db: the
   *  file held in memory and saved every few seconds stays small (the Android app). */
  archiveDays?: boolean;
}

const CAPTURE_KINDS = new Set(['stall', 'dropout', 'alarm', 'capture']);

/** A library entry as the contract's DriveInfo. */
export function driveInfo(e: DriveEntry, mapVersion = e.mapVersion): DriveInfo {
  const kind = (e.kind === 'drive' ? 'drive' : CAPTURE_KINDS.has(e.kind) ? e.kind : 'capture') as DriveInfo['kind'];
  const status: DriveInfo['status'] = e.status === 'recording' ? 'recording' : e.status === 'crashed' ? 'crashed' : 'ok';
  const reason = e.kind === 'drive' ? e.endReason : e.trigger || e.endReason;
  return {
    id: e.driveId, name: e.name, kind, startedUnix: e.startedUnix, durationS: e.duration, rows: e.rows, status,
    mapVersion, ecuId: e.ecuId, ...(reason ? { reason } : {}), ...(e.kind !== 'drive' ? { captureKind: e.kind } : {}),
    ...(e.kind === 'drive' ? { keep: e.keep } : {}),
  };
}

export class SqliteDriveStore implements DriveStore {
  constructor(readonly hdb: HondalogDb, readonly opts: DriveStoreOptions = {}, readonly archive: DayArchive | null = null) {}

  /** Open (or make) hondalog.db in a file store (and the day files, with ``archiveDays``). */
  static async open(fileStore: FileStore, opts: DriveStoreOptions = {}): Promise<SqliteDriveStore> {
    const hdb = await HondalogDb.openFile(fileStore, opts.fileName ?? DB_NAME);
    const archive = opts.archiveDays ? await DayArchive.open(fileStore) : null;
    return new SqliteDriveStore(hdb, opts, archive);
  }

  /** Move finished drives of earlier days out of hondalog.db into their day files. Returns the names moved. */
  async archiveOldDrives(now = this.hdb.now()): Promise<string[]> {
    if (!this.archive) return [];
    return this.archive.moveFrom(this.hdb, startOfDay(now));
  }

  /** Every drive and capture in hondalog.db (today's, with day files), newest first, with notes, tags, markers and thumbnails. */
  entries(): DriveEntry[] {
    return listEntries(this.hdb.conn);
  }

  /** Every drive and capture, the day files' included, newest first. */
  allEntries(): DriveEntry[] {
    const here = this.entries();
    if (!this.archive) return here;
    const names = new Set(here.map((e) => e.name));
    return [...here, ...this.archive.entries().filter((e) => !names.has(e.name))]
      .sort((a, b) => b.startedUnix - a.startedUnix || b.driveId - a.driveId);
  }

  /** Bytes the drives take: hondalog.db's used pages plus the day files. */
  usedBytes(): number {
    return dbUsedBytes(this.hdb) + (this.archive?.totalBytes() ?? 0);
  }

  /** The day file holding a name that is not in hondalog.db, or null (it is in hondalog.db, or nowhere). */
  private dayOf(name: string): string | null {
    if (!this.archive || this.hdb.conn.get('SELECT 1 FROM drives WHERE name=? UNION ALL SELECT 1 FROM captures WHERE name=?', [name, name])) return null;
    return this.archive.dayOf(name);
  }

  /** Run on the store (hondalog.db or a day file) that holds ``name``; ``write``: save that day file after. */
  private on<T>(name: string, fn: (store: SqliteDriveStore) => T | Promise<T>, write = false): Promise<T> {
    const day = this.dayOf(name);
    if (day === null) return Promise.resolve(fn(this));
    return this.archive!.withDay(day, (hdb) => fn(new SqliteDriveStore(hdb, this.opts)), write);
  }

  async listDrives(): Promise<DriveInfo[]> {
    return this.allEntries().map((e) => driveInfo(e));
  }

  /** A drive or capture of hondalog.db as a ``Log`` (what replay, analysis and the exports use). */
  readLog(name: string | number = ''): Log {
    return readDrive(this.hdb.conn, name);
  }

  /** Captures of the drive a log belongs to (for GPX waypoints and the map). */
  captures(log: Log): CaptureRow[] {
    if (log.driveId === null) return [];
    return this.hdb.conn.all('SELECT name, kind, reason, message, t_trigger FROM captures WHERE drive_id=? ORDER BY t_trigger', [log.driveId])
      .map(([name, kind, reason, message, t]) => ({ name: String(name), kind: String(kind), reason: String(reason ?? ''), message: String(message ?? ''), tTrigger: Number(t) }));
  }

  async loadDrive(name: string): Promise<LoadedDrive> {
    if (this.dayOf(name) !== null) return this.on(name, (s) => s.loadDrive(name));
    const log = this.readLog(name);
    const entry = this.entries().find((e) => e.name === log.name);
    const info = entry ? driveInfo(entry) : {
      id: log.driveId ?? 0, name: log.name, kind: 'drive' as const, startedUnix: Number(log.meta.started_unix ?? 0),
      durationS: log.duration, rows: log.rows, status: 'ok' as const, mapVersion: String(log.meta.address_map_version ?? ''), ecuId: String(log.meta.ecu_id ?? ''),
    };
    if (log.ref?.capture) {
      info.rows = log.rows;
      info.durationS = log.duration;
    }
    return toLoaded(log, info, this.opts.parseMap);
  }

  async deleteDrive(name: string, opts: { allowKeep?: boolean } = {}): Promise<void> {
    if (this.dayOf(name) !== null) return this.on(name, (s) => { deleteEntry(s.hdb, name, { ...opts, fullVacuum: true }); }, true);
    deleteEntry(this.hdb, name, opts);
    await this.hdb.persist();
  }

  async importDb(file: Uint8Array): Promise<number> {
    const n = await importDatabase(this.hdb, file);
    if (n) await this.hdb.persist();
    return n;
  }

  /** One hondalog.db with every drive (the day files' too): what the laptop opens. */
  async exportDb(): Promise<Uint8Array> {
    if (!this.archive) return this.hdb.export();
    const out = await HondalogDb.open(null);
    try {
      await this.archive.copyAllInto(out);
      this.hdb.flushWriters();
      copyDrives(this.hdb, out);
      return out.export();
    } finally {
      out.close();
    }
  }

  /** Finished drives (never the one being recorded), the day files' included, newest first. */
  finishedDrives(): DriveEntry[] {
    return this.allEntries().filter((e) => e.kind === 'drive' && e.status !== 'recording');
  }

  /**
   * One hondalog.db with only the finished drives named (Setup > Files > Send
   * to Drive). Copied one drive at a time with ``pause`` between them, so the
   * ECU polling gets its turn.
   */
  async exportDrives(names: Iterable<string>, pause: () => Promise<void> = async () => undefined): Promise<Uint8Array> {
    const want = new Set(names);
    const out = await HondalogDb.open(null);
    const copy = async (from: HondalogDb) => {
      const ids = from.conn.all("SELECT id, name FROM drives WHERE status != 'recording' ORDER BY id")
        .filter(([, n]) => want.has(String(n))).map(([id]) => Number(id));
      for (const id of ids) {
        copyDrives(from, out, [id]);
        await pause();
      }
    };
    try {
      const days = new Set([...want].map((n) => this.dayOf(n)).filter((d): d is string => d !== null));
      for (const day of [...days].sort()) {
        await this.archive!.withDay(day, copy);
        this.archive!.release();
      }
      this.hdb.flushWriters();
      await copy(this.hdb);
      return out.export();
    } finally {
      out.close();
    }
  }

  /** drives.keep (Python Library.set_notes(keep=)). */
  async setKeep(name: string, keep: boolean): Promise<void> {
    if (this.dayOf(name) !== null) return this.on(name, (s) => s.markKeep(name, keep), true);
    this.markKeep(name, keep);
    await this.hdb.persist();
  }

  private markKeep(name: string, keep: boolean): void {
    const entry = this.entries().find((e) => e.name === name);
    if (!entry || entry.kind !== 'drive') throw new Error(`${name}: only a drive can be marked keep`);
    annotate(this.hdb, entry.ref.drive, { keep });
  }

  /** A CSV / MSL / MLG file as a new drive (status "imported"). */
  async importFile(fileName: string, bytes: Uint8Array): Promise<string> {
    const name = importLogFile(this.hdb, fileName, bytes);
    await this.hdb.persist();
    return name;
  }

  async loadEventNotes(drive: string): Promise<Record<string, EventNote>> {
    return this.on(drive, (s) => loadEventNotes(s.hdb.conn, drive));
  }

  async saveEventNote(drive: string, key: string, change: SaveNote): Promise<void> {
    if (this.dayOf(drive) !== null) return this.on(drive, (s) => { saveEventNote(s.hdb, drive, key, change); }, true);
    saveEventNote(this.hdb, drive, key, change);
    await this.hdb.persist();
  }

  /** The drives a storage policy would delete, oldest first, across hondalog.db and the day files. */
  retentionPlan(policy: RetentionPolicy, now = this.hdb.now()): DriveEntry[] {
    return planEntries(this.allEntries(), policy, now, this.usedBytes(), (e) => this.hdb.active.has(e.driveId) && this.dayOf(e.name) === null);
  }

  /** Delete what ``retentionPlan`` lists and give the room back. Returns the names deleted. */
  async applyRetention(policy: RetentionPolicy, now = this.hdb.now()): Promise<string[]> {
    const doomed = this.retentionPlan(policy, now).map((e) => e.name);
    if (!doomed.length) return [];
    const inDays = doomed.filter((n) => this.dayOf(n) !== null);
    const here = doomed.filter((n) => !inDays.includes(n));
    const gone: string[] = [];
    if (here.length) {
      gone.push(...vacuumAfter(this.hdb, here, !!policy.fullVacuum));
      await this.hdb.persist();
    }
    if (inDays.length) gone.push(...await this.archive!.deleteNames(inDays));
    return gone;
  }

  /** Start-up crash recovery when this page is the file's only user: every
   *  drive another session left "recording" (a reload, a killed tab) becomes
   *  "crashed" now, not once its heartbeat is stale. Persists; returns the names. */
  async recoverInterrupted(): Promise<string[]> {
    const before = new Map(this.hdb.conn.all("SELECT id, name FROM drives WHERE status='recording'").map(([id, n]) => [Number(id), String(n)]));
    const ids = this.hdb.recover(undefined, { foreign: true });
    if (ids.length) await this.hdb.persist();
    return ids.map((id) => before.get(id) ?? String(id));
  }

  /** Write the file now. */
  persist(): Promise<void> {
    return this.hdb.persist();
  }

  async close(): Promise<void> {
    for (const w of [...this.hdb.writers]) if (w instanceof Store) await w.close().catch(() => undefined);
    await this.hdb.persist();
    await this.hdb.settled();
    this.hdb.close();
    this.archive?.release();
  }
}

/** A log as the contract's LoadedDrive. */
export function toLoaded(log: Log, info: DriveInfo, parseMap?: (text: string) => AddressMap | null): LoadedDrive {
  const series: LoadedDrive['series'] = {};
  for (const name of log.channels) {
    const s = log.series(name);
    series[name] = { t: s.t, v: s.v };
  }
  const reads: EcuRead[] = [];
  for (const s of log.streams.values()) {
    const addr = s.info.attrs.addr;
    const w = s.info.rawLen;
    if (typeof addr !== 'number' || !w) continue;
    for (let i = 0; i < s.t.length; i++) {
      reads.push({ t: s.t[i]!, addr, data: s.raw.slice(i * w, (i + 1) * w), latencyS: s.latency[i]! });
    }
  }
  reads.sort((a, b) => a.t - b.t);
  const track = Track.fromLog(log);
  let map: AddressMap | null = null;
  const text = log.meta.address_map_text;
  if (parseMap && typeof text === 'string' && text) {
    try {
      map = parseMap(text);
    } catch {
      map = null;
    }
  }
  return {
    info, map, series, reads,
    events: log.events.map((e) => ({ t: e.t, kind: e.kind, text: e.text })),
    gps: { t: track.t, lat: track.lat, lon: track.lon, speedKmh: track.speed, heading: track.heading },
  };
}
