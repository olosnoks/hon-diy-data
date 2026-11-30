/**
 * Cable and port settings of F8 Setup (theme and units live in the shared
 * session, src/core/session.ts). Kept in localStorage; the link module reads
 * them through `cableSettings()` / `useCable` when it connects.
 */

import { create } from 'zustand';

export type Protocol = 'auto' | 'honda' | 'obd2';
export interface CableSettings {
  /** PortInfo.id of the KKL cable to the ECU ('' = ask / first FTDI). */
  ecuPort: string;
  /** PortInfo.id of the CYD's USB-C. */
  cydPort: string;
  /** 0 = what the address map says ([protocol] baud: 10400 on the P2P). */
  baud: 0 | 9600 | 10400;
  protocol: Protocol;
  /** Start the built-in simulator when no cable is picked. */
  simWhenNoCable: boolean;
}

const KEY = 'hondalog.cable';
export const DEFAULT_CABLE: CableSettings = { ecuPort: '', cydPort: '', baud: 0, protocol: 'auto', simWhenNoCable: false };

function load(): CableSettings {
  try {
    const raw = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}') as Partial<CableSettings>;
    return { ...DEFAULT_CABLE, ...raw };
  } catch {
    return { ...DEFAULT_CABLE };
  }
}

interface CableStore extends CableSettings { set(patch: Partial<CableSettings>): void; reset(): void }

export const useCable = create<CableStore>()((set, get) => ({
  ...load(),
  set: (patch) => {
    set(patch);
    const { set: _s, reset: _r, ...data } = { ...get(), ...patch };
    try { globalThis.localStorage?.setItem(KEY, JSON.stringify(data)); } catch { /* no storage */ }
  },
  reset: () => get().set({ ...DEFAULT_CABLE }),
}));

export function cableSettings(): CableSettings {
  const { set: _s, reset: _r, ...data } = useCable.getState();
  return data;
}

// ---------------------------------------------------------------- storage limits

/** Limits on what hondalog.db may hold (Setup > Files > Storage). 0 = no limit. */
export interface StorageLimits {
  /** Largest database, MB. */
  maxTotalMb: number;
  /** Oldest drive kept, days. */
  maxAgeDays: number;
  /** Most drives kept. */
  maxDrives: number;
}

const STORAGE_KEY = 'hondalog.storage';
export const DEFAULT_STORAGE: StorageLimits = { maxTotalMb: 0, maxAgeDays: 0, maxDrives: 0 };

function loadStorage(): StorageLimits {
  try {
    const raw = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? '{}') as Partial<StorageLimits>;
    const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
    return { maxTotalMb: n(raw.maxTotalMb), maxAgeDays: n(raw.maxAgeDays), maxDrives: n(raw.maxDrives) };
  } catch {
    return { ...DEFAULT_STORAGE };
  }
}

interface StorageStore extends StorageLimits { set(patch: Partial<StorageLimits>): void }

export const useStorageLimits = create<StorageStore>()((set, get) => ({
  ...loadStorage(),
  set: (patch) => {
    set(patch);
    const { set: _s, ...data } = { ...get(), ...patch };
    try { globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* no storage */ }
  },
}));

/** The limits as the drive library's retention policy; null when none is set. */
export function retentionOf(l: StorageLimits): { maxTotalMb?: number; maxAgeDays?: number; maxDrives?: number } | null {
  const p = {
    ...(l.maxTotalMb > 0 ? { maxTotalMb: l.maxTotalMb } : {}),
    ...(l.maxAgeDays > 0 ? { maxAgeDays: l.maxAgeDays } : {}),
    ...(l.maxDrives > 0 ? { maxDrives: l.maxDrives } : {}),
  };
  return Object.keys(p).length ? p : null;
}

export function storageRetention(): ReturnType<typeof retentionOf> {
  const { set: _s, ...data } = useStorageLimits.getState();
  return retentionOf(data);
}
