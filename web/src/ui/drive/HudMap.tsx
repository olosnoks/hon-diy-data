/**
 * The map under the HUD: tilted, turned to where the car is heading, drawn by
 * MapLibre from the offline state files. It only draws when the car moved, and
 * no more often than the radio can afford: reading the ECU comes first.
 */
import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useSession } from '../../core/session';
import { useMaps } from '../../platform/nativemaps';
import type { Theme } from '../theme';
import { useStageSize } from '../shell/Stage';
import { mapStyle } from '../map/style';
import { packCenter, registerTiles } from '../map/tiles';
import { cameraFor, Follower, frameGap } from './follow';
import { trailGeojson, trailVersion } from './trail';

const LAST_KEY = 'hondalog.hud.last';
const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

function lastPlace(): [number, number] | null {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_KEY) ?? 'null') as [number, number] | null;
    return Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) ? v : null;
  } catch { return null; }
}

export default function HudMap({ theme, northUp, zoomBy }: { theme: Theme; northUp: boolean; zoomBy: number }) {
  const host = useRef<HTMLDivElement>(null);
  const scale = useStageSize().scale;
  const havePacks = useMaps((s) => Object.keys(s.installed).length > 0);
  const packVersion = useMaps((s) => s.version);
  const [error, setError] = useState('');
  const look = useRef({ northUp, zoomBy });
  look.current = { northUp, zoomBy };

  useEffect(() => {
    if (!host.current) return;
    registerTiles();
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: host.current, style: mapStyle(theme, havePacks ? 'packs' : 'osm', { buildings3d: true }),
        center: lastPlace() ?? [-90.13, 32.27], zoom: 14, pitch: 50, interactive: false, attributionControl: false,
        // the stage is scaled by CSS: draw the panel's real pixels, no more
        pixelRatio: Math.max(0.5, Math.min(1.25, scale * (window.devicePixelRatio || 1))), fadeDuration: 0, maxPitch: 70, canvasContextAttributes: { antialias: false, powerPreference: 'low-power' },
        maxTileCacheSize: 60, refreshExpiredTiles: false,
      });
    } catch (e) {
      setError(`This screen cannot draw the 3D map (${(e as Error).message}).`);
      return;
    }
    map.on('error', (e) => { if (!/no tile/.test(String(e.error?.message))) console.warn('map', e.error?.message); });
    if (!lastPlace() && havePacks) void packCenter().then((c) => { if (c && !follow.hasFix) map.jumpTo({ center: c, zoom: 9 }); });

    const follow = new Follower();
    let seen: unknown = null, trail = -1, loaded = false, last = 0, cost = 10, started = 0, shown = '', zoom = 15, saved = 0;
    const take = () => {
      const g = useSession.getState().gps;
      if (g === seen || g.source === '' || g.lat === null || g.lon === null) return;
      seen = g;
      const kmh = useSession.getState().channels.gps_speed?.value ?? 0;
      follow.setFix({ lat: g.lat, lon: g.lon, heading: g.heading, kmh, atMs: performance.now() });
      if (Date.now() - saved > 10000) { saved = Date.now(); try { localStorage.setItem(LAST_KEY, JSON.stringify([g.lon, g.lat])); } catch { /* full */ } }
    };
    take();
    const off = useSession.subscribe(take);
    map.on('load', () => {
      loaded = true;
      map.addSource('trail', { type: 'geojson', data: EMPTY, tolerance: 0.5 });
      const colour: maplibregl.ExpressionSpecification = ['match', ['get', 'band'], 0, theme.series[2], 1, theme.ok, 2, theme.warn, theme.alarm];
      const before = map.getLayer('road-name') ? 'road-name' : undefined;
      map.addLayer({ id: 'trail-glow', type: 'line', source: 'trail', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': colour, 'line-width': 18, 'line-opacity': 0.22 } }, before);
      map.addLayer({ id: 'trail', type: 'line', source: 'trail', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': colour, 'line-width': 5 } }, before);
    });
    map.on('render', () => { if (started) { cost = cost * 0.8 + (performance.now() - started) * 0.2; started = 0; } });

    const id = setInterval(() => {
      const now = performance.now();
      if (document.hidden || now - last < frameGap(cost)) return;
      const s = useSession.getState();
      const vss = s.channels.vss?.fresh ? s.channels.vss.value : null;
      const pose = follow.at(now, s.gps.source === '' ? 0 : vss);
      if (!pose) return;
      const kmh = vss ?? s.channels.gps_speed?.value ?? 0;
      const cam = cameraFor(kmh);
      zoom += (cam.zoom + look.current.zoomBy - zoom) * Math.min(1, (now - last) / 1500);
      const bearing = look.current.northUp ? 0 : pose.heading;
      const key = `${pose.lat.toFixed(6)},${pose.lon.toFixed(6)},${bearing.toFixed(1)},${zoom.toFixed(2)},${look.current.northUp}`;
      last = now;
      if (loaded && trailVersion() !== trail) {
        trail = trailVersion();
        (map.getSource('trail') as maplibregl.GeoJSONSource | undefined)?.setData(trailGeojson());
      }
      if (key === shown) return;
      shown = key;
      started = now;
      const h = host.current?.clientHeight ?? 768;
      map.jumpTo({ center: [pose.lon, pose.lat], zoom, bearing, pitch: look.current.northUp ? 0 : cam.pitch, padding: { top: h * 0.22, bottom: 0, left: 0, right: 0 } });
    }, 25);
    return () => { clearInterval(id); off(); map.remove(); };
  }, [theme, havePacks, packVersion, scale]);

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#0E0F16' }}>
      <div ref={host} data-testid="hud-map" style={{ position: 'absolute', inset: 0 }} />
      {error && <div style={{ position: 'absolute', left: 0, right: 0, top: '40%', textAlign: 'center', fontWeight: 700 }}>{error}</div>}
    </div>
  );
}
