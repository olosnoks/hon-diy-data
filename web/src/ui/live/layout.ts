/**
 * F1 Live layout (design canvas "F1 Live: grouped by system"): six groups,
 * the tiles in each, their one-line notes, and the switches strip.
 *
 * The channel set per group is the desktop's group table (screens/sensors.py
 * PANELS, SWITCHES, FALLBACK; PARITY-DECISIONS row 20): channels are matched
 * by name, a channel the map does not have is not shown (until a map is
 * known, the table's first choices show as "not in address map"), a second
 * choice shows only when the first is not in the map, and a channel the
 * table does not name goes to the Raw drawer.
 *
 * The web adds to the desktop table the worked-out channels a driver wants in
 * view (baro, RPM rate, injector duty, fuel flow, AFR estimate, battery sag),
 * and sizes the tiles to fill the screen: COLUMNS places the groups, a group
 * with nothing to show is left out, and fitTiles picks each group's tile
 * columns and text scale from the room it has.
 */
import type { SessionData } from '../../core/session';
import { formatBound } from '../shell/format';

export type Ctx = SessionData;

export interface TileDef {
  /** Channel name; for a derived tile (no channel) a unique key. */
  name: string;
  /** Overrides spec.label (also the label when the channel is missing). */
  label?: string;
  note?: string | ((s: Ctx) => string);
  /** Draw the note in the alarm colour (a known problem, not an alarm). */
  noteWarn?: boolean | ((s: Ctx) => boolean);
  /** Only with a CYD connected (its SD log, link and stall count). */
  cydOnly?: boolean;
  /** A derived tile or a value shown as words (gear N). */
  display?: (s: Ctx) => { text: string; unit?: string; verified?: boolean } | null;
}

export interface GroupDef {
  id: string;
  title: string;
  /** The title when it depends on what is connected (the CYD group is just "GPS" with no CYD). */
  titleFor?: (s: Ctx) => string;
  sub: (s: Ctx) => string;
  tiles: TileDef[];
  /** The RPM-vs-idle-target bar with the stall zone. */
  idleBar?: boolean;
}

const v = (s: Ctx, name: string): number | null => {
  const st = s.channels[name];
  return st && st.fresh ? st.value : null;
};

const bound = (s: Ctx, name: string, which: 'min' | 'max'): string => {
  const st = s.channels[name];
  return st ? formatBound(st[which], st.spec, s.units) : '---';
};

export const GEAR_WORD = ['N', '1', '2', '3', '4', '5'];

/** A map is known and no CYD is connected: the CYD group shows only what else feeds it (this device's GPS). */
const cydOff = (s: Ctx): boolean => s.cyd.state === 'off' && Object.keys(s.channels).length > 0;

const NO_FIX: Record<string, string> = {
  denied: 'location not allowed', off: 'location is switched off', none: 'no GPS receiver', asking: 'allow location', ok: 'waiting for a fix',
};

/** Under GPS speed: satellites and whose GPS it is, or why there is no fix. */
function gpsNote(s: Ctx): string {
  const g = s.gps;
  if (g.source !== '') return `${g.sats !== null ? `${g.sats} sats · ` : ''}${g.source === 'device' ? 'this device' : 'CYD'}`;
  if (s.cyd.sats !== undefined) return `${s.cyd.sats} sats · fix ${s.cyd.fix || 'none'}`;
  return NO_FIX[g.device] ?? '';
}

