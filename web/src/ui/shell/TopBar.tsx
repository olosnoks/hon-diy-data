/**
 * The top bar, on every screen: the SKONDATA wordmark, the F1-F8 screens as
 * tabs (the chosen one filled with the accent; on a touch screen the name
 * alone, larger), then the always-on status as small sunk pills: ECU link
 * and read rate, REC, stall catcher, drives to send, CYD black box. On the
 * right the theme toggle (◐ F9; on touch the half disc alone) and the accent MARK button (Space), wider on
 * touch. The bar is useChrome().topH high; tabs, pills and MARK are kept
 * tight so the ECU read rate fits at 1280 touch and 1366 with a mouse; the
 * status drops detail until it fits (FIT_LEVELS).
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { isNativeApp } from '../../platform/native';
import { SCREENS, useSession, type CydStatus, type EcuStatus, type StallStatus } from '../../core/session';
import type { Theme } from '../theme';
import { FONTS } from '../theme';
import { cydConnectAction } from './actions';
import { mmss, rate } from './format';
import { useStageSize } from './Stage';
import { useTheme } from './useTheme';
import { TYPE, useChrome } from '../kit';

/** Below this stage width (design px) the bar tightens: a 1024 x 600 head unit gets a 1140 px wide stage. */
export const NARROW_BELOW = 1300;

/** The bar's height with a mouse; on touch it is useChrome().topH. */
export const TOPBAR_H = 40;

/**
 * How much of the status is left out to make the bar fit (desktop TopBar._fit:
 * the figures go first, the REC clock last of them, then whole items from the
 * right): 1 short stall text, 2 no ECU rate / errors, 3 no REC clock, 4 no CYD
 * chip, 5 no stall text.
 */
export const FIT_LEVELS = 5;

type Lamp = 'square' | 'dot' | 'ring' | 'hollow';

function LampIcon({ shape, color }: { shape: Lamp; color: string }) {
  const base: CSSProperties = { width: 9, height: 9, display: 'inline-block', flexShrink: 0 };
  if (shape === 'square') return <span aria-hidden style={{ ...base, background: color }} />;
  if (shape === 'dot') return <span aria-hidden style={{ ...base, background: color, borderRadius: '50%' }} />;
  if (shape === 'ring') return <span aria-hidden style={{ ...base, border: `2px solid ${color}`, borderRadius: '50%' }} />;
  return <span aria-hidden style={{ ...base, border: `1px solid ${color}` }} />;
}

/** A status chip: lamp + text (+ mono figures). `bad` = filled with the alarm colour (desktop chrome.py "bad"). */
export interface Chip { text: string; color: string; shape: Lamp; figures?: string[]; bad?: boolean }

export function ecuChip(ecu: EcuStatus, t: Theme): Chip {
  const sim = ecu.simulated ? ' SIM' : '';
  // "N err" once the poller has counted errors (desktop source_chip)
  const err = ecu.errors > 0 ? [`${ecu.errors} err`] : [];
  switch (ecu.state) {
    case 'ok':
      return { text: `ECU${sim}${ecu.obd2 ? ' OBD2' : ''}`, figures: [rate(ecu.rateHz), ...err], color: t.ok, shape: 'square' };
    case 'iso_only':
      return { text: `ECU${sim} OBD2 only`, figures: err, color: t.warn, shape: 'square' };
    case 'connecting':
      return { text: `ECU${sim} ${ecu.detail || 'connecting'}`, color: t.warn, shape: 'square' };
    case 'error':
      // silent / port lost: the alarm-filled chip
      return { text: `ECU ${ecu.detail || 'no reply'}`, figures: err, color: t.onAlarm, shape: 'square', bad: true };
    default:
      return { text: 'ECU off', color: t.comment, shape: 'hollow' };
  }
}

export function stallText(st: StallStatus, short = false): { text: string; hot: boolean } {
  switch (st.state) {
    case 'armed': return { text: short ? 'Stall armed' : 'Stall catcher armed', hot: false };
    case 'standby': return { text: short ? 'Stall waits' : 'Stall catcher waits for engine', hot: false };
    case 'saving': return { text: short ? `STALL +${Math.round(st.postLeftS)} s` : `STALL CAUGHT, saving +${Math.round(st.postLeftS)} s`, hot: true };
    case 'triggered': return { text: 'STALL CAUGHT', hot: true };
    default: return { text: short ? 'Stall off' : 'Stall catcher off', hot: false };
  }
}

