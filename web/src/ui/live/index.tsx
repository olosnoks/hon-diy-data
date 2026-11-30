/**
 * F1 Live: every sensor grouped by system (design canvas artboard 2, ported
 * from screens/sensors.py). The groups in three columns, the switches strip,
 * and the raw bytes drawer. The groups share their column's height by tile
 * count and each sizes its tiles to the room it gets, so the screen is full
 * whatever the map has; a group with nothing to show (the CYD's with no CYD)
 * is left out.
 */
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { CompactContext, TileScaleContext, useCompact } from './compact';
import { useSession } from '../../core/session';
import { FONTS } from '../theme';
import { COMPACT_BELOW, useStageSize } from '../shell/Stage';
import { useTheme } from '../shell/useTheme';
import { IdleBar } from './IdleBar';
import { COLUMNS, extraSwitches, fitTiles, GROUPS, groupShown, groupWeight, SWITCHES, tilesFor, type GroupDef } from './layout';
import { RAW_PANEL, RawDrawer, unmappedAddrs } from './RawDrawer';
import { Tile } from './Tile';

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
  const tiles = useSession(useShallow((s) => tilesFor(group, s.channels, s.cyd.state !== 'off').map((d) => d.name)));
  const defs = tiles.map((n) => group.tiles.find((d) => d.name === n) ?? { name: n });
  const gap = compact ? 4 : 6;
  const padX = compact ? 6 : 10, padY = compact ? 4 : 8;
  const fit = fitTiles(defs.length, box.w - 2 * padX, box.h - 2 * padY, gap, compact);
  return (
    <section aria-label={title} style={{ border: `2px solid ${t.rule}`, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden',
      flexGrow: groupWeight(group, defs.length), flexShrink: 1, flexBasis: 0 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, padding: compact ? '3px 8px' : '6px 10px', borderBottom: `1px solid ${t.rule}`, flexShrink: 0 }}>
        <h2 style={{ margin: 0, fontSize: 13, fontWeight: 800, letterSpacing: '0.06em' }}>{title}</h2>
        <span style={{ fontSize: 12, color: t.fg2, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</span>
      </div>
      {group.idleBar && <IdleBar compact={compact} />}
      {/* never cut a row off: the tiles scroll inside the group if they still do not fit */}
      <div ref={boxRef} data-testid={`tiles-${group.id}`} data-cols={fit.cols} style={{ flexGrow: 1, minHeight: 0, overflowY: 'auto', display: 'grid',
        gridTemplateColumns: `repeat(${fit.cols}, minmax(0, 1fr))`, gridAutoRows: 'minmax(min-content, 1fr)',
        gap, padding: `px ${padX}px` }}>
        <TileScaleContext.Provider value={fit.scale}>
          {defs.map((d) => <Tile key={d.name} def={d} />)}
        </TileScaleContext.Provider>
      </div>
    </section>
  );
}

function Switch({ name, label }: { name: string; label: string }) {
  const t = useTheme();
  const st = useSession((s) => s.channels[name]);
  const known = !!st && st.fresh && st.value !== null;
  const on = known && st!.value! >= 0.5;
  return (
    <span
      data-testid={`switch-${name}`}
      data-on={on || undefined}
      title={known ? `${label}: ${on ? 'on' : 'off'}` : `${label}: no data`}
      style={{
        fontSize: 12, fontWeight: 700, padding: '5px 9px',
        border: `2px ${known ? 'solid' : 'dashed'} ${on ? t.rule : t.line}`,
        background: on ? t.accent : 'transparent', color: on ? t.onAccent : known ? t.fg2 : t.comment,
      }}
    >
      {label}
    </span>
  );
}

export default function LiveScreen() {
  const t = useTheme();
  const panel = useSession((s) => s.panel);
  const togglePanel = useSession((s) => s.togglePanel);
  const rawCount = useSession((s) => unmappedAddrs(s).length);
  const extras = useSession(useShallow((s) => extraSwitches(s.channels).map((x) => `${x.name}\u0000${x.label}`)));
  const switches = [...SWITCHES, ...extras.map((x) => { const [name, label] = x.split('\u0000'); return { name: name!, label: label! }; })];
  const open = panel === RAW_PANEL;
  const compact = useStageSize().height < COMPACT_BELOW;
  const shown = useSession(useShallow((s) => GROUPS.filter((g) => groupShown(g, s)).map((g) => g.id)));
  const columns = COLUMNS.map((ids) => ids.filter((id) => shown.includes(id))).filter((ids) => ids.length > 0);
  return (
    <CompactContext.Provider value={compact}>
    <div style={{ position: 'relative', flexGrow: 1, minHeight: 0, display: 'flex', flexDirection: 'column', background: t.bg, color: t.fg, fontFamily: FONTS.sans }}>
      <div data-compact={compact || undefined} style={{ flexGrow: 1, minHeight: 0, display: 'flex', gap: compact ? 6 : 8, padding: compact ? 6 : 8 }}>
        {columns.map((ids) => (
          <div key={ids[0]} style={{ flex: '1 1 0', minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: compact ? 6 : 8 }}>
            {ids.map((id) => <Group key={id} group={GROUPS.find((g) => g.id === id)!} />)}
          </div>
        ))}
      </div>
      <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6, padding: compact ? '0 6px 6px 6px' : '0 8px 8px 8px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.06em', marginRight: 4 }}>SWITCHES</span>
        {switches.map((s) => <Switch key={s.name} name={s.name} label={s.label} />)}
        <div style={{ flexGrow: 1 }} />
        <button
          type="button"
          aria-expanded={open}
          onClick={() => togglePanel(RAW_PANEL)}
          style={{
            fontFamily: FONTS.sans, fontSize: 12.5, fontWeight: 700, background: open ? t.accent : t.bg,
            color: open ? t.onAccent : t.fg, border: `2px solid ${t.rule}`, padding: '6px 12px', minHeight: 32, cursor: 'pointer',
          }}
        >
          Raw bytes ({rawCount}) {open ? '◂' : '▸'}
        </button>
      </div>
      {open && <RawDrawer />}
    </div>
    </CompactContext.Provider>
  );
}
