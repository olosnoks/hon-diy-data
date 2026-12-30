/**
 * The rest of the frame every screen shares (desktop chrome.py): the stall
 * banner laid over the top of the screen under the top bar, and the bottom
 * strip with the worst alarm and warning, a passing message or the link
 * summary, the yellow SIMULATOR badge, and the key hints (hidden on touch and
 * compact sizes).
 *
 * 0.4.0 look (ui/kit): the strip is useChrome().stripH high (26 when compact),
 * a sunk bar under a hairline; the alarm and the warning fill with their
 * colour and end in a slanted cut (a warning after an alarm starts with the
 * same slant). The banner sits at useChrome().topH and grows on touch so its
 * two buttons are a full finger high (bannerHeight; the Map view moves its
 * numbers down by it); the Enter and Esc keycaps show only with a mouse.
 */
import { useEffect, useState, type CSSProperties } from 'react';
import { useSession, type ActiveAlarm } from '../../core/session';
import { chromeFor, TYPE, useChrome } from '../kit';
import { FONTS } from '../theme';
import { COMPACT_BELOW, useStageSize } from './Stage';
import { useTheme } from './useTheme';

/** The strip with a mouse (on touch it is useChrome().stripH). */
export const STRIP_H = chromeFor(false).stripH;
export const STRIP_H_COMPACT = 26;
export const BANNER_H = 44;
/** The stall banner's height for a control height `hit` (useChrome().hit): BANNER_H with a mouse, taller on touch. */
export function bannerHeight(hit: number): number {
  return Math.max(BANNER_H, hit + 8);
}
export const KEY_HINTS = 'Space mark · F1–F8 screens · F9 theme · Esc acknowledge';

const OCTAGON = 'M7,1 L17,1 L23,7 L23,17 L17,23 L7,23 L1,17 L1,7 Z';
const TRIANGLE = 'M12,2 L23,22 L1,22 Z';

function Shape({ d, color, size }: { d: string; color: string; size: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path d={d} fill={color} />
    </svg>
  );
}

function Keycap({ text, color }: { text: string; color: string }) {
  return <span style={{ fontFamily: FONTS.mono, fontSize: TYPE.tiny, fontWeight: 700, border: `1.5px solid ${color}`, padding: '0 5px', lineHeight: '17px' }}>{text}</span>;
}

/**
 * The alarm bar over the top of the screen, under the top bar (content does not move): "STALL 23:03:07", the cause,
 * Open in Replay (Enter), Dismiss (Esc). BANNER_H high with a mouse; on touch it grows to hold buttons `hit` high.
 */
