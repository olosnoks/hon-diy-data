/**
 * This device's own GPS (the car radio's receiver in the Android app): the
 * bridge's fixes parsed, shown on the session and recorded in the drive's
 * "gps" stream on the ECU source's time axis.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { resetSession, useSession } from '../core/session';
import { MemoryFileStore } from '../core/store/filestore';
import { getDeviceGps, parseDeviceFix, type DeviceFix, type DeviceGps, type DeviceGpsState } from '../platform/nativegps';
import { AppController } from './controller';

async function until(pred: () => boolean, ms = 12000): Promise<void> {
  const end = Date.now() + ms;
  while (!pred()) {
    if (Date.now() > end) throw new Error('timed out');
    await new Promise((r) => setTimeout(r, 50));
  }
}

let app: AppController | null = null;
afterEach(async () => {
  await app?.close();
  app = null;
  resetSession();
});

describe('the Android GPS bridge', () => {
  it('parses a fix: m/s to km/h, ms to s, missing fields as null', () => {
    const fix = parseDeviceFix(JSON.stringify({ lat: 41.5, lon: -93.6, speed: 10, bearing: 271.5, accuracy: 4, utc: 1796000000000, sats: 9, ageMs: 120 }));
    expect(fix).toEqual({ lat: 41.5, lon: -93.6, speedKmh: 36, heading: 271.5, sats: 9, accuracyM: 4, utc: 1796000000, ageS: 0.12 });
    expect(parseDeviceFix('{"lat":41.5,"lon":-93.6}')).toEqual({ lat: 41.5, lon: -93.6, speedKmh: null, heading: null, sats: null, accuracyM: null, utc: null, ageS: 0 });
    expect(parseDeviceFix('{"lat":141.5,"lon":-93.6}')).toBeNull();
    expect(parseDeviceFix('{"lon":-93.6}')).toBeNull();
    expect(parseDeviceFix('not json')).toBeNull();
  });

  it('is there only in an app whose bridge has gpsStart; fixes and states reach the callbacks', () => {
    expect(getDeviceGps({})).toBeNull();
    expect(getDeviceGps({ HondalogAndroid: {} })).toBeNull();                  // the 0.2.1 app
    const calls: string[] = [];
    const win: Parameters<typeof getDeviceGps>[0] = { HondalogAndroid: { gpsStart: () => { calls.push('start'); }, gpsStop: () => { calls.push('stop'); } } };
    const fixes: DeviceFix[] = [];
    const states: DeviceGpsState[] = [];
    const stop = getDeviceGps(win)!.start((f) => fixes.push(f), (s) => states.push(s));
    win!.__hondalogGps!('state', '{"state":"asking"}');
    win!.__hondalogGps!('state', '{"state":"bogus"}');
    win!.__hondalogGps!('fix', '{"lat":1,"lon":2,"speed":5}');
    win!.__hondalogGps!('fix', '{}');
    expect(states).toEqual(['asking']);
    expect(fixes.map((f) => f.speedKmh)).toEqual([18]);
    stop();
    expect(calls).toEqual(['start', 'stop']);
    expect(win!.__hondalogGps).toBeUndefined();
  });
});

describe('AppController with a device GPS', () => {
  it('shows the fix, records it in the drive, and goes stale when fixes stop', async () => {
    let send: ((fix: DeviceFix) => void) | null = null;
    let state: ((s: DeviceGpsState) => void) | null = null;
    let stopped = false;
    const deviceGps: DeviceGps = { start: (onFix, onState) => { send = onFix; state = onState; return () => { stopped = true; }; } };
    app = new AppController({ files: new MemoryFileStore(), picker: null, companion: false, deviceGps, storeOptions: { flushIntervalS: 0.2, checkpointS: 0 } });
    await app.init();
    expect(send).not.toBeNull();
    state!('ok');
    expect(useSession.getState().gps).toEqual({ source: '', sats: null, device: 'ok' });

    const fix = (i: number): DeviceFix => ({ lat: 41.5 + i * 1e-4, lon: -93.6, speedKmh: 40 + i, heading: 90, sats: 8, accuracyM: 5, utc: 1796000000 + i, ageS: 0.1 });
    // no ECU source yet: shown, nothing to record into
    send!(fix(0));
    expect(useSession.getState().gps).toEqual({ source: 'device', sats: 8, device: 'ok' });
    expect(useSession.getState().channels.gps_speed!.value).toBe(40);

    await app.connect({ kind: 'sim' });
    await until(() => useSession.getState().ecu.state === 'ok' && useSession.getState().recording.active);
    await until(() => (useSession.getState().recording.drive?.name ?? '') !== '', 15000);
    for (let i = 1; i <= 5; i++) {
      send!(fix(i));
      await new Promise((r) => setTimeout(r, 120));
    }
    expect(useSession.getState().channels.gps_speed!.fresh).toBe(true);
    expect(useSession.getState().channels.gps_speed!.value).toBe(45);
    const name = useSession.getState().recording.drive!.name;
    useSession.getState().stopRecording();
    await until(() => !app!.live!.recording);
    const d = await app.store!.loadDrive(name);
    expect(d.gps!.t.length).toBe(5);
    expect(d.gps!.lat[4]).toBeCloseTo(41.5005, 6);
    expect(Array.from(d.gps!.speedKmh)).toEqual([41, 42, 43, 44, 45]);
    expect(d.gps!.t[0]!).toBeGreaterThan(0);

    // no fix for a while: no source named, the tile stale
    await until(() => useSession.getState().gps.source === '', 9000);
    expect(useSession.getState().channels.gps_speed!.fresh).toBe(false);
    await app.close();
    app = null;
    expect(stopped).toBe(true);
  }, 40000);
});
