/**
 * The map's look: Dracula at night, roads glowing by importance, few layers so
 * the car radio draws it easily. Layer and field names are the Protomaps
 * basemap's (v4). Fonts come with the app (public/map-fonts): nothing here
 * needs the internet.
 */
import type { StyleSpecification, LayerSpecification, ExpressionSpecification } from 'maplibre-gl';
import type { Theme } from '../theme';
import { OSM_ATTRIBUTION } from '../gps/tiles';
import { EARTH_MAX_ZOOM } from './tiles';

const width = (...stops: number[]): ExpressionSpecification => ['interpolate', ['exponential', 1.6], ['zoom'], ...stops] as ExpressionSpecification;

const DEEP = '#0E0F16';
const C = { land: '#14151F', park: '#14261F', built: '#1B1D2B', water: '#0F2A43', waterLine: '#1C4A70', minor: '#3A3F5C', major: '#6C5AA8', highway: '#D9609E', building: '#262A40' };

export function mapStyle(t: Theme, kind: 'packs' | 'osm', opts: { labels?: boolean; buildings3d?: boolean } = {}): StyleSpecification {
  const base = { version: 8 as const, glyphs: `${new URL('map-fonts/', document.baseURI).href}{fontstack}/{range}.pbf` };
  if (kind === 'osm') {
    return {
      ...base,
      sources: { osm: { type: 'raster', tiles: ['skosm://t/{z}/{x}/{y}'], tileSize: 256, maxzoom: 18, attribution: OSM_ATTRIBUTION } },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': DEEP } },
        { id: 'osm', type: 'raster', source: 'osm', paint: { 'raster-saturation': -0.55, 'raster-brightness-min': 0.42, 'raster-brightness-max': 0.04, 'raster-contrast': 0.15, 'raster-fade-duration': 0 } },
      ],
    };
  }
  const src = { source: 'map' } as const;
  const roads = (k: string[]): ExpressionSpecification => ['in', ['get', 'kind'], ['literal', k]] as ExpressionSpecification;
  const line = { 'line-cap': 'round', 'line-join': 'round' } as const;
  const text = (color: string) => ({ 'text-color': color, 'text-halo-color': DEEP, 'text-halo-width': 1.6 });
  const layers: LayerSpecification[] = [
    { id: 'bg', type: 'background', paint: { 'background-color': DEEP } },
    { id: 'earth', type: 'fill', ...src, 'source-layer': 'earth', paint: { 'fill-color': C.land } },
    { id: 'park', type: 'fill', ...src, 'source-layer': 'landuse', filter: roads(['park', 'national_park', 'nature_reserve', 'forest', 'wood', 'golf_course', 'cemetery', 'protected_area', 'grass']), paint: { 'fill-color': C.park, 'fill-opacity': 0.7 } },
    { id: 'built', type: 'fill', ...src, 'source-layer': 'landuse', minzoom: 11, filter: roads(['industrial', 'commercial', 'school', 'university', 'college', 'hospital', 'aerodrome', 'military']), paint: { 'fill-color': C.built } },
    { id: 'water', type: 'fill', ...src, 'source-layer': 'water', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': C.water } },
    { id: 'river', type: 'line', ...src, 'source-layer': 'water', minzoom: 9, filter: ['all', ['==', ['geometry-type'], 'LineString'], roads(['river', 'stream', 'canal'])], paint: { 'line-color': C.waterLine, 'line-width': width(9, 0.6, 15, 3) } },
    { id: 'state', type: 'line', ...src, 'source-layer': 'boundaries', paint: { 'line-color': t.comment, 'line-width': 1.2, 'line-dasharray': [3, 2], 'line-opacity': 0.8 } },
    opts.buildings3d
      ? { id: 'building', type: 'fill-extrusion', ...src, 'source-layer': 'buildings', minzoom: 14.5, paint: { 'fill-extrusion-color': C.building, 'fill-extrusion-height': ['coalesce', ['get', 'height'], 5], 'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0], 'fill-extrusion-opacity': 0.85 } }
      : { id: 'building', type: 'fill', ...src, 'source-layer': 'buildings', minzoom: 14, paint: { 'fill-color': C.building } },
    { id: 'rail', type: 'line', ...src, 'source-layer': 'roads', minzoom: 11, filter: roads(['rail']), paint: { 'line-color': '#4B4F6B', 'line-width': 1.2, 'line-dasharray': [4, 3] } },
    { id: 'path', type: 'line', ...src, 'source-layer': 'roads', minzoom: 14, filter: roads(['path', 'other']), paint: { 'line-color': '#2B2F46', 'line-width': 1.5 } },
    { id: 'minor', type: 'line', ...src, 'source-layer': 'roads', minzoom: 11, filter: roads(['minor_road']), layout: line, paint: { 'line-color': C.minor, 'line-width': width(11, 0.4, 14, 2.5, 17, 13) } },
    { id: 'major-glow', type: 'line', ...src, 'source-layer': 'roads', minzoom: 9, filter: roads(['major_road']), layout: line, paint: { 'line-color': t.accent, 'line-opacity': 0.16, 'line-width': width(9, 3, 14, 12, 17, 34) } },
    { id: 'major', type: 'line', ...src, 'source-layer': 'roads', minzoom: 7, filter: roads(['major_road']), layout: line, paint: { 'line-color': C.major, 'line-width': width(7, 0.5, 11, 1.8, 14, 4.5, 17, 18) } },
    { id: 'highway-glow', type: 'line', ...src, 'source-layer': 'roads', filter: roads(['highway']), layout: line, paint: { 'line-color': C.highway, 'line-opacity': 0.18, 'line-width': width(5, 2, 10, 9, 14, 16, 17, 30) } },
    { id: 'highway', type: 'line', ...src, 'source-layer': 'roads', filter: roads(['highway']), layout: line, paint: { 'line-color': C.highway, 'line-width': width(5, 0.6, 10, 2.4, 14, 5, 17, 15) } },
  ];
  if (opts.labels !== false) {
    const name: ExpressionSpecification = ['coalesce', ['get', 'name:en'], ['get', 'name'], ''];
    layers.push(
      { id: 'road-name', type: 'symbol', ...src, 'source-layer': 'roads', minzoom: 13, filter: roads(['major_road', 'minor_road']), layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': width(13, 11, 17, 17), 'symbol-spacing': 320 }, paint: text(t.fg2) },
      { id: 'road-ref', type: 'symbol', ...src, 'source-layer': 'roads', minzoom: 8, filter: ['all', roads(['highway', 'major_road']), ['has', 'shield_text']], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'shield_text'], 'text-font': ['Noto Sans Medium'], 'text-size': 14, 'symbol-spacing': 420, 'text-rotation-alignment': 'viewport', 'text-pitch-alignment': 'viewport' }, paint: { ...text(t.warn), 'text-halo-width': 3 } },
      { id: 'water-name', type: 'symbol', ...src, 'source-layer': 'water', minzoom: 10, filter: ['==', ['geometry-type'], 'Point'], layout: { 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': 13 }, paint: text('#8BE9FD') },
      { id: 'place', type: 'symbol', ...src, 'source-layer': 'places', filter: ['all', roads(['locality', 'neighbourhood']), ['<=', ['coalesce', ['get', 'min_zoom'], 0], ['+', ['zoom'], 1]]], layout: { 'text-field': name, 'text-font': ['Noto Sans Medium'], 'text-size': ['interpolate', ['linear'], ['zoom'], 5, 13, 10, 18, 15, 22], 'text-max-width': 8, 'text-padding': 12 }, paint: text(t.fg) },
    );
  }
  return {
    ...base,
    sources: { map: { type: 'vector', tiles: ['skmap://t/{z}/{x}/{y}'], minzoom: 0, maxzoom: EARTH_MAX_ZOOM, attribution: OSM_ATTRIBUTION } },
    layers,
  };
}
