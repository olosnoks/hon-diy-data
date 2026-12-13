import { afterEach, describe, expect, it } from 'vitest';
import { _resetPlatform, capabilities, getFileStore, platformName, serialPath } from './index';
import { fromBase64, isNativeApp, NativeFileStore, toBase64 } from './native';

/** The Java FileBridge, in memory: chunks land in a temp entry until commit. */
function fakeBridge() {
  const files = new Map<string, string>();
  const temps = new Map<string, { name: string; parts: string[] }>();
  let next = 0;
  const calls = { chunks: 0 };
  return {
    files,
    calls,
    fileRead: (n: string) => files.get(n) ?? null,
    fileList: () => JSON.stringify([...files.keys()]),
    fileRemove: (n: string) => { files.delete(n); return ''; },
    fileWriteBegin: (n: string) => { const t = `t${next++}`; temps.set(t, { name: n, parts: [] }); return t; },
    fileWriteChunk: (t: string, b64: string) => { calls.chunks++; temps.get(t)!.parts.push(b64); return ''; },
    fileWriteCommit: (t: string) => {
      const e = temps.get(t)!;
      const bytes = e.parts.map(fromBase64);
      const all = new Uint8Array(bytes.reduce((a, b) => a + b.length, 0));
      let o = 0;
      for (const b of bytes) { all.set(b, o); o += b.length; }
      files.set(e.name, toBase64(all));
      temps.delete(t);
      return '';
    },
    fileWriteAbort: (t: string) => { temps.delete(t); return ''; },
    appVersion: () => '0.2.0',
  };
}

afterEach(() => {
  delete (window as unknown as { HondalogAndroid?: unknown }).HondalogAndroid;
  _resetPlatform();
});

describe('native app file store', () => {
  it('base64 round-trips every byte value and large buffers', () => {
    const b = new Uint8Array(200_000);
    for (let i = 0; i < b.length; i++) b[i] = (i * 31 + 7) & 0xff;
    expect(fromBase64(toBase64(b))).toEqual(b);
    expect(toBase64(new Uint8Array(0))).toBe('');
  });

  it('writes in chunks, reads back, lists and removes', async () => {
    const fb = fakeBridge();
    const s = new NativeFileStore(fb);
    const big = new Uint8Array(1024 * 1024 + 5).map((_, i) => i & 0xff);
    await s.write('hondalog.db', big);
    await s.write('maps/p2p.toml', new TextEncoder().encode('x = 1'));
    expect(fb.calls.chunks).toBeGreaterThan(1);
    expect(await s.read('hondalog.db')).toEqual(big);
    expect(await s.read('missing.db')).toBeNull();
    expect(await s.list()).toEqual(['hondalog.db', 'maps/p2p.toml']);
    await s.remove('hondalog.db');
    expect(await s.list()).toEqual(['maps/p2p.toml']);
    await expect(s.write('../x', new Uint8Array(1))).rejects.toThrow(/bad file name/);
  });

  it('a Java-side failure becomes an Error and the temp write is aborted', async () => {
    const fb = fakeBridge();
    let aborted = 0;
    const s = new NativeFileStore({ ...fb, fileWriteCommit: () => '\u0001disk full', fileWriteAbort: () => { aborted++; return ''; } });
    await expect(s.write('hondalog.db', new Uint8Array(10))).rejects.toThrow('disk full');
    expect(aborted).toBe(1);
    const r = new NativeFileStore({ ...fb, fileRead: () => '\u0001bad file name: x' });
    await expect(r.read('x')).rejects.toThrow('bad file name');
  });

  it('an empty file still commits', async () => {
    const fb = fakeBridge();
    const s = new NativeFileStore(fb);
    await s.write('empty', new Uint8Array(0));
    expect(await s.read('empty')).toEqual(new Uint8Array(0));
  });

  it('the platform picks the app store and reports the app inside the Android app', () => {
    expect(isNativeApp()).toBe(false);
    (window as unknown as { HondalogAndroid: unknown }).HondalogAndroid = fakeBridge();
    _resetPlatform();
    expect(isNativeApp()).toBe(true);
    expect(getFileStore()).toBeInstanceOf(NativeFileStore);
    expect(platformName()).toBe('android-app');
    expect(capabilities().files).toBe('app');
    expect(capabilities().offline).toBe(true);
    // the app's USB bridge wins over Web Serial, even on a non-Android user agent
    Object.defineProperty(navigator, 'usb', { value: new EventTarget(), configurable: true });
    Object.defineProperty(navigator, 'serial', { value: new EventTarget(), configurable: true });
    _resetPlatform();
    expect(serialPath()).toBe('webusb');
    delete (navigator as unknown as { usb?: unknown }).usb;
    delete (navigator as unknown as { serial?: unknown }).serial;
  });
});

