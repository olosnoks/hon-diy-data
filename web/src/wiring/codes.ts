/**
 * Trouble codes while driving (F2 Drive's TROUBLE CODES card, F1's Codes
 * tile). The P2P answers Honda RAM reads and standard OBD2 (ISO 9141-2) on the
 * same K-line, so a code read borrows the line from the poller (5-baud init,
 * Mode 03 stored + Mode 07 pending, about 3-4 s), then Honda polling starts
 * again with the wake frame: the live data has a gap of a few seconds, logged
 * as a "dtc" event in the drive.
 *
 * Codes are read when the link first comes up, when the MIL bit (0x0B bit 5)
 * turns on, and on the card's READ button. CLEAR sends Mode 04 (the owner's
 * P2P clears with the key on and the engine running, no key cycle), then reads
 * again to show what is left.
 *
 * Every code keeps the moment it was first seen (wall time, drive, time in the
 * drive) in codes.json next to hondalog.db, so a code that was already stored
 * at the last start keeps its first-seen time and can be tied to the log. The
 * MIL turning on and off is logged the same way ("mil" events).
 */

import type { Clock as LinkClock } from '../core/link/clock';
import type { Poller } from '../core/link/poller';
import { describe, isStallRelated } from '../core/obd2/dtc';
import { CLEAR_CONFIRM, Obd2Session, type Dtc } from '../core/obd2/obd2';
import { Iso9141Link, initText } from '../core/obd2/iso9141';
import type { FileStore } from '../core/store/filestore';
import type { Transport } from '../core/types';
import { obdClock } from './obd2fallback';

export const CODES_FILE = 'codes.json';
/** Honda polling this long with the link up before the first read (ECU id, map, recording started). */
export const FIRST_READ_AFTER_S = 4.0;
/** The MIL can flicker at key on (bulb check): read only once it has stayed on this long. */
export const MIL_SETTLE_S = 2.0;

export interface TroubleCode {
  code: string;
  description: string;
  status: 'stored' | 'pending';
  stallRelated: boolean;
  /** When this app first saw it (Date.now()). */
  firstSeenUnixMs: number;
  /** The drive being recorded then, and the time in it (s since connect, as in the drive's rows). */
  drive: string | null;
  driveT: number | null;
  /** When the newest read still had it. */
  lastSeenUnixMs: number;
}

export interface CodesStatus {
  /** The MIL bit now: null = not read yet. */
  mil: boolean | null;
  /** When the MIL was seen turning on (or on at the first read), with its drive and time. */
  milSinceUnixMs: number | null;
  milDrive: string | null;
  milDriveT: number | null;
  busy: '' | 'reading' | 'clearing';
  lastReadUnixMs: number | null;
  /** What the newest read found, stored first. */
  codes: TroubleCode[];
  /** The newest read or clear failed: why. */
  error: string;
  /** Last clear (Date.now()), null if never from this app. */
  clearedUnixMs: number | null;
}

export const NO_CODES: CodesStatus = {
  mil: null, milSinceUnixMs: null, milDrive: null, milDriveT: null, busy: '', lastReadUnixMs: null, codes: [], error: '', clearedUnixMs: null,
};

interface SavedFile {
  version: 1;
  /** code+status -> first seen */
  seen: Record<string, { firstSeenUnixMs: number; drive: string | null; driveT: number | null }>;
  milSinceUnixMs: number | null;
  milDrive: string | null;
  milDriveT: number | null;
  clearedUnixMs: number | null;
}

export interface CodeTrackerHooks {
  files: FileStore | null;
  /** Publish to the UI. */
  publish(status: CodesStatus): void;
  /** Log into the drive being recorded (no-op when not recording). */
  event(kind: string, text: string, data: Record<string, unknown>, t: number): void;
  /** The drive being recorded, if any. */
  driveName(): string | null;
  now?: () => number;
}

/** The line borrowed from the poller: 5-baud init, ``fn``, back to the Honda baud. */
async function onIso<T>(poller: Poller, fn: (s: Obd2Session) => Promise<T>): Promise<T> {
  return poller.borrowLine(async (transport: Transport, clock: LinkClock, hondaBaud: number) => {
    const link = new Iso9141Link(transport, { clock: obdClock(clock), hondaBaud });
    try {
      await link.connect(false);
      return await fn(new Obd2Session(link));
    } finally {
      await link.close();
    }
  });
}

