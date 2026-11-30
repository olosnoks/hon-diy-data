/** The bundled car map (car-map.ts): it loads, and is the map the laptop records with. */
import { describe, expect, it } from 'vitest';
import { MemoryFileStore } from '../store/filestore';
import { MAP_FILE, MapStore } from '../../wiring/maps';
import { GROUPS, SWITCHES, extraSwitches, otherChannels } from '../../ui/live/layout';
import type { ChannelState } from '../types';
import { CAR_MAP_TEXT, DEFAULT_MAP_TEXT, loads } from './index';

describe('the car map', () => {
  const map = loads(CAR_MAP_TEXT, null, 'car-map');

  it('is p2p-guess-7 with the hash the desktop writes into its drives', () => {
    expect(map.version).toMatch(/^p2p-guess-7 /);
    expect(map.versionHash).toBe('8f3b481ce1dd');
    expect(map.channels.length).toBe(59);
    expect(map.math.map((m) => m.name)).toContain('inj_duty');
  });

  it('every one of its channels has a place on F1 Live: a group tile, a switch, or the other band', () => {
    const specs = [...map.channelSpecs(), ...map.math.filter((m) => m.enabled)];
    const channels = Object.fromEntries(specs.map((spec) => [spec.name, { spec, value: 0, t: 0, min: 0, max: 0, fresh: true, alarm: 0 } as ChannelState]));
    const tiles = new Set(GROUPS.flatMap((g) => g.tiles.map((d) => d.name)));
    const switches = new Set([...SWITCHES, ...extraSwitches(channels)].map((x) => x.name));
    const other = new Set(otherChannels(channels));
    const nowhere = specs.map((s) => s.name).filter((n) => !tiles.has(n) && !switches.has(n) && !other.has(n));
    expect(nowhere).toEqual([]);
    expect(other.has('raw_2b')).toBe(true);
    expect(other.has('rpm')).toBe(false);
    for (const n of other) expect(channels[n]!.spec.kind === 'flag').toBe(false);
  });
});

describe('the map store with a shipped car map', () => {
  const enc = new TextEncoder(), dec = new TextDecoder();

  it('a fresh install starts from it', async () => {
    const files = new MemoryFileStore();
    const got = await new MapStore(files, MAP_FILE, CAR_MAP_TEXT).load();
    expect(got.map.versionHash).toBe('8f3b481ce1dd');
    expect(dec.decode((await files.read(MAP_FILE))!)).toBe(CAR_MAP_TEXT);
  });

  it('an untouched generic default from an older version is replaced by it; an edited map is kept', async () => {
    const files = new MemoryFileStore();
    await files.write(MAP_FILE, enc.encode(DEFAULT_MAP_TEXT.replace(/\n/g, '\r\n')));
    expect((await new MapStore(files, MAP_FILE, CAR_MAP_TEXT).load()).map.versionHash).toBe('8f3b481ce1dd');
    const own = DEFAULT_MAP_TEXT.replace(/^version = "([^"]*)"/m, 'version = "$1-owner"');
    await files.write(MAP_FILE, enc.encode(own));
    const kept = await new MapStore(files, MAP_FILE, CAR_MAP_TEXT).load();
    expect(kept.map.version).toMatch(/-owner$/);
    expect(kept.text).toBe(own);
  });

  it('with no car map given, nothing changes: the generic default stays', async () => {
    const files = new MemoryFileStore();
    await files.write(MAP_FILE, enc.encode(DEFAULT_MAP_TEXT));
    expect((await new MapStore(files).load()).text).toBe(DEFAULT_MAP_TEXT);
  });
});
