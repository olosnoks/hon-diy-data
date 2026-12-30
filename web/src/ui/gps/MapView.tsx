/**
 * The map canvas of F6 (port of hondalog/ui/mapview.py on Leaflet): cached
 * OSM tiles in the night look, the track coloured by a channel (one colour
 * bin per run, grey where there is no value), pins, the cursor.
 * Clicking the track gives the time there; clicking a pin gives the pin.
 *
 * The look follows F2 Drive's Map view (drive/Hud.tsx): the zoom buttons are
 * glass squares a finger can hit (useChrome().hit), the scale and the credit
 * sit on glass, the track is a thick line on a dark bed, and the cursor is
 * the Map view's arrow in t.livePoint, turned to the heading at that fix (a
 * ringed dot where the fix has no heading, or where the car stands still:
 * a GPS heading means nothing under walking pace).
 *
 * The cursor sits in a pane of its own under the pins, so it never hides one.
 * On touch a pin's target is a finger-sized square around its shape and a tap
 * may land further from the track. `fitInset` keeps the fitted track clear of
 * panels that float over the map's edges.
 */
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Theme } from '../theme';
import { FONTS } from '../theme';
import { GLASS, INK, TYPE, useChrome } from '../kit';
import { useMaps } from '../../platform/nativemaps';
import { createOfflineTileLayer } from './TileLayer';
import { OSM_COPYRIGHT_URL, type TileFetcher } from './tiles';
import { binColours, bins, rgbHex } from './geo/ramps';
import { worldPx } from './geo/proj';
import type { Position, Track } from './geo/track';
import { pinSvg, type PinKind } from './pins';

export const COLOUR_BINS = 24;
export const NODATA = '#8C8C8C';

export interface MapPin {
  lat: number;
  lon: number;
  kind: PinKind;
  label?: string;
  title?: string;
  t?: number;
  id?: string | number;
  selected?: boolean;
}

export interface FitInset { top?: number; right?: number; bottom?: number; left?: number }

export interface MapViewProps {
  theme: Theme;
  fetcher: TileFetcher | null;
  attribution: string;
  track: Track | null;
  values?: ArrayLike<number> | null;
  lo?: number;
  hi?: number;
  diverging?: boolean;
  pins: MapPin[];
  cursor?: Position | null;
  /** fit the view to the track (or the pins) whenever this changes */
  fitKey?: string;
  /** px of each edge that something floats over: the fit keeps the track out of them, and fits again when they change */
  fitInset?: FitInset;
  onTrackClick?: (t: number) => void;
  onPinClick?: (pin: MapPin) => void;
}

/** Runs of fixes with the same colour: [i0, i1 inclusive, colour]. Runs share
 *  their joining fix so the line has no holes. Gaps break runs. */
export function colourRuns(track: Track, values: ArrayLike<number> | null | undefined, lo: number, hi: number,
  diverging: boolean, fallback: string): Array<[number, number, string]> {
  const out: Array<[number, number, string]> = [];
  const palette = binColours(COLOUR_BINS, diverging).map(rgbHex);
  const b = values ? bins(values, lo, hi, COLOUR_BINS) : null;
  const colourOf = (i: number) => (b ? (b[i]! >= 0 ? palette[b[i]!]! : NODATA) : fallback);
  for (const [s0, s1] of track.segments()) {
    if (s1 - s0 < 2) continue;
    let start = s0;
    for (let j = s0 + 1; j <= s1; j++) {
      if (j === s1 || colourOf(j) !== colourOf(start)) {
        out.push([start, Math.min(j, s1 - 1), colourOf(start)]);
        start = j;
      }
    }
  }
  return out.filter(([a, z]) => z > a);
}

/** Under this speed a fix's heading is noise: the cursor is the dot. */
export const STOPPED_KMH = 3;
/** Leaflet's marker pane is 600, its shadow pane 500: the cursor goes between, under every pin. */
const CURSOR_PANE = 'hl-cursor-pane';
/** A pin's target on touch (its shape stays 20-22 px), and how far from the track a tap may land (px). */
const PIN_TOUCH_PX = 44;
const NEAR_PX = 14, NEAR_TOUCH_PX = 26;
const FIT_PAD = 40;

