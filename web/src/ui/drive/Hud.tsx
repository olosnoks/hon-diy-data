/**
 * F2 Drive, the map layout: the map fills the whole screen and the car's
 * numbers float over it. A tachometer sweeps along the bottom with the speed
 * and the gear over it, coolant, volts, intake and engine load on the left,
 * fuel, timing and throttle on the right, a compass tape on top. A value with
 * an alarm fills with its colour, and the screen's edge glows with it. While
 * the stall banner is up, the side columns and the alarm row sit under it.
 */
import { lazy, memo, Suspense, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { alarmLevel, useSession } from '../../core/session';
import { gearOfRatio } from '../../core/analysis/gear';
import { useMaps } from '../../platform/nativemaps';
import { FONTS, type Theme } from '../theme';
import { formatValue, unitsOf } from '../shell/format';
import { mmss } from '../shell/format';
import { useStageSize } from '../shell/Stage';
import { useTheme } from '../shell/useTheme';
import { hatch } from '../live/marks';
import { REDLINE, SHIFT_FROM, tachColour } from './tachcolour';
import { STALL_ZONE } from '../live/IdleBar';
import { useChrome } from '../kit';
import { bannerHeight } from '../shell/Frame';

const HudMap = lazy(() => import('./HudMap'));

/** D16Y8. */
export const RPM_MAX = 7500;

const GLASS = 'rgba(20,21,31,0.80)';
const fresh = (s: ReturnType<typeof useSession.getState>, n: string) => (s.channels[n]?.fresh ? s.channels[n]!.value : null);

/** The gear from rpm and speed: "3", "N" (clutch in or neutral), "" stopped or unknown. */
export function gearText(rpm: number | null, vss: number | null): string {
  if (rpm === null || vss === null || vss < 5) return '';
  return String(gearOfRatio(rpm / vss, undefined, 0.08) || 'N');
}

/** The tach's band: '' normal, 'stall' (stopped or crawling with the engine running low), 'shift' where to change up, 'red'. */
export function rpmZone(rpm: number | null, vss: number | null): '' | 'stall' | 'shift' | 'red' {
  if (rpm === null) return '';
  if (rpm >= REDLINE) return 'red';
  if (rpm >= SHIFT_FROM) return 'shift';
  return rpm > 50 && rpm < STALL_ZONE && (vss ?? 0) < 15 ? 'stall' : '';
}

// ---------------------------------------------------------------- the tach

const W = 1000, H = 150, BOW = -150;
/** A shallow bow over the whole width, thicker to the right. */
const ARC = `M 14 ${H - 12} Q ${W / 2} ${BOW} ${W - 14} ${H - 12}`;

function Tach({ t }: { t: Theme }) {
  const rpm = useSession((s) => fresh(s, 'rpm'));
  const vss = useSession((s) => fresh(s, 'vss'));
  const target = useSession((s) => fresh(s, 'idle_target'));
  const zone = rpmZone(rpm, vss);
  const frac = Math.min(1, Math.max(0, (rpm ?? 0) / RPM_MAX));
  const x = (r: number) => 14 + (W - 28) * (r / RPM_MAX);
  // the bow's height at x (a parabola)
  const y = (px: number) => { const u = (px - 14) / (W - 28); return (1 - u) ** 2 * (H - 12) + 2 * (1 - u) * u * BOW + u ** 2 * (H - 12); };
  const colour = zone === 'stall' ? t.warn : tachColour(rpm ?? 0, t);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} data-testid="hud-tach" data-zone={zone} aria-label="RPM" style={{ position: 'absolute', left: '50%', bottom: 24, width: '62%', transform: 'translateX(-50%)', overflow: 'visible' }}>
      <defs>
        <clipPath id="hud-lit"><rect x="0" y="-120" width={x(frac * RPM_MAX)} height={H + 160} /></clipPath>
        <clipPath id="hud-shift"><rect x={x(SHIFT_FROM)} y="-120" width={x(REDLINE) - x(SHIFT_FROM)} height={H + 160} /></clipPath>
        <clipPath id="hud-red"><rect x={x(REDLINE)} y="-120" width={W} height={H + 160} /></clipPath>
      </defs>
      <path d={ARC} fill="none" stroke="#0E0F16" strokeOpacity="0.72" strokeWidth="46" strokeLinecap="round" />
      <path d={ARC} fill="none" stroke={t.line} strokeWidth="26" strokeDasharray="9 4" />
      <path d={ARC} clipPath="url(#hud-shift)" fill="none" stroke={t.ok} strokeOpacity="0.45" strokeWidth="26" strokeDasharray="9 4" />
      <path d={ARC} clipPath="url(#hud-red)" fill="none" stroke={t.alarm} strokeOpacity="0.45" strokeWidth="26" strokeDasharray="9 4" />
      <g clipPath="url(#hud-lit)">
        <path d={ARC} fill="none" stroke={colour} strokeOpacity="0.3" strokeWidth="44" />
        <path d={ARC} fill="none" data-testid="hud-arc" stroke={colour} strokeWidth="26" strokeDasharray="9 4" />
      </g>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
        <text key={k} x={x(k * 1000)} y={y(x(k * 1000)) - 24} textAnchor="middle" fontFamily={FONTS.mono} fontSize="19" fontWeight="800"
          fill={k * 1000 >= REDLINE - 300 ? t.alarm : t.fg} stroke="#0E0F16" strokeWidth="5" paintOrder="stroke">{k}</text>
      ))}
      <rect x={x(REDLINE)} y={y(x(REDLINE)) - 17} width="4" height="34" fill={t.alarm} />
      {target !== null && rpm !== null && rpm < 2000 && <rect data-testid="hud-idle" x={x(target) - 2} y={y(x(target)) - 19} width="4" height="38" fill={t.warn} />}
      <rect x={x(frac * RPM_MAX) - 3} y={y(x(frac * RPM_MAX)) - 21} width="6" height="42" rx="2" fill={t.fg} />
    </svg>
  );
}

