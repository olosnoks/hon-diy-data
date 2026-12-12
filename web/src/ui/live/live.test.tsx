import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetSession, useSession } from '../../core/session';
import type { ChannelSpec, ChannelState } from '../../core/types';
import { DEMO_SPECS, demoFrame } from '../shell/demo';
import { handleKey } from '../shell/keys';
import { idleFrac } from './IdleBar';
import LiveScreen from './index';
import { COLUMNS, compass, fitTiles, GROUPS, groupShown, MAX_SCALE, MIN_SCALE, SWITCHES, tilesFor, unplacedChannels } from './layout';
import { unmappedAddrs } from './RawDrawer';

function feed(t = 5, omit: string[] = [], stale: string[] = []) {
  const f = demoFrame(t);
  const states: ChannelState[] = DEMO_SPECS.filter((s) => !omit.includes(s.name)).map((spec) => ({
    spec, value: f[spec.name]!, t, min: f[spec.name]! - 1, max: f[spec.name]! + 1, fresh: !stale.includes(spec.name), alarm: 0,
  }));
  useSession.getState().updateChannels(states);
}

beforeEach(() => {
  localStorage.clear();
  resetSession();
});
afterEach(cleanup);

describe('F1 Live layout', () => {
  it('has the six canvas groups in order', () => {
    expect(GROUPS.map((g) => g.title)).toEqual(['ENGINE', 'IDLE CONTROL', 'FUEL', 'IGNITION', 'ELECTRICAL', 'GPS · TRIP']);
  });

  it('uses the desktop group table: map channels only, second choices, unplaced to the drawer', () => {
    const st = (name: string, group = '') => ({ spec: { ...DEMO_SPECS[0]!, name, label: name, group } as ChannelSpec, value: 0, t: 0, min: 0, max: 0, fresh: true, alarm: 0 as const });
    const ch = Object.fromEntries(['ign', 'knock', 'load', 'o2_post', 'o2_2', 'extra'].map((n) => [n, st(n, 'ignition')]));
    expect(GROUPS.map((g) => g.tiles.map((d) => d.name))).toEqual([
      ['rpm', 'map', 'tps', 'load_ecu', 'load', 'ect', 'iat', 'baro', 'rpm_rate'],
      ['idle_target', 'iac_cmd', 'iacv', 'iac_learn', 'ign_limit', 'vss'],
      ['stft', 'ltft', 'o2', 'o2_2', 'o2_post', 'inj', 'inj_duty', 'fuel_flow', 'afr_est', 'purge_duty', 'fuel_status'],
      ['ign', 'vtec', 'vtec_psw', 'knock'],
      ['batt', 'alt_fr', 'eld', 'batt_min_5s'],
      ['gps_speed', 'gear', 'gps_heading', 'gps_sats', 'gps_alt', 'speed_diff', 'trip', 'codes'],
    ]);
    expect(tilesFor(GROUPS[3]!, ch).map((d) => d.name)).toEqual(['ign', 'knock']);
    expect(tilesFor(GROUPS[0]!, ch).map((d) => d.name)).toEqual(['load']);          // load_ecu is not in the map
    expect(tilesFor(GROUPS[2]!, ch).map((d) => d.name)).toEqual(['o2_2']);          // o2_post only without o2_2
    expect(tilesFor(GROUPS[5]!, ch)).toHaveLength(8);                                // the GPS and trip tiles always
    expect(tilesFor(GROUPS[0]!, {}).map((d) => d.name)).toEqual(['rpm', 'map', 'tps', 'load_ecu', 'ect', 'iat', 'baro', 'rpm_rate']);
    expect(unplacedChannels(ch)).toEqual(['extra']);
    expect(SWITCHES.map((x) => x.name)).toEqual(['starter', 'brake', 'psp', 'ac_sw', 'ac_clutch', 'fan', 'fuel_pump', 'closed_loop', 'o2_heater', 'mil']);
  });

  it('every group is in one of the three columns', () => {
    expect(COLUMNS.flat().sort()).toEqual(GROUPS.map((g) => g.id).sort());
    expect(COLUMNS).toHaveLength(3);
  });

  it('fits tiles to the room: columns and scale, never below scale 1, capped', () => {
    expect(fitTiles(6, 0, 0, 6)).toEqual({ cols: 3, rows: 2, scale: 1 });           // not measured yet
    // 8 tiles in a tall column box: two columns of large tiles beat three of small ones
    const tall = fitTiles(8, 420, 600, 6);
    expect(tall.cols).toBe(2);
    expect(tall.scale).toBeGreaterThan(1.5);
    // 3 tiles in a wide, short box stay in one row
    expect(fitTiles(3, 420, 100, 6).cols).toBe(3);
    // too little room: the smallest scale (then the group scrolls)
    expect(fitTiles(9, 300, 100, 6).scale).toBe(MIN_SCALE);
    // one tile in a huge box does not grow without limit
    expect(fitTiles(1, 2000, 2000, 6).scale).toBe(MAX_SCALE);
  });

  it('leaves out a group with nothing to show; the GPS and trip section is always there', () => {
    const st = (name: string) => ({ spec: { ...DEMO_SPECS[0]!, name, label: name } as ChannelSpec, value: 0, t: 0, min: 0, max: 0, fresh: true, alarm: 0 as const });
    const byId = (id: string) => GROUPS.find((g) => g.id === id)!;
    const rpmOnly = { rpm: st('rpm') };
    expect(groupShown(byId('engine'), { channels: rpmOnly })).toBe(true);
    expect(groupShown(byId('fuel'), { channels: rpmOnly })).toBe(false);
    expect(groupShown(byId('gps'), { channels: rpmOnly })).toBe(true);
    expect(compass(0)).toBe('N');
    expect(compass(271)).toBe('W');
    expect(compass(-40)).toBe('NW');
  });

  it('idle bar maps 500-1200 rpm', () => {
    expect(idleFrac(500)).toBe(0);
    expect(idleFrac(1200)).toBe(1);
    expect(idleFrac(850)).toBeCloseTo(0.5);
    expect(idleFrac(0)).toBe(0);
  });
});

