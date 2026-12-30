/**
 * F6 GPS map (port of hondalog/ui/screens/gpsmap.py).
 *
 * The map fills the screen's area under the top bar. The view tabs, a line
 * that says what the map shows and the "Hide panels" button float over its
 * top edge; the drive list, colours, cursor figures, track, pins, exports and
 * tile settings float on the right as glass panels that the button hides to
 * see the whole map (shown at start). The track is fitted into the part of
 * the map that the top row and the panels leave free, and fitted again when
 * the panels are hidden or shown.
 *
 * Two views:
 * - Drive: the track of the chosen drive, coloured by speed, RPM, MAP, AFR or
 *   any other channel, every stall, near-stall, link dropout, alarm and mark
 *   pinned. Clicking the track or a pin puts the cursor there.
 * - All stalls: every stall capture where it happened, the biggest group in
 *   one place named. Clicking a pin opens that capture in Replay.
 *
 * Offline first: map tiles come from the device's cache; with "Download map
 * tiles" on, missing ones are asked of OpenStreetMap (two at a time, only
 * what the screen shows). No position ever leaves the device: the only
 * requests are tile URLs, and those can be switched off.
 */
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { LoadedDrive } from '../../core/types';
import { openInReplay, useSession, type UnitSystem } from '../../core/session';
import { useTheme } from '../shell/useTheme';
import { FONTS, type Theme } from '../theme';
import { useDriveSource, type DriveSource } from '../replay/source';
import { Btn, btnStyle, INK, Meter, Panel, panelStyle, rowStyle, Seg, Stat, TYPE, useChrome } from '../kit';
import { DriveSelect, Empty } from '../power/widgets';
import { useDrive } from '../power/useDrive';
import { exportDrive, speedChannel, channelSeries, channelUnits, type GeoFormat } from './geo/exporters';
import { DIV_RAMP, SEQ_RAMP, valueRange } from './geo/ramps';
import { stallsGeojson, summary, type StallPin } from './geo/stalls';
import { Track, type Position } from './geo/track';
import { driveWaypoints, markLabel, type Waypoint } from './geo/waypoints';
import { NODATA, type FitInset, type MapPin } from './MapView';
import { pinSvg, PIN_LABEL, type PinKind } from './pins';
import { saveText, type SaveFn } from './save';
import { loadMapSettings, saveMapSettings, type MapSettings } from './settings';
import { loadStallPins } from './stallpins';
import { defaultStore, isValid, sourceFor, TileFetcher } from './tiles';

const MapView = lazy(() => import('./MapView'));

/** (preset, label, the channels that can stand for it, first with data wins) */
export const PRESETS: Array<[string, string, string[]]> = [
  ['speed', 'Speed', ['vss', 'gps_speed']], ['rpm', 'RPM', ['rpm']], ['map', 'MAP', ['map']], ['afr', 'AFR', ['afr_est', 'afr']],
];
export const SKIP_CHANNELS = new Set(['gps_lat', 'gps_lon', 'gps_utc', 'gps_fix', 'gps_hdop', 'gps_sats', 'gps_heading', 'bbmark', 'link']);

export function channelsOf(drive: LoadedDrive | null): string[] {
  if (!drive) return [];
  const out = Object.keys(drive.series ?? {}).filter((n) => !SKIP_CHANNELS.has(n) && drive.series[n]!.v.some((v) => Number.isFinite(v)));
  if (drive.gps?.t?.length && !out.includes('gps_speed')) out.push('gps_speed');
  return out;
}

/** a preset (or a channel name) -> the channel of this drive that shows it, '' = none */
export function resolveColour(drive: LoadedDrive | null, colour: string): string {
  const have = channelsOf(drive);
  const preset = PRESETS.find(([k]) => k === colour);
  if (preset) {
    if (colour === 'speed' && drive) { const s = speedChannel(drive); return have.includes(s) ? s : ''; }
    return preset[2].find((c) => have.includes(c)) ?? '';
  }
  return have.includes(colour) ? colour : '';
}