function Speed({ t }: { t: Theme }) {
  const units = useSession((s) => s.units);
  const vss = useSession((s) => fresh(s, 'vss') ?? fresh(s, 'gps_speed'));
  const rpm = useSession((s) => fresh(s, 'rpm'));
  const text = vss === null ? '--' : String(Math.round(units === 'imperial' ? vss / 1.609344 : vss));
  const gear = gearText(rpm, vss);
  const out: CSSProperties = { WebkitTextStroke: '10px rgba(14,15,22,0.85)', paintOrder: 'stroke fill' };
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 2, display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 26, fontFamily: FONTS.mono, fontWeight: 800, pointerEvents: 'none' }}>
      <span style={{ width: 150, textAlign: 'right', paddingBottom: 12 }}>
        <span data-testid="hud-rpm" style={{ fontSize: 34, ...out }}>{rpm === null ? '----' : Math.round(rpm)}</span>
        <span style={{ display: 'block', fontSize: 15, color: t.fg2, ...out }}>rpm</span>
      </span>
      <span style={{ textAlign: 'center', minWidth: 190, lineHeight: 0.82 }}>
        <span data-testid="hud-speed" style={{ fontSize: 108, letterSpacing: '-0.05em', ...out }}>{text}</span>
        <span style={{ display: 'block', fontSize: 17, color: t.fg2, lineHeight: '26px', ...out }}>{units === 'imperial' ? 'mph' : 'km/h'}</span>
      </span>
      <span style={{ width: 150, paddingBottom: 12 }}>
        <span data-testid="hud-gear" style={{ fontSize: 58, lineHeight: 0.85, color: t.ok, ...out }}>{gear || '·'}</span>
        <span style={{ display: 'block', fontSize: 15, color: t.fg2, ...out }}>gear</span>
      </span>
    </div>
  );
}

// ---------------------------------------------------------------- the chips

