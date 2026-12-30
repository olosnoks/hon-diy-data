/**
 * F1 Live: every sensor grouped by system (design canvas artboard 2, ported
 * from screens/sensors.py). On top a band with the five numbers a driver
 * looks for (rpm with its bar in the tach's colour, speed, gear, coolant,
 * volts), each filling with its alarm colour; it is kept low on touch so
 * the groups get the height, and its height is fixed per mode (HERO_H), so
 * an alarm never moves the groups. Under it the groups as panels in three
 * columns, then the strip: the switches as status lamps (not buttons; they
 * wrap to a second line when a map has more flags than fit, so none is off
 * screen) and the buttons for the other ECU data (closed until asked for)
 * and the raw bytes drawer, which stops above the strip. Each group first gets the
 * height its tile rows need (layout.ts groupBasis), the spare is shared by
 * rows, and each sizes its tiles to the room it gets, so the screen is full
 * whatever the map has. A tile row is never cut: a group whose rows cannot
 * fit scrolls inside itself, whole rows. A group with nothing to show (the
 * CYD's with no CYD) is left out.
 */
import { memo, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { CompactContext, TileScaleContext, useCompact } from './compact';
import { alarmLevel, useSession } from '../../core/session';
import { FONTS, type Theme } from '../theme';
import { gearText, RPM_MAX } from '../drive/Hud';
import { tachColour } from '../drive/tachcolour';
import { btnStyle, levelColours, Meter, panelStyle, Stat, TYPE, useChrome, type Level } from '../kit';
import { COMPACT_BELOW, useStageSize } from '../shell/Stage';
import { useTheme } from '../shell/useTheme';
import { IdleBar } from './IdleBar';
import { COLUMNS, extraSwitches, fitTiles, groupBasis, groupFrame, GROUPS, groupShown, groupWeight, otherChannels, shortLabel, SWITCHES, tileRows, tilesFor, type GroupDef } from './layout';
import { hatch, LevelIcon, VerifiedMark } from './marks';
import { formatValue, isVerified, unitsOf } from '../shell/format';
import { RAW_PANEL, RawDrawer, unmappedAddrs } from './RawDrawer';
import { Tile } from './Tile';

const fresh = (s: ReturnType<typeof useSession.getState>, n: string) => (s.channels[n]?.fresh ? s.channels[n]!.value : null);

// ---------------------------------------------------------------- the header band

/** The band's cell height (border and padding in it) for a short screen, a finger and a mouse: label line
 *  (HERO_LINE) + figure (1.05 x its size) + bar + padding, with a pixel or two to spare. Fixed, so neither an
 *  alarm fill nor the label's size changes the height the groups get. */
const HERO_H = { compact: 68, touch: 70, mouse: 92 } as const;
/** The line height of the band's labels: room for the 16 px alarm shape. */
const HERO_LINE = 17;

/** Holds a kit Stat in the band: sets the label's line, and takes back the padding a Stat adds when it has a level. */
function HeroStat({ level, children }: { level: Level; children: ReactNode }) {
  return <div style={{ minWidth: 0, lineHeight: `${HERO_LINE}px`, margin: level ? '-2px -6px' : undefined }}>{children}</div>;
}

/** One cell of the header band: a panel that fills with its alarm colour, hatched while there is no data. */
function HeroCell({ t, id, level, stale, grow = 1, children }: { t: Theme; id: string; level: Level; stale: boolean; grow?: number; children: ReactNode }) {
  const compact = useCompact();
  const touch = useChrome().touch;
  return (
    <div data-testid={`live-hero-${id}`} data-level={level} data-stale={stale || undefined}
      style={{ ...panelStyle(t, { level, cut: compact ? 8 : 12 }),
        ...(stale ? { background: level ? `${hatch('transparent', 'rgba(0,0,0,0.2)')}, ${levelColours(t, level).bg}` : hatch(t.panel, t.sunk) } : {}),
        height: compact ? HERO_H.compact : touch ? HERO_H.touch : HERO_H.mouse,
        flex: `${grow} 1 0`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: compact ? 2 : touch ? 1 : 4,
        padding: compact ? '2px 10px 5px' : touch ? '1px 12px 4px' : '5px 12px 8px', overflow: 'hidden' }}>
      {children}
    </div>
  );
}

/** The label with the alarm's shape after it: colour is never the only signal. The shape hangs from a box
 *  with no height, so it cannot make the label's line taller. */
function heroLabel(t: Theme, text: string, level: Level): ReactNode {
  if (!level) return text;
  return (
    <>{text} <span aria-hidden style={{ display: 'inline-block', position: 'relative', width: 16, height: 0 }}>
      <span style={{ position: 'absolute', left: 0, bottom: -3, display: 'flex' }}><LevelIcon level={level} size={16} color={levelColours(t, level).ink} /></span>
    </span></>
  );
}

const HeroRpm = memo(function HeroRpm({ size }: { size: number }) {
  const t = useTheme();
  const rpm = useSession((s) => { const v = fresh(s, 'rpm'); return v === null ? null : Math.round(v); });
  const level = useSession((s) => alarmLevel(s, 'rpm'));
  const meterH = useChrome().touch ? 6 : 8;
  return (
    <HeroCell t={t} id="rpm" level={level} stale={rpm === null} grow={2}>
      <HeroStat level={level}><Stat t={t} label={heroLabel(t, 'RPM', level)} level={level} value={rpm === null ? '----' : rpm} size={size} /></HeroStat>
      <Meter t={t} frac={rpm === null ? null : rpm / RPM_MAX} level={level} stale={rpm === null} height={meterH} color={tachColour(rpm ?? 0, t)} />
    </HeroCell>
  );
});

/** Speed in the units of the setup (as the Map view shows it): the ECU's, or the GPS's when the ECU has none. */
const HeroSpeed = memo(function HeroSpeed({ size }: { size: number }) {
  const t = useTheme();
  const units = useSession((s) => s.units);
  const text = useSession((s) => {
    const v = fresh(s, 'vss') ?? fresh(s, 'gps_speed');
    return v === null ? '--' : String(Math.round(s.units === 'imperial' ? v / 1.609344 : v));
  });
  const level = useSession((s) => alarmLevel(s, 'vss'));
  return (
    <HeroCell t={t} id="speed" level={level} stale={text === '--'}>
      <HeroStat level={level}><Stat t={t} label={heroLabel(t, 'Speed', level)} level={level} value={text} unit={units === 'imperial' ? 'mph' : 'km/h'} size={size} /></HeroStat>
    </HeroCell>
  );
});

/** The gear worked out from rpm and speed (drive/Hud.tsx gearText). */
const HeroGear = memo(function HeroGear({ size }: { size: number }) {
  const t = useTheme();
  const gear = useSession((s) => gearText(fresh(s, 'rpm'), fresh(s, 'vss') ?? fresh(s, 'gps_speed')));
  return (
    <HeroCell t={t} id="gear" level={0} stale={false} grow={0.6}>
      <HeroStat level={0}><Stat t={t} label="Gear" value={<span style={{ color: t.ok }}>{gear || '·'}</span>} size={size} /></HeroStat>
    </HeroCell>
  );
});

/** A channel of the band (coolant, volts): its value, its alarm level and a bar over the channel's range. */
const HeroChannel = memo(function HeroChannel({ name, label, size }: { name: string; label: string; size: number }) {
  const t = useTheme();
  const st = useSession((s) => s.channels[name]);
  const units = useSession((s) => s.units);
  const level = useSession((s) => alarmLevel(s, name));
  const meterH = useChrome().touch ? 6 : 8;
  const stale = !st || !st.fresh || st.value === null;
  const span = st ? st.spec.max - st.spec.min || 1 : 1;
  // one short word, as the Map view's chips: "° C" is a degree here
  const unit = (st ? unitsOf(st.spec, units) : '').split(' ')[0]!;
  return (
    <HeroCell t={t} id={name} level={level} stale={stale}>
      <HeroStat level={level}><Stat t={t} label={heroLabel(t, label, level)} level={level} value={formatValue(st, units, 1)} unit={stale ? undefined : unit || undefined} size={size} /></HeroStat>
      <Meter t={t} frac={stale ? null : (st!.value! - st!.spec.min) / span} level={level} stale={stale} height={meterH} />
    </HeroCell>
  );
});

/** The figure of the band on touch: the band is HERO_H.touch (70) high on the radio, the groups get the rest. */
const HERO_TOUCH = 36;

/** The header band: what a driver reads first, at a glance. */
function Hero({ compact }: { compact: boolean }) {
  const touch = useChrome().touch;
  const size = compact ? TYPE.value : touch ? HERO_TOUCH : TYPE.big;
  return (
    <div data-testid="live-hero" style={{ flexShrink: 0, display: 'flex', gap: compact ? 6 : 8, padding: compact ? '6px 6px 0' : touch ? '6px 8px 0' : '8px 8px 0' }}>
      <HeroRpm size={size} />
      <HeroSpeed size={size} />
      <HeroGear size={size} />
      <HeroChannel name="ect" label="Coolant" size={size} />
      <HeroChannel name="batt" label="Volts" size={size} />
    </div>
  );
}

// ---------------------------------------------------------------- the groups

/** An element's inner size in design pixels (the stage's scale does not change it); 0 x 0 until measured. */
function useBox(): [RefObject<HTMLDivElement>, { w: number; h: number }] {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, box];
}

