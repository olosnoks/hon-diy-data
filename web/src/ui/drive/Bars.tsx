/**
 * F2 bars, as two panels in the Map view's look (accent rail, cut corner, a
 * big mono readout over a thin bar, the title always whole): rpm vs idle target, and the launch
 * margin: rpm − idle target on a −300…+700 rpm scale, red below −150, yellow
 * −150…0 (desktop tiles.py IdleBar "launch"), with the low of the last launch
 * under it. The bar fills from the target to the rpm; a readout in a warning
 * or an alarm fills with its colour and gets its shape (triangle, octagon);
 * no fresh rpm hatches the bar and hides its bands. With the engine off
 * (rpm 50 or less) the launch margin is not a warning.
 */
import { useSyncExternalStore, type ReactNode } from 'react';
import { useSession } from '../../core/session';
import { FONTS, type Theme } from '../theme';
import { formatNumber } from '../shell/format';
import { useTheme } from '../shell/useTheme';
import { idleFrac, IDLE_HI, IDLE_LO, STALL_ZONE } from '../live/IdleBar';
import { hatch } from '../live/marks';
import { INK, levelColours, panelStyle, TYPE, useChrome, type Level } from '../kit';
import { LAUNCH0, LAUNCH_HI, LAUNCH_LO, LAUNCH_RED, signedRpm, stepLaunch, type LaunchState } from './launch';

const fresh = (s: ReturnType<typeof useSession.getState>, n: string) => (s.channels[n]?.fresh ? s.channels[n]!.value : null);

/** Warn = triangle, alarm = octagon (the shape beside a filled readout; the words say the rest). */
function Shape({ level, size, color }: { level: 1 | 2; size: number; color: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 16 16" style={{ flexShrink: 0, alignSelf: 'center' }}>
      {level === 2 ? <polygon points="5,0 11,0 16,5 16,11 11,16 5,16 0,11 0,5" fill={color} /> : <polygon points="8,0 16,15 0,15" fill={color} />}
    </svg>
  );
}

/** A dimmed band of the bar's bed (the tach's shift and red bands): from..to are 0..1. */
function Band({ from, to, color }: { from: number; to: number; color: string }) {
  return <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${from * 100}%`, width: `${(to - from) * 100}%`, background: color, opacity: 0.75 }} />;
}

/** The lit part of the bar: from the target (`zero`) to the value, both 0..1. */
function Fill({ zero, frac, color }: { zero: number; frac: number; color: string }) {
  return <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${Math.min(zero, frac) * 100}%`, width: `${Math.abs(frac - zero) * 100}%`, background: color }} />;
}

/** A line across the bar at `frac` (the target, the last launch's low). */
function Tick({ frac, color, title }: { frac: number; color: string; title?: string }) {
  return <div title={title} style={{ position: 'absolute', left: `calc(${frac * 100}% - 2px)`, top: -5, bottom: -5, width: 4, background: color }} />;
}

function Frame({ t, title, right, level = 0, stale, children, foot, under, testid, long }: {
  t: Theme; title: string; right: string; level?: Level; stale?: boolean; children: ReactNode; foot: ReactNode; under?: ReactNode; testid: string;
  /** a long readout ("1209 / 5330 · -4121"): one size down on touch, so the whole title fits beside it */
  long?: boolean;
}) {
  const ch = useChrome();
  const c = levelColours(t, level, 'transparent');
  const size = ch.touch ? (long ? 24 : TYPE.value) : 24;
  return (
    <section data-testid={testid} data-level={level || undefined}
      style={{ ...panelStyle(t, { rail: level === 2 ? t.alarm : level === 1 ? t.warn : undefined }), flex: '1 1 0', padding: `${ch.pad}px 16px ${ch.pad}px 12px`, display: 'flex', flexDirection: 'column', gap: 7 }}>
      {/* the title is never cut: if the readout leaves it no room, the readout drops to its own line under it */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: 10, rowGap: 2, minWidth: 0 }}>
        <span data-testid={`${testid}-title`} style={{ fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', color: t.fg2, whiteSpace: 'nowrap', flexShrink: 0 }}>{title}</span>
        {/* the chip's padding and the shape's place are always there, so a warning never moves or wraps the readout */}
        <span style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexShrink: 0, marginLeft: 'auto', padding: '1px 8px', background: level ? c.bg : undefined, color: c.ink }}>
          {level > 0 ? <Shape level={level as 1 | 2} size={Math.round(size * 0.6)} color={c.ink} /> : <span aria-hidden style={{ width: Math.round(size * 0.6), flexShrink: 0 }} />}
          <span data-testid={`${testid}-readout`} style={{ fontFamily: FONTS.mono, fontSize: size, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>{right}</span>
        </span>
      </div>
      <div data-stale={stale || undefined} style={{ position: 'relative', height: ch.touch ? 14 : 12, margin: '5px 0', flexShrink: 0, background: stale ? hatch(t.line, t.bg) : t.line }}>{children}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: TYPE.label, color: t.fg2, fontWeight: 600 }}>{foot}</div>
      {under}
    </section>
  );
}