export class CodeTracker {
  status: CodesStatus = { ...NO_CODES };
  private saved: SavedFile = { version: 1, seen: {}, milSinceUnixMs: null, milDrive: null, milDriveT: null, clearedUnixMs: null };
  private poller: Poller | null = null;
  private upSince: number | null = null;
  private firstReadDone = false;
  private milOnSince: number | null = null;
  private milReadDone = false;
  private loaded: Promise<void>;

  constructor(private readonly hooks: CodeTrackerHooks) {
    this.loaded = this.load();
  }

  private now(): number {
    return (this.hooks.now ?? Date.now)();
  }

  private async load(): Promise<void> {
    const files = this.hooks.files;
    if (!files) return;
    try {
      const raw = await files.read(CODES_FILE);
      if (!raw) return;
      const s = JSON.parse(new TextDecoder().decode(raw)) as SavedFile;
      if (s && s.version === 1 && s.seen) this.saved = s;
      this.status = {
        ...this.status,
        milSinceUnixMs: this.saved.milSinceUnixMs, milDrive: this.saved.milDrive, milDriveT: this.saved.milDriveT,
        clearedUnixMs: this.saved.clearedUnixMs,
      };
      this.hooks.publish(this.status);
    } catch {
      /* unreadable: start over */
    }
  }

  private async save(): Promise<void> {
    const files = this.hooks.files;
    if (!files) return;
    try {
      await files.write(CODES_FILE, new TextEncoder().encode(JSON.stringify(this.saved)));
    } catch {
      /* best effort */
    }
  }

  private set(patch: Partial<CodesStatus>): void {
    this.status = { ...this.status, ...patch };
    this.hooks.publish(this.status);
  }

  /** A new poller (connect) or none (disconnect). */
  attach(poller: Poller | null): void {
    this.poller = poller;
    this.upSince = null;
    this.firstReadDone = false;
    this.milOnSince = null;
    this.milReadDone = false;
  }

  /**
   * One cycle of Honda data: ``t`` = session time (s since connect),
   * ``mil`` = the MIL bit (null if the map has no MIL), ``linkUp``.
   */
  onCycle(t: number, mil: number | null, linkUp: boolean): void {
    if (!linkUp) {
      this.upSince = null;
      return;
    }
    if (this.upSince === null) this.upSince = t;
    if (mil !== null) this.onMil(t, mil >= 0.5);
    if (!this.firstReadDone && t - this.upSince >= FIRST_READ_AFTER_S && !this.status.busy) {
      this.firstReadDone = true;
      void this.read('connect', t);
    }
    if (this.milOnSince !== null && !this.milReadDone && this.firstReadDone && t - this.milOnSince >= MIL_SETTLE_S && !this.status.busy) {
      this.milReadDone = true;
      void this.read('mil', t);
    }
  }

  private onMil(t: number, on: boolean): void {
    const was = this.status.mil;
    if (was === on) return;
    const drive = this.hooks.driveName();
    if (on) {
      this.milOnSince = t;
      this.milReadDone = was === null;    // on at the first sample: the connect read covers it
      if (was === false || this.saved.milSinceUnixMs === null) {
        // a real turn-on, or the first time this app sees it on
        this.saved.milSinceUnixMs = this.now();
        this.saved.milDrive = drive;
        this.saved.milDriveT = t;
        void this.save();
      }
      this.hooks.event('mil', was === false ? 'MIL on' : 'MIL on at connect', { mil: 1 }, t);
      this.set({ mil: true, milSinceUnixMs: this.saved.milSinceUnixMs, milDrive: this.saved.milDrive, milDriveT: this.saved.milDriveT });
    } else {
      this.milOnSince = null;
      if (was === true) this.hooks.event('mil', 'MIL off', { mil: 0 }, t);
      this.saved.milSinceUnixMs = null;
      this.saved.milDrive = null;
      this.saved.milDriveT = null;
      void this.save();
      this.set({ mil: false, milSinceUnixMs: null, milDrive: null, milDriveT: null });
    }
  }

