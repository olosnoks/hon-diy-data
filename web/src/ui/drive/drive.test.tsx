import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetSession, useSession } from '../../core/session';
import type { ChannelState } from '../../core/types';
import { DEMO_SPECS, demoFrame } from '../shell/demo';
import { resetLaunch } from './Bars';
import { bigValuePx } from './BigTile';
import DriveScreen, { DRIVE_SLOTS } from './index';
import { LAUNCH0, stepLaunch, type LaunchState } from './launch';
import { markLine } from './MarkPad';
import { stallSentence, STATE_WORD } from './StallCard';

function feed(t: number) {
  const f = demoFrame(t);
  const states: ChannelState[] = DEMO_SPECS.map((spec) => ({
    spec, value: f[spec.name]!, t, min: 440, max: 5411, fresh: true, alarm: 0,
  }));
  useSession.getState().updateChannels(states);
}

beforeEach(() => {
  localStorage.clear();
  resetSession();
  resetLaunch();
});
afterEach(cleanup);

describe('launch tracker', () => {
  const run = (rows: [number, number, number][], target = 824): LaunchState =>
    rows.reduce((s, [t, rpm, vss]) => stepLaunch(s, { t, rpm, vss, target }), LAUNCH0);

  it('records the low of a launch where the clutch bites at a standstill', () => {
    const s = run([[0, 812, 0], [1, 810, 0], [1.2, 700, 0], [1.5, 546, 0], [1.8, 590, 2], [2.5, 900, 8], [3, 1500, 16]]);
    expect(s.active).toBe(false);
    expect(s.last).toBe(546);
    expect(s.count).toBe(1);
  });

  it('a stall during the launch is 0', () => {
    const s = run([[0, 812, 0], [1, 600, 1], [1.4, 0, 0]]);
    expect(s.last).toBe(0);
  });

  it('a dip that recovers at a standstill closes after 2 s', () => {
    const s = run([[0, 812, 0], [1, 700, 0], [2, 650, 0], [3.5, 820, 0]]);
    expect(s.last).toBe(650);
  });

  it('ignores rolling starts that never stopped', () => {
    const s = run([[0, 2000, 30], [1, 1500, 20], [2, 1200, 10]]);
    expect(s.last).toBeNull();
  });

  it('times out after 6 s', () => {
    const s = run([[0, 812, 0], [1, 700, 1], [8, 900, 5]]);
    expect(s.active).toBe(false);
    expect(s.last).toBe(700);
  });
});

describe('drive helpers', () => {
  it('big value font shrinks with length (tiles.py steps)', () => {
    expect(bigValuePx('812')).toBe(104);
    expect(bigValuePx('5,411')).toBe(88);
    expect(bigValuePx('−123.5')).toBe(75);
    expect(bigValuePx('1234567')).toBe(62);
  });

  it('mark line (MarkPad.sync)', () => {
    expect(markLine(false, 3, 0, 0)).toBe('not recording · Ctrl+R');
    expect(markLine(true, 0, null, 0)).toBe('0 marks');
    expect(markLine(true, 1, 0, 12_500)).toBe('1 mark · last 12 s ago');
    expect(markLine(true, 4, 0, 125_000)).toBe('4 marks · last 2 min ago');
  });

  it('stall card sentences (StallCard.paint_body)', () => {
    const base = useSession.getState().stall;
    expect(STATE_WORD.armed).toBe('ARMED');
    expect(stallSentence({ ...base, state: 'armed' })).toBe('Fires on RPM = 0 after running, or ECU silent 1 s. Saves 20 s before and 5 s after.');
    expect(stallSentence({ ...base, state: 'off' })).toBe('Off: the catcher runs while recording. Ctrl+R starts a recording.');
    expect(stallSentence({ ...base, state: 'triggered', lastFile: 'stall_2026_11_27_1402' }))
      .toBe('Saved stall_2026_11_27_1402. Enter opens it in Replay, Esc dismisses.');
  });
});

