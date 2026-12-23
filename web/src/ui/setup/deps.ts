/**
 * What F8 Setup needs from the rest of the app, and where the integrator
 * registers it (src/app/index.ts). Kept apart from index.tsx so registering
 * does not load the screen.
 */
import type { RetentionPolicy } from '../../core/store/library';
import type { DriveStore, PortInfo, TransportPicker } from '../../core/types';
import type { AlarmSource } from './AlarmsTab';
import type { CydClient } from './cyd/client';
import type { Confirm } from './cyd/CydTab';

export interface PlatformFacts { platform: string; serial: string; files: string; notes: string[] }

/** Connect / disconnect the ECU link (the integrator's AppController). */
export interface ConnectionControl {
  /** Poll the ECU through this port (a PortInfo from the picker). */
  connectPort(port: PortInfo): Promise<void>;
  /** The built-in simulator (shown as SIMULATOR). */
  connectSim(): Promise<void>;
  /** The CYD reads the ECU on its own K-line cable and streams it over its USB-C
   *  (the browser's port chooser when no CYD port is granted yet). */
  connectCyd?(): Promise<void>;
  /** Which source is active: the KKL cable, through the CYD, the simulator, '' = none. */
  source?(): 'kkl' | 'cyd' | 'sim' | '';
  disconnect(): Promise<void>;
  /** What is connected now: '' when nothing. */
  current(): string;
}

/** What hondalog.db holds (Setup > Files > Storage). */
export interface StorageUsage {
  /** Bytes of the database in use. */
  dbBytes: number;
  drives: number;
  captures: number;
  /** Start of the oldest drive (unix s), null with no drives. */
  oldestUnix: number | null;
  /** Drives no limit deletes: marked keep, with notes or tags, or with a caught stall. */
  kept: number;
  /** Bytes still free on the device, where it can be asked (the Android app). */
  freeBytes?: number | null;
}

export interface PurgeResult { names: string[]; bytes: number }

/** Storage limits and purging (the integrator's AppController). */
export interface StorageControl {
  usage(): StorageUsage;
  /** What a policy would delete, oldest first, and about how many bytes it frees. */
  plan(policy: RetentionPolicy): PurgeResult;
  purge(policy: RetentionPolicy): Promise<PurgeResult>;
}

/** Send drives to the Google Drive app, and remember which went (wiring/sent.ts; the Android app only).
 *  What it is doing is in the session (``driveSend``). */
export interface DriveSendControl {
  /** 'new': the drives not sent yet; 'all': every finished drive. */
  send(which: 'new' | 'all'): Promise<void>;
  /** The owner says the file that was offered did reach Drive. */
  confirm(): Promise<void>;
  /** The last file did not reach Drive after all: its drives count as not sent again. */
  undo(): Promise<void>;
  /** Everything is already copied elsewhere: count from now on. */
  markAll(): Promise<void>;
}

export interface SetupDeps {
  /** Send to Drive on the Files tab (null: not the Android app). */
  driveSend: DriveSendControl | null;
  /** Storage use, limits and purge on the Files tab (null: no drive store in this build). */
  storage: StorageControl | null;
  alarms: AlarmSource | null;
  cyd: CydClient | null;
  store: DriveStore | null;
  picker: TransportPicker | null;
  /** The address map in use and how to replace it. */
  mapText: string;
  saveMap: ((text: string) => Promise<void>) | null;
  /** Platform facts for About and Cable (src/platform capabilities()). */
  platform: () => PlatformFacts;
  versions: Record<string, string>;
  confirm: Confirm;
  /** Connect buttons on the Cable tab (null: no link module in this build). */
  connection: ConnectionControl | null;
}

let registered: Partial<SetupDeps> = {};
let version = 0;
const listeners = new Set<() => void>();
export function registerSetupDeps(deps: Partial<SetupDeps>): void {
  registered = { ...registered, ...deps };
  version++;
  for (const f of listeners) f();   // a Setup screen already open picks them up (start-up finishes after the first draw)
}

export function registeredSetupDeps(): Partial<SetupDeps> {
  return registered;
}

/** For useSyncExternalStore: re-read the deps when they are (re)registered. */
export function subscribeSetupDeps(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export function setupDepsVersion(): number {
  return version;
}