export function StallBannerBar() {
  const t = useTheme();
  const ch = useChrome();
  const banner = useSession((s) => s.stallBanner);
  if (!banner) return null;
  const hit = ch.hit;
  const h = bannerHeight(hit);
  const btn: CSSProperties = {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: hit, minWidth: hit, boxSizing: 'border-box',
    padding: `0 ${ch.touch ? 18 : 12}px`, cursor: 'pointer', flexShrink: 0, touchAction: 'manipulation',
    fontFamily: FONTS.sans, fontSize: ch.touch ? TYPE.title : 14, fontWeight: 800, whiteSpace: 'nowrap',
  };
  return (
    <div role="alert" data-testid="stall-banner"
      style={{ position: 'absolute', left: 0, right: 0, top: ch.topH, height: h, zIndex: 30, display: 'flex', alignItems: 'center', gap: ch.touch ? 14 : 12,
        padding: `0 ${ch.touch ? 10 : 8}px 0 12px`, background: t.alarm, color: t.onAlarm, fontFamily: FONTS.sans, boxSizing: 'border-box',
        borderLeft: `4px solid ${t.onAlarm}`, boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.28)' }}>
      <Shape d={OCTAGON} color={t.onAlarm} size={ch.touch ? 28 : 22} />
      <span style={{ fontFamily: FONTS.mono, fontSize: ch.touch ? 22 : 18, fontWeight: 800, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{banner.title}</span>
      <span data-testid="stall-cause" style={{ fontSize: ch.touch ? TYPE.title : TYPE.body, fontWeight: 700, flex: '1 1 0', minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{banner.cause}</span>
      <button type="button" onClick={() => useSession.getState().openStallBanner()}
        style={{ ...btn, background: t.panel, color: t.alarm, border: `2px solid ${t.panel}` }}>
        Open in Replay {!ch.touch && <Keycap text="Enter" color={t.alarm} />}
      </button>
      <button type="button" onClick={() => useSession.getState().dismissStallBanner()}
        style={{ ...btn, background: 'transparent', color: t.onAlarm, border: `2px solid ${t.onAlarm}` }}>
        Dismiss {!ch.touch && <Keycap text="Esc" color={t.onAlarm} />}
      </button>
    </div>
  );
}

/** "{message} (+N)" for the first of a severity (desktop AlarmStrip.sync). */
export function worst(alarms: ActiveAlarm[], level: ActiveAlarm['level']): string {
  const rows = alarms.filter((a) => a.level === level);
  if (!rows.length) return '';
  return rows[0]!.message + (rows.length > 1 ? `  (+${rows.length - 1})` : '');
}

function useNow(until: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (until === null) return;
    const left = until - Date.now();
    if (left <= 0) return;
    const id = setTimeout(() => setNow(Date.now()), left + 20);
    return () => clearTimeout(id);
  }, [until]);
  return until === null ? now : Math.max(now, Date.now());
}

/** The slanted end of a filled piece of the strip (the kit's cut corner, on a bar this low). */
const SLANT = 'polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)';
/** The same, starting with the slant of the piece before it (the warning after the alarm). */
const SLANT_BOTH = 'polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%)';

/** The bottom strip (desktop AlarmStrip). */
export function BottomStrip() {
  const t = useTheme();
  const ch = useChrome();
  const stage = useStageSize();
  const compact = stage.height < COMPACT_BELOW;
  const coarse = ch.touch;
  const alarms = useSession((s) => s.alarms);
  const message = useSession((s) => s.message);
  const info = useSession((s) => s.linkInfo);
  const demo = useSession((s) => s.demo);
  const simulated = useSession((s) => s.ecu.simulated && s.ecu.state !== 'stopped');
  const now = useNow(message?.untilMs ?? null);
  const h = compact ? STRIP_H_COMPACT : ch.stripH;
  const alarm = worst(alarms, 'alarm');
  const warn = worst(alarms, 'warn');
  const said = message && message.untilMs > now ? message.text : '';
  const hints = !compact && !coarse;
  const text = compact ? TYPE.label : coarse ? TYPE.body : 14;
  const small = compact ? TYPE.tiny : TYPE.label;
  const icon = compact ? 13 : coarse ? 18 : 16;
  const fill = (bg: string, fg: string): CSSProperties => ({
    display: 'flex', alignItems: 'center', gap: 8, height: '100%', padding: '0 20px 0 12px', background: bg, color: fg, boxSizing: 'border-box', clipPath: SLANT,
    fontSize: text, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, flexShrink: 1,
  });
  return (
    <footer data-testid="bottom-strip"
      style={{ height: h, flexShrink: 0, display: 'flex', alignItems: 'stretch', background: t.sunk, borderTop: `1px solid ${t.line}`,
        color: t.fg, fontFamily: FONTS.sans, boxSizing: 'border-box', minWidth: 0 }}>
      {alarm && (
        <span data-testid="strip-alarm" style={fill(t.alarm, t.onAlarm)}>
          <Shape d={OCTAGON} color={t.onAlarm} size={icon} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{alarm}</span>
        </span>
      )}
      {warn && (
        <span data-testid="strip-warn" style={{ ...fill(t.warn, t.onWarn), ...(alarm ? { marginLeft: -10, paddingLeft: 22, clipPath: SLANT_BOTH } : {}) }}>
          <Shape d={TRIANGLE} color={t.onWarn} size={icon} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{warn}</span>
        </span>
      )}
      {!alarm && !warn && (
        <span data-testid="strip-ok" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px 0 8px', borderLeft: `4px solid ${t.ok}`, fontSize: text, fontWeight: 800, whiteSpace: 'nowrap', flexShrink: 0 }}>
          <span aria-hidden style={{ width: 9, height: 9, background: t.ok, display: 'inline-block' }} />
          No active alarms
        </span>
      )}
      <span data-testid={said ? 'strip-message' : 'strip-info'}
        style={{ flex: '1 1 0', minWidth: 0, alignSelf: 'center', padding: '0 12px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          ...(said ? { fontSize: text, fontWeight: 700, color: t.fg } : { fontFamily: FONTS.mono, fontSize: small, fontWeight: 500, color: t.fg2, textAlign: 'right' }) }}>
        {said || info}
      </span>
      {(simulated || demo) && (
        <span data-testid="sim-badge" title="Data from the built-in simulator, not a car"
          style={{ alignSelf: 'center', margin: '0 8px', padding: '1px 7px', fontFamily: FONTS.mono, fontSize: small, fontWeight: 800, letterSpacing: 1,
            color: t.onWarn, background: t.warn, whiteSpace: 'nowrap', flexShrink: 0 }}>
          {simulated ? 'SIMULATOR' : 'DEMO DATA'}
        </span>
      )}
      {hints && (
        <span data-testid="key-hints" style={{ alignSelf: 'center', padding: '0 10px', borderLeft: `1px solid ${t.line}`, fontFamily: FONTS.mono, fontSize: TYPE.label, fontWeight: 500, color: t.fg2, whiteSpace: 'nowrap', flexShrink: 0 }}>
          {KEY_HINTS}
        </span>
      )}
    </footer>
  );
}
