/**
 * The F1 sensor tile, in the Map view's look (ui/kit): a panel with a thin
 * accent rail, the verified / unverified mark and the label in caps, the
 * value in heavy mono with its units, a thin bar under it that shows where
 * the value sits in the channel's range (spec min to max, with a zero mark
 * for the trims), the sparkline with session min / max, and a one-line note.
 * Alarm states use shape and colour: warn = the tile fills yellow, with a
 * triangle; alarm = the tile fills red, with an octagon (blinks until
 * acknowledged with Esc); stale or missing = hatched (over the alarm colour
 * too), "---", empty bar. The label, the units and the note are 13.5 px or
 * more; only a crowded group (scale under 1) draws them at 12, never less.
 *
 * The sizes come from layout.ts (tileMetrics), the same numbers fitTiles
 * fits with. If a tile still gets less height than it needs, the sparkline
 * gives way first: label, value, bar and note are never cut. The label has
 * the tile's whole width (a smaller mark and no letter spacing when crowded)
 * and may take two lines when the group says the row has room (wrapLabel).
 */
import { memo } from 'react';
import { useCompact, useTileScale } from './compact';
import { useShallow } from 'zustand/react/shallow';
import { alarmLevel, alarmUnacked, useSession } from '../../core/session';
import { FONTS } from '../theme';
import { levelColours, Meter, panelStyle, TYPE } from '../kit';
import { formatBound, formatValue, isFlag, isVerified, unitsOf } from '../shell/format';
import { useTheme } from '../shell/useTheme';
import { tileMetrics, type TileDef } from './layout';
import { hatch, LevelIcon, Sparkline, VerifiedMark } from './marks';

