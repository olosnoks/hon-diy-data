import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSession, type DriveSendView } from '../../core/session';
import { TopBar } from '../shell/TopBar';
import SetupScreen from './index';

afterEach(() => { cleanup(); useSession.setState({ driveSend: null, setupTab: null }); });

const view = (o: Partial<DriveSendView> = {}): DriveSendView => ({ unsent: 6, total: 65, busy: false, pending: null, last: null, error: '', ...o });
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
