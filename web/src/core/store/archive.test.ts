import { describe, expect, it } from 'vitest';
import { DAY_INDEX, DayArchive, dayKey, startOfDay } from './archive';
import { HondalogDb } from './db';
import { SqliteDriveStore } from './drivestore';
import { MemoryFileStore } from './filestore';
import { column } from './model';
import { newDrive } from './writer';

/** local noon on 2026-12-08, 09, 10 and 11 */
const NOON = [8, 9, 10, 11].map((d) => new Date(2026, 11, d, 12, 0, 0).getTime() / 1000);
const TODAY = NOON[3]!;

function drive(hdb: HondalogDb, started: number, rows = 300, extra: Record<string, unknown> = {}): string {
  return newDrive(hdb, { ecu: 'P2P', started_unix: started, epoch_unix: started, ...extra }, (d) => {
    d.addStream('ecu/00+2', [column('rpm', { units: 'rpm', decimals: 0 })], { source: 'ecu' });
    for (let i = 0; i < rows; i++) d.append('ecu/00+2', i * 0.05, [800 + i]);
    d.event(2.5, 'trigger', 'STALL (rpm 0)', { rule: 'stall' });
  }).drive;
}

async function seeded(files = new MemoryFileStore()) {
  const hdb = await HondalogDb.openFile(files);
  const names = [drive(hdb, NOON[0]!), drive(hdb, NOON[1]!), drive(hdb, NOON[1]! + 3600), drive(hdb, NOON[2]!), drive(hdb, TODAY)];
  await hdb.persist();
  hdb.close();
  const store = await SqliteDriveStore.open(files, { archiveDays: true });
  return { files, store, names };
}

describe('day keys', () => {
  it('uses the local calendar day', () => {
    expect(dayKey(TODAY)).toBe('2026-12-11');
    expect(dayKey(startOfDay(TODAY))).toBe('2026-12-11');
    expect(dayKey(startOfDay(TODAY) - 1)).toBe('2026-12-10');
  });
});

describe('day files', () => {
  it('moves earlier days out of hondalog.db and keeps listing and loading them', async () => {
    const { files, store, names } = await seeded();
    const before = await store.listDrives();
    const loadedBefore = await store.loadDrive(names[1]!);

    const moved = await store.archiveOldDrives(TODAY);
    expect(moved.sort()).toEqual(names.slice(0, 4).sort());
    expect(store.entries().filter((e) => e.kind === 'drive').map((e) => e.name)).toEqual([names[4]]);
    expect((await files.list()).filter((n) => n.startsWith('days/'))).toEqual([
      'days/2026-12-08.db', 'days/2026-12-09.db', 'days/2026-12-10.db', DAY_INDEX,
    ]);

    const after = await store.listDrives();
    expect(after.map((d) => d.name)).toEqual(before.map((d) => d.name));
    const loaded = await store.loadDrive(names[1]!);
    expect(loaded.series.rpm!.v).toEqual(loadedBefore.series.rpm!.v);
    expect(loaded.info.startedUnix).toBe(NOON[1]);

    // hondalog.db on disk is now small: only today
    const today = await HondalogDb.open(await files.read('hondalog.db'));
    expect(Number(today.conn.get('SELECT count(*) FROM drives')![0])).toBe(1);
    today.close();
    await store.close();
  });

  it('is a no-op the second time, and a reopen finds the day files from the index', async () => {
    const { files, store, names } = await seeded();
    await store.archiveOldDrives(TODAY);
    expect(await store.archiveOldDrives(TODAY)).toEqual([]);
    await store.close();
    const again = await SqliteDriveStore.open(files, { archiveDays: true });
    expect((await again.listDrives()).filter((d) => d.kind === 'drive').map((d) => d.name).sort()).toEqual([...names].sort());
    await again.close();
  });

  it('rebuilds a missing index from the day files', async () => {
    const { files, store, names } = await seeded();
    await store.archiveOldDrives(TODAY);
    await store.close();
    await files.remove(DAY_INDEX);
    const archive = await DayArchive.open(files);
    expect(archive.dayList()).toEqual(['2026-12-10', '2026-12-09', '2026-12-08']);
    expect(archive.dayOf(names[2]!)).toBe('2026-12-09');
    expect(await files.read(DAY_INDEX)).not.toBeNull();
  });

  it('a crash between the day file and hondalog.db leaves no duplicates', async () => {
    const { files, store, names } = await seeded();
    await store.archiveOldDrives(TODAY);
    await store.close();
    // put the moved drives back into hondalog.db, as if it was never saved after the move
    const bytes = await files.read('days/2026-12-09.db');
    const hdb = await HondalogDb.openFile(files);
    const { importDatabase } = await import('./transfer');
    await importDatabase(hdb, bytes!);
    await hdb.persist();
    hdb.close();
    const again = await SqliteDriveStore.open(files, { archiveDays: true });
    expect((await again.archiveOldDrives(TODAY)).sort()).toEqual([names[1], names[2]].sort());
    const drives = (await again.listDrives()).filter((d) => d.kind === 'drive');
    expect(drives.length).toBe(5);
    await again.close();
  });

  it('exports everything as one hondalog.db', async () => {
    const { store, names } = await seeded();
    await store.archiveOldDrives(TODAY);
    const out = await HondalogDb.open(await store.exportDb());
    const got = out.conn.all('SELECT name FROM drives ORDER BY started_at').map((r) => String(r[0]));
    expect(got).toEqual(names);
    out.close();
    await store.close();
  });

  it('deletes, marks keep and notes drives in day files', async () => {
    const { files, store, names } = await seeded();
    await store.archiveOldDrives(TODAY);
    await store.setKeep(names[2]!, true);
    expect((await store.listDrives()).find((d) => d.name === names[2])!.keep).toBe(true);
    await store.saveEventNote(names[2]!, 'stall@2.5', { note: 'after the distributor' });
    expect((await store.loadEventNotes(names[2]!))['stall@2.5']?.note).toBe('after the distributor');
    await store.deleteDrive(names[0]!);
    expect((await store.listDrives()).some((d) => d.name === names[0])).toBe(false);
    expect(await files.read('days/2026-12-08.db')).toBeNull();     // its only drive: the file goes
    await store.close();
    const again = await SqliteDriveStore.open(files, { archiveDays: true });
    expect((await again.listDrives()).find((d) => d.name === names[2])!.keep).toBe(true);
    await again.close();
  });

  it('storage limits reach the day files', async () => {
    const { store, names } = await seeded();
    await store.archiveOldDrives(TODAY);
    const policy = { maxAgeDays: 2, keepCaptures: false };
    expect(store.retentionPlan(policy, TODAY).map((e) => e.name)).toEqual([names[0]]);
    expect(await store.applyRetention(policy, TODAY)).toEqual([names[0]]);
    expect((await store.listDrives()).some((d) => d.name === names[0])).toBe(false);
    await store.close();
  });

  it('without archiveDays nothing moves', async () => {
    const files = new MemoryFileStore();
    const hdb = await HondalogDb.openFile(files);
    drive(hdb, NOON[0]!);
    await hdb.persist();
    hdb.close();
    const store = await SqliteDriveStore.open(files);
    expect(await store.archiveOldDrives(TODAY)).toEqual([]);
    expect((await files.list()).some((n) => n.startsWith('days/'))).toBe(false);
    await store.close();
  });
});
