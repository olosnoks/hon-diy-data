/**
 * F4 Replay: a recording played back as if live, everything on one cursor
 * (port of hondalog/ui/screens/replay.py, design canvas "F4 Replay").
 *
 *   transport   play/pause (P), 0.5× / 1× / 4× (keys 1 / 2 / 4), ← → step 0.1 s (Shift: 1 s),
 *               [ ] previous / next event (and buttons), Home / End, a scrubber with event ticks,
 *               Live (L): the lanes follow the live session, the last 40 s
 *               (on a touch screen the buttons leave the key letters out)
 *   map         the GPS track coloured by a channel, the position, event pins
 *   lanes       rpm + idle target, speed, throttle, MAP, lateral g; any channel
 *               added by clicking it in the sensor list; cursors A / B (Shift+click,
 *               D drops B at A) with A − B; a second drive in grey (C; A cycles what
 *               to line up on; , . slide it 0.1 s, < > 1 s; Shift+C removes it);
 *               + / − zoom, 0 the whole drive, Ctrl+← → pan
 *   g-g         lateral against longitudinal g with a 5 s trail
 *   readouts    power and torque now, gear, accel, lateral g, grade, fuel flow,
 *               rpm − idle target
 *   sensors     every channel at the cursor, grouped like F1 Live
 * O opens the drive picker.
 *
 * The look is the shared one (ui/kit): the transport is a band with buttons a
 * finger can hit, the map, the g-g, this pull, the lanes and the sensor list
 * are panels with an accent rail, the figures are mono. On a touch screen the
 * scrubber gets a row of its own, full width, the drive's name moves up beside
 * the clock and is as high as a finger needs, and the sensor list is narrower
 * so the lanes get the room (the left column is not: THIS PULL needs its width).
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { LoadedDrive } from '../../core/types';
import { ALIGNMENTS, ALIGN_SHORT, ReplayModel } from '../../core/analysis/replay';
import type { AlignHow } from '../../core/analysis/compare';
import { valueAt } from '../../core/analysis/cursors';
import { torqueToHp } from '../../core/analysis/power';
import { COMPACT_BELOW, useStageSize } from '../shell/Stage';
import { useTheme } from '../shell/useTheme';
import { FONTS, type Theme } from '../theme';
import { btnStyle, panelFill, panelStyle, Seg, TYPE, useChrome } from '../kit';
import { pullAt, withDerived } from './calc';
import { channelMeta, GROUPS, num, ordinal, valueText } from './channels';
import { DrivePicker } from './DrivePicker';
import { clock, length, signed } from './fmt';
import { GG } from './GG';
import { DEFAULT_LANES, type LaneDef, Lanes } from './Lanes';
import { openInPower, useSession } from '../../core/session';
import { ReplayMap } from './ReplayMap';
import { useDriveSource } from './source';
import { eventsOf, type DriveEvent } from '../events/detect';
import { LIVE_WINDOW_S, liveDrive } from './live';

export const SPEEDS = [0.5, 1, 4] as const;
/** Speed keys, as the desktop's: 1 = 0.5×, 2 = 1×, 4 = 4×. */
export const SPEED_KEYS: Record<string, number> = { '1': 0.5, '2': 1, '4': 4 };
export const DEFAULT_WINDOW_S = 60;
export const CALC = ['power', 'torque', 'gear', 'accel_g', 'lat_g', 'grade', 'fuel_lph', 'rpm_err'] as const;

function isTyping(el: EventTarget | null): boolean {
  const e = el as HTMLElement | null;
  if (!e || typeof e.tagName !== 'string') return false;
  return e.tagName === 'INPUT' || e.tagName === 'TEXTAREA' || e.tagName === 'SELECT' || e.isContentEditable;
}

const tickColour = (t: Theme, e: DriveEvent) => ({ stall: t.alarm, near_stall: t.warn, dropout: t.series[2], key_off: t.rule, vtec: t.ok, harsh_accel: t.unverified, harsh_brake: t.unverified, corner: t.unverified, knock: t.unverified, mark: t.fg }[e.kind]);