export function cydChip(cyd: CydStatus, t: Theme): Chip & { title: string } {
  const bits = [
    cyd.mode !== 'off' ? `link ${cyd.mode}` : '',
    cyd.sdLogging ? 'SD log on' : '',
    cyd.mapMatch === true ? 'map matches' : cyd.mapMatch === false ? 'MAP MISMATCH' : '',
  ].filter(Boolean);
  const title = `CYD black box: ${cyd.state}${bits.length ? ' · ' + bits.join(' · ') : ''}`;
  if (cyd.state === 'ok') {
    const bad = cyd.mapMatch === false;
    return { text: bad ? 'CYD map mismatch' : 'CYD black box', color: bad ? t.warn : t.ok, shape: 'square', title };
  }
  if (cyd.state === 'connecting') return { text: 'CYD connecting', color: t.warn, shape: 'square', title };
  if (cyd.state === 'silent' || cyd.state === 'lost')
    return { text: cyd.state === 'lost' ? 'CYD port lost' : 'CYD silent', color: t.onAlarm, shape: 'square', title, bad: true };
  return { text: 'CYD off', color: t.comment, shape: 'hollow', title };
}

function useSecondTick(on: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [on]);
  return now;
}

/** A status item's button: the whole height of the bar is the target, the pill inside is what shows. */
const chipBtn: CSSProperties = {
  display: 'flex', alignItems: 'center', background: 'transparent', border: 0, color: 'inherit', fontFamily: 'inherit',
  padding: 0, cursor: 'pointer', fontSize: TYPE.label, fontWeight: 600, whiteSpace: 'nowrap', height: '100%', flexShrink: 0,
  touchAction: 'manipulation',
};

/** A small sunk pill; `fill` (the alarm colour) takes the place of the sunk fill. */
function pill(t: Theme, touch: boolean, fill?: string): CSSProperties {
  return {
    display: 'flex', alignItems: 'center', gap: 6, boxSizing: 'border-box', height: touch ? 34 : 26, padding: touch ? '0 8px' : '0 6px',
    background: fill ?? t.sunk, border: `1px solid ${fill ?? t.line}`, borderRadius: 3, whiteSpace: 'nowrap',
    fontSize: TYPE.label, lineHeight: 1,
  };
}

/** The chip's body: a sunk pill; a bad chip is filled with the alarm colour. */
function ChipBody({ c, t, touch }: { c: Chip; t: Theme; touch: boolean }) {
  return (
    <span data-bad={c.bad ? 'true' : undefined}
      style={{ ...pill(t, touch, c.bad ? t.alarm : undefined), color: c.bad ? t.onAlarm : t.fg, fontWeight: c.bad ? 800 : 600 }}>
      <LampIcon shape={c.shape} color={c.color} />
      {c.text}
      {c.figures?.map((f) => <span key={f} style={{ fontFamily: FONTS.mono, fontWeight: 700, letterSpacing: '-0.02em' }}>{' '}{f}</span>)}
    </span>
  );
}

/**
 * ◐ F9: the theme toggle, a tap target for the head unit. On touch there is no
 * F9 keycap (the radio has no such key) and the half disc is drawn, whole and
 * centred, since the radio's font cuts the ◐ glyph; the label and title carry the words.
 * With a mouse the ◐ glyph gets a full line's height so it is not cut.
 */
