/** F5 Power / F6 GPS follow the drive being recorded until the owner picks one. */
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetSession, useSession } from '../../core/session';
import type { DriveInfo, LoadedDrive } from '../../core/types';
import { setDriveSource } from '../replay/source';
import { useDrive } from './useDrive';

const info = (name: string, startedUnix: number, status: DriveInfo['status'] = 'ok'): DriveInfo =>
  ({ id: startedUnix, name, kind: 'drive', startedUnix, durationS: 10, rows: 1, status, mapVersion: '', ecuId: '' });

function fakeSource(list: DriveInfo[]) {
  const loads: string[] = [];
  const empty = () => new Float64Array(0);
  return {
    loads,
    source: {
      listDrives: async () => list,
      loadDrive: async (name: string): Promise<LoadedDrive> => {
        loads.push(name);
        return { info: { ...list.find((d) => d.name === name)!, rows: loads.length }, map: null, series: {}, reads: [], events: [],
          gps: { t: empty(), lat: empty(), lon: empty(), speedKmh: empty(), heading: empty() } };
      },
    },
  };
}

beforeEach(() => { resetSession(); });
afterEach(cleanup);

describe('useDrive', () => {
  it('with nothing recording, opens the newest drive once', async () => {
    const f = fakeSource([info('old', 100), info('new', 200)]);
    setDriveSource(f.source);
    const { result } = renderHook(() => useDrive(null, 0.05));
    await waitFor(() => expect(result.current.drive?.info.name).toBe('new'));
    expect(result.current.live).toBe(false);
    await new Promise((r) => setTimeout(r, 200));
    expect(f.loads).toEqual(['new']);                       // no refresh
  });

  it('follows the drive being recorded, reading it again; a pick stops that; Live starts it again', async () => {
    const f = fakeSource([info('old', 100), info('rec', 300, 'recording')]);
    setDriveSource(f.source);
    useSession.getState().startRecording(info('rec', 300, 'recording'));
    const { result } = renderHook(() => useDrive(null, 0.05));
    await waitFor(() => expect(result.current.drive?.info.name).toBe('rec'));
    expect(result.current.live).toBe(true);
    expect(result.current.recording).toBe('rec');
    await waitFor(() => expect(f.loads.filter((n) => n === 'rec').length).toBeGreaterThanOrEqual(3));
    expect(result.current.loading).toBe(false);             // a refresh does not blank the screen

    act(() => { result.current.open('old'); });
    await waitFor(() => expect(result.current.drive?.info.name).toBe('old'));
    expect(result.current.live).toBe(false);
    const n = f.loads.length;
    await new Promise((r) => setTimeout(r, 200));
    expect(f.loads.length).toBe(n);                         // the picked drive is not read again

    act(() => { result.current.follow(); });
    await waitFor(() => expect(result.current.drive?.info.name).toBe('rec'));
    expect(result.current.live).toBe(true);
  });

  it('a drive another screen asks for is a pick', async () => {
    const f = fakeSource([info('old', 100), info('rec', 300, 'recording')]);
    setDriveSource(f.source);
    useSession.getState().startRecording(info('rec', 300, 'recording'));
    const { result } = renderHook(() => useDrive('old', 0.05));
    await waitFor(() => expect(result.current.drive?.info.name).toBe('old'));
    expect(result.current.live).toBe(false);
  });
});