export interface Opened { drive: LoadedDrive; model: ReplayModel; events: DriveEvent[] }

/** Open a drive for replay: calculated channels, events as bookmarks, the first minute showing. */
export function openDrive(raw: LoadedDrive): Opened {
  const drive = withDerived(raw);
  const model = new ReplayModel(drive);
  const events = eventsOf(raw);
  for (const e of events) if (e.kind !== 'mark') model.addEvent(e.t - model.origin, e.kind, e.title);
  const [lo] = model.span;
  model.setWindow(lo, lo + DEFAULT_WINDOW_S);
  return { drive, model, events };
}

export default function ReplayScreen() {
  const t = useTheme();
  const ch = useChrome();
  const stage = useStageSize();
  const { source, version } = useDriveSource();
  const request = useSession((s) => s.replayRequest);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [status, setStatus] = useState('Loading…');
  const [rev, setRev] = useState(0);
  const bump = useCallback(() => setRev((r) => r + 1), []);
  const [lanes, setLanes] = useState<LaneDef[]>(DEFAULT_LANES);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [picker, setPicker] = useState<null | 'open' | 'compare'>(null);
  const [colourBy, setColourBy] = useState('vss');
  const [note, setNote] = useState('');
  const [live, setLive] = useState(false);
  const handled = useRef(0);
  const openedFrom = useRef<unknown>(null);

  const load = useCallback(async (name: string, at?: number) => {
    try {
      const o = openDrive(await source.loadDrive(name));
      openedFrom.current = source;
      if (at !== undefined) {
        const v = at - o.model.origin;
        o.model.setCursor(v);
        o.model.setWindow(v - 20, v + 10);
      }
      setOpened(o);
      setLive(false);
      setPlaying(false);
      setNote('');
      setStatus('');
      useSession.setState({ replayDrive: name });
    } catch (e) {
      setStatus(`Cannot open ${name}: ${String(e)}`);
    }
  }, [source]);

  // Live (L): rebuild from the session's history twice a second, cursor at now
  useEffect(() => {
    if (!live) return;
    const build = () => {
      const d = liveDrive(useSession.getState().history);
      if (!Object.keys(d.series).length) { setOpened(null); setStatus('Live: no data yet. Connect the cable or the simulator (F8 Setup), or open a drive (O).'); return; }
      const drive = withDerived(d);
      const model = new ReplayModel(drive, { origin: 0 });
      model.setWindow(-LIVE_WINDOW_S, 0);
      model.setCursor(0);
      setOpened({ drive, model, events: [] });
      setStatus('');
    };
    build();
    const id = setInterval(build, 500);
    return () => clearInterval(id);
  }, [live]);
  const goLive = useCallback(() => { setPlaying(false); setLive(true); }, []);

  // a request from Events (Open in Replay), else the drive open last, else the newest
  useEffect(() => {
    if (request && request.seq !== handled.current) {
      handled.current = request.seq;
      void load(request.drive, request.t);
      return;
    }
    if (live) return;
    // a drive from another source (the demo drives before the store opened) does not count
    if (opened && openedFrom.current === source) return;
    const last = useSession.getState().replayDrive;
    source.listDrives().then((all) => {
      const remembered = last ? all.find((x) => x.name === last) : undefined;
      const d = remembered ?? all.filter((x) => x.kind === 'drive').sort((a, b) => b.startedUnix - a.startedUnix)[0] ?? all[0];
      if (d) void load(d.name);
      else setStatus('No drives recorded yet. Record one (Ctrl+R on the Drive screen), or import a hondalog.db (O).');
    }, (e: unknown) => setStatus(`Cannot list drives: ${String(e)}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, source, version]);

  const model = opened?.model ?? null;

  // ---- actions on the model
  const act = useCallback((f: (m: ReplayModel) => void) => { if (model) { f(model); bump(); } }, [model, bump]);
  const setCursor = useCallback((tt: number, which: 'a' | 'b' = 'a') => act((m) => {
    m.setCursor(tt, which);
    if (which === 'a') m.reveal(m.cursorA);
  }), [act]);
  const stepEvent = useCallback((dir: number) => act((m) => {
    const target = m.jump(dir);
    if (target === null) m.setCursor(dir < 0 ? m.span[0] : m.span[1]);
    m.reveal(m.cursorA);
  }), [act]);
  const togglePlay = useCallback(() => {
    if (!model) return;
    if (!playing && model.cursorA >= model.span[1] - 1e-6) { model.setCursor(model.span[0]); model.reveal(model.span[0]); }
    setPlaying((p) => !p);
    bump();
  }, [model, playing, bump]);

  // ---- playback: the cursor runs at `speed`, the window follows it
  useEffect(() => {
    if (!playing || !model) return;
    const raf = globalThis.requestAnimationFrame ?? ((f: FrameRequestCallback) => setTimeout(() => f(performance.now()), 16) as unknown as number);
    const caf = globalThis.cancelAnimationFrame ?? ((id: number) => clearTimeout(id));
    let last = -1, id = 0;
    const frame = (now: number) => {
      if (last >= 0) {
        const tt = model.setCursor(model.cursorA + ((now - last) / 1000) * speed);
        const [w0, w1] = model.window;
        const w = w1 - w0;
        if (tt > w1 - 0.1 * w || tt < w0) model.setWindow(tt - 0.75 * w, tt + 0.25 * w);
        bump();
        if (tt >= model.span[1] - 1e-6) { setPlaying(false); return; }
      }
      last = now;
      id = raf(frame);
    };
    id = raf(frame);
    return () => caf(id);
  }, [playing, speed, model, bump]);

  // ---- a second drive
  const setOverlay = useCallback(async (name: string | null) => {
    if (!model || !opened) return;
    if (name === null) { model.setOverlay(null); setNote(''); bump(); return; }
    try {
      const other = withDerived(await source.loadDrive(name));
      const want: AlignHow = opened.drive.info.kind !== 'drive' && other.info.kind !== 'drive' ? 'trigger' : 'start';
      const used = model.setOverlay(other, want);
      setNote(used === want ? '' : 'no stall in both drives: lined up on the first sample');
      bump();
    } catch (e) {
      setNote(`cannot open: ${String(e)}`);
    }
  }, [model, opened, source, bump]);
  const alignOverlay = useCallback((how: AlignHow) => act((m) => {
    if (!m.overlayName) return;
    const used = m.alignOverlay(how);
    setNote(used === how ? '' : `no ${ALIGNMENTS.find(([k]) => k === how)?.[1]} in both drives: lined up on the first sample`);
  }), [act]);
  const cycleAlign = useCallback(() => {
    if (!model?.overlayName) return;
    const keys = ALIGNMENTS.map(([k]) => k);
    const i = keys.indexOf(model.align as AlignHow);
    alignOverlay(keys[(i + 1) % keys.length]!);
  }, [model, alignOverlay]);

  // a default lane comes back as it was (rpm with its idle target)
  const addLane = useCallback((ch: string) => setLanes((ls) => (ls.some((l) => l.id === ch) ? ls : [...ls, DEFAULT_LANES.find((d) => d.id === ch) ?? { id: ch }])), []);

  // ---- keys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (picker || isTyping(e.target) || e.altKey || e.metaKey) return;
      const k = e.key;
      if ((k === 'l' || k === 'L') && !e.ctrlKey) { goLive(); e.preventDefault(); return; }
      if ((k === 'o' || k === 'O') && !e.ctrlKey) { setPicker('open'); e.preventDefault(); return; }
      if (!model) return;
      let used = true;
      if (k in SPEED_KEYS && !e.ctrlKey) setSpeed(SPEED_KEYS[k]!);
      else if ((k === 'ArrowLeft' || k === 'ArrowRight') && e.ctrlKey) act((m) => m.pan(k === 'ArrowLeft' ? -0.25 : 0.25));
      else if (e.ctrlKey) used = false;
      else if (k === 'ArrowLeft' || k === 'ArrowRight') setCursor(model.cursorA + (k === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : 0.1));
      else if (k === 'Home') setCursor(model.span[0]);
      else if (k === 'End') setCursor(model.span[1]);
      else if (k === '[') stepEvent(-1);
      else if (k === ']') stepEvent(1);
      else if (k === 'p' || k === 'P') togglePlay();
      else if (k === '+' || k === '=') act((m) => m.zoom(0.5, m.cursorA));
      else if (k === '-' || k === '_') act((m) => m.zoom(2, m.cursorA));
      else if (k === '0') act((m) => m.showAll());
      else if (k === 'o' || k === 'O') setPicker('open');
      else if (k === 'd' || k === 'D') act((m) => (m.cursorB === null ? m.setCursor(m.cursorA, 'b') : m.clearCursorB()));
      else if (k === 'C') void setOverlay(null);
      else if (k === 'c') { if (model.overlayName) cycleAlign(); else setPicker('compare'); }
      else if (k === 'a' || k === 'A') cycleAlign();
      else if (k === ',' || k === '<') act((m) => m.nudgeOverlay(k === '<' ? -1 : -0.1));
      else if (k === '.' || k === '>') act((m) => m.nudgeOverlay(k === '>' ? 1 : 0.1));
      else used = false;
      if (used) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [picker, model, act, setCursor, stepEvent, togglePlay, setOverlay, cycleAlign, goLive]);

  // a touch screen has no keys: the key letters in button labels are left out there
  const touch = ch.touch, hit = ch.hit;
  const pickerEl = picker && (
    <DrivePicker source={source} theme={t} title={picker === 'open' ? 'Open a drive' : 'Lay a second drive over this one'}
      exclude={picker === 'compare' ? opened?.drive.info.name : undefined}
      onClose={() => setPicker(null)}
      onOpen={(name) => { const which = picker; setPicker(null); if (which === 'open') void load(name); else void setOverlay(name); }} />
  );

  if (!opened || !model) {
    return (
      <div style={{ position: 'relative', flexGrow: 1, background: t.bg, color: t.fg, fontFamily: FONTS.sans, padding: 24, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
        <div style={{ ...panelStyle(t), maxWidth: '100%', padding: '16px 28px 18px 18px', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'flex-start' }}>
          <div style={{ fontSize: TYPE.body, fontWeight: 600, color: t.fg2 }}>{status}</div>
          <div style={{ display: 'flex', gap: ch.gap, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setPicker('open')} style={btnStyle(t, { hit: ch.hit, primary: true })}>{touch ? 'Open a drive' : 'Open a drive (O)'}</button>
            {!live && <button type="button" onClick={goLive} style={btnStyle(t, { hit: ch.hit })}>{touch ? 'Live' : 'Live (L)'}</button>}
          </div>
        </div>
        {pickerEl}
      </div>
    );
  }

  void rev;   // the model is mutable: rev re-renders after each change
  const { drive, events } = opened;
  const origin = model.origin;
  const unix0 = drive.info.startedUnix + origin;
  const tA = model.cursorA, tB = model.cursorB;
  const now = tA + origin;                        // drive time at cursor A
  const [s0, s1] = model.span;
  const frac = (x: number) => Math.min(1, Math.max(0, (x - s0) / ((s1 - s0) || 1)));
  const at = (ch: string) => (drive.series[ch] ? valueAt(drive.series[ch]!, now) : NaN);
  const overlayKey = `${model.overlayName}@${model.overlayOffset}@${model.align}`;

  const scrub = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === 'pointermove' && !(e.buttons & 1)) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width > 0) setCursor(s0 + ((e.clientX - r.left) / r.width) * (s1 - s0));
  };

  const pull = pullAt(drive.series, now);
  const rpmNow = at('rpm'), torque = at('torque');
  // column widths in design pixels (vw / vh are window pixels, not the scaled stage's)
  const compact = stage.height < COMPACT_BELOW;
  const clampPx = (lo: number, v: number, hi: number) => Math.max(lo, Math.min(hi, v));
  // on a touch screen the sensor list gives way to the lanes; the left column keeps its width, or
  // THIS PULL beside the g-g is too narrow to read
  const leftW = clampPx(220, stage.width * 0.29, 400);
  const asideW = touch ? clampPx(200, stage.width * 0.22, 300) : clampPx(200, stage.width * 0.24, 330);
  const bottomH = compact ? 132 : clampPx(140, stage.height * 0.26, 200);
  const gap = compact ? 6 : ch.gap;
  const small = touch ? TYPE.label : TYPE.tiny;       // labels and notes
  const box = panelStyle(t, { cut: false });          // a region: fill, hairline, accent rail
  const caps: CSSProperties = { fontSize: small, fontWeight: 800, letterSpacing: '0.07em' };
  const btn = (o: { primary?: boolean; pressed?: boolean; disabled?: boolean } = {}): CSSProperties =>
    ({ ...btnStyle(t, { hit, ...o }), flexShrink: 0, ...(touch ? { padding: '0 12px' } : {}) });

  // ---- the pieces of the transport (a touch screen lays them out in two rows)
  const scrubH = touch ? hit : 30, mid = scrubH / 2, trackH = touch ? 6 : 4;
  const playEl = (
    <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={togglePlay}
      style={{ ...btnStyle(t, { hit, primary: true }), width: hit + 12, padding: 0, flexShrink: 0, fontSize: touch ? 20 : 15 }}>
      {playing ? '❚❚' : '▶'}
    </button>
  );
  const speedEl = (
    <div style={{ flexShrink: 0 }}>
      <Seg t={t} label="Speed" items={SPEEDS.map((s): [string, string] => [String(s), `${s}×`])} value={String(speed)} onChange={(k) => setSpeed(Number(k))} />
    </div>
  );
  const clockEl = (
    <div style={{ marginLeft: 4, display: 'flex', flexDirection: 'column', lineHeight: 1.1, flexShrink: 0 }}>
      <span data-testid="clock" style={{ fontFamily: FONTS.mono, fontSize: touch ? 22 : 16, fontWeight: 800, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{tB !== null ? 'A ' : ''}{clock(unix0 + tA, 1)}</span>
      {tB !== null && <span data-testid="delta" style={{ fontFamily: FONTS.mono, fontSize: small, fontWeight: 700, color: t.accent, whiteSpace: 'nowrap' }}>A−B {signed(tA - tB, 2)} s</span>}
    </div>
  );
  const scrubEl = (
    <div data-testid="scrubber" role="slider" aria-label="Scrub" aria-valuemin={0} aria-valuemax={Math.round(s1 - s0)} aria-valuenow={Math.round(tA - s0)}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); scrub(e); }} onPointerMove={scrub}
      style={{ flexGrow: 1, position: 'relative', height: scrubH, margin: touch ? 0 : '0 8px', cursor: 'pointer', minWidth: 80, touchAction: 'none' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: mid - trackH / 2, height: trackH, background: t.line }} />
      <div style={{ position: 'absolute', left: 0, width: `${frac(tA) * 100}%`, top: mid - trackH / 2, height: trackH, background: t.accent }} />
      {events.map((e) => {
        const h = (e.kind === 'near_stall' || e.kind === 'stall' ? 22 : 18) + (touch ? 6 : 0);
        return <div key={e.id} data-tick={e.kind} title={`${clock(e.unix)} ${e.title}`}
          style={{ position: 'absolute', left: `${frac(e.t - origin) * 100}%`, top: mid - h / 2, width: touch ? 5 : 4, height: h, background: tickColour(t, e) }} />;
      })}
      <div style={{ position: 'absolute', left: `${frac(tA) * 100}%`, top: 0, bottom: 0, width: touch ? 5 : 3, marginLeft: touch ? -2 : 0, background: t.livePoint }} />
    </div>
  );
  const buttonsEl = (
    <>
      <button type="button" aria-label="Previous event" title="Previous event ([)" disabled={live} onClick={() => stepEvent(-1)} style={btn({ disabled: live })}>‹ Event</button>
      <button type="button" aria-label="Next event" title="Next event (])" disabled={live} onClick={() => stepEvent(1)} style={btn({ disabled: live })}>Event ›</button>
      <button type="button" aria-pressed={live} onClick={goLive} style={btn({ pressed: live })}>{touch ? 'Live' : 'Live (L)'}</button>
      <button type="button" onClick={() => setPicker('open')} style={btn()}>{touch ? 'Open' : 'Open (O)'}</button>
      <button type="button" disabled={live} onClick={() => (model.overlayName ? void setOverlay(null) : setPicker('compare'))} style={btn({ disabled: live })}>
        {model.overlayName ? 'Remove compare' : touch ? 'Compare' : 'Compare (C)'}
      </button>
    </>
  );
  const clip: CSSProperties = touch ? { display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } : { whiteSpace: 'nowrap' };
  const nameEl = <span data-testid="drive-name" style={{ fontFamily: FONTS.mono, fontSize: touch ? TYPE.body : TYPE.label, color: t.fg, fontWeight: 700, ...clip }}>{drive.info.name}</span>;
  const lengthEl = <span style={clip}>{live ? (touch ? `last ${LIVE_WINDOW_S} s` : `last ${LIVE_WINDOW_S} s · O opens a drive`) : length(drive.info.durationS)}</span>;
  const second = (model.overlayName || note) ? (
    <>
      {model.overlayName && (
        <>
          <span style={{ width: 12, height: 12, background: t.rule, display: 'inline-block', flexShrink: 0 }} />
          <span data-testid="overlay-note" style={{ minWidth: 0 }}>{model.overlayName} {signed(model.overlayOffset, 2)} s on {ALIGN_SHORT[model.align as AlignHow] ?? model.align}</span>
          <select aria-label="Line the second drive up on" value={model.align} onChange={(e) => alignOverlay(e.target.value as AlignHow)}
            style={{ height: hit, boxSizing: 'border-box', padding: '0 8px', background: t.sunk, color: t.fg, border: `2px solid ${t.rule}`, fontSize: touch ? TYPE.body : TYPE.label, fontWeight: 700, fontFamily: FONTS.sans }}>
            {ALIGNMENTS.map(([k, label]) => <option key={k} value={k}>line up on {label}</option>)}
          </select>
          <button type="button" aria-label="Slide it 0.1 s earlier" onClick={() => act((m) => m.nudgeOverlay(-0.1))} style={btn()}>‹ 0.1 s</button>
          <button type="button" aria-label="Slide it 0.1 s later" onClick={() => act((m) => m.nudgeOverlay(0.1))} style={btn()}>0.1 s ›</button>
        </>
      )}
      {note && <span style={{ color: t.warn }}>{note}</span>}
    </>
  ) : null;
  const infoRow: CSSProperties = { flexShrink: 0, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: `3px ${ch.pad + 2}px`, fontSize: small, fontWeight: 600, color: t.fg2, minHeight: 22 };
  const bandRow: CSSProperties = { display: 'flex', alignItems: 'center', gap: touch ? 10 : 8, padding: `6px ${ch.pad + 2}px` };

  return (
    <div style={{ position: 'relative', flexGrow: 1, minHeight: 0, display: 'flex', flexDirection: 'column', background: t.bg, color: t.fg, fontFamily: FONTS.sans }}>
      {/* transport */}
      <div style={{ flexShrink: 0, background: panelFill(t), borderBottom: `1px solid ${t.line}` }}>
        {touch ? (
          <>
            <div style={bandRow}>
              {playEl}{speedEl}{clockEl}
              <div style={{ flex: '1 1 0', minWidth: 0, fontSize: small, fontWeight: 600, color: t.fg2, lineHeight: 1.25 }}>{nameEl}{lengthEl}</div>
              {buttonsEl}
            </div>
            <div style={{ ...bandRow, paddingTop: 0 }}>{scrubEl}</div>
          </>
        ) : (
          <div style={bandRow}>
            {playEl}{speedEl}{clockEl}{scrubEl}
            {!compact && <span style={{ fontSize: TYPE.tiny, fontWeight: 600, color: t.fg2, whiteSpace: 'nowrap' }}>◀ ▶ step 0.1 s</span>}
            {buttonsEl}
          </div>
        )}
      </div>

      {/* what is open, the second drive */}
      {touch
        ? second && <div style={infoRow}>{second}</div>
        : <div style={infoRow}>{nameEl}{lengthEl}{second}</div>}

      <div style={{ flexGrow: 1, minHeight: 0, display: 'flex', gap, padding: ch.pad, paddingTop: touch ? ch.pad : 2 }}>
        {/* map, g-g, this pull */}
        <div style={{ width: leftW, flexShrink: 0, display: 'flex', flexDirection: 'column', gap, minHeight: 0 }}>
          <figure style={{ ...box, margin: 0, flex: '1 1 0', position: 'relative' }}>
            <ReplayMap drive={drive} theme={t} cursorT={now} events={events} colourBy={colourBy} onColourBy={setColourBy}
              onPick={(tt) => setCursor(tt - origin)} />
          </figure>
          <div style={{ height: bottomH, flexShrink: 0, display: 'flex', gap }}>
            <figure style={{ ...box, margin: 0, aspectRatio: '1', height: '100%' }}>
              <GG drive={drive} t={now} theme={t} />
            </figure>
            {/* the words scroll if they must; the button under them is always whole */}
            <div data-testid="this-pull" style={{ ...box, flex: '1 1 0', minWidth: 0, overflow: 'hidden', padding: compact ? '4px 8px' : touch ? '6px 8px' : '7px 10px',
              display: 'flex', flexDirection: 'column', gap: compact ? 2 : 5 }}>
              <div style={{ flex: '1 1 0', minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: compact ? 2 : touch ? 3 : 5 }}>
                <div style={{ ...caps, flexShrink: 0 }}>THIS PULL</div>
                <div data-testid="pull" style={{ flexShrink: 0, fontSize: small, fontWeight: 600, lineHeight: 1.2, color: t.fg2 }}>
                  {pull
                    ? `${Number.isFinite(pull.gear) ? `${ordinal(pull.gear)} gear · ` : ''}${num(pull.rpm0)} → ${num(pull.rpm1)} rpm · ${pull.tpsMean > 85 ? 'full' : 'part'} throttle ${num(pull.tpsMean)} %`
                    : 'Not on the throttle here.'}
                </div>
                <div style={{ flexShrink: 0, fontFamily: FONTS.mono, fontSize: compact ? 15 : touch ? 17 : 18, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                  {Number.isFinite(torque) ? `${num(torque)} N·m · ${num(torqueToHp(torque, rpmNow))} hp` : '—'}
                </div>
                <div style={{ flexShrink: 0, fontSize: small, fontWeight: 600, lineHeight: 1.2, color: t.fg2 }}>{Number.isFinite(rpmNow) ? `at ${num(rpmNow)} rpm, now (modelled)` : ''}</div>
              </div>
              <button type="button" onClick={() => openInPower(drive.info.name, pull?.t0 ?? now - 5, pull?.t1 ?? now + 5)}
                style={{ ...btn(), whiteSpace: 'normal', lineHeight: 1.1, ...(touch ? { padding: '0 6px', fontSize: 15 } : {}) }}>{touch ? 'Open in Power' : 'Open in Power (F5)'}</button>
            </div>
          </div>
        </div>

        {/* lanes and calculated readouts */}
        <div style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap }}>
          <figure style={{ ...box, margin: 0, flex: '1 1 0' }}>
            <Lanes model={model} drive={drive} lanes={lanes} events={events} theme={t} window={model.window}
              cursorA={tA} cursorB={tB} overlayKey={overlayKey}
              onCursor={(tt, which) => setCursor(tt, which)} onZoom={(f, around) => act((m) => m.zoom(f, around))}
              onPan={(f) => act((m) => m.pan(f))} onRemove={(id) => setLanes((ls) => ls.filter((l) => l.id !== id))} />
          </figure>
          <div data-testid="calc" style={{ flexShrink: 0, display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: compact ? 4 : 6 }}>
            {CALC.map((c) => {
              const meta = channelMeta(c, drive);
              return (
                <button key={c} type="button" title="Click to add as a lane" onClick={() => addLane(c)}
                  style={{ ...panelStyle(t, { cut: 10 }), minHeight: hit, padding: compact ? '2px 8px' : '4px 10px', textAlign: 'left', cursor: 'pointer', fontFamily: FONTS.sans,
                    display: 'flex', flexDirection: 'column', justifyContent: 'center', touchAction: 'manipulation' }}>
                  <div style={{ fontSize: small, fontWeight: 700, color: t.fg2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{meta.label}</div>
                  <div data-calc={c} style={{ fontFamily: FONTS.mono, fontSize: touch ? 20 : compact ? 14 : 17, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, whiteSpace: 'nowrap' }}>{valueText(meta, at(c))}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* every sensor at the cursor */}
        <aside style={{ ...box, width: asideW, flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '7px 10px 5px', borderBottom: `1px solid ${t.line}`, display: 'flex', flexWrap: 'wrap', columnGap: 8, justifyContent: 'space-between', alignItems: 'baseline', flexShrink: 0 }}>
            <span style={caps}>ALL SENSORS AT CURSOR</span>
            <span style={{ fontSize: small, fontWeight: 600, color: t.fg2 }}>click = add lane</span>
          </div>
          <div style={{ flexGrow: 1, minHeight: 0, overflowY: 'auto', padding: '4px 8px 8px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {GROUPS.filter((g) => g.key !== 'calc').map((g) => {
              const rows = Object.keys(drive.series).filter((c) => channelMeta(c, drive).group === g.key && drive.series[c]!.t.length);
              if (!rows.length) return null;
              return (
                <div key={g.key} data-group={g.key}>
                  <div style={{ ...caps, color: t.accent, padding: '4px 0 3px' }}>{g.title}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: 6, rowGap: 2 }}>
                    {rows.map((c) => {
                      const meta = channelMeta(c, drive);
                      const on = lanes.some((l) => l.id === c || l.extra === c);
                      return (
                        <button key={c} type="button" data-sensor={c} onClick={() => addLane(c)} aria-pressed={on}
                          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0, minHeight: hit, boxSizing: 'border-box', border: 0,
                            borderLeft: `3px solid ${on ? t.accent : 'transparent'}`, borderBottom: `1px solid ${t.line}`, padding: '2px 6px',
                            background: on ? t.sunk : 'transparent', color: t.fg, cursor: 'pointer', fontFamily: FONTS.sans, textAlign: 'left', touchAction: 'manipulation' }}>
                          <span style={{ fontSize: small, fontWeight: 600, lineHeight: 1.15, color: on ? t.accent : t.fg2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>{meta.label}</span>
                          <span style={{ fontFamily: FONTS.mono, fontSize: touch ? TYPE.body : TYPE.label, fontWeight: 700, lineHeight: 1.15, whiteSpace: 'nowrap' }}>{valueText(meta, at(c))}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
      {pickerEl}
    </div>
  );
}