export const GROUPS: GroupDef[] = [
  {
    id: 'engine', title: 'ENGINE',
    sub: (s) => {
      const rpm = v(s, 'rpm'), vss = v(s, 'vss'), ect = v(s, 'ect');
      if (rpm === null) return 'no data';
      if (rpm < 50) return 'engine off';
      if (vss !== null && vss > 1) return 'driving';
      return `${ect !== null && ect < 60 ? 'cold' : 'warm'} idle, stopped`;
    },
    tiles: [
      { name: 'rpm', note: (s) => `min ${bound(s, 'rpm', 'min')} · max ${bound(s, 'rpm', 'max')}` },
      { name: 'map', note: (s) => { const b = v(s, 'baro'); return b === null ? '' : `baro ${Math.round(b)}`; } },
      { name: 'tps', label: 'Throttle', note: 'opening, closed = 0' },
      { name: 'load_ecu', label: 'Load', note: 'ECU calc' },
      { name: 'load', label: 'Load', note: 'ECU calc' },
      { name: 'ect', label: 'Coolant', note: (s) => (s.units === 'imperial' ? 'reads ~25 °F low?' : 'reads ~14 °C low?'), noteWarn: true },
      { name: 'iat', label: 'Intake air' },
      { name: 'baro', label: 'Baro' },
      { name: 'rpm_rate', label: 'RPM rate', note: 'over 0.5 s' },
    ],
  },
  {
    id: 'idle', title: 'IDLE CONTROL', sub: () => 'what the ECU asks for vs gets', idleBar: true,
    tiles: [
      { name: 'idle_target', label: 'Idle target', note: 'set by coolant' },
      { name: 'iac_cmd', label: 'IAC command', note: 'moves first' },
      { name: 'iacv', label: 'Idle valve', note: (s) => ((v(s, 'iacv') ?? 99) < 10 ? 'near floor' : ''), noteWarn: true },
      { name: 'iac_learn', label: 'IAC learn', note: (s) => ((v(s, 'ect') ?? 99) < 80 ? 'frozen: coolant low' : '') },
      { name: 'ign_limit', label: 'RPM×MAP idx' },
      { name: 'vss', label: 'Speed', note: (s) => { const g = v(s, 'gear'); return g === null ? '' : `gear ${GEAR_WORD[Math.round(g)] ?? g}`; } },
    ],
  },
  {
    id: 'fuel', title: 'FUEL',
    sub: (s) => { const cl = v(s, 'closed_loop'); return cl === null ? '' : cl >= 0.5 ? 'closed loop' : 'open loop'; },
    tiles: [
      { name: 'stft', label: 'Short trim' },
      {
        name: 'ltft', label: 'Long trim',
        note: (s) => {
          const a = v(s, 'stft'), b = v(s, 'ltft');
          if (a === null || b === null) return '';
          const t = Math.round(a + b);
          return `total ${t > 0 ? '+' : t < 0 ? '−' : ''}${Math.abs(t)} %`;
        },
        noteWarn: (s) => Math.abs((v(s, 'stft') ?? 0) + (v(s, 'ltft') ?? 0)) >= 15,
      },
      { name: 'o2', label: 'O2 front', note: 'switching 0.1–0.9' },
      { name: 'o2_2', label: 'O2 rear', note: 'post-cat' },
      { name: 'o2_post', label: 'O2 rear', note: 'post-cat' },
      { name: 'inj', label: 'Injector' },
      { name: 'inj_duty', label: 'Inj duty', note: 'above 85 = out of fuel' },
      { name: 'fuel_flow', label: 'Fuel flow', note: 'estimate' },
      { name: 'afr_est', label: 'AFR est.', note: 'rough, not a wideband' },
      { name: 'purge_duty', label: 'Purge duty?' },
      { name: 'fuel_status', label: 'Fuel status' },
    ],
  },
  {
    id: 'ignition', title: 'IGNITION', sub: () => 'timing and VTEC',   // the artboard's 'formula fixed 11-26' was a dated note; the desktop's words
    tiles: [
      { name: 'ign', label: 'Timing', note: 'BTDC' },
      { name: 'vtec', label: 'VTEC', note: (s) => ((s.channels.vtec?.max ?? 0) >= 0.5 ? `seen at ${bound(s, 'rpm', 'max')}` : 'not seen this drive') },
      { name: 'vtec_psw', label: 'VTEC press. sw' },
      { name: 'knock', label: 'RPM idx 0x3C' },
    ],
  },
  {
    id: 'electrical', title: 'ELECTRICAL',
    sub: (s) => {
      const b = v(s, 'batt');
      if (b === null) return '';
      return b >= 13.2 ? 'charging normal' : b >= 12.4 ? 'charging low' : 'not charging';
    },
    tiles: [
      { name: 'batt', label: 'Battery', note: (s) => `min ${bound(s, 'batt', 'min')} at dips` },
      { name: 'alt_fr', label: 'Alt field' },
      { name: 'eld', label: 'Elec load', note: 'fan +7.5 A' },
      { name: 'batt_min_5s', label: 'Batt low 5 s', note: 'catches sags' },
    ],
  },
  {
    id: 'cyd', title: 'CYD · BLACK BOX',
    titleFor: (s) => (cydOff(s) ? 'GPS' : 'CYD · BLACK BOX'),
    sub: (s) => (cydOff(s) ? (s.gps.device !== '' ? "this device's receiver" : '') : 'GPS, its own SD log and stall catcher'),
    tiles: [
      { name: 'gps_speed', label: 'GPS speed', note: gpsNote, noteWarn: (s) => s.gps.source === '' && (s.gps.device === 'denied' || s.gps.device === 'off') },
      {
        name: 'gear', label: 'Gear', note: 'from rpm ÷ speed',
        display: (s) => { const g = v(s, 'gear'); return g === null ? null : { text: GEAR_WORD[Math.round(g)] ?? String(Math.round(g)) }; },
      },
      { name: 'trip', label: 'Trip' },
      {
        name: 'cyd_sd', label: 'CYD SD log', cydOnly: true,
        display: (s) => (s.cyd.state === 'off' ? null : { text: s.cyd.sdLogging ? 'REC' : 'OFF', verified: true }),
        note: (s) => [s.cyd.sdDrive !== undefined ? `drive ${s.cyd.sdDrive}` : '', s.cyd.sdFreeGb !== undefined ? `${s.cyd.sdFreeGb} GB free` : ''].filter(Boolean).join(' · '),
      },
      {
        name: 'cyd_link', label: 'CYD link', cydOnly: true,
        display: (s) => (s.cyd.state === 'off' ? null : { text: s.cyd.state === 'ok' ? s.cyd.mode.toUpperCase() : s.cyd.state.toUpperCase(), verified: true }),
        note: (s) => (s.cyd.mapHash ? `map #${s.cyd.mapHash} ${s.cyd.mapMatch === false ? '✗ mismatch' : s.cyd.mapMatch ? '✓' : ''}`.trim() : ''),
        noteWarn: (s) => s.cyd.mapMatch === false,
      },
      {
        name: 'cyd_stalls', label: 'CYD stalls', cydOnly: true,
        display: (s) => (s.cyd.state === 'off' ? null : { text: String(s.stall.count), verified: true }),
        note: (s) => (s.cyd.state === 'off' ? '' : s.stall.state),
      },
    ],
  },
];

