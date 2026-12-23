import { describe, expect, it } from 'vitest';
import type { DriveSendView } from '../core/session';
import { HondalogDb } from '../core/store/db';
import { SqliteDriveStore } from '../core/store/drivestore';
import { MemoryFileStore } from '../core/store/filestore';
import { column } from '../core/store/model';
import { newDrive } from '../core/store/writer';
import { getFileSharer } from '../platform/nativeshare';
import { DriveSender, SENT_FILE, sendName } from './sent';

const NOON = [9, 10, 11].map((d) => new Date(2026, 11, d, 12).getTime() / 1000);

function add(hdb: HondalogDb, started: number): string {
  return newDrive(hdb, { started_unix: started, epoch_unix: started }, (d) => {
    d.addStream('ecu/00+2', [column('rpm', { units: 'rpm', decimals: 0 })], { source: 'ecu' });
    for (let i = 0; i < 200; i++) d.append('ecu/00+2', i * 0.05, [800 + i]);
  }).drive;
}

/** The Java side: files by token, Drive's reading faked by take(). */
function fakeRadio() {
  const files: Record<string, { name: string; b: number[]; done: boolean }> = {};
  const w = {
    token: '', opened: 0, failBegin: '',
    __hondalogShare: undefined as undefined | ((k: string, t: string, m: string) => void),
    readTokens: new Set<string>(),
    HondalogAndroid: {
      shareBegin(name: string) { if (w.failBegin) return `\u0001${w.failBegin}`; w.token = `t${Object.keys(files).length}`; files[w.token] = { name, b: [], done: false }; return w.token; },
      shareChunk(t: string, b64: string) { for (const c of atob(b64)) files[t]!.b.push(c.charCodeAt(0)); return ''; },
      shareCommit(t: string) { files[t]!.done = true; w.opened++; return ''; },
      shareAbort(t: string) { delete files[t]; return ''; },
      shareState(t: string) { return w.readTokens.has(t) ? 'taken' : ''; },
    },
  };
  return { w, files, sharer: getFileSharer(w)! };
}

async function setup() {
  const files = new MemoryFileStore();
  const hdb = await HondalogDb.openFile(files);
  const names = NOON.map((t) => add(hdb, t));
  await hdb.persist();
  hdb.close();
  const store = await SqliteDriveStore.open(files, { archiveDays: true });
  await store.archiveOldDrives(NOON[2]!);
  const radio = fakeRadio();
  let view!: DriveSendView;
  const make = async () => {
    const s = new DriveSender({ files, store, sharer: radio.sharer, publish: (v) => { view = v; }, now: () => NOON[2]! * 1000 });
    await s.start();
    return s;
  };
  return { files, store, names, radio, make, view: () => view };
}

const settled = () => new Promise((r) => setTimeout(r, 10));

async function namesIn(bytes: number[]): Promise<string[]> {
  const db = await HondalogDb.open(Uint8Array.from(bytes));
  const out = db.conn.all('SELECT name FROM drives ORDER BY started_at').map((r) => String(r[0]));
  expect(db.conn.get('SELECT count(*) FROM samples')![0]).not.toBe(0);
  db.close();
  return out;
}

describe('send to Drive', () => {
  it('is only there in an app that can', () => {
    expect(getFileSharer({})).toBeNull();
    expect(sendName('new', new Date(2026, 11, 22, 2, 3).getTime())).toBe('skondata-new-2026-12-22-0203.db');
  });

  it('sends day files and today, then only what is new', async () => {
    const { store, names, radio, make, view } = await setup();
    const s = await make();
    expect(view()).toMatchObject({ unsent: 3, total: 3 });
    await s.send('new');
    expect(await namesIn(radio.files.t0!.b)).toEqual(names);
    expect(view()).toMatchObject({ unsent: 3, busy: false, pending: { drives: 3 } });   // offered is not sent
    radio.w.__hondalogShare!('taken', 't0', '');
    await settled();
    expect(view()).toMatchObject({ unsent: 0, pending: null, last: { drives: 3 } });

    const later = add(store.hdb, NOON[2]! + 3600);
    s.refresh();
    expect(view().unsent).toBe(1);
    await s.send('new');
    expect(await namesIn(radio.files.t1!.b)).toEqual([later]);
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
    radio.w.failBegin = 'no room';
    await s.send('new');
    expect(view()).toMatchObject({ error: 'Not sent: no room', busy: false, unsent: 3, pending: null });
    expect(radio.w.opened).toBe(0);
    await s.markAll();
    await store.deleteDrive(names[0]!, { allowKeep: true });
    await s.markAll();
    expect(JSON.parse(new TextDecoder().decode((await files.read(SENT_FILE))!)).sent).toHaveLength(2);
    await files.write(SENT_FILE, new TextEncoder().encode('{oops'));
    await make();
    expect(view().unsent).toBe(2);
    await store.close();
  });

  it('never sends the drive being recorded', async () => {
    const { store, names, radio, make, view } = await setup();
    store.hdb.conn.run("UPDATE drives SET status='recording' WHERE name=?", [names[2]]);
    const s = await make();
    expect(view().total).toBe(2);
    await s.send('all');
    expect(await namesIn(radio.files.t0!.b)).toEqual(names.slice(0, 2));
    store.hdb.conn.run("UPDATE drives SET status='complete' WHERE name=?", [names[2]]);
    await store.close();
  });
});