  /** Read stored and pending codes now (the READ button; also the automatic reads). */
  async read(why: 'connect' | 'mil' | 'button' | 'after clear' = 'button', t: number | null = null): Promise<CodesStatus> {
    await this.loaded;
    const poller = this.poller;
    if (!poller) {
      this.set({ error: 'not connected to the ECU' });
      return this.status;
    }
    if (this.status.busy) return this.status;
    this.set({ busy: 'reading', error: '' });
    const t0 = t ?? this.sessionT();
    let found: Dtc[];
    let label = '';
    try {
      found = await onIso(poller, async (s) => {
        label = s.link.init ? initText(s.link.init) : 'ISO 9141-2';
        return [...await s.readDtcs(), ...await s.readPendingDtcs()];
      });
    } catch (e) {
      const msg = (e as Error).message;
      this.set({ busy: '', error: `code read failed: ${msg}` });
      this.hooks.event('dtc', `code read failed (${why}): ${msg}`, { why, error: msg }, t0);
      return this.status;
    }
    const now = this.now();
    const drive = this.hooks.driveName();
    const codes: TroubleCode[] = [];
    let added = false;
    for (const d of found) {
      const key = `${d.code}:${d.status}`;
      let first = this.saved.seen[key];
      if (!first) {
        // a pending code that became stored keeps the pending one's first sighting
        first = this.saved.seen[`${d.code}:pending`] ?? { firstSeenUnixMs: now, drive, driveT: t0 };
        this.saved.seen[key] = first;
        added = true;
      }
      codes.push({
        code: d.code, description: d.description || describe(d.code), status: d.status, stallRelated: isStallRelated(d.code),
        firstSeenUnixMs: first.firstSeenUnixMs, drive: first.drive, driveT: first.driveT, lastSeenUnixMs: now,
      });
    }
    codes.sort((a, b) => (a.status === b.status ? a.firstSeenUnixMs - b.firstSeenUnixMs : a.status === 'stored' ? -1 : 1));
    // forget codes that are gone, so a code that comes back later gets a new first-seen time
    const present = new Set(found.map((d) => `${d.code}:${d.status}`));
    for (const key of Object.keys(this.saved.seen)) {
      if (!present.has(key)) {
        delete this.saved.seen[key];
        added = true;
      }
    }
    if (added) await this.save();
    const text = codes.length ? codes.map((c) => c.code + (c.status === 'pending' ? ' (pending)' : '')).join(', ') : 'no codes';
    this.hooks.event('dtc', `codes (${why}): ${text}`, {
      why, link: label, codes: codes.map((c) => ({ code: c.code, status: c.status, first_seen_unix: c.firstSeenUnixMs / 1000, first_drive: c.drive, first_t: c.driveT })),
    }, t0);
    this.set({ busy: '', lastReadUnixMs: now, codes, error: '' });
    return this.status;
  }

  /** Clear the codes (Mode 04, the CLEAR button after its second tap), then read again. */
  async clear(): Promise<CodesStatus> {
    await this.loaded;
    const poller = this.poller;
    if (!poller) {
      this.set({ error: 'not connected to the ECU' });
      return this.status;
    }
    if (this.status.busy) return this.status;
    this.set({ busy: 'clearing', error: '' });
    const t0 = this.sessionT();
    const before = this.status.codes.map((c) => c.code);
    let ok = false;
    try {
      ok = await onIso(poller, (s) => s.clearDtcs(CLEAR_CONFIRM, { allowEngineRunning: true }));
    } catch (e) {
      const msg = (e as Error).message;
      this.set({ busy: '', error: `clear failed: ${msg}` });
      this.hooks.event('dtc', `clear failed: ${msg}`, { error: msg }, t0);
      return this.status;
    }
    if (!ok) {
      this.set({ busy: '', error: 'clear: the ECU did not answer Mode 04' });
      this.hooks.event('dtc', 'clear: no answer', { cleared: false }, t0);
      return this.status;
    }
    const now = this.now();
    this.saved.clearedUnixMs = now;
    this.saved.seen = {};
    await this.save();
    this.hooks.event('dtc', `codes cleared (were: ${before.join(', ') || 'none'})`, { cleared: true, before }, t0);
    this.set({ busy: '', clearedUnixMs: now, codes: [] });
    return this.read('after clear');
  }

  private sessionT(): number {
    const p = this.poller;
    return p ? p.clock.now() - p.t0 : 0;
  }
}
