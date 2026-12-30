/**
 * The raw bytes drawer on F1: every polled address the address map does not
 * decode, as hex and decimal, and every channel the Live group table does not
 * place (desktop sensors.py). Opens from "Raw bytes (n) ▸", Esc closes.
 * It is a solid panel (the tiles under it must not show through) that slides
 * in over the right side of the screen and stops above the switches strip
 * (`bottom`), so the button that opened it stays in reach; the close button
 * is as high as a finger needs. No slide for a reader who asked for less motion.
 * The full tools (verify, sweep, poke) are on F7 Bytes.
 */
import { useShallow } from 'zustand/react/shallow';
import { useSession, type SessionData } from '../../core/session';
import { FONTS } from '../theme';
import { btnStyle, panelStyle, TYPE, useChrome } from '../kit';
import { formatValue, unitsOf } from '../shell/format';
import { useTheme } from '../shell/useTheme';
import { unplacedChannels } from './layout';

export const RAW_PANEL = 'raw';

/** Addresses with a byte but no channel decoding them, ascending. */
export function unmappedAddrs(s: Pick<SessionData, 'raw' | 'channels'>): number[] {
  const mapped = new Set<number>();
  for (const st of Object.values(s.channels)) {
    const spec = st.spec;
    if ('addr' in spec && spec.kind !== 'math' && spec.source === undefined) {
      for (let i = 0; i < spec.length; i++) mapped.add(spec.addr + i);
    }
  }
  return Object.keys(s.raw).map(Number).filter((a) => !mapped.has(a)).sort((a, b) => a - b);
}

const hex = (n: number) => n.toString(16).toUpperCase().padStart(2, '0');

export function RawDrawer({ bottom = 0 }: { bottom?: number }) {
  const t = useTheme();
  const ch = useChrome();
  const addrs = useSession(useShallow(unmappedAddrs));
  const raw = useSession((s) => s.raw);
  const close = useSession((s) => s.closePanel);
  const others = useSession(useShallow((s) => unplacedChannels(s.channels)));
  const channels = useSession((s) => s.channels);
  const units = useSession((s) => s.units);
  // a driver may read the channel rows; the byte cells are a dev detail
  const rowFont = ch.touch ? TYPE.body : TYPE.label;
  const head = { fontSize: TYPE.tiny, fontWeight: 800, letterSpacing: '0.07em', color: t.accent } as const;
  return (
    <aside
      role="dialog"
      aria-label="Raw bytes"
      className="raw-drawer"
      style={{
        ...panelStyle(t, { cut: false }),
        position: 'absolute', top: 0, right: 0, bottom, width: ch.touch ? 520 : 440, maxWidth: '100%', zIndex: 5,
        display: 'flex', flexDirection: 'column', fontFamily: FONTS.sans,
      }}
    >
      {/* slides in once on opening: a transform only, no blur, nothing per ECU frame */}
      <style>{'@keyframes raw-drawer-in { from { transform: translateX(100%) } to { transform: none } }'
        + ' .raw-drawer { animation: raw-drawer-in 160ms ease-out }'
        + ' @media (prefers-reduced-motion: reduce) { .raw-drawer { animation: none } }'}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: `${ch.pad}px ${ch.pad}px ${ch.pad}px 12px`, borderBottom: `1px solid ${t.line}`, flexShrink: 0 }}>
        <h2 style={{ margin: 0, fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.07em', whiteSpace: 'nowrap' }}>RAW BYTES</h2>
        <span style={{ fontSize: TYPE.tiny, color: t.fg2, fontWeight: 600, flexGrow: 1, minWidth: 0 }}>{addrs.length} not in the address map · F7 has the tools</span>
        <button type="button" onClick={close} aria-label="Close raw bytes"
          style={{ ...btnStyle(t, { hit: ch.hit }), flexShrink: 0 }}>
          {ch.touch ? '✕' : 'Esc ✕'}
        </button>
      </div>
      {others.length > 0 && (
        <div data-testid="raw-channels" style={{ padding: `6px ${ch.pad}px 8px 12px`, borderBottom: `1px solid ${t.line}`, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: 14, maxHeight: '40%', overflow: 'auto', flexShrink: 0 }}>
          <div style={{ gridColumn: '1 / -1', padding: '2px 0 4px', ...head }}>OTHER CHANNELS</div>
          {others.map((n) => {
            const st = channels[n]!;
            return (
              <div key={n} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: ch.touch ? 32 : 20, fontSize: rowFont, borderBottom: `1px solid ${t.line}` }}>
                <span style={{ color: t.fg2, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{st.spec.label || n}</span>
                <span style={{ fontFamily: FONTS.mono, fontWeight: 800, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{formatValue(st, units)} {unitsOf(st.spec, units)}</span>
              </div>
            );
          })}
        </div>
      )}
      <div style={{ flexGrow: 1, minHeight: 0, overflow: 'auto', padding: `8px ${ch.pad}px 10px 12px`, display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: ch.touch ? 8 : 6, alignContent: 'start' }}>
        {addrs.length === 0 && <div style={{ gridColumn: '1 / -1', color: t.fg2, fontSize: TYPE.label, fontWeight: 600 }}>No unmapped bytes polled yet.</div>}
        {addrs.map((a) => {
          const b = raw[a] ?? 0;
          return (
            <div key={a} data-testid={`raw-${a}`} style={{ background: t.panel, borderLeft: `3px solid ${t.line}`, padding: ch.touch ? '6px 8px' : '4px 7px', fontFamily: FONTS.mono, minWidth: 0 }}>
              <div style={{ fontSize: TYPE.tiny, color: t.fg2, fontWeight: 700 }}>0x{hex(a)}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: ch.touch ? 24 : 19, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>{hex(b)}</span>
                <span style={{ fontSize: TYPE.tiny, color: t.fg2, fontWeight: 600 }}>{b}</span>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