describe('DriveScreen', () => {
  it('shows six big readouts, both bars, the trouble codes card and MARK', () => {
    useSession.getState().startRecording();
    useSession.getState().setStall({ state: 'armed', bufferS: 12.5, count: 1 });
    feed(5);
    render(<DriveScreen />);
    for (const n of DRIVE_SLOTS) expect(screen.getByTestId(`big-${n}`)).toBeTruthy();
    expect(screen.getByTestId('bigvalue-vss').textContent).toBe('0');
    expect(screen.getByTestId('bigvalue-batt').textContent).toMatch(/^1[34]\.\d$/);
    expect(screen.getByText('RPM vs idle target')).toBeTruthy();
    expect(screen.getByText('Launch margin')).toBeTruthy();
    // rpm − idle target, signed
    expect(screen.getByTestId('launch-margin-readout').textContent).toMatch(/^[+−±]\d+ rpm$/);
    expect(screen.getByTestId('launch-low').textContent).toBe('no launch yet');
    expect(screen.queryByText('ARMED')).toBeNull();
    expect(screen.getByTestId('mil-word').textContent).toBe('MIL ?');
    expect(screen.getByTestId('stall-count').textContent).toBe('1');
    expect(screen.getByTestId('mark-line').textContent).toBe('0 marks');
    fireEvent.click(screen.getByTestId('mark-pad'));
    expect(useSession.getState().marks.length).toBe(1);
    expect(screen.getByTestId('mark-line').textContent).toBe('1 mark · last 0 s ago');
  });

  it('follows a launch and shows its low', () => {
    render(<DriveScreen />);
    act(() => { for (let t = 15; t <= 24; t += 0.1) feed(t); });
    expect(screen.getByTestId('launch-low').textContent).toMatch(/^last launch low 5\d\d rpm$/);
  });

  it('keeps tracking while F2 is not shown', () => {
    const { unmount } = render(<DriveScreen />);
    unmount();
    act(() => { for (let t = 15; t <= 24; t += 0.1) feed(t); });
    render(<DriveScreen />);
    expect(screen.getByTestId('launch-low').textContent).toMatch(/^last launch low 5/);
  });

  it('trouble codes: MIL since when, each code with its first sighting, READ, CLEAR on the second tap', () => {
    const since = new Date(2026, 11, 5, 14, 58, 44).getTime();
    const calls: string[] = [];
    useSession.getState().setCodeActions({ read: () => calls.push('read'), clear: () => calls.push('clear') });
    useSession.getState().setCodes({
      mil: true, milSinceUnixMs: since, milDrive: 'drive_2026_12_05_1447', milDriveT: 691.4, busy: '', lastReadUnixMs: since, error: '', clearedUnixMs: null,
      codes: [
        { code: 'P0420', description: 'Catalyst efficiency below threshold', status: 'stored', stallRelated: false, firstSeenUnixMs: since, drive: 'drive_2026_12_05_1447', driveT: 691.4, lastSeenUnixMs: since },
        { code: 'P0171', description: 'System too lean (bank 1)', status: 'pending', stallRelated: true, firstSeenUnixMs: since + 3600e3, drive: null, driveT: null, lastSeenUnixMs: since },
      ],
    });
    render(<DriveScreen />);
    expect(screen.getByTestId('mil-word').textContent).toBe('MIL ON');
    expect(screen.getByTestId('mil-line').textContent).toBe('on since 12-05 14:58:44 · drive_2026_12_05_1447 +691 s');
    const rows = screen.getAllByTestId('code-row');
    expect(rows.length).toBe(2);
    expect(rows[0]!.textContent).toContain('P0420');
    expect(rows[0]!.textContent).toContain('first seen 12-05 14:58:44 · drive_2026_12_05_1447 +691 s');
    expect(rows[1]!.textContent).toContain('PENDING · stall-related');
    expect(screen.getByTestId('codes-card').style.border).toContain('rgb(255, 85, 85)');
    fireEvent.click(screen.getByTestId('codes-read'));
    expect(calls).toEqual(['read']);
    fireEvent.click(screen.getByTestId('codes-clear'));
    expect(screen.getByTestId('codes-clear').textContent).toBe('TAP AGAIN');
    expect(calls).toEqual(['read']);
    fireEvent.click(screen.getByTestId('codes-clear'));
    expect(calls).toEqual(['read', 'clear']);
    expect(screen.getByTestId('codes-clear').textContent).toBe('CLEAR');
  });

  it('trouble codes: buttons off without an ECU link, reading shown while busy', () => {
    useSession.getState().setCodeActions(null);
    render(<DriveScreen />);
    expect((screen.getByTestId('codes-read') as HTMLButtonElement).disabled).toBe(true);
    act(() => {
      useSession.getState().setCodeActions({ read: () => undefined, clear: () => undefined });
      useSession.getState().setCodes({ ...useSession.getState().codes, busy: 'reading' });
    });
    expect(screen.getByTestId('codes-status').textContent).toBe('Reading codes… live data pauses a few seconds');
    expect(screen.getByTestId('codes-read').textContent).toBe('READING…');
  });
});
