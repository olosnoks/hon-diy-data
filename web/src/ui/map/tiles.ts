/**
 * The map's tiles for MapLibre: vector tiles out of the offline state files
 * (skmap://), or, where there are none, OpenStreetMap pictures through the
 * same careful cache F6 uses (skosm://). A tile on a state line is whole in
 * both files, so the first file that has it is enough.
 */
import maplibregl from 'maplibre-gl';
import { PMTiles, type RangeResponse, type Source } from 'pmtiles';
import { useMaps } from '../../platform/nativemaps';
import { loadMapSettings } from '../gps/settings';
import { defaultStore, sourceFor, TileFetcher, keyStr } from '../gps/tiles';

export const EARTH_MAX_ZOOM = 14;

class PackSource implements Source {
  constructor(private readonly id: string) {}
  getKey(): string { return this.id; }
  async getBytes(offset: number, length: number, signal?: AbortSignal): Promise<RangeResponse> {
    const r = await fetch(`/__maps/${this.id}?o=${offset}&n=${length}`, { signal });
    if (!r.ok) throw new Error(`map ${this.id}: ${r.status}`);
    return { data: await r.arrayBuffer() };
  }
}

interface Pack { file: PMTiles; box: [number, number, number, number] }
let packs: Promise<Pack[]> = Promise.resolve([]);
let version = -1;

/** Tile x, y at zoom z of a position. */
export function tileOf(lon: number, lat: number, z: number): [number, number] {
  const n = 2 ** z, s = Math.sin((lat * Math.PI) / 180);
  return [Math.floor(((lon + 180) / 360) * n), Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n)];
}

export function covers(box: [number, number, number, number], z: number, x: number, y: number): boolean {
  const [x0, y1] = tileOf(box[0], box[1], z), [x1, y0] = tileOf(box[2], box[3], z);
  return x >= x0 && x <= x1 && y >= y0 && y <= y1;
}

function openPacks(): Promise<Pack[]> {
  const s = useMaps.getState();
  if (s.version !== version) {
    version = s.version;
    packs = Promise.all(Object.keys(s.installed).sort().map(async (id) => {
      const file = new PMTiles(new PackSource(id));
      const h = await file.getHeader();
      return { file, box: [h.minLon, h.minLat, h.maxLon, h.maxLat] as Pack['box'] };
    })).catch(() => []);
  }
  return packs;
}

export async function packTile(z: number, x: number, y: number, list?: Pack[]): Promise<ArrayBuffer> {
  for (const p of list ?? await openPacks()) {
    if (!covers(p.box, z, x, y)) continue;
    const t = await p.file.getZxy(z, x, y);
    if (t?.data.byteLength) return t.data;
  }
  return new ArrayBuffer(0);
}

const zxy = (url: string): [number, number, number] => url.split('/').slice(-3).map(Number) as [number, number, number];

let osm: TileFetcher | null = null;
const waiting = new Map<string, ((b: Blob | null) => void)[]>();

/** One OpenStreetMap picture: from the cache, or asked for politely (TileFetcher). */
function osmTile(z: number, x: number, y: number): Promise<Blob | null> {
  if (!osm) {
    const s = loadMapSettings();
    const src = sourceFor(s.tileUrl, s.attribution);
    osm = new TileFetcher(defaultStore(src, s.cacheMb), src, { online: s.online });
    osm.onResult((r) => {
      const k = keyStr(r.key);
      waiting.get(k)?.forEach((f) => f(r.data));
      waiting.delete(k);
      osm!.forget(r.key);
    });
  }
  return new Promise((resolve) => {
    const k = keyStr([z, x, y]);
    waiting.set(k, [...(waiting.get(k) ?? []), resolve]);
    osm!.want([...waiting.keys()].map((s) => s.split('/').map(Number) as [number, number, number]));
  });
}

let registered = false;
/** Once per page: teach MapLibre the two addresses. */
export function registerTiles(): void {
  if (registered) return;
  registered = true;
  maplibregl.addProtocol('skmap', async (req) => ({ data: await packTile(...zxy(req.url)) }));
  maplibregl.addProtocol('skosm', async (req) => {
    const b = await osmTile(...zxy(req.url));
    if (!b) throw new Error('no tile');
    return { data: await b.arrayBuffer() };
  });
}

/** The middle of the first state here, for a map with no position yet. */
export async function packCenter(): Promise<[number, number] | null> {
  const p = (await openPacks())[0];
  return p ? [(p.box[0] + p.box[2]) / 2, (p.box[1] + p.box[3]) / 2] : null;
}