/** The switches strip, in the canvas order. */
export const SWITCHES: { name: string; label: string }[] = [
  { name: 'starter', label: 'Starter' },
  { name: 'brake', label: 'Brake' },
  { name: 'psp', label: 'Steering load' },
  { name: 'ac_sw', label: 'A/C switch' },
  { name: 'ac_clutch', label: 'A/C clutch' },
  { name: 'fan', label: 'Fan' },
  { name: 'fuel_pump', label: 'Fuel pump' },
  { name: 'closed_loop', label: 'Closed loop' },
  { name: 'o2_heater', label: 'O2 heater?' },
  { name: 'mil', label: 'MIL' },
];

export const MAX_TILES = 12;

/** Second choices: shown only when the first is not in the map (desktop FALLBACK). */
export const FALLBACK: Record<string, string> = { load: 'load_ecu', o2_post: 'o2_2' };
/** Read into another tile's note, never a tile of their own (desktop CONSUMED). */
export const CONSUMED = ['gps_lat', 'gps_lon', 'gps_heading', 'gps_sats', 'gps_fix'];

/** The group's tiles: the table's channels the map has. The CYD group's worked-out tiles show
 *  always while a CYD is connected (`cydOn`); with none, only the channels something else feeds. */
export function tilesFor(group: GroupDef, channels: Ctx['channels'], cydOn = true): TileDef[] {
  const known = Object.keys(channels).length > 0;
  return group.tiles.filter((d) => {
    if (group.id === 'cyd') return cydOn || !known || (!d.cydOnly && !!channels[d.name]);
    if (d.display) return true;
    const first = FALLBACK[d.name];
    if (!known) return !first;                  // no map yet: the first choices, as placeholders
    if (first && channels[first]) return false;
    return !!channels[d.name];
  }).slice(0, MAX_TILES);
}

