/**
 * The shared session store (zustand). Owner: agent #8 (app shell). Every
 * screen reads it; the core modules (link, recorder, CYD, alarms) write it
 * through the actions below. New fields go through the integrator.
 *
 * Kept deliberately small: what the always-visible chrome and the live
 * screens need. Heavy data (drives, reads, maps) stays in its own module.
 *
 *   import { useSession } from '../../core/session';
 *   const rpm = useSession((s) => s.channels.rpm);        // React
 *   useSession.getState().mark();                          // anywhere
 *   useSession.subscribe((s) => s.marks, ...)              // listeners
 */
import { create } from 'zustand';
import type { ChannelState, CydHello, DriveInfo, LinkState } from './types';

// ---------------------------------------------------------------- screens

export type ScreenId = 'live' | 'drive' | 'events' | 'replay' | 'power' | 'gps' | 'bytes' | 'setup';

/** F1-F8 in order (design canvas "Navigation"). */
export const SCREENS: readonly { id: ScreenId; key: string; name: string }[] = [
  { id: 'live', key: 'F1', name: 'Live' },
  { id: 'drive', key: 'F2', name: 'Drive' },
  { id: 'events', key: 'F3', name: 'Events' },
  { id: 'replay', key: 'F4', name: 'Replay' },
  { id: 'power', key: 'F5', name: 'Power' },
  { id: 'gps', key: 'F6', name: 'GPS' },
  { id: 'bytes', key: 'F7', name: 'Bytes' },
  { id: 'setup', key: 'F8', name: 'Setup' },
];

export type ThemeName = 'dracula' | 'darker';
export type UnitSystem = 'metric' | 'imperial';

// ---------------------------------------------------------------- status

/** The ECU link as the status bar shows it. */
export interface EcuStatus {
  state: LinkState;
  rateHz: number;
  errors: number;
  /** Data comes from the built-in simulator. */
  simulated: boolean;
  /** OBD2 (ISO 9141-2 PIDs) instead of Honda reads. */
  obd2: boolean;
  /** Short reason for connecting / error ("5-baud init", "port lost"). */
  detail?: string;
}

/** The CYD handheld, which is the black box (GPS, own SD log, stall catcher). */
export interface CydStatus {
  state: 'off' | 'connecting' | 'ok' | 'silent' | 'lost';
  /** relay = the CYD forwards ECU frames to us; standalone = it polls itself. */
  mode: 'off' | 'relay' | 'standalone';
  /** Its SD log is recording. */
  sdLogging: boolean;
  /** Its HANDHELD.MAP hash matches our address map (null = unknown). */
  mapMatch: boolean | null;
  mapHash?: string;
  sdFreeGb?: number;
  sdDrive?: number;
  sats?: number;
  fix?: '' | '2D' | '3D';
  hello?: CydHello;
  detail?: string;
}

/** Where the live GPS fixes come from. */
export interface GpsStatus {
  /** '' = no fix in the last few seconds; device = this device's own receiver (the car radio's);
   *  handheld = the CYD next to the cable; cyd = the CYD as the ECU source. */
  source: '' | 'device' | 'handheld' | 'cyd';
  /** Satellites in the last fix (null: the receiver does not say). */
  sats: number | null;
  /** The last fix (null: none yet, or the receiver does not say). Heading in degrees from north, the rest in metres. */
  heading: number | null;
  lat: number | null;
  lon: number | null;
  altM: number | null;
  accuracyM: number | null;
  /** Distance driven by GPS since the app started, metres. */
  tripM: number;
  /** This device's receiver: '' = none here (a browser), else what it is doing (ok, asking, denied, off, none, stopped). */
  device: '' | 'ok' | 'asking' | 'denied' | 'off' | 'none' | 'stopped';
}

/** One trouble code as the TROUBLE CODES card shows it (wiring/codes.ts fills these). */
export interface TroubleCodeView {
  code: string;
  description: string;
  status: 'stored' | 'pending';
  stallRelated: boolean;
  firstSeenUnixMs: number;
  drive: string | null;
  driveT: number | null;
  lastSeenUnixMs: number;
}

/** Trouble codes and the MIL (wiring/codes.ts). */
export interface CodesView {
  mil: boolean | null;
  milSinceUnixMs: number | null;
  milDrive: string | null;
  milDriveT: number | null;
  busy: '' | 'reading' | 'clearing';
  lastReadUnixMs: number | null;
  codes: TroubleCodeView[];
  error: string;
  clearedUnixMs: number | null;
}

/** Drives sent to Google Drive or not (wiring/sent.ts; the Android app only). */
export interface DriveSendView {
  /** Finished drives that have not gone to Drive. */
  unsent: number;
  /** Finished drives on the device. */
  total: number;
  /** The file is being made. */
  busy: boolean;
  /** Drives copied into it so far. */
  progress: { done: number; total: number; stage?: 'zip' } | null;
  /** Offered to Drive, not picked up yet. */
  pending: { drives: number; atMs: number } | null;
  /** The newest send Drive picked up. */
  last: { drives: number; atMs: number } | null;
  error: string;
}

