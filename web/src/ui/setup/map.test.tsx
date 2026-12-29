import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog, refreshMaps, useMaps, type MapCatalog } from '../../platform/nativemaps';
import { MapTab } from './MapTab';

const catalog: MapCatalog = { release: 'maps-1', packs: [
  { id: 'ms', name: 'Mississippi', bytes: 85e6, sha256: 'a' }, { id: 'la', name: 'Louisiana', bytes: 116e6, sha256: 'b' }, { id: 'tx', name: 'Texas', bytes: 5e9, sha256: 'c' }] };
type W = { HondalogAndroid?: unknown; __hondalogMaps?: (k: string, j: string) => void };
const w = window as unknown as W;
const have = new Map<string, number>();
const asked: string[][] = [];

beforeEach(() => {
  have.clear();
  asked.length = 0;
  w.HondalogAndroid = {
    mapList: () => JSON.stringify([...have].map(([id, bytes]) => ({ id, bytes }))),
    mapDownload: (...a: string[]) => { asked.push(a); return ''; },
    mapCancel: vi.fn(), mapRemove: (id: string) => { have.delete(id); return ''; },
    storageInfo: () => JSON.stringify({ free: 4e9, total: 3e10 }),
  };
  useMaps.setState({ active: null, queue: [], error: '' });
  refreshMaps();
});
afterEach(() => { cleanup(); delete w.HondalogAndroid; });

const tell = (kind: string, o: object) => act(() => w.__hondalogMaps!(kind, JSON.stringify(o)));

describe('Setup > Map', () => {
  it('downloads one state after the other, shows progress, deletes', async () => {
    render(<MapTab confirm={() => true} load={async () => catalog} />);
    const row = async (id: string) => (await screen.findByTestId(`map-${id}`));
    fireEvent.click((await row('ms')).querySelector('button')!);
    fireEvent.click((await row('la')).querySelector('button')!);
    expect(asked).toEqual([['ms', 'https://github.com/olosnoks/hon-diy-data/releases/download/maps-1/map-ms.pmtiles', '85000000', 'a']]);
    expect((await row('la')).textContent).toContain('waiting');
    tell('progress', { id: 'ms', done: 40e6, total: 85e6 });
    expect(screen.getByText('40 MB of 85 MB · 1 more after this')).toBeTruthy();
    have.set('ms', 85e6);
    tell('done', { id: 'ms' });
    expect(asked[1]![0]).toBe('la');
    expect(screen.getByTestId('map-status').textContent).toContain('1 on the radio, 85 MB');
    fireEvent.click((await row('ms')).querySelector('button')!);
    expect(have.size).toBe(0);
    expect(((await row('tx')).querySelector('button') as HTMLButtonElement).disabled).toBe(true);     // 5 GB, 4 free
  });

  it('a failure says why and stops the queue', async () => {
    render(<MapTab confirm={() => true} load={async () => ({ ...catalog, packs: catalog.packs.slice(0, 2) })} />);
    fireEvent.click(await screen.findByTestId('map-all'));
    expect(useMaps.getState().queue).toHaveLength(1);
    tell('error', { id: 'ms', message: 'no Wi-Fi' });
    expect(screen.getByText('MS: no Wi-Fi')).toBeTruthy();
    expect(useMaps.getState().queue).toHaveLength(0);
  });

  it('falls back to the list in the app when the site cannot be reached', async () => {
    const get = vi.fn(async (u: string) => { if (u.startsWith('https://olosnoks')) throw new Error('offline'); return { json: async () => catalog }; });
    expect(await loadCatalog(get as never)).toEqual(catalog);
    await expect(loadCatalog((async () => { throw new Error('x'); }) as never)).rejects.toThrow('could not be read');
  });
});
