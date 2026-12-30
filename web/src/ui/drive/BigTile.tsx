/**
 * The big drive tile (tiles.py DRIVE metrics), in the Map view's look: a
 * panel with an accent rail and a cut corner, label and units in a 40 px
 * header with the verified mark, a huge right-aligned value, a thick meter
 * with the session min / max ticks (the rpm tile's meter takes the tach's
 * colour), the last 60 s, and min / max in the footer.
 * Same alarm language as F1: warn = yellow fill + triangle, alarm = red +
 * octagon, stale = hatched "---" (the hatch also lies over a warning's or an
 * alarm's fill, so a stale tile never looks live).
 */
import { memo } from 'react';
import { alarmLevel, alarmUnacked, useSession } from '../../core/session';
import { FONTS } from '../theme';
import { formatBound, formatValue, isFlag, isVerified, unitsOf } from '../shell/format';
import { COMPACT_BELOW, useStageSize } from '../shell/Stage';
import { useTheme } from '../shell/useTheme';
import { hatch, LevelIcon, Sparkline, VerifiedMark } from '../live/marks';
import { Meter, TYPE, levelColours, panelStyle } from '../kit';
import { tachColour } from './tachcolour';

/** The cut corner's size, and the meter's height. */
const CUT = 18, METER_H = 14;

/** Font size that fits `text` in a big tile (tiles.py _fit_value steps). */
export function bigValuePx(text: string, base = 104): number {
  const n = text.length;
  const scale = n <= 4 ? 1 : n === 5 ? 0.85 : n === 6 ? 0.72 : 0.6;
  return Math.round(base * scale);
}

export const BigTile = memo(function BigTile({ name }: { name: string }) {
  const compact = useStageSize().height < COMPACT_BELOW;   // a phone in landscape: the number fits its box
  const t = useTheme();
  const st = useSession((s) => s.channels[name]);
  const history = useSession((s) => s.history[name]);
  const units = useSession((s) => s.units);
  const level = useSession((s) => alarmLevel(s, name));
  const unacked = useSession((s) => alarmUnacked(s, name));

  const stale = !st || !st.fresh || st.value === null;
  const flag = st ? isFlag(st.spec) : false;
  const text = formatValue(st, units, 1);
  const unit = st && !flag ? unitsOf(st.spec, units) : '';
  const alarm = level === 2;
  const warn = level === 1;
  const c = levelColours(t, level);
  const ink = c.ink;
  const span = st ? st.spec.max - st.spec.min || 1 : 1;
  const frac = (v: number | null) => (v === null || !st ? -1 : Math.min(1, Math.max(0, (v - st.spec.min) / span)));
  // a trim's bar grows from its zero, as on the Map view's chips
  const zero = st && st.spec.min < 0 && st.spec.max > 0 && /ft$|trim/.test(name) ? -st.spec.min / span : 0;
  const meterColour = name === 'rpm' && !stale ? tachColour(st!.value!, t) : undefined;

  return (
    <div
      data-testid={`big-${name}`}
      data-level={level}
      data-stale={stale || undefined}
      style={{
        ...panelStyle(t, { level, cut: CUT }),
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        ...(stale ? { background: level === 0 ? hatch(t.panel, t.sunk) : `${hatch('transparent', 'rgba(0,0,0,0.22)')}, ${c.bg}` } : {}),
      }}
    >
      <div style={{
        height: 40, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8, padding: '0 10px 0 10px',
        borderBottom: `1px solid ${level ? 'rgba(0,0,0,0.25)' : t.line}`,
      }}>
        {level > 0 && <LevelIcon level={level as 1 | 2} size={24} color={ink} blink={alarm && unacked} />}
        <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: '0.07em', flexGrow: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {(st?.spec.label ?? name).toUpperCase()}
        </span>
        {unit && <span style={{ fontSize: 20, fontWeight: 700, color: c.ink2, whiteSpace: 'nowrap' }}>{unit}</span>}
        <VerifiedMark verified={st ? isVerified(st.spec) : false} size={18} okColor={t.ok} unvColor={t.unverified}
          ink={alarm ? t.onAlarm : warn ? t.onWarn : undefined} />
      </div>
      <div style={{ flexGrow: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '0 14px', overflow: 'hidden' }}>
        <span data-testid={`bigvalue-${name}`} style={{ fontFamily: FONTS.mono, display: 'block', fontSize: bigValuePx(text, compact ? 84 : 104), fontWeight: 800, lineHeight: compact ? 0.9 : 1, letterSpacing: '-0.04em', whiteSpace: 'nowrap' }}>
          {text}
        </span>
      </div>
      {!flag && (
        <div style={{ position: 'relative', margin: '6px 14px 10px', flexShrink: 0 }}>
          <Meter t={t} frac={stale ? null : frac(st!.value)} zero={zero} level={level} stale={stale} height={METER_H} color={meterColour} />
          {/* taller and greyer than the fill and the zero mark, so they read as the session's limits */}
          {st && !stale && [st.min, st.max].map((v, i) => frac(v) >= 0 && (
            <div key={i} aria-hidden style={{ position: 'absolute', left: `calc(${frac(v) * 100}% - 1.5px)`, top: -7, bottom: -7, width: 3, background: t.fg2,
              boxShadow: level ? `0 0 0 1px ${ink}` : undefined }} />
          ))}
        </div>
      )}
      <div style={{ height: 44, padding: '0 2px', flexShrink: 0 }}>
        {!stale && <Sparkline history={history} height={44} width={300} color={ink} flag={flag} />}
      </div>
      <div style={{ height: 30, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `0 ${CUT + 6}px 0 10px`, fontFamily: FONTS.mono, fontSize: 18, fontWeight: 700, color: c.ink2 }}>
        {!st ? <span>not in address map</span> : flag ? <span>{text}</span> : (
          <>
            <span>▼ {formatBound(st.min, st.spec, units, 1)}</span>
            <span style={{ fontSize: TYPE.label }}>{st.spec && 'source' in st.spec && st.spec.source === 'BB' ? 'BLACK BOX' : ''}</span>
            <span>▲ {formatBound(st.max, st.spec, units, 1)}</span>
          </>
        )}
      </div>
    </div>
  );
});
