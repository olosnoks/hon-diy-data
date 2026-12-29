/** The offline map as the bottom layer of a Leaflet map (F6 GPS and Replay). Loaded only where offline maps exist. */
import type L from 'leaflet';
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Theme } from '../theme';
import { OSM_ATTRIBUTION, OSM_COPYRIGHT_URL } from '../gps/tiles';
import { mapStyle } from './style';
import { packCenter, registerTiles } from './tiles';

export function addOfflineMap(map: L.Map, theme: Theme): () => void {
  registerTiles();
  const credit = `<a href="${OSM_COPYRIGHT_URL}" target="_blank" rel="noopener noreferrer">${OSM_ATTRIBUTION}</a>`;
  const layer = maplibreGL({ style: mapStyle(theme, 'packs'), interactive: false, attributionControl: false, fadeDuration: 0, canvasContextAttributes: { antialias: false } });
  layer.addTo(map);
  // nothing to fit yet: the state that is here, not a world with one corner drawn
  if (map.getZoom() <= 3) void packCenter().then((c) => { if (c && map.getZoom() <= 3) map.setView([c[1], c[0]], 7, { animate: false }); }).catch(() => undefined);
  map.attributionControl?.addAttribution(credit);
  return () => {
    map.attributionControl?.removeAttribution(credit);
    layer.remove();
  };
}