/** The cursor's picture: the Map view's arrow (points up, the holder turns it), or a ringed dot without a heading. */
const CURSOR_PX = 46;
function cursorSvg(theme: Theme, arrow: boolean): string {
  const mark = arrow
    ? `<path d="M0 -24 L18 20 L0 10 L-18 20 Z" fill="${theme.livePoint}" stroke="${theme.fg}" stroke-width="4" stroke-linejoin="round"/>`
    : `<circle r="13" fill="${theme.livePoint}" stroke="${theme.fg}" stroke-width="5"/>`;
  return `<svg aria-hidden="true" width="${CURSOR_PX}" height="${CURSOR_PX}" viewBox="-37 -37 74 74" style="display:block">`
    + `<circle r="34" fill="${theme.livePoint}" opacity="0.22"/>${mark}</svg>`;
}

export default function MapView(props: MapViewProps) {
  const { theme, fetcher, attribution, track, values, lo = 0, hi = 1, diverging = false, pins, cursor, fitKey, fitInset } = props;
  const offline = useMaps((s) => Object.keys(s.installed).length > 0);
  const packVersion = useMaps((s) => s.version);
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const trackLayer = useRef<L.LayerGroup | null>(null);
  const pinLayer = useRef<L.LayerGroup | null>(null);
  const cursorLayer = useRef<L.Marker | null>(null);
  const cursorLook = useRef('');
  const { hit, touch } = useChrome();
  const handlers = useRef(props);
  handlers.current = props;
  const touchNow = useRef(touch);
  touchNow.current = touch;

  // the map itself, once
  useEffect(() => {
    if (!host.current) return;
    const m = L.map(host.current, {
      zoomControl: true, attributionControl: true, preferCanvas: true, worldCopyJump: false,
      minZoom: 2, maxZoom: 19, zoomSnap: 1,
    }).setView([20, 0], 2);
    m.attributionControl.setPrefix(false);
    L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(m);
    trackLayer.current = L.layerGroup().addTo(m);
    pinLayer.current = L.layerGroup().addTo(m);
    const under = m.createPane(CURSOR_PANE);
    under.style.zIndex = '550';
    under.style.pointerEvents = 'none';
    m.on('click', (e: L.LeafletMouseEvent) => {
      const tr = handlers.current.track;
      if (!tr || tr.empty || !handlers.current.onTrackClick) return;
      const lon = e.latlng.lng, lat = e.latlng.lat;
      const x = (lon + 180) / 360;
      const s = Math.sin((lat * Math.PI) / 180);
      const y = 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
      const near = tr.nearest(x, y, (touchNow.current ? NEAR_TOUCH_PX : NEAR_PX) / worldPx(m.getZoom()));
      if (near) handlers.current.onTrackClick(near[0]);
    });
    map.current = m;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => m.invalidateSize()) : null;
    ro?.observe(host.current);
    return () => {
      ro?.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);

  // fit (before the tiles are added, so the world view's tiles are never asked for); again when the floating panels change
  const inL = fitInset?.left ?? 0, inT = fitInset?.top ?? 0, inR = fitInset?.right ?? 0, inB = fitInset?.bottom ?? 0;
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    let pts: L.LatLngTuple[] = [];
    if (track && !track.empty) {
      const [x0, y0, x1, y1] = track.bbox();
      const lonOf = (x: number) => x * 360 - 180;
      const latOf = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
      pts = [[latOf(y1), lonOf(x0)], [latOf(y0), lonOf(x1)]];
    } else if (pins.length) {
      pts = pins.map((p) => [p.lat, p.lon]);
    }
    if (pts.length) {
      // an inset that leaves under a third of the map free on its axis is dropped: the fit would be a speck
      const size = m.getSize();
      const [l, r] = size.x - inL - inR - 2 * FIT_PAD >= size.x / 3 ? [inL, inR] : [0, 0];
      const [up, down] = size.y - inT - inB - 2 * FIT_PAD >= size.y / 3 ? [inT, inB] : [0, 0];
      try {
        m.fitBounds(L.latLngBounds(pts), { paddingTopLeft: [FIT_PAD + l, FIT_PAD + up], paddingBottomRight: [FIT_PAD + r, FIT_PAD + down], maxZoom: 17, animate: false });
      } catch { /* zero-size map (hidden) */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, inL, inT, inR, inB]);

  // tiles
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (offline) {
      // the state files on the radio: no internet needed
      let off: (() => void) | null = null, gone = false;
      import('../map/leaflet').then((x) => { if (!gone) off = x.addOfflineMap(m, theme); }).catch((e: unknown) => console.error('offline map', e));
      return () => { gone = true; off?.(); };
    }
    if (!fetcher) return;
    const layer = createOfflineTileLayer(fetcher, {
      attribution: attribution ? `<a href="${OSM_COPYRIGHT_URL}" target="_blank" rel="noopener noreferrer">${attribution}</a>` : '',
    });
    layer.addTo(m);
    return () => { layer.remove(); };
  }, [fetcher, attribution, offline, packVersion, theme]);

  // the track
  useEffect(() => {
    const g = trackLayer.current;
    if (!g) return;
    g.clearLayers();
    if (!track || track.empty) return;
    const ll = (i: number): L.LatLngTuple => [track.lat[i]!, track.lon[i]!];
    for (const [a, b] of track.segments()) {
      if (b - a < 2) continue;
      const pts: L.LatLngTuple[] = [];
      for (let i = a; i < b; i++) pts.push(ll(i));
      L.polyline(pts, { color: INK, weight: 12, opacity: 0.9, interactive: false }).addTo(g);
    }
    for (const [a, b, colour] of colourRuns(track, values, lo, hi, diverging, theme.accent)) {
      const pts: L.LatLngTuple[] = [];
      for (let i = a; i <= b; i++) pts.push(ll(i));
      L.polyline(pts, { color: colour, weight: 7, opacity: 1, interactive: false }).addTo(g);
    }
  }, [track, values, lo, hi, diverging, theme]);

  // pins
  useEffect(() => {
    const g = pinLayer.current;
    if (!g) return;
    g.clearLayers();
    for (const p of [...pins].sort((a, b) => Number(!!a.selected) - Number(!!b.selected))) {
      const size = p.kind === 'start' ? 20 : 22;
      // the shape keeps its size; on touch it sits in the middle of a square a finger can hit
      const box = touch ? Math.max(size, PIN_TOUCH_PX) : size;
      const icon = L.divIcon({ html: pinSvg(p.kind, theme, size, p.label ?? '', !!p.selected), className: 'hl-pin', iconSize: [box, box], iconAnchor: [box / 2, box / 2] });
      const mk = L.marker([p.lat, p.lon], { icon, title: p.title ?? '', keyboard: true, riseOnHover: true, zIndexOffset: p.selected ? 1000 : 0 });
      mk.on('click', () => handlers.current.onPinClick?.(p));
      mk.addTo(g);
    }
  }, [pins, theme, touch]);

  // the cursor: one marker, moved and turned; drawn again only when its look changes
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!cursor) {
      cursorLayer.current?.remove();
      cursorLayer.current = null;
      cursorLook.current = '';
      return;
    }
    // standing still (or no heading logged): the dot. A missing speed does not hide a heading.
    const arrow = Number.isFinite(cursor.heading) && !(cursor.speedKmh < STOPPED_KMH);
    const look = `${arrow ? 'arrow' : 'dot'}|${theme.livePoint}|${theme.fg}`;
    if (!cursorLayer.current || cursorLook.current !== look) {
      cursorLayer.current?.remove();
      const icon = L.divIcon({
        html: `<div class="hl-cursor-turn">${cursorSvg(theme, arrow)}</div>`, className: 'hl-cursor',
        iconSize: [CURSOR_PX, CURSOR_PX], iconAnchor: [CURSOR_PX / 2, CURSOR_PX / 2],
      });
      cursorLayer.current = L.marker([cursor.lat, cursor.lon], { icon, interactive: false, keyboard: false, pane: CURSOR_PANE }).addTo(m);
      cursorLook.current = look;
    } else {
      cursorLayer.current.setLatLng([cursor.lat, cursor.lon]);
    }
    const turn = cursorLayer.current.getElement()?.firstElementChild;
    if (turn instanceof HTMLElement) turn.style.transform = arrow ? `rotate(${cursor.heading}deg)` : '';
  }, [cursor, theme]);

  // off the map with the component (the map's own cleanup removes the marker)
  useEffect(() => () => { cursorLayer.current = null; cursorLook.current = ''; }, []);

  const zoomFont = touch ? 30 : 22;
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: 0 }}>
      <style>{`
        .hl-map .leaflet-container { background: ${theme.sunk}; font-family: ${FONTS.sans}; }
        .hl-map .hl-tile[data-state="cached"], .hl-map .hl-tile[data-state="fetched"] {
          filter: invert(1) hue-rotate(180deg) brightness(0.58) contrast(1.05); }
        .hl-map .hl-tile-missing { background-color: ${theme.sunk};
          background-image: linear-gradient(${theme.line} 1px, transparent 1px), linear-gradient(90deg, ${theme.line} 1px, transparent 1px);
          background-size: 64px 64px !important; }
        .hl-map .hl-pin { background: none; border: none; display: flex; align-items: center; justify-content: center; touch-action: manipulation; }
        .hl-map .hl-cursor { background: none; border: none; pointer-events: none; }
        .hl-map .hl-cursor-turn { width: ${CURSOR_PX}px; height: ${CURSOR_PX}px; transform-origin: 50% 50%; }
        .hl-map .leaflet-container .leaflet-control-attribution { background: ${GLASS}; color: ${theme.fg2}; font-size: ${TYPE.tiny}px; font-weight: 600; padding: 2px 8px; }
        .hl-map .leaflet-container .leaflet-control-attribution a { color: ${theme.accent}; }
        .hl-map .leaflet-container .leaflet-control-scale-line { background: ${GLASS}; color: ${theme.fg}; border: 2px solid ${theme.fg}; border-top: none;
          font-family: ${FONTS.mono}; font-size: ${TYPE.tiny}px; font-weight: 700; line-height: 1.5; padding: 1px 6px; text-shadow: none; }
        .hl-map .leaflet-container .leaflet-bar { border: none; border-radius: 0; box-shadow: none; background: none; }
        .hl-map .leaflet-container .leaflet-bar a { box-sizing: border-box; width: ${hit}px; height: ${hit}px;
          font: 800 ${zoomFont}px/${hit - 4}px ${FONTS.sans}; text-indent: 0; background: ${GLASS}; color: ${theme.fg};
          border: 2px solid ${theme.rule}; border-radius: 0; touch-action: manipulation; }
        .hl-map .leaflet-container .leaflet-bar a + a { margin-top: ${touch ? 10 : 6}px; }
        .hl-map .leaflet-container .leaflet-bar a:hover, .hl-map .leaflet-container .leaflet-bar a:focus-visible { background: ${theme.sunk}; color: ${theme.fg}; }
        .hl-map .leaflet-container .leaflet-bar a:active { background: ${theme.accent}; border-color: ${theme.accent}; color: ${theme.onAccent}; }
        .hl-map .leaflet-container .leaflet-bar a.leaflet-disabled { background: ${GLASS}; color: ${theme.fg2}; opacity: 0.45; cursor: default; }
      `}</style>
      <div className="hl-map" style={{ position: 'absolute', inset: 0 }}>
        <div ref={host} data-testid="leaflet-host" style={{ width: '100%', height: '100%' }} />
      </div>
    </div>
  );
}
