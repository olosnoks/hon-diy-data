import { describe, expect, it } from 'vitest';
import type { DriveSendView } from '../core/session';
import { HondalogDb } from '../core/store/db';
import { SqliteDriveStore } from '../core/store/drivestore';
import { MemoryFileStore } from '../core/store/filestore';
import type { DriveEntry } from '../core/store/library';
import { column } from '../core/store/model';
import { newDrive } from '../core/store/writer';
import { copyDrives } from '../core/store/transfer';
import { getPacker, type PackSpec } from '../platform/nativepack';
import { getFileSharer } from '../platform/nativeshare';
import { DriveSender, SENT_FILE, namesSince, sendName } from './sent';

const NOON = [9, 10, 11].map((d) => new Date(2026, 11, d, 12).getTime() / 1000);

function add(hdb: HondalogDb, started: number): string {
  return newDrive(hdb, { started_unix: started, epoch_unix: started }, (d) => {
    d.addStream('ecu/00+2', [column('rpm', { units: 'rpm', decimals: 0 })], { source: 'ecu' });
    for (let i = 0; i < 200; i++) d.append('ecu/00+2', i * 0.05, [800 + i]);
  }).drive;
}

/** The Java side: a pack of the named drives by token (copied with the page's own code), Drive's reading faked by its event. */
function fakeRadio(files: MemoryFileStore) {
  const made: Record<string, { name: string; db: Uint8Array }> = {};
  const w = {
    opened: [] as string[], fail: '', progress: [] as string[],
    __hondalogShare: undefined as undefined | ((k: string, t: string, m: string) => void),
    __hondalogPack: undefined as undefined | ((job: string, kind: string, json: string) => void),
    readTokens: new Set<string>(),
    HondalogAndroid: {
      packStart(job: string, json: string) {
        const spec = JSON.parse(json) as PackSpec;
        const token = `t${Object.keys(made).length}`;
        void (async () => {
          if (w.fail) { w.__hondalogPack!(job, 'error', JSON.stringify({ message: w.fail })); return; }
          expect(spec.files[0]).toBe('hondalog.db');
          const out = await HondalogDb.open(null);
          for (const f of [...spec.files.slice(1), spec.files[0]!]) {
            const src = await HondalogDb.open(await files.read(f));
            const ids = src.conn.all("SELECT id, name FROM drives WHERE status != 'recording'").filter((r) => spec.names!.includes(String(r[1]))).map((r) => Number(r[0]));
            copyDrives(src, out, ids);
            src.close();
            w.__hondalogPack!(job, 'progress', JSON.stringify({ done: 1, total: 3 }));
          }
          made[token] = { name: spec.name, db: out.export() };
          out.close();
          w.__hondalogPack!(job, 'done', JSON.stringify({ result: token, bytes: 1, drives: 1 }));
        })();
        return '';
      },
      shareOpen(t: string) { w.opened.push(t); return ''; },
      shareState(t: string) { return w.readTokens.has(t) ? 'taken' : ''; },
    },
  };
  return { w, made, sharer: getFileSharer(w)!, packer: getPacker(w)! };
}

async function setup() {
  const files = new MemoryFileStore();
  const hdb = await HondalogDb.openFile(files);
  const names = NOON.map((t) => add(hdb, t));
  await hdb.persist();
  hdb.close();
  const store = await SqliteDriveStore.open(files, { archiveDays: true });
  await store.archiveOldDrives(NOON[2]!);
  const radio = fakeRadio(files);
  let view!: DriveSendView;
  const make = async () => {
    const s = new DriveSender({ files, store, sharer: radio.sharer, packer: radio.packer, publish: (v) => { view = v; }, now: () => NOON[2]! * 1000 });
    await s.start();
    return s;
  };
  return { files, store, names, radio, make, view: () => view };
}

const settled = () => new Promise((r) => setTimeout(r, 10));

async function namesIn(bytes: Uint8Array): Promise<string[]> {
  const db = await HondalogDb.open(bytes);
  const out = db.conn.all('SELECT name FROM drives ORDER BY started_at').map((r) => String(r[0]));
  expect(db.conn.get('SELECT count(*) FROM samples')![0]).not.toBe(0);
  db.close();
  return out;
}