/** What the TROUBLE CODES card can ask for (null: no ECU link here). */
export interface CodeActions {
  read(): void;
  clear(): void;
}

/** The stall catcher (triggers module). */
export interface StallStatus {
  state: 'off' | 'standby' | 'armed' | 'saving' | 'triggered';
  bufferS: number;
  preS: number;
  postS: number;
  postLeftS: number;
  /** Stalls caught this drive. */
  count: number;
  lastFile: string | null;
  /** Session time of the last caught stall's trigger (Enter opens it in Replay there). */
  lastT?: number | null;
}

export interface RecordingState {
  active: boolean;
  /** Date.now() when the recording started, null when stopped. */
  startedUnixMs: number | null;
  /** The drive being written (recorder fills it), null when stopped. */
  drive: DriveInfo | null;
}

/** One mark (Space / MARK button). The recorder subscribes to `marks`. */
export interface Mark {
  unixMs: number;
  /** Optional note typed later. */
  text?: string;
}

/** An alarm that is currently active (alarms module fills these). */
export interface ActiveAlarm {
  name: string;
  /** Channel the alarm is about (its tile turns warn / alarm). */
  channel?: string;
  level: 'warn' | 'alarm';
  message: string;
  acked: boolean;
}

/** Last 60 s of a channel for sparklines, sampled at 2 Hz. */
export interface History {
  lastT: number;
  v: (number | null)[];
}

/** A moment in a drive another screen should open ("Open in Replay", "Show on map"). */
export interface DriveMoment { drive: string; t: number; seq: number }
/** A span of a drive ("Open in Power"). */
export interface DriveSpan { drive: string; t0: number; t1: number; seq: number }

/** The global stall banner under the top bar (desktop chrome.py StallBanner):
 *  "STALL 23:03:07" and the cause; Enter opens it in Replay, Esc dismisses it. */
export interface StallBanner {
  title: string;
  cause: string;
  /** The capture (drive name) and its trigger time, for Open in Replay. */
  drive: string;
  t: number;
}

/** A passing message in the bottom strip ("Marker 3 dropped"). */
export interface StripMessage { text: string; untilMs: number }

export const HISTORY_N = 120;
export const HISTORY_DT = 0.5;

// ---------------------------------------------------------------- state

export interface SessionData {
  /** Selected screen (F1-F8). */
  screen: ScreenId;
  theme: ThemeName;
  units: UnitSystem;
  /** The open panel or drawer ("raw", "connect", ...); Esc closes it. */
  panel: string | null;
  ecu: EcuStatus;
  cyd: CydStatus;
  gps: GpsStatus;
  stall: StallStatus;
  codes: CodesView;
  codeActions: CodeActions | null;
  /** null: no Send to Drive here (not the Android app). */
  driveSend: DriveSendView | null;
  /** The tab F8 Setup should open (null: leave it). */
  setupTab: string | null;
  /** Newest value of every channel by name (ECU, math, CYD). */
  channels: Record<string, ChannelState>;
  history: Record<string, History>;
  /** Latest byte at every polled address (0x00-0xFF), for the raw drawer. */
  raw: Record<number, number>;
  alarms: ActiveAlarm[];
  recording: RecordingState;
  marks: Mark[];
  /** The demo data source is feeding the store (no hardware). */
  demo: boolean;
  // ---- requests between screens (Events -> Replay / GPS, Replay -> Power) ----
  /** Replay should open this drive at t (seq tells a new request from an old one). */
  replayRequest: DriveMoment | null;
  /** F6 GPS should centre on this moment. */
  gpsFocus: DriveMoment | null;
  /** F5 Power should look at this span. */
  powerFocus: DriveSpan | null;
  /** The drive open in Replay (Events and Power start from it). */
  replayDrive: string | null;
  // ---- the frame (top bar banner, bottom strip) ----
  /** A caught stall waiting to be opened or dismissed. */
  stallBanner: StallBanner | null;
  /** A passing message for the bottom strip. */
  message: StripMessage | null;
  /** The link summary the bottom strip shows ("simulator · map p2p-guess7 · 41 ch · 12 unverified"). */
  linkInfo: string;
}