function Group({ group }: { group: GroupDef }) {
  const t = useTheme();
  const compact = useCompact();
  const [boxRef, box] = useBox();
  const sub = useSession((s) => group.sub(s));
  const title = useSession((s) => group.titleFor?.(s) ?? group.title);
  const tiles = useSession(useShallow((s) => tilesFor(group, s.channels).map((d) => d.name)));
  const defs = tiles.map((n) => group.tiles.find((d) => d.name === n) ?? { name: n });
  // the frame's sizes are layout.ts's (groupFrame), so the height a group asks for is the height it draws
  const { head, padX, padY, gap } = groupFrame(compact);
  const fit = fitTiles(defs.length, box.w - 2 * padX, box.h - 2 * padY, gap, compact);
  const rows = tileRows(fit, box.w > 0 ? box.h - 2 * padY : 0, gap, compact);
  return (
    <section aria-label={title} style={{ ...panelStyle(t, { cut: false }), display: 'flex', flexDirection: 'column', overflow: 'hidden',
      flexGrow: groupWeight(group, defs.length), flexShrink: 1, flexBasis: groupBasis(group, defs.length, compact) }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, boxSizing: 'border-box', height: head, lineHeight: '18px', padding: compact ? '0 8px' : '0 12px', borderBottom: `1px solid ${t.line}`, flexShrink: 0 }}>
        <h2 style={{ margin: 0, fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{title}</h2>
        <span style={{ fontSize: TYPE.tiny, color: t.fg2, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{sub}</span>
      </div>
      {group.idleBar && <IdleBar compact={compact} />}
      {/* never cut a row off. Rows that fit share the box exactly; rows that cannot fit keep their full height
          and the group scrolls inside itself. fitTiles gets this box less its padding, so the padding here
          must stay the one taken off above. */}
      <div ref={boxRef} data-testid={`tiles-${group.id}`} data-cols={fit.cols} data-scroll={rows.rowPx !== null || undefined}
        style={{ flex: '1 1 0', minHeight: 0, overflowY: 'auto', display: 'grid',
        gridTemplateColumns: `repeat(${fit.cols}, minmax(0, 1fr))`,
        gridAutoRows: !rows.measured ? 'minmax(min-content, 1fr)' : rows.rowPx === null ? 'minmax(0, 1fr)' : `${rows.rowPx}px`,
        alignContent: rows.rowPx === null ? undefined : 'start',
        gap, padding: `${padY}px ${padX}px` }}>
        <TileScaleContext.Provider value={fit.scale}>
          {defs.map((d) => <Tile key={d.name} def={d} wrapLabel={rows.wrap} />)}
        </TileScaleContext.Provider>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- the other band, the switches

/** One value of the "other" band: label over value, no sparkline (there are dozens). Dev detail, so the small size. */
const MiniTile = memo(function MiniTile({ name }: { name: string }) {
  const t = useTheme();
  const st = useSession((s) => s.channels[name]);
  const units = useSession((s) => s.units);
  if (!st) return null;
  const stale = !st.fresh || st.value === null;
  const unit = unitsOf(st.spec, units);
  return (
    <div data-testid={`mini-${name}`} data-stale={stale || undefined} title={`${st.spec.label || name}${isVerified(st.spec) ? '' : ' (unverified)'}`}
      style={{ border: `1px solid ${t.line}`, padding: '3px 6px', minWidth: 0, background: stale ? hatch(t.panel, t.sunk) : t.sunk }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: TYPE.tiny, fontWeight: 700, color: t.fg2, whiteSpace: 'nowrap', overflow: 'hidden' }}>
        <VerifiedMark verified={isVerified(st.spec)} size={7} okColor={t.ok} unvColor={t.unverified} />
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{shortLabel(st.spec.label || name)}</span>
      </div>
      <div style={{ fontFamily: FONTS.mono, fontSize: 16, fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden' }}>
        {formatValue(st, units)}{unit && !stale ? <span style={{ fontFamily: FONTS.sans, fontSize: TYPE.tiny, fontWeight: 600, letterSpacing: 0, color: t.fg2 }}> {unit}</span> : null}
      </div>
    </div>
  );
});

/** Everything else the map reads, in one band: raw bytes not yet identified and the smoothed copies. Shown when its button is on. */
function OtherBand({ names, compact }: { names: string[]; compact: boolean }) {
  const t = useTheme();
  return (
    <section aria-label="OTHER ECU DATA" data-testid="other-band" style={{ ...panelStyle(t, { cut: false }), flexShrink: 0, margin: compact ? '0 6px 6px' : '0 8px 8px',
      display: 'flex', flexDirection: 'column', maxHeight: '34%', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, padding: compact ? '3px 8px' : '6px 12px 5px', borderBottom: `1px solid ${t.line}`, flexShrink: 0 }}>
        <h2 style={{ margin: 0, fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.07em', whiteSpace: 'nowrap' }}>OTHER ECU DATA</h2>
        <span style={{ fontSize: TYPE.tiny, color: t.fg2, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{names.length} more values the map reads: raw bytes not identified yet, and worked-out copies</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))', gap: 4, padding: '6px 8px', overflowY: 'auto', minHeight: 0 }}>
        {names.map((n) => <MiniTile key={n} name={n} />)}
      </div>
    </section>
  );
}

function Switch({ name, label }: { name: string; label: string }) {
  const t = useTheme();
  const ch = useChrome();
  const st = useSession((s) => s.channels[name]);
  const known = !!st && st.fresh && st.value !== null;
  const on = known && st!.value! >= 0.5;
  return (
    <span
      data-testid={`switch-${name}`}
      data-on={on || undefined}
      title={known ? `${label}: ${on ? 'on' : 'off'}` : `${label}: no data`}
      style={{
        // a status lamp, not a button: lower than a finger's target
        display: 'inline-flex', alignItems: 'center', boxSizing: 'border-box', whiteSpace: 'nowrap', flexShrink: 0,
        minHeight: ch.touch ? 34 : 30, fontSize: TYPE.label, fontWeight: 700, padding: '0 9px',
        border: `2px ${known ? 'solid' : 'dashed'} ${on ? t.accent : t.line}`,
        background: on ? t.accent : known ? t.sunk : 'transparent', color: on ? t.onAccent : known ? t.fg2 : t.comment,
      }}
    >
      {label}
    </span>
  );
}

export default function LiveScreen() {
  const t = useTheme();
  const ch = useChrome();
  const panel = useSession((s) => s.panel);
  const togglePanel = useSession((s) => s.togglePanel);
  const rawCount = useSession((s) => unmappedAddrs(s).length);
  const extras = useSession(useShallow((s) => extraSwitches(s.channels).map((x) => `${x.name}\u0000${x.label}`)));
  const switches = [...SWITCHES, ...extras.map((x) => { const [name, label] = x.split('\u0000'); return { name: name!, label: label! }; })];
  const open = panel === RAW_PANEL;
  const compact = useStageSize().height < COMPACT_BELOW;
  const shown = useSession(useShallow((s) => GROUPS.filter((g) => groupShown(g, s)).map((g) => g.id)));
  const others = useSession(useShallow((s) => otherChannels(s.channels)));
  const [otherOpen, setOtherOpen] = useState(false);
  const columns = COLUMNS.map((ids) => ids.filter((id) => shown.includes(id))).filter((ids) => ids.length > 0);
  // the strip's buttons: a finger's height on touch, but no wider than they need (the strip is one row, always)
  // they keep to the strip's bottom line if the lamps take two
  const stripBtn = (pressed: boolean): CSSProperties => ({ ...btnStyle(t, { hit: ch.hit, pressed }), padding: '0 12px', fontSize: ch.touch ? TYPE.body : TYPE.label, flexShrink: 0, alignSelf: 'flex-end' });
  const stripPad = compact || ch.touch ? 6 : 8;
  return (
    <CompactContext.Provider value={compact}>
    <div style={{ position: 'relative', flexGrow: 1, minHeight: 0, display: 'flex', flexDirection: 'column', background: t.bg, color: t.fg, fontFamily: FONTS.sans }}>
      <Hero compact={compact} />
      <div data-compact={compact || undefined} style={{ flexGrow: 1, minHeight: 0, display: 'flex', gap: compact ? 6 : 8, padding: compact ? 6 : 8 }}>
        {columns.map((ids) => (
          <div key={ids[0]} style={{ flex: '1 1 0', minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: compact ? 6 : 8 }}>
            {ids.map((id) => <Group key={id} group={GROUPS.find((g) => g.id === id)!} />)}
          </div>
        ))}
      </div>
      {others.length > 0 && otherOpen && <OtherBand names={others} compact={compact} />}
      {/* one row with the table's lamps; a map with more flags than fit puts the rest on a second line (every
          flag stays on screen, nothing to scroll for), and the buttons stay put on the bottom line */}
      <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6, padding: `0 ${compact ? 6 : 8}px ${stripPad}px`, flexWrap: 'nowrap' }}>
        <div data-testid="switches" style={{ flex: '1 1 0', minWidth: 0, display: 'flex', alignItems: 'center', columnGap: 5, rowGap: 4, flexWrap: 'wrap' }}>
          <span style={{ fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.07em', marginRight: 4, flexShrink: 0 }}>SWITCHES</span>
          {switches.map((s) => <Switch key={s.name} name={s.name} label={s.label} />)}
        </div>
        {others.length > 0 && (
          <button type="button" data-testid="other-toggle" aria-expanded={otherOpen} onClick={() => setOtherOpen((v) => !v)} style={stripBtn(otherOpen)}>
            Other ECU data ({others.length})
          </button>
        )}
        <button type="button" aria-expanded={open} onClick={() => togglePanel(RAW_PANEL)} style={stripBtn(open)}>
          Raw bytes ({rawCount}) {open ? '◂' : '▸'}
        </button>
      </div>
      {/* the drawer stops above the strip's buttons (one button high), so the one that opened it can close it */}
      {open && <RawDrawer bottom={ch.hit + stripPad + 3} />}
    </div>
    </CompactContext.Provider>
  );
}
