/**
 * Replay's GPS map: F6's map canvas (src/ui/gps/MapView, cached OSM tiles in
 * the night look) with the drive's track coloured by a chosen channel, the
 * car at the cursor as the Map view's arrow (pointing the way it was going)
 * and the events as pins. Without tiles (offline, nothing cached, tiles
 * switched off) the track still draws on a plain grid.
 *
 * The colour picker and the tiles switch float over the map as one compact
 * glass row at the top, to the right of MapView's zoom buttons; the colour
 * scale is one thin line at the bottom. The map here is small (about
 * 310 x 320 on the radio), so these stay 34 px high even on touch and the
 * track keeps the room.
 *
 * MapView draws the cursor itself (the arrow, turned to cursor.heading). This
 * file hands it the cursor with the heading worked out from the fixes around
 * it, which is steadier than the logged one at low speed.
 */
import { useMemo, useState, type CSSProperties } from 'react';
import type { LoadedDrive } from '../../core/types';
import { valueAt } from '../../core/analysis/cursors';
import MapView, { COLOUR_BINS, type MapPin } from '../gps/MapView';
import { Track, place } from '../gps/geo/track';
import { binColours, rgbHex, valueRange } from '../gps/geo/ramps';
import { loadMapSettings } from '../gps/settings';
import { defaultStore, isOsm, OSM_ATTRIBUTION, sourceFor, TileFetcher } from '../gps/tiles';
import type { PinKind } from '../gps/pins';
import { FONTS, type Theme } from '../theme';
import { btnStyle, GLASS, panelStyle, TYPE, useChrome } from '../kit';
import { channelMeta, num } from './channels';
import type { DriveEvent, EventKind } from '../events/detect';

export const COLOUR_CHANNELS = ['vss', 'rpm', 'tps', 'map', 'lat_g', 'accel_g', 'gear', 'power'];

const PIN: Partial<Record<EventKind, PinKind>> = { stall: 'stall', near_stall: 'nearstall', dropout: 'dropout', mark: 'marker', harsh_accel: 'alarm', harsh_brake: 'alarm', corner: 'alarm' };

let shared: { fetcher: TileFetcher | null; attribution: string } | null = null;

/** One tile fetcher for Replay (the same cache as F6). */
function tiles(): { fetcher: TileFetcher | null; attribution: string } {
  if (shared) return shared;
  try {
    const s = loadMapSettings();
    const src = sourceFor(s.tileUrl, s.attribution);
    shared = { fetcher: new TileFetcher(defaultStore(src, s.cacheMb), src, { online: s.online }),
      attribution: s.attribution || (isOsm(src) ? OSM_ATTRIBUTION : '') };
  } catch (err) {
    console.error('map tiles unavailable', err);
    shared = { fetcher: null, attribution: '' };
  }
  return shared;
}

/** Which way the car was going at fix `index`, degrees clockwise from north: from the fixes around it, else the logged heading. */
function travelDeg(track: Track, index: number, logged: number): number {
  const n = track.t.length;
  const i = Math.min(n - 1, Math.max(0, Math.floor(index)));
  // the nearest pair of fixes around i that are far enough apart to give a direction (about a metre)
  for (let w = 1; w <= 8; w++) {
    const a = Math.max(0, i - w + 1), b = Math.min(n - 1, i + w);
    const dx = track.x[b]! - track.x[a]!, dy = track.y[b]! - track.y[a]!;
    if (Math.hypot(dx, dy) > 2e-8) return (Math.atan2(dx, -dy) * 180) / Math.PI;
  }
  return logged;   // not moving: the logged heading (MapView shows a dot when there is none)
}

interface Props {
  drive: LoadedDrive;
  theme: Theme;
  /** drive time of the cursor */
  cursorT: number;
  events: DriveEvent[];
  selected?: string | null;
  colourBy: string;
  onColourBy(ch: string): void;
  /** drive time picked on the track or a pin */
  onPick(t: number): void;
}

