import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetSession, useSession } from '../../core/session';
import type { ChannelState } from '../../core/types';
import DriveScreen from './index';
import { gearText, rpmZone } from './Hud';
import { angleDiff, cameraFor, Follower, frameGap } from './follow';
import { tachColour } from './tachcolour';
import { DARKER, DRACULA } from '../theme';
import { addTrail, clearTrail, trailGeojson, TRAIL_MAX } from './trail';

vi.mock('./HudMap', () => ({ default: () => <div data-testid="hud-map" /> }));

const ch = (name: string, value: number, units = '', min = 0, max = 100): ChannelState => ({
  spec: { name, label: name, units, min, max, decimals: 0, status: 'verified', group: '', kind: 'value', addr: 0, length: 1, formula: 'x', rate: 'fast', endian: 'big' },
  value, min: value, max: value, t: 1, fresh: true, alarm: 0,
} as ChannelState);

beforeEach(() => { resetSession(); localStorage.clear(); });
afterEach(cleanup);

describe('Drive layouts', () => {
  it('toggles between the gauges and the map, and remembers', async () => {
    const { unmount } = render(<DriveScreen />);
    expect(screen.getByTestId('big-rpm')).toBeTruthy();
    fireEvent.click(screen.getByTestId('drive-map'));
    expect(await screen.findByTestId('hud-map')).toBeTruthy();
    expect(screen.queryByTestId('big-rpm')).toBeNull();
    unmount();
    render(<DriveScreen />);
    fireEvent.click(screen.getByTestId('hud-gauges'));
    expect(screen.getByTestId('big-rpm')).toBeTruthy();
  });

  it('shows the numbers, the gear, the codes and the worst alarm over the map', () => {
    localStorage.setItem('hondalog.drive.layout', 'map');
    render(<DriveScreen />);
    act(() => {
      useSession.getState().updateChannels([ch('rpm', 3065, 'rpm', 0, 8000), ch('vss', 110.7, 'km/h', 0, 200), ch('ect', 90, '°C', -40, 130)]);
      const s = useSession.getState();
      useSession.setState({ units: 'imperial', codes: { ...s.codes, mil: true, codes: [{ code: 'P0420' } as never] },
        alarms: [{ id: 'a', channel: 'ect', level: 'alarm', message: 'Coolant hot', acked: false } as never] });
    });
    expect(screen.getByTestId('hud-speed').textContent).toBe('69');
    expect(screen.getByTestId('hud-rpm').textContent).toBe('3065');
    expect(screen.getByTestId('hud-gear').textContent).toBe('5');
    expect(screen.getByTestId('hud-ect').dataset.level).toBe('2');
    expect(screen.getByTestId('hud-batt').dataset.stale).toBe('true');
    expect(screen.getByTestId('hud-mil').textContent).toBe('P0420');
    fireEvent.click(screen.getByTestId('hud-alarm'));
    expect(useSession.getState().alarms[0]!.acked).toBe(true);
    fireEvent.click(screen.getByTestId('hud-getmaps'));
    expect(useSession.getState().setupTab).toBe('map');
  });

  it('knows a stall risk, the redline and neutral', () => {
    expect([rpmZone(450, 0), rpmZone(450, 60), rpmZone(0, 0), rpmZone(3000, 60), rpmZone(6300, 60), rpmZone(6900, 60), rpmZone(null, 0)]).toEqual(['stall', '', '', '', 'shift', 'red', '']);
    expect([gearText(3065, 110.7), gearText(3000, 95), gearText(800, 0), gearText(null, 50)]).toEqual(['5', 'N', '', '']);
  });
});

describe('the tach colour', () => {
  it('changes all the way up, green to shift, red from the redline', () => {
    for (const t of [DRACULA, DARKER]) {
      const c = [800, 1500, 3000, 4500, 5600].map((r) => tachColour(r, t));
      expect(c.every((h) => /^#[0-9a-f]{6}$/i.test(h))).toBe(true);
      expect(new Set(c).size).toBe(5);
      expect([6199, 6200, 6799, 6800].map((r) => tachColour(r, t))).toEqual([t.warn, t.ok, t.ok, t.alarm]);
    }
  });
});

describe('following the car', () => {
  it('rolls on between fixes, stops when the fixes do, and takes errors out without a jump', () => {
    const f = new Follower();
    expect(f.at(0)).toBeNull();
    f.setFix({ lat: 32, lon: -90, heading: 0, kmh: 72, atMs: 0 });
    expect(f.at(0)!.lat).toBe(32);
    let p = f.at(0)!;
    for (let t = 50; t <= 1000; t += 50) p = f.at(t)!;
    expect((p.lat - 32) * 111320).toBeCloseTo(20, 0);           // 20 m/s
    f.setFix({ lat: 32 + 26 / 111320, lon: -90, heading: 90, kmh: 72, atMs: 1000 });
    const q = f.at(1050)!;
    expect((q.lat - p.lat) * 111320).toBeLessThan(2);           // 6 m off: not in one step
    for (let t = 1100; t <= 60000; t += 50) p = f.at(t)!;
    expect((p.lon + 90) * 111320 * Math.cos((32 * Math.PI) / 180)).toBeCloseTo(60, 0);      // 3 s at most
    expect(p.heading).toBeCloseTo(90, 0);
  });

  it('keeps its heading when parked and turns the short way', () => {
    const f = new Follower();
    f.setFix({ lat: 32, lon: -90, heading: 350, kmh: 50, atMs: 0 });
    f.setFix({ lat: 32, lon: -90, heading: 123, kmh: 1, atMs: 100 });
    expect(f.at(100)!.heading).toBe(350);
    expect(angleDiff(10, 350)).toBe(20);
    expect(angleDiff(350, 10)).toBe(-20);
  });

  it('moves the camera out with speed and draws less when frames are dear', () => {
    expect(cameraFor(0).zoom).toBeGreaterThan(cameraFor(100).zoom);
    expect(cameraFor(300)).toEqual(cameraFor(120));
    expect([frameGap(5), frameGap(60), frameGap(900)]).toEqual([50, 240, 1000]);
  });
});

describe('the trail', () => {
  it('has a point every few metres, a line per rpm band and none across a lost fix', () => {
    clearTrail();
    expect(addTrail(32, -90, 2000)).toBe(true);
    expect(addTrail(32.00001, -90, 2000)).toBe(false);
    addTrail(32.0002, -90, 2000);
    addTrail(32.0004, -90, 6000);
    addTrail(32.1, -90, 6000);
    addTrail(32.1002, -90, 6000);
    const g = trailGeojson();
    expect(g.features.map((f) => f.properties!.band)).toEqual([0, 3, 3]);
    expect(g.features[2]!.geometry).toMatchObject({ coordinates: [[-90, 32.1], [-90, 32.1002]] });
    for (let i = 0; i < TRAIL_MAX + 50; i++) addTrail(33 + i * 0.001, -90, 0);
    expect(trailGeojson().features.length).toBeLessThanOrEqual(TRAIL_MAX);
  });
});
