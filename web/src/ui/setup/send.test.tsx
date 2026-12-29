import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSession, type DriveSendView } from '../../core/session';
import { TopBar } from '../shell/TopBar';
import SetupScreen from './index';

afterEach(() => { cleanup(); useSession.setState({ driveSend: null, setupTab: null }); });

const view = (o: Partial<DriveSendView> = {}): DriveSendView => ({ unsent: 6, total: 65, busy: false, progress: null, pending: null, last: null, error: '', ...o });
const control = () => ({ send: vi.fn(async () => undefined), confirm: vi.fn(async () => undefined), undo: vi.fn(async () => undefined), markAll: vi.fn(async () => undefined) });

describe('Send to Google Drive', () => {
  it('the top bar says how many wait and opens the Files tab', () => {
    const c = control();
    useSession.setState({ driveSend: view() });
    render(<><TopBar /><SetupScreen deps={{ driveSend: c }} /></>);
    expect(screen.queryByTestId('send-new')).toBeNull();
    fireEvent.click(screen.getByTestId('status-unsent'));
    expect(screen.getByTestId('send-status').textContent).toBe('6 drives not sent yet (65 on the radio)');
    fireEvent.click(screen.getByTestId('send-new'));
    fireEvent.click(screen.getByTestId('send-all'));
    expect(c.send.mock.calls).toEqual([['new'], ['all']]);
    act(() => useSession.getState().setDriveSend(view({ unsent: 0, last: { drives: 6, atMs: 0 } })));
    expect(screen.queryByTestId('status-unsent')).toBeNull();
    expect((screen.getByTestId('send-new') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByTestId('send-undo'));
    expect(c.undo).toHaveBeenCalled();
  });

  it('shows progress while the file is made, for a send and for an export', async () => {
    useSession.setState({ driveSend: view({ busy: true, progress: { done: 13, total: 65 } }) });
    const asked: string[] = [];
    let finish!: (r: { where: string; bytes: number }) => void;
    const store = { exportToDownloads: (range: string, on: (p: { done: number; total: number }) => void) => { asked.push(range); on({ done: 1, total: 4 }); return new Promise((r) => { finish = r; }); } } as never;
    render(<SetupScreen initialTab="files" deps={{ driveSend: control(), store }} />);
    expect(screen.getByText('13 of 65 drives')).toBeTruthy();
    act(() => useSession.getState().setDriveSend(view({ busy: true, progress: { done: 5e6, total: 2e7, stage: 'zip' } })));
    expect(screen.getByText('Compressing')).toBeTruthy();
    expect(screen.getByText('25%')).toBeTruthy();
    fireEvent.click(screen.getByText('Export last 7 days'));
    expect(asked).toEqual(['week']);
    expect(await screen.findByText('1 of 4 drives')).toBeTruthy();
    await act(async () => finish({ where: 'Download/hondalog/hondalog.db', bytes: 2 * 1048576 }));
    expect(screen.getByText('Saved to Download/hondalog/hondalog.db (2.0 MB)')).toBeTruthy();
    expect(screen.queryByText('1 of 4 drives')).toBeNull();
  });

  it('marks all as sent only after asking, and is absent outside the app', () => {
    const c = control();
    useSession.setState({ driveSend: view() });
    const { rerender } = render(<SetupScreen initialTab="files" deps={{ driveSend: c, confirm: () => false }} />);
    fireEvent.click(screen.getByTestId('send-mark'));
    expect(c.markAll).not.toHaveBeenCalled();
    rerender(<SetupScreen initialTab="files" deps={{ driveSend: null }} />);
    expect(screen.queryByTestId('send-new')).toBeNull();
  });
});