describe('send to Drive', () => {
  it('is only there in an app that can', () => {
    expect(getFileSharer({})).toBeNull();
    expect(getPacker({})).toBeNull();
    expect(sendName('new', new Date(2026, 11, 22, 2, 3).getTime())).toBe('skondata-new-2026-12-22-0203.zip');
    const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime() / 1000;
    const list = [at(16, 23), at(17, 1), at(22, 23), at(23, 0)].map((startedUnix, i) => ({ name: `d${i}`, startedUnix })) as DriveEntry[];
    expect(namesSince(list, 'today', at(23, 12))).toEqual(['d3']);
    expect(namesSince(list, 'week', at(23, 12))).toEqual(['d1', 'd2', 'd3']);
  });

  it('sends day files and today, then only what is new', async () => {
    const { store, names, radio, make, view } = await setup();
    const s = await make();
    expect(view()).toMatchObject({ unsent: 3, total: 3 });
    await s.send('new');
    expect(await namesIn(radio.made.t0!.db)).toEqual(names);
    expect(view()).toMatchObject({ unsent: 3, busy: false, pending: { drives: 3 } });   // offered is not sent
    radio.w.__hondalogShare!('taken', 't0', '');
    await settled();
    expect(view()).toMatchObject({ unsent: 0, pending: null, last: { drives: 3 } });

    const later = add(store.hdb, NOON[2]! + 3600);
    s.refresh();
    expect(view().unsent).toBe(1);
    await s.send('new');
    expect(await namesIn(radio.made.t1!.db)).toEqual([later]);
    await store.close();
  });

  it('a cancelled send leaves the drives unsent, and an old event does not settle a newer one', async () => {
    const { store, radio, make, view } = await setup();
    const s = await make();
    await s.send('new');
    await s.send('all');
    radio.w.__hondalogShare!('taken', 't0', '');
    await settled();
    expect(view().unsent).toBe(3);
    await s.confirm();
    expect(view().unsent).toBe(0);
    await store.close();
  });

  it('finds out at the next start that Drive read the file', async () => {
    const { store, radio, make, view } = await setup();
    await (await make()).send('new');
    await make();
    expect(view().unsent).toBe(3);
    radio.w.readTokens.add('t0');
    await make();
    expect(view()).toMatchObject({ unsent: 0, last: { drives: 3 } });
    await store.close();
  });

  it('undo takes back only what the last send added', async () => {
    const { store, make, view } = await setup();
    const s = await make();
    await s.markAll();
    add(store.hdb, NOON[2]! + 3600);
    await s.send('all');
    await s.confirm();
    expect(view()).toMatchObject({ unsent: 0, total: 4, last: { drives: 1 } });
    await s.undo();
    expect(view().unsent).toBe(1);
    await store.close();
  });

  it('says why when it fails, forgets deleted drives, survives a damaged sent.json', async () => {
    const { files, store, names, radio, make, view } = await setup();
    const s = await make();
    radio.w.fail = 'no room';
    await s.send('new');
    expect(view()).toMatchObject({ error: 'Not sent: no room', busy: false, unsent: 3, pending: null });
    expect(radio.w.opened).toEqual([]);
    await s.markAll();
    await store.deleteDrive(names[0]!, { allowKeep: true });
    await s.markAll();
    expect(JSON.parse(new TextDecoder().decode((await files.read(SENT_FILE))!)).sent).toHaveLength(2);
    await files.write(SENT_FILE, new TextEncoder().encode('{oops'));
    await make();
    expect(view().unsent).toBe(2);
    await store.close();
  });

  it('asks only for the files that hold the drives, and shows how far it is', async () => {
    const { store, names, radio } = await setup();
    expect(await store.withFiles([names[1]!], async (f) => f)).toEqual(['hondalog.db', 'days/2026-12-10.db']);
    expect(await store.withFiles(null, async (f) => f)).toEqual(['hondalog.db', 'days/2026-12-09.db', 'days/2026-12-10.db']);
    const seen: number[] = [];
    await store.withFiles([names[1]!], (files) => radio.packer({ files, names: [names[1]!], to: 'share', name: 'x.db' }, (p) => seen.push(p.done)));
    expect(seen).toEqual([1, 1]);
    // a drive opened meanwhile waits for the pack, and a failed pack does not block the day files
    await expect(store.withFiles(null, () => Promise.reject(new Error('x')))).rejects.toThrow('x');
    expect((await store.loadDrive(names[0]!)).info.name).toBe(names[0]);
    await store.close();
  });

  it('never sends the drive being recorded', async () => {
    const { store, names, radio, make, view } = await setup();
    store.hdb.conn.run("UPDATE drives SET status='recording' WHERE name=?", [names[2]]);
    const s = await make();
    expect(view().total).toBe(2);
    await s.send('all');
    expect(await namesIn(radio.made.t0!.db)).toEqual(names.slice(0, 2));
    store.hdb.conn.run("UPDATE drives SET status='complete' WHERE name=?", [names[2]]);
    await store.close();
  });
});
