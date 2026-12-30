/**
 * RPM vs idle target (Idle control group): 500-1200 rpm drawn the way the
 * Map view draws its tach: a dark bed of short segments, lit up to the rpm in
 * the tach's colour, a white needle at the rpm and a grey line at the
 * target. The stall zone below 600 rpm is always yellow; when the rpm is in
 * it the whole zone is lit and the figure turns yellow too. Needle, target
 * and segments share one inset box, so the needle sits on the lit part's end.
 * Its height is layout.ts groupFrame().idleBar (64, or 33 on a short screen).
 * Every near-stall in the
 * 2026-11-26 drives went below 600 rpm
 * (docs/analysis/2026-11-26/drive-idle-control.md).
 */
import { useSession } from '../../core/session';
import { FONTS } from '../theme';
import { tachColour } from '../drive/tachcolour';
import { INK, TYPE } from '../kit';
import { formatNumber } from '../shell/format';
import { useTheme } from '../shell/useTheme';

export const IDLE_LO = 500;
export const IDLE_HI = 1200;
export const STALL_ZONE = 600;

export function idleFrac(rpm: number): number {
  return Math.min(1, Math.max(0, (rpm - IDLE_LO) / (IDLE_HI - IDLE_LO)));
}

/** The tach's segments (9 on, 4 off) in one colour; every layer starts at the bar's left so they line up. */
const segments = (colour: string) => `repeating-linear-gradient(90deg, ${colour} 0 9px, transparent 9px 13px)`;

export function IdleBar({ compact = false }: { compact?: boolean }) {
  const t = useTheme();
  const rpm = useSession((s) => (s.channels.rpm?.fresh ? s.channels.rpm.value : null));
  const target = useSession((s) => (s.channels.idle_target?.fresh ? s.channels.idle_target.value : null));
  const diff = rpm !== null && target !== null ? Math.round(rpm) - Math.round(target) : null;
  const text = `${rpm === null ? '---' : Math.round(rpm)} / ${target === null ? '---' : Math.round(target)}`
    + (diff === null ? '' : ` · ${formatNumber(diff, 0, true)}`);
  const inZone = rpm !== null && rpm > 50 && rpm < STALL_ZONE;
  const zone = idleFrac(STALL_ZONE) * 100;
  const at = rpm === null ? 0 : idleFrac(rpm) * 100;
  // in the stall zone the lit part is yellow from the left; above it, the tach's colour from the zone's end
  const litFrom = inZone ? 0 : zone;
  const lit = rpm === null ? null : inZone ? t.warn : tachColour(rpm, t);
  const inset = compact ? 1 : 2;
  return (
    <div data-testid="idle-bar" data-zone={inZone ? 'stall' : undefined} style={{ padding: compact ? '4px 8px 0 8px' : '8px 10px 2px 10px', display: 'flex', flexDirection: 'column', gap: compact ? 2 : 4, flexShrink: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, fontSize: TYPE.label, lineHeight: '17px', fontWeight: 800, whiteSpace: 'nowrap' }}>
        <span style={{ letterSpacing: '0.03em', color: t.fg2, overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>RPM vs idle target</span>
        <span style={{ fontFamily: FONTS.mono, letterSpacing: '-0.02em', flexShrink: 0, ...(inZone ? { background: t.warn, color: t.onWarn, padding: '0 5px' } : {}) }}>{text}</span>
      </div>
      <div style={{ position: 'relative', height: compact ? 10 : 14, background: INK }}>
        {/* the bed, then the stall zone, then the lit part: the same segments, cut to their span */}
        <div style={{ position: 'absolute', inset, background: segments(t.line) }} />
        <div style={{ position: 'absolute', inset, background: segments(t.warn), opacity: inZone ? 1 : 0.6, clipPath: `inset(0 ${100 - zone}% 0 0)` }} />
        {lit !== null && at > litFrom && (
          <div style={{ position: 'absolute', inset, background: segments(lit), clipPath: `inset(0 ${100 - at}% 0 ${litFrom}%)` }} />
        )}
        {/* the marks: placed over the segments' own width, so a percentage means the same for both */}
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: inset, right: inset }}>
          {target !== null && (
            <div title="idle target" style={{ position: 'absolute', left: `calc(${idleFrac(target) * 100}% - 1.5px)`, top: compact ? -1 : -2, bottom: compact ? -1 : -2, width: 3, background: t.fg2, outline: `1px solid ${INK}` }} />
          )}
          {rpm !== null && (
            <div title="rpm" style={{ position: 'absolute', left: `calc(${at}% - 2.5px)`, top: compact ? -1 : -3, bottom: compact ? -1 : -3, width: 5, borderRadius: 2, background: t.fg, outline: `1px solid ${INK}` }} />
          )}
        </div>
      </div>
      {!compact && (
        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: TYPE.tiny, lineHeight: '15px', fontWeight: 700, color: t.fg2 }}>
          <span>{IDLE_LO}</span><span>yellow = stall zone</span><span>{IDLE_HI}</span>
        </div>
      )}
    </div>
  );
}
