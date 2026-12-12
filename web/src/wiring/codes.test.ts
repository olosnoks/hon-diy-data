// Trouble codes while Honda polling runs: the line is borrowed for ISO 9141-2
// (5-baud init, Mode 03/07, Mode 04), Honda reads come back without a link
// loss, first sightings survive a restart through codes.json.
import { describe, expect, it } from 'vitest';
import { VirtualClock } from '../core/link/clock';
import { Poller, SWITCH_BACK_S } from '../core/link/poller';
import { testMap } from '../core/link/testmap';
import { EcuModel } from '../core/sim/model';
import { SimTransport } from '../core/sim/transport';
import { MemoryFileStore } from '../core/store/filestore';
import type { LinkState } from '../core/types';
import { CODES_FILE, CodeTracker, FIRST_READ_AFTER_S, MIL_SETTLE_S, type CodesStatus } from './codes';

const WALL0 = new Date(2026, 11, 12, 9, 0, 0).getTime();

function rig(files = new MemoryFileStore(), dtcs = ['P0420'], pending = ['P0171']) {
  const clock = new VirtualClock();
  const model = new EcuModel({ clock: clock.now, revEveryS: 0, dtcs, pendingDtcs: pending });
  const events: { kind: string; text: string; data: Record<string, unknown>; t: number }[] = [];
  const published: CodesStatus[] = [];
  const links: [number, LinkState][] = [];
  const cycles: number[] = [];
  let mil = 0;
  const tracker = new CodeTracker({
    files,
    publish: (s) => published.push(s),
    event: (kind, text, data, t) => events.push({ kind, text, data, t }),
    driveName: () => 'drive_test',
    now: () => WALL0 + clock.now() * 1000,
  });
  const poller: Poller = new Poller(new SimTransport(model, { clock, byteTiming: true }), testMap(), {
    clock,
    onLink: (s) => links.push([clock.now() - poller.t0, s]),
    onCycle: (t) => {
      cycles.push(t);
      tracker.onCycle(t, mil, true);
    },
  });
  tracker.attach(poller);
  return { clock, model, tracker, poller, events, published, links, cycles, files, setMil: (v: number) => { mil = v; } };
}

/** Run the poller until ``t``, letting the tracker's async work in between. */
async function runTo(r: ReturnType<typeof rig>, t: number) {
  while (r.clock.now() - r.poller.t0 < t) {
    await r.poller.runUntil(r.clock.now() + 0.25);
    await new Promise((res) => setTimeout(res, 0));
  }
}

describe('trouble codes', () => {
  it('reads stored and pending codes once connected, with no link loss and Honda reads back after', async () => {
    const r = rig();
    await runTo(r, FIRST_READ_AFTER_S + 2);
    await runTo(r, FIRST_READ_AFTER_S + 30);
    const s = r.tracker.status;
    expect(s.busy).toBe('');
    expect(s.error).toBe('');
    expect(s.codes.map((c) => `${c.code}:${c.status}`)).toEqual(['P0420:stored', 'P0171:pending']);
    expect(s.codes[0]!.description).toMatch(/Catalyst/);
    expect(s.codes[1]!.stallRelated).toBe(true);
    expect(s.codes[0]!.drive).toBe('drive_test');
    const t0 = s.codes[0]!.driveT!;
    expect(t0).toBeGreaterThanOrEqual(FIRST_READ_AFTER_S);
    expect(r.events.filter((e) => e.kind === 'dtc').map((e) => e.text)).toEqual(['codes (connect): P0420, P0171 (pending)']);
    // never reported as a link loss
    expect(r.links.filter(([, st]) => st === 'error')).toEqual([]);
    // Honda reads came back: cycles both before and well after the read, the gap shorter than the switch-back grace + init
    const gaps = r.cycles.slice(1).map((t, i) => [r.cycles[i]!, t - r.cycles[i]!] as const);
    const [gapAt, worst] = gaps.reduce((a, b) => (b[1] > a[1] ? b : a));
    expect(gapAt).toBeGreaterThanOrEqual(FIRST_READ_AFTER_S - 0.5);
    expect(worst).toBeLessThan(SWITCH_BACK_S + 6);
    expect(r.cycles[r.cycles.length - 1]!).toBeGreaterThan(gapAt + worst + 5);
    expect(r.poller.state).toBe('ok');
    await r.poller.stop();
  });

  it('logs the MIL turning on and reads again once it has stayed on', async () => {
    const r = rig();
    await runTo(r, 30);
    const at = r.clock.now() - r.poller.t0;
    r.setMil(1);
    await runTo(r, at + MIL_SETTLE_S + 30);
    const mils = r.events.filter((e) => e.kind === 'mil');
    expect(mils.map((e) => e.text)).toEqual(['MIL off', 'MIL on'].slice(1));   // off at start is not an event
    expect(mils[0]!.t).toBeGreaterThanOrEqual(at);
    expect(r.tracker.status.mil).toBe(true);
    expect(r.tracker.status.milDrive).toBe('drive_test');
    expect(r.events.filter((e) => e.kind === 'dtc').map((e) => e.text)).toEqual([
      'codes (connect): P0420, P0171 (pending)', 'codes (mil): P0420, P0171 (pending)',
    ]);
    await r.poller.stop();
  });

  it('clears with Mode 04 (engine running), reads again and forgets the first sightings', async () => {
    const r = rig();
    await runTo(r, 30);
    const p = r.tracker.clear();
    await runTo(r, 70);
    const s = await p;
    expect(r.model.dtcs).toEqual([]);
    expect(s.codes).toEqual([]);
    expect(s.clearedUnixMs).not.toBeNull();
    expect(r.events.filter((e) => e.kind === 'dtc').map((e) => e.text)).toEqual([
      'codes (connect): P0420, P0171 (pending)', 'codes cleared (were: P0420, P0171)', 'codes (after clear): no codes',
    ]);
    const saved = JSON.parse(new TextDecoder().decode((await r.files.read(CODES_FILE))!));
    expect(saved.seen).toEqual({});
    expect(r.links.filter(([, st]) => st === 'error')).toEqual([]);
    await r.poller.stop();
  });

  it('a code already stored keeps its first sighting across a restart', async () => {
    const files = new MemoryFileStore();
    const a = rig(files);
    await runTo(a, 30);
    const first = a.tracker.status.codes[0]!;
    await a.poller.stop();
    const b = rig(files);
    await runTo(b, 30);
    const again = b.tracker.status.codes[0]!;
    expect(again.code).toBe('P0420');
    expect(again.firstSeenUnixMs).toBe(first.firstSeenUnixMs);
    expect(again.driveT).toBe(first.driveT);
    await b.poller.stop();
  });

  it('a failed read says so and polling carries on', async () => {
    const r = rig();
    r.model.iso = false;      // the ECU does not answer the 5-baud init
    await runTo(r, 40);
    expect(r.tracker.status.error).toMatch(/^code read failed/);
    expect(r.events.some((e) => e.kind === 'dtc' && e.text.startsWith('code read failed (connect)'))).toBe(true);
    expect(r.poller.state).toBe('ok');
    expect(r.links.filter(([, st]) => st === 'error')).toEqual([]);
    await r.poller.stop();
  });
});