/** The 0.2.5 Java bridge: fakeBridge plus patches (applied at commit, like the journal does). */
function patchingBridge() {
  const b = fakeBridge();
  const patches = new Map<string, { name: string; length: number; parts: [number, Uint8Array][] }>();
  let next = 0;
  const pcalls = { writes: 0, bytes: 0, commits: 0, failNext: false };
  return {
    ...b,
    pcalls,
    filePatchBegin: (n: string, len: string) => {
      if (!b.files.has(n)) return '\u0001no file to patch';
      const t = `p${next++}`;
      patches.set(t, { name: n, length: Number(len), parts: [] });
      return t;
    },
    filePatchWrite: (t: string, off: string, b64: string) => {
      if (pcalls.failNext) { pcalls.failNext = false; return '\u0001disk full'; }
      const d = fromBase64(b64);
      pcalls.writes++;
      pcalls.bytes += d.length;
      patches.get(t)!.parts.push([Number(off), d]);
      return '';
    },
    filePatchCommit: (t: string) => {
      const p = patches.get(t)!;
      patches.delete(t);
      const old = fromBase64(b.files.get(p.name)!);
      const out = new Uint8Array(p.length);
      out.set(old.subarray(0, Math.min(old.length, p.length)));
      for (const [off, d] of p.parts) out.set(d, off);
      b.files.set(p.name, toBase64(out));
      pcalls.commits++;
      return '';
    },
    filePatchAbort: (t: string) => { patches.delete(t); return ''; },
  };
}

describe('native app file store: patches (only the changed pages)', () => {
  const PAGE = 4096;
  const db = (pages: number, seed = 1) => {
    const a = new Uint8Array(pages * PAGE);
    let x = seed;
    for (let i = 0; i < a.length; i++) { x = (x * 1103515245 + 12345) >>> 0; a[i] = x >>> 24; }
    return a;
  };

  it('changedRanges: whole pages, adjacent merged, growth at the end', async () => {
    const { changedRanges } = await import('./native');
    const a = db(10);
    const b = a.slice();
    b[5]! ^= 1; b[PAGE + 7]! ^= 1; b[5 * PAGE]! ^= 1;
    expect(changedRanges(a, b)).toEqual([[0, 2 * PAGE], [5 * PAGE, 6 * PAGE]]);
    const grown = new Uint8Array(12 * PAGE); grown.set(a);
    expect(changedRanges(a, grown)).toEqual([[10 * PAGE, 12 * PAGE]]);
    expect(changedRanges(a, a.slice())).toEqual([]);
    expect(changedRanges(a, a.slice(0, 8 * PAGE))).toEqual([]);
  });

  it('after a read, a save sends only the pages that changed and the file comes out identical', async () => {
    const b = patchingBridge();
    const fs = new NativeFileStore(b);
    await fs.write('hondalog.db', db(200));        // first time: the whole file
    expect(fs.lastWriteBytes).toBe(200 * PAGE);
    const again = new NativeFileStore(b);           // a new page: reads, then saves
    const cur = (await again.read('hondalog.db'))!;
    const next = new Uint8Array(203 * PAGE); next.set(cur);
    next[0]! ^= 0xff;                                // header page
    next[77 * PAGE + 9]! ^= 0xff;                    // one table page
    next.set(db(3, 9), 200 * PAGE);                 // three new pages at the end
    await again.write('hondalog.db', next);
    expect(again.lastWriteBytes).toBe(5 * PAGE);
    expect(b.pcalls.commits).toBe(1);
    expect(b.calls.chunks).toBe(5);                 // only the first whole write used chunks (800 KB / 192 KB)
    expect(await again.read('hondalog.db')).toEqual(next);
  });

  it('shrinks too, and an unchanged save sends nothing', async () => {
    const b = patchingBridge();
    const fs = new NativeFileStore(b);
    await fs.write('x.db', db(50));
    const smaller = (await fs.read('x.db'))!.slice(0, 30 * PAGE);
    await fs.write('x.db', smaller);
    expect(fs.lastWriteBytes).toBe(0);
    expect(await fs.read('x.db')).toEqual(smaller);
    const commits = b.pcalls.commits;
    await fs.write('x.db', smaller.slice());
    expect(fs.lastWriteBytes).toBe(0);
    expect(b.pcalls.commits).toBe(commits);
  });

  it('a failed patch falls back to writing the whole file', async () => {
    const b = patchingBridge();
    const fs = new NativeFileStore(b);
    await fs.write('x.db', db(50));
    const next = (await fs.read('x.db'))!.slice();
    next[3 * PAGE]! ^= 1;
    b.pcalls.failNext = true;
    await fs.write('x.db', next);
    expect(fs.lastWriteBytes).toBe(50 * PAGE);
    expect(await fs.read('x.db')).toEqual(next);
  });

  it('mostly changed, or an older app without patches: the whole file', async () => {
    const b = patchingBridge();
    const fs = new NativeFileStore(b);
    await fs.write('x.db', db(20));
    await fs.write('x.db', db(20, 7));
    expect(fs.lastWriteBytes).toBe(20 * PAGE);
    const old = fakeBridge();
    const ofs = new NativeFileStore(old);
    await ofs.write('x.db', db(20));
    await ofs.write('x.db', db(20));
    expect(ofs.lastWriteBytes).toBe(20 * PAGE);
  });
});