export const Tile = memo(function Tile({ def, wrapLabel = false }: { def: TileDef; wrapLabel?: boolean }) {
  const t = useTheme();
  const st = useSession((s) => s.channels[def.name]);
  const history = useSession((s) => s.history[def.name]);
  const units = useSession((s) => s.units);
  const level = useSession((s) => alarmLevel(s, def.name));
  const unacked = useSession((s) => alarmUnacked(s, def.name));
  const note = useSession((s) => (typeof def.note === 'function' ? def.note(s) : def.note ?? ''));
  const noteWarn = useSession((s) => (typeof def.noteWarn === 'function' ? def.noteWarn(s) : !!def.noteWarn));
  const shown = useSession(useShallow((s) => (def.display ? def.display(s) : undefined)));
  const scale = useTileScale();
  // a crowded group (scale under 1) uses the tight metrics a short screen does;
  // the value grows with the tile, the small text half as fast
  const m = tileMetrics(scale, useCompact());
  const compact = m.tight;
  const small = m.small;
  /** Small text: grows half as fast as the tile and never goes under 12 px. */
  const sm = (px: number) => Math.max(TYPE.tiny, px * small);
  /** The units are read with the value: the label's floor (13.5, or 12 in a crowded group). */
  const unitPx = Math.max(scale < 1 ? TYPE.tiny : TYPE.label, 12 * small);

  const derived = def.display !== undefined;
  const missing = derived ? shown === null : !st;
  const stale = missing || (!derived && (!st!.fresh || st!.value === null));
  const label = def.label ?? st?.spec.label ?? def.name;
  const verified = shown?.verified ?? (st ? isVerified(st.spec) : false);
  const text = shown ? shown.text : derived ? '---' : formatValue(st, units);
  const unit = shown ? shown.unit ?? '' : st && !isFlag(st.spec) ? unitsOf(st.spec, units) : '';
  const alarm = level === 2;
  const c = levelColours(t, level);
  const showMinMax = !derived && st && !isFlag(st.spec) && !stale;
  // the bar under the value: where it sits between the spec's min and max; a trim's bar grows from its zero mark
  const spec = !derived && st && !isFlag(st.spec) && st.spec.max > st.spec.min ? st.spec : null;
  const span = spec ? spec.max - spec.min : 1;
  const value = st?.value ?? null;
  const frac = spec && !stale && value !== null ? (value - spec.min) / span : null;
  const zero = spec && spec.min < 0 && spec.max > 0 && /ft$|trim/.test(def.name) ? -spec.min / span : 0;

  return (
    <div
      data-testid={`tile-${def.name}`}
      data-level={level}
      data-stale={stale || undefined}
      style={{
        ...panelStyle(t, { level, cut: false, rail: !level && stale ? t.line : undefined }),
        // stale is hatched whatever the level: over an alarm fill the hatch is a darker stripe of that colour
        ...(stale ? { background: level ? `${hatch('transparent', 'rgba(0,0,0,0.2)')}, ${c.bg}` : hatch(t.panel, t.sunk) } : {}),
        padding: compact ? '2px 6px 3px 6px' : '4px 8px 5px 7px', display: 'flex', flexDirection: 'column', gap: compact ? 0 : 2, overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: scale < 1 ? 3 : 5, fontSize: m.text, lineHeight: `${m.line}px`, fontWeight: 800,
          letterSpacing: scale < 1 ? 0 : '0.04em', textTransform: 'uppercase',
          color: c.ink2, flexShrink: 0, whiteSpace: wrapLabel ? 'normal' : 'nowrap', overflow: 'hidden',
        }}
      >
        <VerifiedMark verified={verified} size={scale < 1 ? 8 : Math.round(9 * Math.max(1, small))} okColor={t.ok} unvColor={t.unverified}
          ink={level ? c.ink : undefined} />
        {/* the whole width is the label's; two lines at most where the row has the room, then it is cut with "…" */}
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', flex: '1 1 0', minWidth: 0,
          ...(wrapLabel ? { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2 } : {}) }}>{label}</span>
        {level > 0 && <LevelIcon level={level as 1 | 2} size={Math.round(12 * Math.max(1, small))} color={c.ink} blink={alarm && unacked} />}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, minWidth: 0, flexShrink: 0 }}>
        <span data-testid={`value-${def.name}`}
          style={{ fontFamily: FONTS.mono, fontSize: m.value, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: `${m.valueLine}px`, whiteSpace: 'nowrap' }}>
          {text}
        </span>
        {unit && !stale && <span style={{ fontSize: unitPx, lineHeight: 1.15, fontWeight: 700, color: c.ink2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{unit}</span>}
      </div>
      {spec && (
        <div style={{ flexShrink: 0, marginTop: 2 }}>
          <Meter t={t} frac={frac} zero={zero} level={level} stale={stale} height={compact ? 4 : 5} />
        </div>
      )}
      {!derived && (
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, flex: `1 1 ${m.spark}px`, minHeight: 0 }}>
          {/* the sparkline takes the height the tile has left, and is the first to give way in a tile that is short */}
          <div style={{ flexGrow: 1, minWidth: 0, alignSelf: 'stretch', position: 'relative' }}>
            {!stale && <Sparkline fill history={history} height={m.spark} color={level ? c.ink : t.accent} flag={st ? isFlag(st.spec) : false} />}
          </div>
          {showMinMax && (
            <span style={{ fontFamily: FONTS.mono, fontSize: sm(11), lineHeight: 1, fontWeight: 600, color: c.ink2, whiteSpace: 'nowrap' }}
              title="session min / max">
              ▼{formatBound(st.min, st.spec, units)} ▲{formatBound(st.max, st.spec, units)}
            </span>
          )}
        </div>
      )}
      <div style={{ fontSize: m.text, lineHeight: `${m.line}px`, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flexShrink: 0, marginTop: derived ? 'auto' : undefined,
        color: level ? c.ink : noteWarn ? t.alarm : t.fg2 }}>
        {missing ? def.missingNote ?? 'not in address map' : note || ' '}
      </div>
    </div>
  );
});