export function IdleTargetBar() {
  const t = useTheme();
  const rpm = useSession((s) => fresh(s, 'rpm'));
  const target = useSession((s) => fresh(s, 'idle_target'));
  const diff = rpm !== null && target !== null ? Math.round(rpm) - Math.round(target) : null;
  const right = `${rpm === null ? '---' : Math.round(rpm)} / ${target === null ? '---' : Math.round(target)}${diff === null ? '' : ` · ${formatNumber(diff, 0, true)}`}`;
  // the engine is turning under the stall line (live/IdleBar)
  const inZone = rpm !== null && rpm > 50 && rpm < STALL_ZONE;
  return (
    <Frame t={t} testid="drive-idle-bar" title="RPM vs idle target" right={right} long level={inZone ? 1 : 0} stale={rpm === null}
      foot={<><span>{IDLE_LO}</span><span>yellow = stall zone</span><span>{IDLE_HI}</span></>}>
      {rpm !== null && <Band from={0} to={idleFrac(STALL_ZONE)} color={t.warn} />}
      {rpm !== null && target !== null && <Fill zero={idleFrac(target)} frac={idleFrac(rpm)} color={inZone ? t.warn : t.accent} />}
      {target !== null && <Tick frac={idleFrac(target)} color={t.fg2} />}
      {rpm !== null && <div style={{ position: 'absolute', left: `calc(${idleFrac(rpm) * 100}% - 4px)`, top: -6, bottom: -6, width: 8, boxSizing: 'border-box', background: t.fg, border: `1px solid ${INK}` }} />}
    </Frame>
  );
}

/** Where a margin (rpm − idle target) sits on the −300…+700 scale, 0..1. */
export const mFrac = (m: number) => Math.min(1, Math.max(0, (m - LAUNCH_LO) / (LAUNCH_HI - LAUNCH_LO)));

/*
 * The launch tracker runs from the first time F2 is shown and keeps running
 * while other screens are up, so a launch made on F1 still shows its low.
 */
let tracker: LaunchState = LAUNCH0;
let unsubscribe: (() => void) | null = null;
const listeners = new Set<() => void>();

function feed(s: ReturnType<typeof useSession.getState>): void {
  const rpm = s.channels.rpm;
  if (!rpm) return;
  const next = stepLaunch(tracker, { t: rpm.t, rpm: fresh(s, 'rpm'), vss: fresh(s, 'vss'), target: fresh(s, 'idle_target') });
  if (next === tracker) return;
  const visible = next.last !== tracker.last || next.active !== tracker.active;
  tracker = next;
  if (visible) listeners.forEach((l) => l());
}

function subscribeLaunch(listener: () => void): () => void {
  if (!unsubscribe) {
    feed(useSession.getState());
    unsubscribe = useSession.subscribe((s, prev) => { if (s.channels !== prev.channels) feed(s); });
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Forget the launches seen (tests, a new drive). */
export function resetLaunch(): void {
  unsubscribe?.();
  unsubscribe = null;
  tracker = LAUNCH0;
}

/** The launch tracker's state; re-renders when a launch starts or ends. */
export function useLaunch(): LaunchState {
  return useSyncExternalStore(subscribeLaunch, () => tracker);
}

/** "last launch low 462 rpm" (or the stall, or none yet). */
export function launchLowText(low: number | null): string {
  if (low === null) return 'no launch yet';
  if (low === 0) return 'last launch: STALLED';
  return `last launch low ${Math.round(low)} rpm`;
}

export function LaunchMarginBar() {
  const t = useTheme();
  const rpm = useSession((s) => fresh(s, 'rpm'));
  const target = useSession((s) => fresh(s, 'idle_target'));
  const launch = useLaunch();
  const margin = rpm !== null && target !== null ? Math.round(rpm) - Math.round(target) : null;
  // engine off (key on, not turning): a margin far below target is not a launch going wrong
  const level: Level = margin === null || rpm === null || rpm <= 50 ? 0 : margin < LAUNCH_RED ? 2 : margin < 0 ? 1 : 0;
  const right = margin === null ? '---' : `${signedRpm(margin)} rpm`;
  const low = launch.last;
  const lowMargin = low !== null && low > 0 && target !== null ? low - target : null;
  const stalled = low === 0;
  return (
    <Frame t={t} testid="launch-margin" title="Launch margin" right={right} level={level} stale={margin === null}
      foot={<><span>{signedRpm(LAUNCH_LO)}</span><span>target</span><span>{signedRpm(LAUNCH_HI)}</span></>}
      under={(
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, alignSelf: 'flex-start', maxWidth: '100%', padding: stalled ? '1px 8px' : undefined,
          background: stalled ? t.alarm : undefined, color: stalled ? t.onAlarm : t.fg }}>
          {stalled && <Shape level={2} size={13} color={t.onAlarm} />}
          <span data-testid="launch-low" style={{ fontFamily: FONTS.mono, fontSize: TYPE.body, fontWeight: 800, whiteSpace: 'nowrap' }}>{launchLowText(low)}</span>
        </div>
      )}>
      {margin !== null && <Band from={0} to={mFrac(LAUNCH_RED)} color={t.alarm} />}
      {margin !== null && <Band from={mFrac(LAUNCH_RED)} to={mFrac(0)} color={t.warn} />}
      {margin !== null && <Fill zero={mFrac(0)} frac={mFrac(margin)} color={level === 2 ? t.alarm : level === 1 ? t.warn : t.accent} />}
      <Tick frac={mFrac(0)} color={t.fg2} />
      {lowMargin !== null && <Tick frac={mFrac(lowMargin)} color={t.livePoint} title="last launch low" />}
      {margin !== null && (
        <div data-testid="launch-marker" style={{ position: 'absolute', left: `calc(${mFrac(margin) * 100}% - 4px)`, top: -6, bottom: -6, width: 8, boxSizing: 'border-box',
          background: margin < 0 ? t.bg : t.fg, border: margin < 0 ? `2px solid ${t.fg}` : `1px solid ${INK}` }} />
      )}
    </Frame>
  );
}
