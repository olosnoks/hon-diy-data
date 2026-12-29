import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { RetentionPolicy } from '../../core/store/library';
import type { StorageControl } from './deps';
import { tabsFor } from './index';
import { retentionOf, useStorageLimits } from './settings';
import { planText, sizeText, StorageCard } from './StorageCard';

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  useStorageLimits.getState().set({ maxTotalMb: 0, maxAgeDays: 0, maxDrives: 0 });
});

function fakeStorage(over: (p: RetentionPolicy) => string[]) {
  const purged: RetentionPolicy[] = [];
  const storage: StorageControl = {
    usage: () => ({ dbBytes: 123_400_000, drives: 12, captures: 3, oldestUnix: 1790000000, kept: 2, freeBytes: 5_000_000_000 }),
    plan: (p) => { const names = over(p); return { names, bytes: names.length * 10_000_000 }; },
    purge: async (p) => { purged.push(p); const names = over(p); return { names, bytes: names.length * 10_000_000 }; },
  };
  return { storage, purged };
}

describe('storage limits', () => {
  it('turns the limits into a retention policy, none when all are off', () => {
    expect(retentionOf({ maxTotalMb: 0, maxAgeDays: 0, maxDrives: 0 })).toBeNull();
    expect(retentionOf({ maxTotalMb: 500, maxAgeDays: 0, maxDrives: 25 })).toEqual({ maxTotalMb: 500, maxDrives: 25 });
    expect(sizeText(1_234_000_000)).toBe('1.23 GB');
    expect(sizeText(12_400_000)).toBe('12.4 MB');
    expect(planText({ names: ['a'], bytes: 2_000_000 })).toBe('1 drive, about 2.0 MB');
  });

  it('shows the usage, keeps a chosen limit, and says what is over it', () => {
    const { storage } = fakeStorage((p) => (p.maxDrives === 10 ? ['drive_a', 'drive_b'] : []));
    render(<StorageCard storage={storage} confirm={() => true} />);
    expect(screen.getByTestId('storage-usage').textContent).toBe('123.4 MB in 12 drives · oldest 2026-09-21 · 2 kept (Keep, notes or a stall) · 5.00 GB free on this device');
    expect(screen.getByTestId('storage-pending').textContent).toMatch(/No limit set/);
    fireEvent.change(screen.getByLabelText('most drives kept'), { target: { value: '10' } });
    expect(useStorageLimits.getState().maxDrives).toBe(10);
    expect(JSON.parse(localStorage.getItem('hondalog.storage')!).maxDrives).toBe(10);
    expect(screen.getByTestId('storage-pending').textContent).toMatch(/Over the limits by 2 drives, about 20.0 MB/);
  });

  it('purges only after asking, with the stall box widening the policy', async () => {
    const { storage, purged } = fakeStorage(() => ['drive_old']);
    const asked: string[] = [];
    let answer = false;
    render(<StorageCard storage={storage} confirm={(text) => { asked.push(text); return answer; }} />);
    fireEvent.click(screen.getByTestId('storage-purge-age'));
    expect(asked[0]).toMatch(/^Delete 1 drive, about 10.0 MB\?/);
    expect(purged).toEqual([]);                                         // answered no
    answer = true;
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByTestId('storage-purge-all'));
    await waitFor(() => expect(purged).toEqual([{ maxDrives: 0, keepCaptures: false }]));
    await waitFor(() => expect(screen.getByText(/OK deleted 1 drive, about 10.0 MB\./)).toBeTruthy());
  });

  it('says so when nothing may go', () => {
    const { storage, purged } = fakeStorage(() => []);
    render(<StorageCard storage={storage} confirm={() => true} />);
    fireEvent.click(screen.getByTestId('storage-purge-all'));
    expect(screen.getByText(/Nothing to delete/)).toBeTruthy();
    expect(purged).toEqual([]);
  });
});

describe('Setup tabs in the Android app', () => {
  it('leave the CYD tab out unless a CYD is connected', () => {
    expect(tabsFor(false, false).map(([k]) => k)).toContain('cyd');
    expect(tabsFor(true, false).map(([k]) => k)).not.toContain('cyd');
    expect(tabsFor(true, true).map(([k]) => k)).toContain('cyd');
    expect(tabsFor(true, false).map(([k]) => k)).toEqual(['alarms', 'units', 'cable', 'files', 'map', 'theme', 'downloads', 'about']);
  });
});