function ThemeButton({ t, narrow, hit, touch }: { t: Theme; narrow: boolean; hit: number; touch: boolean }) {
  const name = t.name === 'dracula' ? 'Dracula' : 'Darker';
  return (
    <button type="button" data-testid="theme-toggle" aria-label={`Theme: ${name}. F9 switches Dracula / Darker`}
      title={`Theme: ${name}. F9 switches Dracula / Darker`} onClick={() => useSession.getState().toggleTheme()}
      style={{ display: 'flex', alignItems: 'center', gap: 6, border: 0, borderLeft: `1px solid ${t.line}`, background: 'transparent', color: t.fg,
        padding: narrow ? '0 7px' : '0 10px', cursor: 'pointer', flexShrink: 0, minWidth: Math.max(44, hit), justifyContent: 'center', touchAction: 'manipulation' }}>
      {touch ? (
        <svg aria-hidden width={24} height={24} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }}>
          <circle cx={12} cy={12} r={9.5} fill="none" stroke={t.fg} strokeWidth={2} />
          <path d="M12 2.5 A9.5 9.5 0 0 0 12 21.5 Z" fill={t.fg} />
        </svg>
      ) : (
        <>
          <span aria-hidden style={{ fontSize: 15, lineHeight: '20px' }}>◐</span>
          <span style={{ fontFamily: FONTS.mono, fontSize: TYPE.tiny, fontWeight: 700, border: `1px solid ${t.rule}`, borderRadius: 2, padding: '0 4px', color: t.fg2 }}>F9</span>
        </>
      )}
    </button>
  );
}