describe('LiveScreen', () => {
  it('renders groups, tiles with values, marks, notes and the idle bar', () => {
    feed();
    useSession.getState().setCyd({ state: 'ok', mode: 'relay', sdLogging: true, mapMatch: true, mapHash: '8f3b48', sats: 12, fix: '3D', sdDrive: 41, sdFreeGb: 1.2 });
    render(<LiveScreen />);
    const engine = screen.getByRole('region', { name: 'ENGINE' });
    expect(within(engine).getByText('warm idle, stopped')).toBeTruthy();
    expect(screen.getByTestId('value-idle_target').textContent).toBe('824');
    expect(screen.getByTestId('value-stft').textContent).toMatch(/^\+\d+\.\d$/);
    // verified vs unverified marks
    expect(within(screen.getByTestId('tile-rpm')).getByRole('img', { name: 'verified' })).toBeTruthy();
    expect(within(screen.getByTestId('tile-load')).getByRole('img', { name: 'unverified' })).toBeTruthy();
    // notes
    expect(within(screen.getByTestId('tile-map')).getByText('baro 100')).toBeTruthy();
    expect(within(screen.getByTestId('tile-ltft')).getByText(/^total \+\d+ %$/)).toBeTruthy();
    expect(within(screen.getByTestId('tile-vss')).getByText('gear N')).toBeTruthy();
    // no CYD cell any more
    expect(screen.queryByTestId('tile-cyd_sd')).toBeNull();
    expect(screen.queryByRole('region', { name: 'CYD · BLACK BOX' })).toBeNull();
    expect(within(screen.getByTestId('tile-gps_speed')).getByText('12 sats · fix 3D')).toBeTruthy();
    // idle bar
    expect(within(screen.getByTestId('idle-bar')).getByText(/^\d+ \/ 824 · /)).toBeTruthy();
    expect(screen.getByText('yellow = stall zone')).toBeTruthy();
  });

  it('stale is hatched with ---, a channel the map lacks is not shown', () => {
    feed(5, ['iat'], ['map']);
    render(<LiveScreen />);
    expect(screen.getByTestId('value-map').textContent).toBe('---');
    expect(screen.getByTestId('tile-map').getAttribute('data-stale')).toBe('true');
    expect(screen.queryByTestId('tile-iat')).toBeNull();
  });

  it('the GPS and trip section: gear from rpm and speed, heading, satellites, altitude, speedo error, trip, trouble codes', () => {
    const f = demoFrame(5);
    const states: ChannelState[] = DEMO_SPECS.map((spec) => {
      const value = spec.name === 'rpm' ? 2880 : spec.name === 'vss' ? 80 : spec.name === 'gps_speed' ? 78 : f[spec.name]!;
      return { spec, value, t: 5, min: value, max: value, fresh: true, alarm: 0 };
    });
    useSession.getState().updateChannels(states);
    useSession.getState().setUnits('metric');
    useSession.getState().setGps({ source: 'device', sats: 9, heading: 271, lat: 41.5, lon: -93.6, altM: 290, accuracyM: 4, tripM: 12345, device: 'ok' });
    useSession.getState().setStall({ count: 2, state: 'armed' });
    render(<LiveScreen />);
    const gps = screen.getByRole('region', { name: 'GPS · TRIP' });
    expect(within(gps).getByText("this device's receiver")).toBeTruthy();
    expect(within(screen.getByTestId('tile-gps_speed')).getByText('9 sats · this device')).toBeTruthy();
    expect(screen.getByTestId('value-gear').textContent).toBe('4');                 // 2880 rpm / 80 km/h = 36 rpm per km/h
    expect(screen.getByTestId('value-gps_heading').textContent).toBe('271°');
    expect(within(screen.getByTestId('tile-gps_heading')).getByText('W')).toBeTruthy();
    expect(screen.getByTestId('value-gps_sats').textContent).toBe('9');
    expect(within(screen.getByTestId('tile-gps_sats')).getByText('within 4 m')).toBeTruthy();
    expect(screen.getByTestId('value-gps_alt').textContent).toBe('290');
    expect(screen.getByTestId('value-speed_diff').textContent).toBe('+2.0');
    expect(screen.getByTestId('value-trip').textContent).toBe('12.3');
    expect(screen.getByTestId('value-codes').textContent).toBe('---');
    expect(within(screen.getByTestId('tile-codes')).getByText('2 stalls')).toBeTruthy();
    const since = new Date(2026, 11, 5, 14, 58, 44).getTime();
    act(() => {
      useSession.getState().setCodes({
        mil: true, milSinceUnixMs: since, milDrive: 'drive_2026_12_05_1447', milDriveT: 691, busy: '', lastReadUnixMs: since + 60000, error: '', clearedUnixMs: null,
        codes: [{ code: 'P0420', description: 'Catalyst efficiency below threshold', status: 'stored', stallRelated: false, firstSeenUnixMs: since, drive: null, driveT: null, lastSeenUnixMs: since }],
      });
    });
    expect(screen.getByTestId('value-codes').textContent).toBe('P0420');
    expect(within(screen.getByTestId('tile-codes')).getByText('MIL since 12-05 14:58 · 2 stalls')).toBeTruthy();
    act(() => { useSession.getState().setGps({ source: '', sats: null, device: 'denied' }); });
    expect(within(screen.getByTestId('tile-gps_speed')).getByText('location not allowed')).toBeTruthy();
    expect(screen.getByTestId('value-gps_heading').textContent).toBe('---');
    act(() => { useSession.getState().setUnits('imperial'); });
  });

  it('before any map, the table shows as placeholders', () => {
    render(<LiveScreen />);
    expect(within(screen.getByTestId('tile-iat')).getByText('not in address map')).toBeTruthy();
  });

  it('alarm states: warn and alarm by level, with shapes', () => {
    feed();
    useSession.getState().setAlarms([
      { name: 'w', channel: 'ltft', level: 'warn', message: '', acked: true },
      { name: 'a', channel: 'rpm', level: 'alarm', message: '', acked: false },
    ]);
    render(<LiveScreen />);
    expect(screen.getByTestId('tile-ltft').getAttribute('data-level')).toBe('1');
    expect(within(screen.getByTestId('tile-ltft')).getByRole('img', { name: 'warning' })).toBeTruthy();
    const rpm = screen.getByTestId('tile-rpm');
    expect(rpm.getAttribute('data-level')).toBe('2');
    const oct = within(rpm).getByRole('img', { name: 'alarm' });
    expect(oct.getAttribute('class')).toBe('hl-blink');
    act(() => { handleKey({ key: 'Escape' }); });
    expect(within(screen.getByTestId('tile-rpm')).getByRole('img', { name: 'alarm' }).getAttribute('class')).toBeNull();
  });

  it('switches strip shows on / off', () => {
    feed();
    render(<LiveScreen />);
    expect(screen.getByTestId('switch-fuel_pump').getAttribute('data-on')).toBe('true');
    expect(screen.getByTestId('switch-mil').getAttribute('data-on')).toBeNull();
    expect(screen.getByTestId('switch-closed_loop').textContent).toBe('Closed loop');
  });

  it('raw bytes drawer counts unmapped bytes, opens, Esc closes', () => {
    feed();
    const mapped = DEMO_SPECS.find((s) => s.name === 'rpm')!.addr;
    useSession.getState().setRaw({ [mapped]: 1, 0xa0: 0x3c, 0xa1: 255 });
    expect(unmappedAddrs(useSession.getState())).toEqual([0xa0, 0xa1]);
    render(<LiveScreen />);
    const btn = screen.getByRole('button', { name: /Raw bytes \(2\)/ });
    fireEvent.click(btn);
    const drawer = screen.getByRole('dialog', { name: 'Raw bytes' });
    expect(within(drawer).getByTestId('raw-160').textContent).toContain('3C');
    act(() => { handleKey({ key: 'Escape' }); });
    expect(screen.queryByRole('dialog', { name: 'Raw bytes' })).toBeNull();
  });
});