const PLACED = new Set([...GROUPS.flatMap((g) => g.tiles.map((d) => d.name)), ...SWITCHES.map((x) => x.name), ...CONSUMED]);

/** Channels the group table does not place (they go to the Raw drawer), by name. */
export function unplacedChannels(channels: Ctx['channels']): string[] {
  return Object.keys(channels).filter((n) => !PLACED.has(n)).sort();
}

/** The groups down each of the three screen columns. */
export const COLUMNS: string[][] = [['engine', 'electrical'], ['idle', 'ignition'], ['fuel', 'cyd']];

const CYD_CHANNELS = ['gps_speed', 'gear', 'trip'];

/** A group with nothing to show is left out: no tiles, or the CYD group with no CYD and none of its channels. */
export function groupShown(group: GroupDef, s: Pick<Ctx, 'channels' | 'cyd'>): boolean {
  if (group.id === 'cyd') {
    if (Object.keys(s.channels).length === 0) return true;      // no map yet: the placeholders
    return s.cyd.state !== 'off' || CYD_CHANNELS.some((n) => !!s.channels[n]);
  }
  return tilesFor(group, s.channels, s.cyd.state !== 'off').length > 0;
}

/** The share of its column's height a group asks for. */
export function groupWeight(group: GroupDef, tiles: number): number {
  return Math.max(1, tiles) / 3 + (group.idleBar ? 0.8 : 0) + 0.4;
}

/** A tile's size at scale 1, in design pixels (label, value, sparkline, note). */
export const TILE_BASE = { w: 132, h: 86 };
export const TILE_BASE_COMPACT = { w: 120, h: 62 };
export const MAX_SCALE = 2.4;
/** A crowded group draws its tiles this much smaller before it starts to scroll. */
export const MIN_SCALE = 0.72;

export interface TileFit { cols: number; rows: number; scale: number }

/**
 * Tile columns and text scale for n tiles in a w x h box: the column count
 * (1 to 4) whose tiles can be drawn largest, between MIN_SCALE (then the
 * group scrolls) and MAX_SCALE. No room known (w or h 0): three columns, scale 1.
 */
export function fitTiles(n: number, w: number, h: number, gap: number, compact = false): TileFit {
  const base = compact ? TILE_BASE_COMPACT : TILE_BASE;
  if (n <= 0 || w <= 0 || h <= 0) return { cols: 3, rows: Math.max(1, Math.ceil(n / 3)), scale: 1 };
  let best: TileFit = { cols: 3, rows: Math.ceil(n / 3), scale: 0 };
  for (let cols = Math.min(4, n); cols >= 1; cols--) {
    const rows = Math.ceil(n / cols);
    const scale = Math.min((w - gap * (cols - 1)) / cols / base.w, (h - gap * (rows - 1)) / rows / base.h);
    if (scale > best.scale + 1e-6) best = { cols, rows, scale };
  }
  return { ...best, scale: Math.min(MAX_SCALE, Math.max(MIN_SCALE, best.scale)) };
}

const isFlagSpec = (spec: Ctx['channels'][string]['spec']): boolean => spec.kind === 'flag';

/** Flags the map has that the table's strip does not name: added after it, so every flag is on screen. */
export function extraSwitches(channels: Ctx['channels']): { name: string; label: string }[] {
  return unplacedChannels(channels).filter((n) => isFlagSpec(channels[n]!.spec)).map((n) => ({ name: n, label: channels[n]!.spec.label || n }));
}

/** Every other value the map has (raw bytes still to be identified, the smoothed copies): the
 *  "other" band under the groups, so nothing the ECU sends is off screen. Map order. */
export function otherChannels(channels: Ctx['channels']): string[] {
  return Object.keys(channels).filter((n) => !PLACED.has(n) && !isFlagSpec(channels[n]!.spec));
}

/** A raw channel's label is its address ("Raw 0x2B" -> "0x2B"); others keep theirs. */
export function shortLabel(label: string): string {
  return label.replace(/^Raw\s+(?=0x)/i, '');
}