export function ReplayMap({ drive, theme: t, cursorT, events, selected, colourBy, onColourBy, onPick }: Props) {
  const ch = useChrome();
  const [tilesOn, setTilesOn] = useState(true);
  const track = useMemo(() => Track.fromDrive(drive), [drive]);
  const series = drive.series[colourBy] ?? (colourBy === 'vss' ? drive.series.gps_speed : undefined);
  const values = useMemo(() => (series ? Float64Array.from(track.t, (tt) => valueAt(series, tt)) : null), [series, track]);
  const [lo, hi, diverging] = useMemo(() => (values ? valueRange(colourBy, values) : [0, 1, false] as [number, number, boolean]), [values, colourBy]);
  const pins = useMemo<MapPin[]>(() => events.flatMap((e) => {
    const kind = PIN[e.kind];
    const at = kind ? place(track, e.t) : null;
    return kind && at ? [{ lat: at[0], lon: at[1], kind, t: e.t, id: e.id, title: e.title, selected: e.id === selected }] : [];
  }), [events, track, selected]);
  const cursor = useMemo(() => {
    const pos = track.at(cursorT);
    if (pos || track.empty) return pos;
    // before the first fix or in a short GPS gap: the nearest fix within 5 s
    let best = -1, bd = 5;
    for (let i = 0; i < track.t.length; i++) { const d = Math.abs(track.t[i]! - cursorT); if (d <= bd) { bd = d; best = i; } }
    return best >= 0 ? track.at(track.t[best]!) : null;
  }, [track, cursorT]);
  // the car at the cursor, pointing the way it was going there
  const car = useMemo(() => (cursor ? { ...cursor, heading: travelDeg(track, cursor.index, cursor.heading) } : null), [track, cursor]);

  const tileInfo = tilesOn ? tiles() : { fetcher: null, attribution: '' };
  const meta = channelMeta(colourBy, drive);
  const ramp = binColours(COLOUR_BINS, diverging).map(rgbHex);

  if (track.empty) {
    return (
      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: t.fg2, fontSize: TYPE.body, fontWeight: 600, padding: 16, textAlign: 'center' }}>
        No GPS in this drive. The CYD logs positions when it has a fix.
      </div>
    );
  }
  // a small map: one compact row beside the zoom column (10 px in, `hit` wide), a thin scale line at the bottom
  const rowH = Math.min(ch.hit, 34);
  const glass: CSSProperties = { ...panelStyle(t, { glass: true, cut: 8 }), position: 'absolute', zIndex: 500, display: 'flex', alignItems: 'center', boxSizing: 'border-box', fontFamily: FONTS.sans };
  const figure: CSSProperties = { fontFamily: FONTS.mono, fontWeight: 800, letterSpacing: '-0.02em', color: t.fg, flexShrink: 0 };
  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <MapView theme={t} fetcher={tileInfo.fetcher} attribution={tileInfo.attribution} track={track} values={values}
        lo={lo} hi={hi} diverging={diverging} pins={pins} cursor={car} fitKey={drive.info.name}
        onTrackClick={onPick} onPinClick={(p) => p.t !== undefined && onPick(p.t)} />
      <div style={{ ...glass, left: 10 + ch.hit + 6, top: 10, maxWidth: `calc(100% - ${10 + ch.hit + 6 + 6}px)`, gap: 5, padding: '3px 9px 3px 5px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0, flex: '0 1 auto', fontSize: TYPE.label, fontWeight: 800, lineHeight: 1.05, color: t.fg }}>
          {/* the words fold onto two or three lines when the map is narrow, rather than push the row wider */}
          <span style={{ flex: '0 1 auto', minWidth: 0 }}>GPS · coloured by{' '}</span>
          <select aria-label="Colour the track by" value={colourBy} onChange={(e) => onColourBy(e.target.value)}
            style={{ height: rowH, boxSizing: 'border-box', flex: '0 1 auto', minWidth: 62, maxWidth: 120, padding: '0 2px', background: t.bg, color: t.fg, border: `2px solid ${t.rule}`,
              fontFamily: FONTS.sans, fontSize: TYPE.label, fontWeight: 800, touchAction: 'manipulation' }}>
            {COLOUR_CHANNELS.filter((c) => drive.series[c] || (c === 'vss' && drive.series.gps_speed)).map((c) => (
              <option key={c} value={c}>{channelMeta(c, drive).label.toLowerCase()}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => setTilesOn((v) => !v)} aria-pressed={tilesOn}
          style={{ ...btnStyle(t, { hit: rowH, pressed: tilesOn, glass: true }), flexShrink: 0, padding: '0 6px', fontSize: TYPE.label }}>
          {tilesOn ? 'Tiles on' : 'Tiles off'}
        </button>
      </div>
      {/* the colour scale and the pin key: one line, above Leaflet's scale bar and credit */}
      <div style={{ position: 'absolute', zIndex: 500, left: 8, bottom: 34, maxWidth: 'calc(100% - 16px)', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 6,
        padding: '1px 8px', background: GLASS, fontFamily: FONTS.sans, fontSize: TYPE.label, lineHeight: 1.3, fontWeight: 700, color: t.fg2, whiteSpace: 'nowrap', overflow: 'hidden', pointerEvents: 'none' }}>
        <span style={figure}>{num(lo, meta.decimals)}</span>
        <span style={{ flex: '0 1 70px', minWidth: 22, height: 8, border: `1px solid ${t.fg2}`, boxSizing: 'border-box', background: `linear-gradient(90deg, ${ramp.join(', ')})` }} />
        <span style={figure}>{num(hi, meta.decimals)} {meta.units}</span>
        <span style={{ fontSize: TYPE.tiny, color: t.fg, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>● near-stall ■ dropout</span>
      </div>
    </div>
  );
}