export interface SessionActions {
  setScreen(screen: ScreenId): void;
  setTheme(theme: ThemeName): void;
  toggleTheme(): void;
  setUnits(units: UnitSystem): void;
  openPanel(panel: string): void;
  /** Toggle a panel: open it, or close it if it is the open one. */
  togglePanel(panel: string): void;
  closePanel(): void;
  setEcu(patch: Partial<EcuStatus>): void;
  setCyd(patch: Partial<CydStatus>): void;
  setGps(patch: Partial<GpsStatus>): void;
  setStall(patch: Partial<StallStatus>): void;
  setCodes(codes: CodesView): void;
  setCodeActions(actions: CodeActions | null): void;
  setDriveSend(view: DriveSendView | null): void;
  /** Go to F8 Setup on a tab; null: the tab has been opened. */
  openSetup(tab: string | null): void;
  /** Merge new channel states (by spec.name); feeds the 2 Hz history too. */
  updateChannels(states: ChannelState[]): void;
  /** Forget every channel (map reloaded, disconnected). */
  clearChannels(): void;
  /** Merge raw bytes: addr -> byte. */
  setRaw(bytes: Record<number, number>): void;
  setAlarms(alarms: ActiveAlarm[]): void;
  acknowledgeAlarms(): void;
  startRecording(drive?: DriveInfo | null): void;
  stopRecording(): void;
  setDrive(drive: DriveInfo | null): void;
  /** Space / MARK: add a mark (recorder picks it up). Returns the mark count. */
  mark(text?: string): number;
  /** Esc: close the open panel, otherwise acknowledge alarms. */
  escape(): void;
  setDemo(on: boolean): void;
  /** A passing message in the bottom strip, for `seconds` (default 6). */
  say(text: string, seconds?: number): void;
  showStallBanner(banner: StallBanner): void;
  dismissStallBanner(): void;
  /** Enter on the banner: dismiss it and open the stall in Replay. */
  openStallBanner(): void;
  setLinkInfo(text: string): void;
}

export type Session = SessionData & SessionActions;

const PREFS_KEY = 'hondalog.prefs';

function loadPrefs(): Partial<Pick<SessionData, 'theme' | 'units' | 'screen'>> {
  try {
    const raw = globalThis.localStorage?.getItem(PREFS_KEY);
    if (!raw) return {};
    const p = JSON.parse(raw) as Record<string, unknown>;
    const out: Partial<Pick<SessionData, 'theme' | 'units' | 'screen'>> = {};
    if (p.theme === 'dracula' || p.theme === 'darker') out.theme = p.theme;
    if (p.units === 'metric' || p.units === 'imperial') out.units = p.units;
    if (SCREENS.some((s) => s.id === p.screen)) out.screen = p.screen as ScreenId;
    return out;
  } catch {
    return {};
  }
}

function savePrefs(s: SessionData): void {
  try {
    globalThis.localStorage?.setItem(PREFS_KEY, JSON.stringify({ theme: s.theme, units: s.units, screen: s.screen }));
  } catch {
    /* private mode / no storage: preferences just don't persist */
  }
}

/** The state of a fresh session (no link, nothing recorded). */
export function initialSession(): SessionData {
  return {
    screen: 'live',
    theme: 'dracula',
    units: 'imperial',
    panel: null,
    ecu: { state: 'stopped', rateHz: 0, errors: 0, simulated: false, obd2: false },
    cyd: { state: 'off', mode: 'off', sdLogging: false, mapMatch: null },
    gps: { source: '', sats: null, heading: null, lat: null, lon: null, altM: null, accuracyM: null, tripM: 0, device: '' },
    stall: { state: 'off', bufferS: 0, preS: 20, postS: 5, postLeftS: 0, count: 0, lastFile: null },
    codes: { mil: null, milSinceUnixMs: null, milDrive: null, milDriveT: null, busy: '', lastReadUnixMs: null, codes: [], error: '', clearedUnixMs: null },
    codeActions: null,
    driveSend: null,
    setupTab: null,
    channels: {},
    history: {},
    raw: {},
    alarms: [],
    recording: { active: false, startedUnixMs: null, drive: null },
    marks: [],
    demo: false,
    replayRequest: null,
    gpsFocus: null,
    powerFocus: null,
    replayDrive: null,
    stallBanner: null,
    message: null,
    linkInfo: '',
  };
}

