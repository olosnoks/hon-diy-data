/**
 * Replay's GPS map: F6's map canvas (src/ui/gps/MapView, cached OSM tiles in
 * the night look) with the drive's track coloured by a chosen channel, the
 * car at the cursor as the Map view's arrow (pointing the way it was going)
 * and the events as pins. Without tiles (offline, nothing cached, tiles
 * switched off) the track still draws on a plain grid.
 *
 * The colour picker, the tiles switch and the colour scale float over the map
 * as glass panels (0.4.0 look, src/ui/kit), sized for a finger on the radio.
 *
 * The arrow is a Leaflet marker this file adds to MapView's own map. MapView
 * does not hand its map out, so a Leaflet init hook notes each map by its
 * container and the arrow looks its map up from there. If that ever fails,
 * MapView's plain cursor dot shows instead.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import L from 'leaflet';
import type { LoadedDrive } from '../../core/types';
import { valueAt } from '../../core/analysis/cursors';
import MapView, { COLOUR_BINS, type MapPin } from '../gps/MapView';
import { Track, place } from '../gps/geo/track';
import { binColours, rgbHex, valueRange } from '../gps/geo/ramps';
import { loadMapSettings } from '../gps/settings';
import { defaultStore, isOsm, OSM_ATTRIBUTION, sourceFor, TileFetcher } from '../gps/tiles';
import type { PinKind } from '../gps/pins';
import { FONTS, type Theme } from '../theme';
import { btnStyle, panelStyle, TYPE, useChrome } from '../kit';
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

/** Every Leaflet map by its container, so the arrow can join MapView's map. Notes only; changes no map. */
const maps = new WeakMap<HTMLElement, L.Map>();
L.Map.addInitHook(function (this: L.Map) { maps.set(this.getContainer(), this); });

const CAR = 46;

/** The Map view's car arrow (drive/Hud.tsx), smaller: a soft disc and an arrow in the live colour, outlined in fg. */
function carIcon(t: Theme): L.DivIcon {
  const html = `<svg xmlns="http://www.w3.org/2000/svg" data-car width="${CAR}" height="${CAR}" viewBox="-37 -37 74 74" style="display:block">`
    + `<circle r="34" fill="${t.livePoint}" opacity="0.18"/>`
    + `<path d="M0 -24 L18 20 L0 10 L-18 20 Z" fill="${t.livePoint}" stroke="${t.fg}" stroke-width="4" stroke-linejoin="round"/></svg>`;
  return L.divIcon({ html, className: 'hl-pin', iconSize: [CAR, CAR], iconAnchor: [CAR / 2, CAR / 2] });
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
  return Number.isFinite(logged) ? logged : 0;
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
  const turn = useMemo(() => (cursor ? travelDeg(track, cursor.index, cursor.heading) : 0), [track, cursor]);

  // the car arrow: a marker on MapView's map (found by its container once MapView has made it)
  const wrap = useRef<HTMLDivElement>(null);
  const car = useRef<{ map: L.Map; marker: L.Marker; look: string } | null>(null);
  const [arrow, setArrow] = useState(false);
  const noTrack = track.empty;
  useEffect(() => {
    if (noTrack) return;
    const el = wrap.current?.querySelector<HTMLElement>('.leaflet-container');
    const map = el ? maps.get(el) : undefined;
    if (!map) return;
    const marker = L.marker([0, 0], { interactive: false, keyboard: false, zIndexOffset: 2000 });
    car.current = { map, marker, look: '' };
    setArrow(true);
    return () => {
      car.current = null;
      setArrow(false);
      try { marker.remove(); } catch { /* the map went first */ }
    };
  }, [noTrack]);
  useEffect(() => {
    const c = car.current;
    if (!arrow || !c) return;
    if (!cursor) { c.marker.remove(); return; }
    const look = t.livePoint + t.fg;
    if (c.look !== look) { c.marker.setIcon(carIcon(t)); c.look = look; }
    c.marker.setLatLng([cursor.lat, cursor.lon]);
    if (!c.map.hasLayer(c.marker)) c.marker.addTo(c.map);
    const svg = c.marker.getElement()?.querySelector<SVGElement>('[data-car]');
    if (svg) svg.style.transform = `rotate(${turn.toFixed(1)}deg)`;
  }, [arrow, cursor, turn, t]);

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
  // controls a finger can hit, kept narrow enough for the small map
  const ctlText = ch.touch ? TYPE.body : TYPE.label;
  const glass: CSSProperties = { ...panelStyle(t, { glass: true, cut: 10 }), position: 'absolute', zIndex: 500, display: 'flex', flexWrap: 'wrap', alignItems: 'center', fontFamily: FONTS.sans };
  const figure: CSSProperties = { fontFamily: FONTS.mono, fontWeight: 800, letterSpacing: '-0.02em', color: t.fg };
  return (
    <div ref={wrap} style={{ position: 'relative', height: '100%' }}>
      <MapView theme={t} fetcher={tileInfo.fetcher} attribution={tileInfo.attribution} track={track} values={values}
        lo={lo} hi={hi} diverging={diverging} pins={pins} cursor={arrow ? null : cursor} fitKey={drive.info.name}
        onTrackClick={onPick} onPinClick={(p) => p.t !== undefined && onPick(p.t)} />
      <div style={{ ...glass, left: 48, top: 8, maxWidth: 'calc(100% - 56px)', gap: 6, padding: ch.touch ? '6px 14px 6px 8px' : '4px 12px 4px 6px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, fontSize: TYPE.label, fontWeight: 800, color: t.fg, whiteSpace: 'nowrap' }}>
          GPS · coloured by{' '}
          <select aria-label="Colour the track by" value={colourBy} onChange={(e) => onColourBy(e.target.value)}
            style={{ minHeight: ch.hit, boxSizing: 'border-box', minWidth: 0, padding: '0 6px', background: t.bg, color: t.fg, border: `2px solid ${t.rule}`,
              fontFamily: FONTS.sans, fontSize: ctlText, fontWeight: 800, touchAction: 'manipulation' }}>
            {COLOUR_CHANNELS.filter((c) => drive.series[c] || (c === 'vss' && drive.series.gps_speed)).map((c) => (
              <option key={c} value={c}>{channelMeta(c, drive).label.toLowerCase()}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => setTilesOn((v) => !v)} aria-pressed={tilesOn}
          style={{ ...btnStyle(t, { hit: ch.hit, pressed: tilesOn, glass: true }), padding: '0 10px', fontSize: ctlText }}>
          {tilesOn ? 'Tiles on' : 'Tiles off'}
        </button>
      </div>
      <div style={{ ...glass, left: 8, bottom: 34, maxWidth: 'calc(100% - 16px)', gap: '2px 8px', padding: '4px 14px 4px 8px', fontSize: TYPE.label, fontWeight: 700, color: t.fg2, pointerEvents: 'none' }}>
        <span style={figure}>{num(lo, meta.decimals)}</span>
        <span style={{ width: 90, height: 8, border: `1px solid ${t.fg2}`, boxSizing: 'border-box', background: `linear-gradient(90deg, ${ramp.join(', ')})` }} />
        <span style={figure}>{num(hi, meta.decimals)} {meta.units}</span>
        <span style={{ marginLeft: 6, color: t.fg }}>● near-stall ■ dropout</span>
      </div>
    </div>
  );
}
