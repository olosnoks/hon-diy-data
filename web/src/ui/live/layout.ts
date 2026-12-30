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
 * with nothing to show is left out, groupBasis and groupWeight give each
 * group the height its rows need plus a share of the spare, and fitTiles
 * picks each group's tile columns and text scale from the room it has
 * (tileMetrics / tileHeight are the tile's real sizes, shared with Tile.tsx).
 */
import type { SessionData } from '../../core/session';
import { gearOfRatio } from '../../core/analysis/gear';
import { TYPE } from '../kit';
import { formatBound } from '../shell/format';

export type Ctx = SessionData;

/** "12-05 14:58" (local) for the codes tile's note. */
function milSinceText(unixMs: number): string {
  const d = new Date(unixMs);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export interface TileDef {
  /** Channel name; for a derived tile (no channel) a unique key. */
  name: string;
  /** Overrides spec.label (also the label when the channel is missing). */
  label?: string;
  note?: string | ((s: Ctx) => string);
  /** Draw the note in the alarm colour (a known problem, not an alarm). */
  noteWarn?: boolean | ((s: Ctx) => boolean);
  /** What the tile says while its channel is not there (default: not in address map). */
  missingNote?: string;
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

/** The gear now, from rpm ÷ ECU speed against the car's measured ratios (core/analysis/gear.ts). */
function gearNow(s: Ctx): { text: string; note: string } {
  const rpm = v(s, 'rpm'), vss = v(s, 'vss');
  if (rpm === null || vss === null) return { text: '---', note: '' };
  if (vss < 1) return { text: '—', note: 'stopped' };
  if (vss < 5) return { text: '—', note: 'crawling' };
  const g = gearOfRatio(rpm / vss, undefined, 0.08);
  return g ? { text: String(g), note: 'from rpm ÷ speed' } : { text: 'N', note: 'clutch in, neutral or shifting' };
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export function compass(deg: number): string {
  return COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8]!;
}

function lengthText(m: number, units: Ctx['units']): string {
  return units === 'imperial' ? `${Math.round(m / 0.3048)} ft` : `${Math.round(m)} m`;
}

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
      { name: 'ect', label: 'Coolant' },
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
    id: 'gps', title: 'GPS · TRIP',
    sub: (s) => (s.gps.source === 'device' ? "this device's receiver" : s.gps.source !== '' ? 'from the CYD' : NO_FIX[s.gps.device] ?? 'no GPS here'),
    tiles: [
      { name: 'gps_speed', label: 'GPS speed', missingNote: 'no GPS fix', note: gpsNote, noteWarn: (s) => s.gps.source === '' && (s.gps.device === 'denied' || s.gps.device === 'off') },
      {
        name: 'gear', label: 'Gear',
        display: (s) => ({ text: gearNow(s).text }),
        note: (s) => gearNow(s).note,
      },
      {
        name: 'gps_heading', label: 'Heading',
        display: (s) => (s.gps.heading === null || s.gps.source === '' ? { text: '---' } : { text: `${Math.round(s.gps.heading) % 360}°`, unit: compass(s.gps.heading), verified: true }),
      },
      {
        name: 'gps_sats', label: 'Satellites',
        display: (s) => (s.gps.sats === null || s.gps.source === '' ? { text: '---' } : { text: String(s.gps.sats), verified: true }),
        note: (s) => (s.gps.accuracyM !== null && s.gps.source !== '' ? `within ${lengthText(s.gps.accuracyM, s.units)}` : ''),
      },
      {
        name: 'gps_alt', label: 'Altitude',
        display: (s) => (s.gps.altM === null || s.gps.source === '' ? { text: '---' }
          : s.units === 'imperial' ? { text: String(Math.round(s.gps.altM / 0.3048)), unit: 'ft', verified: true } : { text: String(Math.round(s.gps.altM)), unit: 'm', verified: true }),
      },
      {
        name: 'speed_diff', label: 'Speedo − GPS',
        display: (s) => {
          const ecu = v(s, 'vss'), gps = v(s, 'gps_speed');
          if (ecu === null || gps === null) return { text: '---' };
          const d = (ecu - gps) / (s.units === 'imperial' ? 1.609344 : 1);
          return { text: `${d > 0.05 ? '+' : d < -0.05 ? '−' : ''}${Math.abs(d).toFixed(1)}`, unit: s.units === 'imperial' ? 'mph' : 'km/h' };
        },
        note: 'ECU speed against GPS',
      },
      {
        name: 'trip', label: 'Trip',
        display: (s) => (s.units === 'imperial' ? { text: (s.gps.tripM / 1609.344).toFixed(1), unit: 'mi', verified: true } : { text: (s.gps.tripM / 1000).toFixed(1), unit: 'km', verified: true }),
        note: 'by GPS since the app started',
      },
      {
        // The trouble codes (was "Stalls caught / catcher armed": always armed while recording).
        name: 'codes', label: 'Trouble codes',
        display: (s) => {
          const stored = s.codes.codes.filter((c) => c.status === 'stored');
          if (s.codes.lastReadUnixMs === null && !stored.length) return { text: s.codes.mil ? 'MIL' : '---' };
          if (!s.codes.codes.length) return { text: 'none', verified: true };
          const first = (stored[0] ?? s.codes.codes[0])!;
          const more = s.codes.codes.length - 1;
          return { text: first.code, unit: more > 0 ? `+${more}` : undefined, verified: true };
        },
        note: (s) => {
          const c = s.codes;
          const stalls = `${s.stall.count} stall${s.stall.count === 1 ? '' : 's'}`;
          if (c.busy) return c.busy === 'reading' ? 'reading codes…' : 'clearing codes…';
          if (c.mil && c.milSinceUnixMs !== null) return `MIL since ${milSinceText(c.milSinceUnixMs)} · ${stalls}`;
          return c.mil === false ? `MIL off · ${stalls}` : stalls;
        },
        noteWarn: (s) => s.codes.mil === true,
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

/** The group's tiles: the table's channels the map has; the worked-out tiles (gear, trip, GPS) always. */
export function tilesFor(group: GroupDef, channels: Ctx['channels']): TileDef[] {
  const known = Object.keys(channels).length > 0;
  return group.tiles.filter((d) => {
    if (d.display || group.id === 'gps') return true;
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
export const COLUMNS: string[][] = [['engine', 'ignition', 'electrical'], ['idle', 'gps'], ['fuel']];

/** A group with nothing to show is left out (a map without any of its channels). */
export function groupShown(group: GroupDef, s: Pick<Ctx, 'channels'>): boolean {
  return tilesFor(group, s.channels).length > 0;
}

/** What a group's own frame takes, in design pixels (index.tsx draws exactly this): the title line, the tile
 *  box's padding and gap, and the idle bar (IdleBar.tsx: 64 high, 33 on a short screen). */
export function groupFrame(compact = false): { head: number; padX: number; padY: number; gap: number; idleBar: number } {
  return compact ? { head: 25, padX: 6, padY: 4, gap: 4, idleBar: 33 } : { head: 27, padX: 10, padY: 6, gap: 6, idleBar: 64 };
}

/** The fewest tile rows a group can do with: its tiles four across. */
export function groupRows(tiles: number): number {
  return Math.ceil(Math.max(1, tiles) / 4);
}

/** The share of its column's spare height a group asks for: one part per tile row, so the rows of a column
 *  come out the same height (the idle bar is in groupBasis: a fixed height, not a share). */
export function groupWeight(group: GroupDef, tiles: number): number {
  return groupRows(group.tiles.length ? tiles : 0);
}

/** The height a group must have before any spare is shared out: its frame, its idle bar and its rows at
 *  the smallest tile. With this as the flex basis no group is squeezed under its rows while another has spare. */
export function groupBasis(group: GroupDef, tiles: number, compact = false): number {
  const f = groupFrame(compact), rows = groupRows(tiles);
  return 2 + f.head + (group.idleBar ? f.idleBar : 0) + 2 * f.padY + rows * tileHeight(MIN_SCALE, compact) + f.gap * (rows - 1);
}

/** A tile's width at scale 1, in design pixels, and its height on the old straight-line model (kept for the
 *  width; the height that counts is tileHeight). */
export const TILE_BASE = { w: 132, h: 96 };
export const TILE_BASE_COMPACT = { w: 120, h: 70 };
export const MAX_SCALE = 2.4;
/** A crowded group draws its tiles this much smaller before it starts to scroll. */
export const MIN_SCALE = 0.72;

/** The sizes Tile.tsx draws with at a scale, so the tile and the fit use the same numbers. `tight` is the
 *  short-screen set (also used by a crowded group, scale under 1). The label and the note are what a driver
 *  reads: never under TYPE.label (13.5) from scale 1 up, 12 only in a crowded group (scale under 1). The
 *  sparkline's row is never lower than the min / max figures beside it (12 px), so they stay off the bar. */
export interface TileMetrics { tight: boolean; small: number; text: number; line: number; value: number; valueLine: number; padY: number; gap: number; meter: number; spark: number }
export function tileMetrics(scale: number, compact = false): TileMetrics {
  const tight = compact || scale < 1;
  const small = 1 + (scale - 1) * 0.5;          // the small text grows half as fast as the tile
  const text = scale < 1 ? TYPE.tiny : Math.max(TYPE.label, 12 * small);
  const value = (compact ? 19 : 24) * scale;
  return {
    tight, small, text, line: text * (tight ? 1.15 : 1.2), value, valueLine: value * (tight ? 1.05 : 1.1),
    padY: tight ? 5 : 9, gap: tight ? 0 : 2, meter: (tight ? 4 : 5) + 2, spark: Math.max(tight ? 12 : 14, 11 * small),
  };
}

/** The height of the tallest tile at a scale: border, padding, label, value, range bar, sparkline, note
 *  (one px to spare). A label on two lines needs one `line` more. */
export function tileHeight(scale: number, compact = false): number {
  const m = tileMetrics(scale, compact);
  return Math.ceil(2 + m.padY + 4 * m.gap + 2 * m.line + Math.max(m.valueLine, m.line) + m.meter + m.spark + 1);
}

/** The largest scale whose tile is at most rowH high; under MIN_SCALE when not even the smallest tile fits. */
function scaleForHeight(rowH: number, compact: boolean): number {
  const least = tileHeight(MIN_SCALE, compact);
  if (rowH < least) return (MIN_SCALE * Math.max(0, rowH)) / least;
  if (tileHeight(MAX_SCALE, compact) <= rowH) return MAX_SCALE;
  let lo = MIN_SCALE, hi = MAX_SCALE;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    if (tileHeight(mid, compact) <= rowH) lo = mid; else hi = mid;
  }
  return lo;
}

export interface TileFit { cols: number; rows: number; scale: number }

/**
 * Tile columns and text scale for n tiles in a w x h box: the column count
 * (1 to 4) whose tiles can be drawn largest, between MIN_SCALE (then the
 * group scrolls) and MAX_SCALE. The width is judged against TILE_BASE.w, the
 * height against what the tile really draws (tileHeight), so a row that is
 * said to fit does fit. Where two counts come out the same (six tiles as
 * 3 x 2 or 4 x 2) the fewer columns win: wider tiles, room for the labels,
 * no empty cells. No room known (w or h 0): three columns, scale 1.
 */
export function fitTiles(n: number, w: number, h: number, gap: number, compact = false): TileFit {
  const base = compact ? TILE_BASE_COMPACT : TILE_BASE;
  if (n <= 0 || w <= 0 || h <= 0) return { cols: 3, rows: Math.max(1, Math.ceil(n / 3)), scale: 1 };
  let best: TileFit = { cols: 3, rows: Math.ceil(n / 3), scale: 0 };
  for (let cols = 1; cols <= Math.min(4, n); cols++) {
    const rows = Math.ceil(n / cols);
    const scale = Math.min((w - gap * (cols - 1)) / cols / base.w, scaleForHeight((h - gap * (rows - 1)) / rows, compact));
    if (scale > best.scale + 1e-6) best = { cols, rows, scale };
  }
  return { ...best, scale: Math.min(MAX_SCALE, Math.max(MIN_SCALE, best.scale)) };
}

/** How the rows of a fitted group are laid out in a box h high: `rowPx` null = the rows share the box (they
 *  fit); a number = the rows are that high and the group scrolls, whole rows, nothing cut. `wrap` = the rows
 *  have a spare line, so a long label may take two. Not measured yet (h 0): rows as high as their tiles. */
export function tileRows(fit: TileFit, h: number, gap: number, compact = false): { measured: boolean; rowPx: number | null; wrap: boolean } {
  if (h <= 0) return { measured: false, rowPx: null, wrap: false };
  const need = tileHeight(fit.scale, compact);
  const rowH = (h - gap * (fit.rows - 1)) / fit.rows;
  if (rowH < need) return { measured: true, rowPx: need, wrap: false };
  return { measured: true, rowPx: null, wrap: rowH >= need + tileMetrics(fit.scale, compact).line };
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