export function labelOf(drive: LoadedDrive | null, cid: string): string {
  if (cid === 'gps_speed') return 'GPS speed';
  const spec = drive?.map?.channels.find((c) => c.name === cid) ?? drive?.map?.math.find((m) => m.name === cid);
  return spec?.label ?? cid;
}

function speedText(kmh: number | null | undefined, units: UnitSystem): string {
  if (kmh == null || !Number.isFinite(kmh)) return '---';
  return units === 'imperial' ? `${(kmh / 1.609344).toFixed(0)} mph` : `${kmh.toFixed(0)} km/h`;
}

export function distanceText(m: number, units: UnitSystem): string {
  if (units === 'imperial') {
    const mi = m / 1609.344;
    return mi >= 0.1 ? `${mi.toFixed(1)} mi` : `${(m / 0.3048).toFixed(0)} ft`;
  }
  return m >= 100 ? `${(m / 1000).toFixed(1)} km` : `${m.toFixed(0)} m`;
}

function num(v: number, decimals = 0): string {
  return Number.isFinite(v) ? v.toFixed(decimals).replace('-', '−') : '---';
}

function signed(t: number): string {
  const sign = t < -0.05 ? '−' : t > 0.05 ? '+' : '';
  return `${sign}${Math.abs(t).toFixed(1)}`;
}

function PinIcon({ kind, t, label = '', size = 18 }: { kind: PinKind; t: Theme; label?: string; size?: number }) {
  return <span aria-hidden style={{ display: 'inline-flex', width: size, height: size }} dangerouslySetInnerHTML={{ __html: pinSvg(kind, t, size, label) }} />;
}

export interface Tiles { fetcher: TileFetcher | null; attribution: string }

export interface GpsViewProps {
  t: Theme;
  drive: LoadedDrive | null;
  header?: ReactNode;
  tiles: Tiles;
  settings: MapSettings;
  onSettings(s: MapSettings): void;
  onClearCache?(): Promise<void>;
  cacheBytes?: number;
  units?: UnitSystem;
  /** a moment to show (Events -> "Show on GPS map") */
  focusT?: { t: number; seq: number } | null;
  stallPins?: (kinds: 'stalls' | 'all') => Promise<StallPin[]>;
  onOpenInReplay?(drive: string, t: number): void;
  save?: SaveFn;
  /** The drive is the one being recorded, read again every few seconds: the cursor sits on the newest fix. */
  live?: boolean;
}