export function TopBar() {
  const t = useTheme();
  const ch = useChrome();
  const touch = ch.touch;
  const screen = useSession((s) => s.screen);
  const setScreen = useSession((s) => s.setScreen);
  const ecu = useSession((s) => s.ecu);
  const cyd = useSession((s) => s.cyd);
  const stall = useSession((s) => s.stall);
  const rec = useSession((s) => s.recording);
  const marks = useSession((s) => s.marks.length);
  const unsent = useSession((s) => s.driveSend?.unsent ?? 0);
  const now = useSecondTick(rec.active);
  const stageW = useStageSize().width;
  const narrow = stageW < NARROW_BELOW;
  // fit: start from everything whenever what is shown changes, then drop until it fits
  const statusRef = useRef<HTMLDivElement>(null);
  const fitKey = `${ecu.state}|${ecu.errors > 0}|${ecu.detail ?? ''}|${stall.state}|${cyd.state}|${cyd.mapMatch}|${rec.active}|${unsent}|${Math.round(stageW)}|${touch}`;
  const [fitState, setFitState] = useState({ key: fitKey, level: 0 });
  const fit = fitState.key === fitKey ? fitState.level : 0;
  useLayoutEffect(() => {
    const el = statusRef.current;
    if (el && fit < FIT_LEVELS && el.scrollWidth > el.clientWidth + 1) setFitState({ key: fitKey, level: fit + 1 });
  });

  const e0 = ecuChip(ecu, t);
  const e = fit >= 2 ? { ...e0, figures: [] } : e0;
  const c = cydChip(cyd, t);
  const st = stallText(stall, narrow || fit >= 1);
  const elapsed = rec.active && rec.startedUnixMs !== null ? (now - rec.startedUnixMs) / 1000 : 0;
  const side = narrow ? '0 8px' : '0 10px';

  return (
    <header
      style={{
        display: 'flex', alignItems: 'stretch', height: ch.topH, flexShrink: 0, boxSizing: 'border-box',
        borderBottom: `1px solid ${t.line}`, background: t.panel, color: t.fg, fontFamily: FONTS.sans,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', padding: side, fontWeight: 800, fontSize: narrow ? 13.5 : touch ? 17 : 15,
        letterSpacing: '0.06em', borderLeft: `4px solid ${t.accent}`, borderRight: `1px solid ${t.line}`, flexShrink: 0 }}>
        SKONDATA
      </div>
      <nav role="tablist" aria-label="Screens" style={{ display: 'flex', alignItems: 'stretch', flexShrink: 0 }}>
        {SCREENS.map((s) => {
          const on = s.id === screen;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setScreen(s.id)}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: narrow ? 3 : 5, boxSizing: 'border-box',
                padding: touch ? (narrow ? '0 8px' : '0 10px') : narrow ? '0 6px' : '0 8px', border: 0,
                borderRight: `1px solid ${t.line}`, cursor: 'pointer', minWidth: Math.max(44, ch.hit), fontFamily: FONTS.sans,
                background: on ? t.accent : 'transparent', color: on ? t.onAccent : t.fg, touchAction: 'manipulation',
              }}
            >
              {/* no F key on a touch screen: the name alone, larger */}
              {!touch && <span style={{ fontFamily: FONTS.mono, fontSize: TYPE.tiny, fontWeight: 700, color: on ? t.onAccent : t.fg2 }}>{s.key}</span>}
              <span style={{ fontSize: touch ? 16 : TYPE.label, fontWeight: on ? 800 : 700 }}>{s.name}</span>
            </button>
          );
        })}
      </nav>
      <div style={{ flexGrow: 1 }} />
      <div ref={statusRef} data-fit={fit} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: narrow ? '0 6px' : '0 8px', minWidth: 0, overflow: 'hidden' }}>
        <button type="button" title="Connection (F8 Setup)" onClick={() => setScreen('setup')} style={chipBtn} data-testid="status-ecu">
          <ChipBody c={e} t={t} touch={touch} />
        </button>
        <button
          type="button"
          title={rec.active ? 'Stop recording (Ctrl+R)' : 'Start recording (Ctrl+R)'}
          onClick={() => (rec.active ? useSession.getState().stopRecording() : useSession.getState().startRecording())}
          style={chipBtn}
          data-testid="status-rec"
        >
          <span style={{ ...pill(t, touch), color: t.fg, fontWeight: rec.active ? 800 : 600, ...(rec.active ? { borderColor: t.alarm } : {}) }}>
            <LampIcon shape={rec.active ? 'dot' : 'ring'} color={rec.active ? t.alarm : t.comment} />
            {rec.active ? (
              fit >= 3 ? 'REC' : <>REC <span style={{ fontFamily: FONTS.mono, fontWeight: 700, letterSpacing: '-0.02em' }}>{mmss(elapsed)}</span></>
            ) : 'REC off'}
          </span>
        </button>
        {fit < 5 && <span
          data-testid="status-stall"
          style={{
            ...pill(t, touch, st.hot ? t.alarm : undefined), flexShrink: 0,
            color: st.hot ? t.onAlarm : t.fg, fontWeight: st.hot ? 800 : 600,
          }}
        >
          {st.text}
        </span>}
        {unsent > 0 && (
          <button type="button" title={`${unsent} drive${unsent === 1 ? '' : 's'} not sent to Google Drive yet`} style={chipBtn} data-testid="status-unsent"
            onClick={() => useSession.getState().openSetup('files')}>
            <ChipBody c={{ text: `${unsent} to send`, color: t.warn, shape: 'square' }} t={t} touch={touch} />
          </button>
        )}
        {fit < 4 && !(cyd.state === 'off' && isNativeApp()) && (     /* the radio app needs no CYD: no "CYD off" there */
          <button type="button" title={cyd.state === 'ok' || cyd.state === 'connecting' || !cydConnectAction() ? c.title : `${c.title} · click to connect`}
            onClick={() => {
              const go = cydConnectAction();
              if (go && cyd.state !== 'ok' && cyd.state !== 'connecting') void go().then((ok) => { if (!ok) setScreen('setup'); });
              else setScreen('setup');
            }} style={chipBtn} data-testid="status-cyd">
            <ChipBody c={c} t={t} touch={touch} />
          </button>
        )}
      </div>
      <ThemeButton t={t} narrow={narrow} hit={ch.hit} touch={touch} />
      <button
        type="button"
        title={`Mark this moment (Space) · ${marks} mark${marks === 1 ? '' : 's'}`}
        onClick={() => useSession.getState().mark()}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, border: 0, flexShrink: 0, fontFamily: FONTS.sans,
          background: t.accent, color: t.onAccent, padding: touch ? '0 14px' : narrow ? '0 8px' : '0 10px', minWidth: touch ? (narrow ? 96 : 104) : undefined,
          cursor: 'pointer', fontSize: touch ? 17 : TYPE.label, fontWeight: 800, letterSpacing: '0.04em', touchAction: 'manipulation',
        }}
      >
        MARK
        {/* no key on a touch screen, nor room for one on the head unit's narrow bar */}
        {!narrow && !touch && <span style={{ fontFamily: FONTS.mono, fontSize: TYPE.tiny, fontWeight: 700, border: `1.5px solid ${t.onAccent}`, padding: '0 4px' }}>Space</span>}
      </button>
    </header>
  );
}