/** One floating value with its bar. Same alarm language as the other screens. */
const HudChip = memo(function HudChip({ name, label, side }: { name: string; label: string; side: 'left' | 'right' }) {
  const t = useTheme();
  const st = useSession((s) => s.channels[name]);
  const units = useSession((s) => s.units);
  const level = useSession((s) => alarmLevel(s, name));
  const stale = !st || !st.fresh || st.value === null;
  const span = st ? st.spec.max - st.spec.min || 1 : 1;
  const frac = stale ? 0 : Math.min(1, Math.max(0, (st!.value! - st!.spec.min) / span));
  const zero = st && st.spec.min < 0 && st.spec.max > 0 && /ft$|trim/.test(name) ? -st.spec.min / span : 0;
  // one short word: "° BTDC" is a degree here, and AFR needs no unit
  const unit = (st ? unitsOf(st.spec, units) : '').split(' ')[0]!.replace(/^(AFR|λ)$/, '');
  const ink = level === 2 ? t.onAlarm : level === 1 ? t.onWarn : t.fg;
  const bar = level ? ink : t.accent;
  return (
    <div data-testid={`hud-${name}`} data-level={level} data-stale={stale || undefined}
      style={{
        width: 214, height: 82, boxSizing: 'border-box', padding: '6px 12px 8px', color: ink, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        background: level === 2 ? t.alarm : level === 1 ? t.warn : stale ? hatch('rgba(20,21,31,0.8)', 'rgba(40,42,54,0.8)') : GLASS,
        [side === 'left' ? 'borderLeft' : 'borderRight']: `5px solid ${level ? ink : t.accent}`,
        clipPath: side === 'left' ? 'polygon(0 0, 100% 0, 100% 72%, 92% 100%, 0 100%)' : 'polygon(0 0, 100% 0, 100% 100%, 8% 100%, 0 72%)',
        textAlign: side,
      }}>
      <div style={{ display: 'flex', flexDirection: side === 'left' ? 'row' : 'row-reverse', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontFamily: FONTS.mono, fontSize: 38, fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em' }}>{formatValue(st, units, 1)}</span>
        <span style={{ fontSize: 15, fontWeight: 700, opacity: 0.85 }}>{unit}</span>
        <span style={{ fontSize: 14, fontWeight: 800, letterSpacing: '0.04em', [side === 'left' ? 'marginLeft' : 'marginRight']: 'auto', paddingInline: 6 }}>{label}</span>
      </div>
      <div style={{ position: 'relative', height: 7, background: level ? 'rgba(0,0,0,0.25)' : t.line }}>
        {!stale && <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${Math.min(zero, frac) * 100}%`, width: `${Math.max(1.5, Math.abs(frac - zero) * 100)}%`, background: bar }} />}
        {zero > 0 && <div style={{ position: 'absolute', top: -3, bottom: -3, left: `${zero * 100}%`, width: 2, background: ink }} />}
      </div>
    </div>
  );
});

export const LEFT: [string, string][] = [['ect', 'COOLANT'], ['batt', 'VOLTS'], ['iat', 'INTAKE'], ['map', 'MAP']];
export const RIGHT: [string, string][] = [['stft', 'TRIM'], ['afr_est', 'AFR'], ['ign', 'TIMING'], ['tps', 'THROTTLE']];

// ---------------------------------------------------------------- the top

const POINTS: Record<number, string> = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };

function Compass({ t }: { t: Theme }) {
  const heading = useSession((s) => (s.gps.source === '' ? null : s.gps.heading));
  const PX = 3.4, half = 190;
  const h = heading ?? 0;
  const ticks: ReactNode[] = [];
  for (let d = Math.ceil((h - 56) / 15) * 15; d <= h + 56; d += 15) {
    const n = POINTS[((d % 360) + 360) % 360];
    const px = half + (d - h) * PX;
    ticks.push(n
      ? <text key={d} x={px} y={24} textAnchor="middle" fontFamily={FONTS.mono} fontSize={n.length === 1 ? 22 : 16} fontWeight="800" fill={n === 'N' ? t.alarm : t.fg}>{n}</text>
      : <rect key={d} x={px - 1} y={9} width="2" height="14" fill={t.fg2} />);
  }
  return (
    <svg data-testid="hud-compass" width={half * 2} height={40} style={{ background: GLASS, clipPath: 'polygon(0 0, 100% 0, 94% 100%, 6% 100%)' }}>
      {heading === null ? <text x={half} y={26} textAnchor="middle" fontSize="15" fontWeight="700" fill={t.fg2}>waiting for GPS</text> : ticks}
      <path d={`M ${half - 7} 40 L ${half + 7} 40 L ${half} 30 Z`} fill={t.livePoint} />
    </svg>
  );
}

function Status({ t }: { t: Theme }) {
  const units = useSession((s) => s.units);
  const tripM = useSession((s) => s.gps.tripM);
  const rec = useSession((s) => s.recording);
  const ecu = useSession((s) => s.ecu.state);
  const mil = useSession((s) => s.codes.mil);
  const codes = useSession((s) => s.codes.codes.map((c) => c.code).join(' '));
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const item = (lamp: string, text: string, id: string) => (
    <span data-testid={id} style={{ display: 'flex', alignItems: 'center', gap: 7 }}><i style={{ width: 10, height: 10, borderRadius: 5, background: lamp }} />{text}</span>
  );
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, height: 40, padding: '0 14px', background: GLASS, fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap' }}>
      {item(ecu === 'ok' ? t.ok : ecu === 'stopped' ? t.comment : t.warn, ecu === 'ok' ? 'ECU' : ecu === 'stopped' ? 'ECU off' : 'ECU no data', 'hud-ecu')}
      {item(rec.active ? t.alarm : t.comment, rec.active && rec.startedUnixMs ? mmss((now - rec.startedUnixMs) / 1000) : 'REC off', 'hud-rec')}
      <span style={{ fontFamily: FONTS.mono }}>{(tripM / (units === 'imperial' ? 1609.344 : 1000)).toFixed(1)} {units === 'imperial' ? 'mi' : 'km'}</span>
      {mil && <span data-testid="hud-mil" style={{ background: t.alarm, color: t.onAlarm, padding: '2px 8px', fontWeight: 800 }}>{codes || 'CHECK ENGINE'}</span>}
    </div>
  );
}

/** The edge of the screen glows with the worst alarm; its message stands under the compass. */
function Alarms({ t, drop }: { t: Theme; drop: number }) {
  const alarms = useSession((s) => s.alarms);
  const zone = useSession((s) => rpmZone(fresh(s, 'rpm'), fresh(s, 'vss')));
  const worst = alarms.find((a) => a.level === 'alarm') ?? alarms[0];
  const hot = worst?.level === 'alarm' || zone === 'red';
  const colour = hot ? t.alarm : worst || zone === 'stall' ? t.warn : null;
  if (!colour) return null;
  return (
    <>
      <div data-testid="hud-edge" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', boxShadow: `inset 0 0 0 5px ${colour}, inset 0 0 90px ${colour}`, animation: worst && !worst.acked ? 'hud-pulse 1s ease-in-out infinite' : undefined }} />
      {worst && (
        <button type="button" data-testid="hud-alarm" onClick={() => useSession.getState().acknowledgeAlarms()}
          style={{ position: 'absolute', left: '50%', top: 58 + drop, transform: 'translateX(-50%)', maxWidth: '52%', padding: '9px 20px', border: 0, background: colour, color: hot ? t.onAlarm : t.onWarn, fontFamily: FONTS.sans, fontSize: 21, fontWeight: 800 }}>
          {worst.message}
        </button>
      )}
    </>
  );
}

// ---------------------------------------------------------------- all of it

export default function Hud({ onGauges }: { onGauges(): void }) {
  const t = useTheme();
  const { width } = useStageSize();
  const [northUp, setNorthUp] = useState(false);
  const [zoomBy, setZoomBy] = useState(0);
  // turned map: the car always points up; north up: it points where it is going
  const turn = useSession((s) => (northUp ? s.gps.heading ?? 0 : 0));
  const noMaps = useMaps((s) => Object.keys(s.installed).length === 0);
  // the stall banner (shell/Frame) lies over the top of the screen: the columns and the alarm / get-maps row move down by its height
  const hit = useChrome().hit;
  const drop = useSession((s) => (s.stallBanner ? bannerHeight(hit) : 0));
  const btn = (big = false): CSSProperties => ({ width: big ? 214 : 66, height: big ? 74 : 56, border: `2px solid ${t.rule}`, background: GLASS, color: t.fg, font: `800 ${big ? 30 : 17}px ${FONTS.sans}`, touchAction: 'manipulation', padding: 0 });
  const col: CSSProperties = { position: 'absolute', top: 72 + drop, display: 'flex', flexDirection: 'column', gap: 10 };
  return (
    <div data-testid="hud" style={{ position: 'fixed', inset: 0, zIndex: 20, overflow: 'hidden', color: t.fg, fontFamily: FONTS.sans, background: '#0E0F16' }}>
      <style>{'@keyframes hud-pulse { 50% { opacity: 0.35 } }'}</style>
      <Suspense fallback={null}><HudMap theme={t} northUp={northUp} zoomBy={zoomBy} /></Suspense>
      {/* the car: the map moves under it */}
      <svg aria-hidden width="74" height="74" viewBox="-37 -37 74 74" style={{ position: 'absolute', left: '50%', top: '61%', transform: `translate(-50%,-50%) rotate(${turn}deg)`, pointerEvents: 'none' }}>
        <circle r="34" fill={t.livePoint} opacity="0.18" /><path d="M0 -24 L18 20 L0 10 L-18 20 Z" fill={t.livePoint} stroke={t.fg} strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 250, pointerEvents: 'none', background: 'linear-gradient(transparent, rgba(14,15,22,0.88))' }} />
      <Alarms t={t} drop={drop} />
      <Tach t={t} />
      <Speed t={t} />
      <div style={{ ...col, left: 14 }}>{LEFT.map(([n, l]) => <HudChip key={n} name={n} label={l} side="left" />)}</div>
      <div style={{ ...col, right: 14 }}>{RIGHT.map(([n, l]) => <HudChip key={n} name={n} label={l} side="right" />)}</div>
      <div style={{ position: 'absolute', top: 10, left: 14 }}><Status t={t} /></div>
      <div style={{ position: 'absolute', top: 10, left: 0, right: 0, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>{width > 900 && <Compass t={t} />}</div>
      <button type="button" data-testid="hud-gauges" onClick={onGauges} style={{ ...btn(), position: 'absolute', top: 10, right: 14, width: 214, height: 46 }}>▦ Gauges</button>
      <div style={{ position: 'absolute', left: 14, bottom: 14, display: 'flex', gap: 8 }}>
        <button type="button" aria-label="Zoom out" onClick={() => setZoomBy((z) => Math.max(-4, z - 0.7))} style={btn()}>−</button>
        <button type="button" aria-label="Zoom in" onClick={() => setZoomBy((z) => Math.min(2.5, z + 0.7))} style={btn()}>+</button>
        <button type="button" data-testid="hud-north" onClick={() => setNorthUp((v) => !v)} style={btn()}>{northUp ? 'N ↑' : '3D'}</button>
      </div>
      <button type="button" data-testid="hud-mark" onClick={() => useSession.getState().mark()} style={{ ...btn(true), position: 'absolute', right: 14, bottom: 14, background: t.accent, color: t.onAccent, borderColor: t.accent }}>MARK</button>
      {noMaps && (
        <button type="button" data-testid="hud-getmaps" onClick={() => useSession.getState().openSetup('map')} style={{ ...btn(), position: 'absolute', left: '50%', top: 58 + drop, transform: 'translateX(-50%)', width: 420, height: 46 }}>No offline map yet: tap to download your state</button>
      )}
      <span style={{ position: 'absolute', right: 240, bottom: 6, fontSize: 11, color: t.fg2, opacity: 0.8 }}>© OpenStreetMap contributors</span>
    </div>
  );
}