export function GpsView(props: GpsViewProps) {
  const { t, drive, header, tiles, settings, onSettings, units = 'metric', focusT, save = saveText, live = false } = props;
  const [mode, setMode] = useState<'drive' | 'stalls'>('drive');
  const [colour, setColour] = useState('speed');
  const [cursorT, setCursorT] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [pins, setPins] = useState<StallPin[]>([]);
  const [kinds, setKinds] = useState<'stalls' | 'all'>('stalls');
  const [selected, setSelected] = useState(-1);
  const [loadingPins, setLoadingPins] = useState(false);
  /** the floating panels over the map: shown at start, hidden to see the whole map */
  const [panels, setPanels] = useState(true);
  const ch = useChrome();
  // the screen's width, to know how much of the map the panels on the right cover
  const root = useRef<HTMLDivElement>(null);
  const [rootW, setRootW] = useState(0);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setRootW(el.clientWidth);
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const track = useMemo(() => Track.fromDrive(drive), [drive]);
  const waypoints = useMemo(() => driveWaypoints(drive), [drive]);
  const cid = useMemo(() => resolveColour(drive, colour), [drive, colour]);
  const colouring = useMemo(() => {
    if (!drive || track.empty || !cid) return null;
    const s = channelSeries(drive, cid);
    if (!s) return null;
    const values = track.sample(s.t, s.v);
    const [lo, hi, diverging] = valueRange(cid, values);
    return { values, lo, hi, diverging, units: channelUnits(drive, cid) };
  }, [drive, track, cid]);

  // another drive: the cursor starts over (not on a refresh of the same, followed drive)
  useEffect(() => { setCursorT(null); }, [drive?.info.name]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (focusT) { setMode('drive'); setCursorT(focusT.t); } }, [focusT?.seq]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (mode !== 'stalls' || !props.stallPins) return;
    let live = true;
    setLoadingPins(true);
    props.stallPins(kinds).then((p) => { if (live) { setPins(p); setSelected(-1); } })
      .catch((e: unknown) => live && setNote(`Could not read the captures: ${String(e)}`))
      .finally(() => live && setLoadingPins(false));
    return () => { live = false; };
  }, [mode, kinds, props.stallPins]); // eslint-disable-line react-hooks/exhaustive-deps

  const atNow = live && cursorT == null && !track.empty;
  const cursor: Position | null = cursorT != null ? track.at(cursorT) : atNow ? track.at(track.t[track.length - 1]!) : null;

  const mapPins: MapPin[] = useMemo(() => {
    if (mode === 'stalls') {
      return pins.flatMap((p, i) => (p.lat != null && p.lon != null ? [{
        lat: p.lat, lon: p.lon, kind: (p.kind === 'stall' ? 'stall' : p.kind === 'dropout' ? 'dropout' : p.kind === 'nearstall' ? 'nearstall' : 'capture') as PinKind,
        title: `${p.name}${p.message ? `: ${p.message}` : ''}`, id: i, selected: i === selected, t: p.tTrigger,
      }] : []));
    }
    if (track.empty) return [];
    const out: MapPin[] = [{ lat: track.lat[0]!, lon: track.lon[0]!, kind: 'start', title: 'start of the track', t: track.t[0]! }];
    waypoints.forEach((w, i) => {
      const pos = track.at(w.t);
      let lat = pos?.lat, lon = pos?.lon;
      if (lat == null) {
        let best = -1, bd = Infinity;
        for (let k = 0; k < track.length; k++) { const d = Math.abs(track.t[k]! - w.t); if (d < bd) { bd = d; best = k; } }
        if (best >= 0 && bd <= 60) { lat = track.lat[best]; lon = track.lon[best]; }
      }
      if (lat == null || lon == null) return;
      out.push({ lat, lon, kind: w.kind, label: w.kind === 'marker' ? markLabel(w.name) : '', title: `${PIN_LABEL[w.kind]}: ${w.name}${w.text && w.text !== w.name ? ` · ${w.text}` : ''}`, t: w.t, id: i });
    });
    return out;
  }, [mode, pins, selected, track, waypoints]);

  const fitKey = mode === 'stalls' ? `stalls:${kinds}:${pins.length}` : `drive:${drive?.info.name ?? ''}:${track.length}`;

  const onPin = (p: MapPin) => {
    if (mode === 'stalls') {
      const sp = pins[Number(p.id)];
      setSelected(Number(p.id));
      if (sp) props.onOpenInReplay?.(sp.drive, sp.tTrigger);
      return;
    }
    if (p.t != null) setCursorT(p.t);
  };

  const doExport = (fmt: GeoFormat) => {
    try {
      if (mode === 'stalls') {
        const placed = pins.filter((p) => p.lat != null).length;
        if (!pins.length) { setNote('No stalls to export.'); return; }
        save('stalls.geojson', 'application/geo+json', JSON.stringify(stallsGeojson(pins), null, 1));
        setNote(`Saved stalls.geojson (${placed} with a place) on this device.`);
        return;
      }
      if (!drive) { setNote('Open a drive with GPS first.'); return; }
      const out = exportDrive(drive, fmt, cid || null);
      save(out.filename, out.mime, out.text);
      setNote(`Saved ${out.filename} on this device.`);
    } catch (e) {
      setNote(`Export failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  // ---- texts ----
  const presetLabel = PRESETS.find(([k]) => k === colour)?.[1] ?? labelOf(drive, colour);
  const caption = mode === 'stalls'
    ? (pins.length ? `${pins.filter((p) => p.lat != null).length} of ${pins.length} placed. Octagon = stall, square = dropout, diamond = other capture. Click a pin to open it in Replay.` : loadingPins ? 'Reading the captures…' : 'None match yet.')
    : !drive ? 'Pick a drive; its GPS track shows here.'
      : track.empty ? (live ? 'Live: no GPS fix in this drive yet. The track appears here as you drive.' : 'No GPS in this drive.')
        : live ? `Live: following the drive being recorded, coloured by ${cid ? labelOf(drive, cid) : 'nothing'}. Pick a drive in the list to look at an old one.`
        : `Coloured by ${cid ? labelOf(drive, cid) : 'nothing (not in this drive)'}. Click the track to put the cursor there.`;
  const channels = channelsOf(drive);
  /** label, text, and where the value sits in the legend's range (0..1) for the bar under it */
  const cursorValue: [string, string, number | null] = (() => {
    if (!cursor || !drive) return ['Value', '---', null];
    if (!cid || cid === 'gps_speed') {
      const i = Math.floor(cursor.index), f = cursor.index - i;
      const d = track.dist[i]! + (i + 1 < track.length ? (track.dist[i + 1]! - track.dist[i]!) * f : 0);
      return ['From start', distanceText(d, units), track.lengthM > 0 ? d / track.lengthM : null];
    }
    const s = channelSeries(drive, cid);
    if (!s) return [labelOf(drive, cid), '---', null];
    let k = -1;
    for (let j = 0; j < s.t.length && s.t[j]! <= cursor.t; j++) k = j;
    if (k < 0) return [labelOf(drive, cid), '---', null];
    const v = s.v[k]!;
    const frac = colouring && colouring.hi > colouring.lo && Number.isFinite(v) ? (v - colouring.lo) / (colouring.hi - colouring.lo) : null;
    return [labelOf(drive, cid), `${num(v, Math.abs(v) < 20 ? 1 : 0)}${colouring?.units ? ` ${colouring.units}` : ''}`, frac];
  })();

  // ---- looks ----
  const body: CSSProperties = { padding: '8px 12px 10px', display: 'flex', flexDirection: 'column', gap: ch.gap };
  const card: CSSProperties = { flexShrink: 0 };
  const small: CSSProperties = { fontSize: TYPE.label, color: t.fg2, lineHeight: 1.35 };
  const mono: CSSProperties = { fontFamily: FONTS.mono, fontSize: TYPE.label, fontWeight: 700, letterSpacing: '-0.01em' };
  const two: CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: `${ch.gap}px 12px` };
  const figure = ch.touch ? 24 : 20;
  const tight: CSSProperties = { minWidth: 0, padding: '0 6px' };
  /** room for the map's own zoom buttons in the top left corner */
  const leftClear = ch.pad + Math.max(ch.hit, 34) + 12;
  /** the panels' column: the same width as its CSS clamp, in px */
  const ASIDE_MIN = 280, ASIDE_MAX = 380, ASIDE_SHARE = 0.28;
  const asideTop = ch.pad + ch.hit + ch.gap;
  const coveredRight = panels && rootW > 0 ? Math.round(Math.min(ASIDE_MAX, Math.max(ASIDE_MIN, rootW * ASIDE_SHARE))) + ch.pad + ch.gap : 0;
  const fitInset = useMemo<FitInset>(() => ({ top: ch.pad + ch.hit, right: coveredRight }), [ch.pad, ch.hit, coveredRight]);

  return (
    <div ref={root} style={{ position: 'relative', height: '100%', minHeight: 0, overflow: 'hidden', background: INK, color: t.fg, fontFamily: FONTS.sans }}>
      <section aria-label="GPS map" style={{ position: 'absolute', inset: 0 }}>
        {/* the map under everything; zIndex 0 keeps the map's own layers below the floating panels */}
        <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
          <figure style={{ margin: 0, width: '100%', height: '100%', position: 'relative' }}>
            <Suspense fallback={<Empty t={t} title="Loading the map…" />}>
              <MapView theme={t} fetcher={tiles.fetcher} attribution={tiles.attribution}
                track={mode === 'drive' ? track : null} values={colouring?.values ?? null} lo={colouring?.lo} hi={colouring?.hi}
                diverging={colouring?.diverging} pins={mapPins} cursor={mode === 'drive' ? cursor : null} fitKey={fitKey} fitInset={fitInset}
                onTrackClick={(tt) => setCursorT(tt)} onPinClick={onPin} />
            </Suspense>
          </figure>
        </div>
        {/* the top row floats over the map: view, what the map shows, offline, hide / show the panels */}
        <div style={{ position: 'absolute', zIndex: 1, top: ch.pad, left: leftClear, right: ch.pad, display: 'flex', gap: ch.gap, alignItems: 'flex-start', pointerEvents: 'none' }}>
          <div style={{ pointerEvents: 'auto', flexShrink: 0 }}>
            <Seg t={t} tabs label="View" value={mode} onChange={setMode} items={[['drive', 'Drive'], ['stalls', 'All stalls']]} />
          </div>
          <div title={caption} style={{ ...panelStyle(t, { glass: true, cut: false }), pointerEvents: 'auto', flex: '0 1 auto', minHeight: ch.hit, maxHeight: ch.hit, overflow: 'hidden', display: 'flex', alignItems: 'center', padding: '0 12px' }}>
            <span style={{ fontSize: TYPE.label, fontWeight: 600, lineHeight: 1.25, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden' }}>{caption}</span>
          </div>
          <div style={{ flex: '1 1 0', minWidth: 0 }} />
          {!settings.online && (
            <div style={{ ...panelStyle(t, { glass: true, rail: t.warn, cut: false }), pointerEvents: 'auto', flexShrink: 0, minHeight: ch.hit, display: 'flex', alignItems: 'center', padding: '0 12px', fontSize: TYPE.label, fontWeight: 700, whiteSpace: 'nowrap' }}>offline: cached tiles only</div>
          )}
          <button type="button" data-testid="gps-panels-toggle" aria-expanded={panels} aria-controls="gps-map-panel" onClick={() => setPanels((v) => !v)}
            style={{ ...btnStyle(t, { hit: ch.hit, glass: true, pressed: !panels }), pointerEvents: 'auto', flexShrink: 0 }}>
            <span aria-hidden>{panels ? '▸' : '◂'}</span>{panels ? 'Hide panels' : 'Show panels'}
          </button>
        </div>
      </section>

      {/* only as tall as its panels (never past the map's foot), so the map under the empty part still takes taps */}
      <aside id="gps-map-panel" aria-label="Map panel"
        style={{ position: 'absolute', zIndex: 2, top: asideTop, right: ch.pad, maxHeight: `calc(100% - ${asideTop + 28}px)`, width: `clamp(${ASIDE_MIN}px, ${ASIDE_SHARE * 100}%, ${ASIDE_MAX}px)`, display: panels ? 'flex' : 'none', flexDirection: 'column', gap: ch.gap, overflowY: 'auto', overscrollBehavior: 'contain' }}>
        {header != null && <Panel t={t} glass style={card} bodyStyle={body}>{header}</Panel>}
        {mode === 'drive' ? <>
          <Panel t={t} glass title="COLOUR" style={card} bodyStyle={body}>
            <Seg t={t} tabs wrap label="Colour the track by" value={PRESETS.some(([k]) => k === colour) ? colour : ('' as string)} onChange={setColour}
              items={PRESETS.map(([k, l]) => [k, l] as [string, string])} />
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: TYPE.label, fontWeight: 600 }}>
              Other channel
              <select aria-label="Other channel" value={PRESETS.some(([k]) => k === colour) ? '' : colour} onChange={(e) => e.target.value && setColour(e.target.value)}
                style={{ flex: 1, minWidth: 0, boxSizing: 'border-box', fontFamily: FONTS.mono, fontSize: ch.touch ? TYPE.body : TYPE.label, fontWeight: 700, color: t.fg, background: t.sunk, border: `2px solid ${t.rule}`, minHeight: ch.hit, padding: '0 6px' }}>
                <option value="">…</option>
                {channels.map((c) => <option key={c} value={c}>{labelOf(drive, c)}</option>)}
              </select>
            </label>
            <div aria-label="Colour legend">
              <div style={{ fontSize: TYPE.label, fontWeight: 800, marginBottom: 4 }}>{colouring ? `${labelOf(drive, cid)}${colouring.units ? ` (${colouring.units})` : ''}` : `${presetLabel}: not in this drive`}</div>
              <div style={{ height: 14, background: colouring ? `linear-gradient(90deg, ${(colouring.diverging ? DIV_RAMP : SEQ_RAMP).join(', ')})` : NODATA }} />
              <div style={{ ...mono, display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                {colouring ? [colouring.lo, (colouring.lo + colouring.hi) / 2, colouring.hi].map((v, i) => <span key={i}>{num(v, Math.abs(colouring.hi - colouring.lo) < 20 ? 1 : 0)}</span>) : <span>&nbsp;</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: TYPE.label, marginTop: 4 }}>
                <span style={{ width: 18, height: 10, background: NODATA, border: `1px solid ${t.rule}` }} /> grey = no value there
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px', marginTop: 6, fontSize: TYPE.label, fontWeight: 700 }}>
                {(['stall', 'nearstall', 'dropout', 'capture', 'alarm', 'marker'] as PinKind[]).map((k) => (
                  <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><PinIcon kind={k} t={t} label={k === 'marker' ? '1' : ''} size={16} />{PIN_LABEL[k]}</span>
                ))}
              </div>
            </div>
          </Panel>
          <Panel t={t} glass title={atNow ? 'NOW' : 'AT THE CURSOR'} rail={atNow ? t.livePoint : undefined} style={card} bodyStyle={body}>
            {cursor ? <>
              <div style={two}>
                <Stat t={t} size={figure} label="Time" value={`${signed(cursor.t)} s`} />
                <Stat t={t} size={figure} label="GPS speed" value={speedText(cursor.speedKmh, units)} />
                <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <Stat t={t} size={figure} label={cursorValue[0]} value={cursorValue[1]} />
                  <Meter t={t} frac={cursorValue[2]} zero={colouring?.diverging && cid && cid !== 'gps_speed' ? 0.5 : 0} height={5} />
                </div>
                <Stat t={t} size={figure} label="Heading" value={Number.isFinite(cursor.heading) ? `${cursor.heading.toFixed(0)}°` : '---'} />
              </div>
              <div style={mono}>{cursor.lat.toFixed(6)}, {cursor.lon.toFixed(6)}</div>
              {props.onOpenInReplay && drive && <Btn t={t} onClick={() => props.onOpenInReplay!(drive.info.name, cursor.t)}>Open in Replay</Btn>}
            </> : <div style={small}>{cursorT != null ? 'No GPS fix at that moment.' : 'Click the track or a pin.'}</div>}
          </Panel>
          <Panel t={t} glass title="TRACK" style={card} bodyStyle={body}>
            <div style={two}>
              <Stat t={t} size={figure} label="Distance" value={track.empty ? '---' : distanceText(track.lengthM, units)} />
              <Stat t={t} size={figure} label="Time" value={track.empty ? '---' : track.duration >= 120 ? `${(track.duration / 60).toFixed(0)} min` : `${track.duration.toFixed(0)} s`} />
            </div>
            <div style={mono}>{track.empty ? 'no GPS fixes' : `${track.length} fixes · ${track.gaps} gap${track.gaps !== 1 ? 's' : ''} over 5 s`}</div>
          </Panel>
          <Panel t={t} glass title={`PINS · ${waypoints.length}`} style={card}>
            <div role="list" aria-label="Pins" style={{ display: 'flex', flexDirection: 'column', maxHeight: ch.hit * 4.5, overflowY: 'auto' }}>
              {waypoints.map((w: Waypoint, i) => (
                <button key={i} type="button" role="listitem" onClick={() => setCursorT(w.t)}
                  style={{ ...rowStyle(t, { hit: ch.hit, selected: cursorT === w.t }), flexShrink: 0, background: cursorT === w.t ? 'rgba(255,255,255,0.10)' : 'transparent' }}>
                  <PinIcon kind={w.kind} t={t} label={w.kind === 'marker' ? markLabel(w.name) : ''} size={ch.touch ? 22 : 18} />
                  <span style={{ ...mono, width: 68, flexShrink: 0 }}>{w.t.toFixed(1)} s</span>
                  <span style={{ fontSize: TYPE.label, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{w.name}</span>
                </button>
              ))}
              {!waypoints.length && <span style={{ ...small, padding: '8px 12px 10px' }}>No stalls, dropouts or marks in this drive.</span>}
            </div>
          </Panel>
          <Panel t={t} glass title="EXPORT" style={card} bodyStyle={body}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
              <Btn t={t} style={tight} onClick={() => doExport('gpx')} disabled={track.empty}>GPX</Btn>
              <Btn t={t} style={tight} onClick={() => doExport('kml')} disabled={track.empty}>KML</Btn>
              <Btn t={t} style={tight} onClick={() => doExport('geojson')} disabled={track.empty}>GeoJSON</Btn>
            </div>
          </Panel>
        </> : <>
          <Panel t={t} glass title="WHERE THEY HAPPEN" style={card} bodyStyle={body}>
            <Seg t={t} tabs wrap label="Captures" value={kinds} onChange={setKinds} items={[['stalls', 'Stalls'], ['all', 'Every capture']]} />
            <div style={{ fontSize: TYPE.body, fontWeight: 700, lineHeight: 1.45 }}>{loadingPins ? 'Reading the captures…' : summary(pins, undefined, (k) => speedText(k, units), (m) => distanceText(m, units))}</div>
          </Panel>
          <Panel t={t} glass label="CAPTURES · FASTEST IN THE 30 S BEFORE" title={<span style={{ whiteSpace: 'normal' }}>CAPTURES · FASTEST IN THE 30 S BEFORE</span>} style={card}>
            <div role="list" aria-label="Captures" style={{ display: 'flex', flexDirection: 'column', maxHeight: ch.hit * 5.5, overflowY: 'auto' }}>
              {pins.map((p, i) => (
                <button key={p.name} type="button" role="listitem" onClick={() => setSelected(i)} onDoubleClick={() => props.onOpenInReplay?.(p.drive, p.tTrigger)}
                  style={{ ...rowStyle(t, { hit: ch.hit, selected: i === selected }), flexShrink: 0, background: i === selected ? 'rgba(255,255,255,0.14)' : i % 2 ? 'rgba(255,255,255,0.05)' : 'transparent' }}>
                  <PinIcon kind={p.kind === 'stall' ? 'stall' : p.kind === 'dropout' ? 'dropout' : 'capture'} t={t} size={ch.touch ? 22 : 18} />
                  <span style={{ ...mono, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                  <span style={{ fontSize: TYPE.label, fontWeight: 700, flex: '0 1 auto', minWidth: 0, maxWidth: '45%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.reason || p.kind}</span>
                  <span style={{ ...mono, width: 68, flexShrink: 0, textAlign: 'right' }}>{p.lat != null ? speedText(p.maxSpeed30s, units) : 'no fix'}</span>
                </button>
              ))}
              {!pins.length && !loadingPins && <span style={{ ...small, padding: '8px 12px 10px' }}>None yet.</span>}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, padding: '8px 12px 10px' }}>
              <Btn t={t} style={tight} onClick={() => doExport('geojson')} disabled={!pins.length}>GeoJSON</Btn>
              <Btn t={t} style={tight} onClick={() => { const p = pins[selected]; if (p) props.onOpenInReplay?.(p.drive, p.tTrigger); }} disabled={selected < 0}>Open in Replay</Btn>
            </div>
          </Panel>
        </>}
        <Panel t={t} glass title="MAP TILES" style={card} bodyStyle={body}>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: ch.hit, fontSize: ch.touch ? TYPE.body : TYPE.label, fontWeight: 700, cursor: 'pointer', touchAction: 'manipulation' }}>
            <input type="checkbox" checked={settings.online} onChange={(e) => onSettings({ ...settings, online: e.target.checked })}
              style={{ width: ch.touch ? 28 : 18, height: ch.touch ? 28 : 18, margin: 0, flexShrink: 0, accentColor: t.accent }} />
            Download map tiles (OpenStreetMap)
          </label>
          <div style={small}>
            Tiles you have seen are kept on this device for offline use. A tile request tells the tile server which area you are looking at; nothing else ever leaves the device. Off: cached tiles only, no network.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={mono}>{props.cacheBytes != null ? `${props.cacheBytes < 1e6 ? `${Math.round(props.cacheBytes / 1e3)} kB` : `${(props.cacheBytes / 1e6).toFixed(1)} MB`} cached` : ''}</span>
            <div style={{ flexGrow: 1 }} />
            {props.onClearCache && <Btn t={t} style={tight} onClick={() => { void props.onClearCache!().then(() => setNote('Cached tiles deleted.')); }}>Clear cached tiles</Btn>}
          </div>
          <div role="status" style={{ ...small, minHeight: 18 }}>{note}</div>
        </Panel>
      </aside>
    </div>
  );
}

/** The tile fetcher for the settings, rebuilt when the source changes. */
export function useTiles(settings: MapSettings): Tiles & { bytes: number; clear(): Promise<void> } {
  const source = useMemo(() => sourceFor(settings.tileUrl, settings.attribution), [settings.tileUrl, settings.attribution]);
  const fetcher = useMemo(() => (isValid(source) ? new TileFetcher(defaultStore(source, settings.cacheMb), source, { online: settings.online }) : null),
    [source, settings.cacheMb]); // eslint-disable-line react-hooks/exhaustive-deps
  const [bytes, setBytes] = useState(0);
  useEffect(() => { fetcher?.setOnline(settings.online); }, [fetcher, settings.online]);
  const prev = useRef<TileFetcher | null>(null);
  useEffect(() => {
    // a new source: the old fetcher stops (StrictMode re-runs effects, so not in a cleanup)
    if (prev.current && prev.current !== fetcher) prev.current.close();
    prev.current = fetcher;
    if (!fetcher) return;
    setBytes(fetcher.store.sizeBytes());
    return fetcher.onResult((r) => { if (r.state === 'fetched') setBytes(fetcher.store.sizeBytes()); });
  }, [fetcher]);
  return {
    fetcher, attribution: source.attribution, bytes,
    clear: async () => { if (fetcher) { await fetcher.store.clear(); setBytes(0); } },
  };
}

/** F6 GPS map: the drive from the shared drive source, the moment from Events' "Show on GPS map". */
export default function GpsScreen() {
  const t = useTheme();
  const units = useSession((s) => s.units);
  const focus = useSession((s) => s.gpsFocus);
  const ds = useDrive(focus?.drive ?? null);
  const source = useDriveSource((s) => s.source);
  const [settings, setSettings] = useState<MapSettings>(loadMapSettings);
  const tiles = useTiles(settings);
  const onSettings = (s: MapSettings) => { setSettings(s); saveMapSettings(s); };
  const stallPins = useMemo(() => (kinds: 'stalls' | 'all') => loadStallPins(source as DriveSource, kinds), [source]);
  const header = (
    <div>
      <DriveSelect t={t} drives={ds.drives} value={ds.name} onChange={ds.open} live={ds.live} recording={ds.recording} onLive={ds.follow} />
      {ds.loading && <div style={{ fontSize: TYPE.label, color: t.fg2 }}>Loading…</div>}
      {ds.error && <div style={{ fontSize: TYPE.label, fontWeight: 700, color: t.alarm }}>{ds.error}</div>}
    </div>
  );
  return (
    <GpsView t={t} drive={ds.drive} header={header} tiles={tiles} settings={settings} onSettings={onSettings}
      onClearCache={tiles.clear} cacheBytes={tiles.bytes} units={units}
      focusT={focus && focus.drive === ds.name ? focus : null} stallPins={stallPins} onOpenInReplay={openInReplay} live={ds.live} />
  );
}