export const useSession = create<Session>()((set, get) => ({
  ...initialSession(),
  ...loadPrefs(),

  setScreen: (screen) => set({ screen }),
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set({ theme: get().theme === 'dracula' ? 'darker' : 'dracula' }),
  setUnits: (units) => set({ units }),
  openPanel: (panel) => set({ panel }),
  togglePanel: (panel) => set({ panel: get().panel === panel ? null : panel }),
  closePanel: () => set({ panel: null }),
  setEcu: (patch) => set({ ecu: { ...get().ecu, ...patch } }),
  setCyd: (patch) => set({ cyd: { ...get().cyd, ...patch } }),
  setGps: (patch) => {
    const cur = get().gps;
    if ((Object.keys(patch) as (keyof GpsStatus)[]).some((k) => patch[k] !== cur[k])) set({ gps: { ...cur, ...patch } });
  },
  setStall: (patch) => set({ stall: { ...get().stall, ...patch } }),
  setCodes: (codes) => set({ codes }),
  setCodeActions: (codeActions) => set({ codeActions }),
  setDriveSend: (driveSend) => set({ driveSend }),
  openSetup: (setupTab) => set(setupTab ? { setupTab, screen: 'setup' } : { setupTab }),

  updateChannels: (states) => {
    if (!states.length) return;
    const { channels, history } = get();
    const nextC = { ...channels };
    let nextH = history;
    for (const st of states) {
      const name = st.spec.name;
      nextC[name] = st;
      const h = history[name];
      if (!h || st.t - h.lastT >= HISTORY_DT || st.t < h.lastT) {
        if (nextH === history) nextH = { ...history };
        const v = h && st.t >= h.lastT ? h.v.slice(h.v.length >= HISTORY_N ? 1 : 0) : [];
        v.push(st.fresh ? st.value : null);
        nextH[name] = { lastT: st.t, v };
      }
    }
    set({ channels: nextC, history: nextH });
  },
  clearChannels: () => set({ channels: {}, history: {}, raw: {} }),
  setRaw: (bytes) => set({ raw: { ...get().raw, ...bytes } }),
  setAlarms: (alarms) => set({ alarms }),
  acknowledgeAlarms: () => {
    const { alarms } = get();
    if (alarms.some((a) => !a.acked)) set({ alarms: alarms.map((a) => ({ ...a, acked: true })) });
  },
  startRecording: (drive = null) =>
    set({ recording: { active: true, startedUnixMs: Date.now(), drive }, stall: { ...get().stall, count: 0 } }),
  stopRecording: () => set({ recording: { active: false, startedUnixMs: null, drive: null } }),
  setDrive: (drive) => set({ recording: { ...get().recording, drive } }),
  mark: (text) => {
    const marks = [...get().marks, text ? { unixMs: Date.now(), text } : { unixMs: Date.now() }];
    set({ marks });
    // the desktop's words (session.py mark)
    get().say(get().recording.active ? `Marker ${marks.length} dropped` : 'Not recording: marker ignored');
    return marks.length;
  },
  escape: () => {
    if (get().panel !== null) { set({ panel: null }); return; }
    // as the desktop: Esc dismisses the stall banner and acknowledges the alarms
    if (get().stallBanner) set({ stallBanner: null });
    get().acknowledgeAlarms();
  },
  setDemo: (demo) => set({ demo }),
  say: (text, seconds = 6) => set({ message: { text, untilMs: Date.now() + seconds * 1000 } }),
  showStallBanner: (stallBanner) => set({ stallBanner }),
  dismissStallBanner: () => set({ stallBanner: null }),
  openStallBanner: () => {
    const b = get().stallBanner;
    if (!b) return;
    set({ stallBanner: null });
    openInReplay(b.drive, b.t);
  },
  setLinkInfo: (linkInfo) => { if (linkInfo !== get().linkInfo) set({ linkInfo }); },
}));

// Theme, units and the last screen survive a reload.
useSession.subscribe((s, prev) => {
  if (s.theme !== prev.theme || s.units !== prev.units || s.screen !== prev.screen) savePrefs(s);
});

/** Back to a fresh session (tests, disconnect). Keeps nothing. */
export function resetSession(): void {
  useSession.setState(initialSession());
}

let navSeq = 0;

/** Events / Live (Enter on a caught stall) -> F4 Replay at a moment of a drive. */
export function openInReplay(drive: string, t: number): void {
  useSession.setState({ replayRequest: { drive, t, seq: ++navSeq }, screen: 'replay' });
}

/** Events / Replay -> F6 GPS map at a moment of a drive. */
export function showOnMap(drive: string, t: number): void {
  useSession.setState({ gpsFocus: { drive, t, seq: ++navSeq }, screen: 'gps' });
}

/** Replay -> F5 Power over a span of a drive. */
export function openInPower(drive: string, t0: number, t1: number): void {
  useSession.setState({ powerFocus: { drive, t0, t1, seq: ++navSeq }, screen: 'power' });
}

/** The alarm level a channel's tile shows: 0 none, 1 warn, 2 alarm. */
export function alarmLevel(s: Pick<SessionData, 'alarms' | 'channels'>, channel: string): 0 | 1 | 2 {
  let level: 0 | 1 | 2 = s.channels[channel]?.alarm ?? 0;
  for (const a of s.alarms) {
    if (a.channel === channel) level = Math.max(level, a.level === 'alarm' ? 2 : 1) as 0 | 1 | 2;
  }
  return level;
}

/** An unacknowledged alarm on this channel (its icon blinks). */
export function alarmUnacked(s: Pick<SessionData, 'alarms'>, channel: string): boolean {
  return s.alarms.some((a) => a.channel === channel && !a.acked);
}
