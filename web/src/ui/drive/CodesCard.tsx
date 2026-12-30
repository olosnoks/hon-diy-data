/**
 * F2 Drive's TROUBLE CODES card (in place of the stall catcher card, which
 * only ever said ARMED while recording). A panel in the Map view's look: the
 * header fills with the alarm colour (and shows an octagon) while the MIL is
 * on, and says since when; every stored and pending code is large and mono,
 * with when it was first seen (drive and time in it, to find it in Replay);
 * READ and CLEAR are as high as a finger needs (CLEAR asks for a second tap).
 * A read or clear error sits just above the buttons, where it cannot scroll
 * out of sight. Stalls caught this drive stay in the footer; a caught stall
 * still raises the banner.
 */
import { useEffect, useState } from 'react';
import { useSession, type CodesView, type TroubleCodeView } from '../../core/session';
import { FONTS, type Theme } from '../theme';
import { useTheme } from '../shell/useTheme';
import { Panel, TYPE, btnStyle, useChrome } from '../kit';

/** How long CLEAR waits for its second tap. */
export const CLEAR_ARM_MS = 4000;

const pad = (n: number) => String(n).padStart(2, '0');

/** "12-05 14:58:44" (local), or "14:58:44" for today. */
export function whenText(unixMs: number, nowMs = Date.now()): string {
  const d = new Date(unixMs);
  const today = new Date(nowMs);
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const sameDay = d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate();
  return sameDay ? time : `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${time}`;
}

/** "drive_2026_12_05_1447 +691 s" or '' (not recording then). */
export function driveText(drive: string | null, t: number | null): string {
  if (!drive) return '';
  return t === null ? drive : `${drive} +${Math.round(t)} s`;
}

export function milLine(c: CodesView, nowMs = Date.now()): string {
  if (c.mil === null) return 'MIL not read yet';
  if (!c.mil) return c.clearedUnixMs ? `off · cleared ${whenText(c.clearedUnixMs, nowMs)}` : 'off';
  if (c.milSinceUnixMs === null) return 'on';
  const at = driveText(c.milDrive, c.milDriveT);
  return `on since ${whenText(c.milSinceUnixMs, nowMs)}${at ? ` · ${at}` : ''}`;
}

export function statusLine(c: CodesView, nowMs = Date.now()): string {
  if (c.busy === 'reading') return 'Reading codes… live data pauses a few seconds';
  if (c.busy === 'clearing') return 'Clearing codes…';
  if (c.error) return c.error;
  if (c.lastReadUnixMs === null) return 'Codes are read once connected, when the MIL comes on, or with READ.';
  return c.codes.length ? `Read ${whenText(c.lastReadUnixMs, nowMs)}` : `No codes · read ${whenText(c.lastReadUnixMs, nowMs)}`;
}

function CodeRow({ c, t, nowMs, touch }: { c: TroubleCodeView; t: Theme; nowMs: number; touch: boolean }) {
  const at = driveText(c.drive, c.driveT);
  const pending = c.status === 'pending';
  const ink = pending ? t.warn : t.alarm;
  return (
    <div data-testid="code-row" style={{ borderBottom: `1px solid ${t.line}`, borderLeft: `5px solid ${ink}`, padding: '5px 10px 6px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <span style={{ fontFamily: FONTS.mono, fontSize: TYPE.value, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em', color: ink }}>{c.code}</span>
        <span style={{ fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.04em', color: t.fg2 }}>{pending ? 'PENDING' : 'STORED'}{c.stallRelated ? ' · stall-related' : ''}</span>
      </div>
      <div style={{ fontSize: touch ? TYPE.body : TYPE.label, fontWeight: 600, lineHeight: 1.25 }}>{c.description}</div>
      <div style={{ fontSize: TYPE.label, fontWeight: 600, color: t.fg2, fontFamily: FONTS.mono, letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        first seen {whenText(c.firstSeenUnixMs, nowMs)}{at ? ` · ${at}` : ''}
      </div>
    </div>
  );
}

/** READ and CLEAR: the kit's button look at hit height; `hot` is CLEAR waiting for its second tap. */
function Button({ label, onClick, disabled, hot, t, testId, hit, tight }: { label: string; onClick: () => void; disabled: boolean; hot?: boolean; t: Theme; testId: string; hit: number; tight: boolean }) {
  return (
    <button
      type="button"
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      style={{ ...btnStyle(t, { hit, danger: hot, disabled }), ...(tight ? { padding: '0 12px' } : {}), letterSpacing: '0.04em', flexShrink: 0 }}
    >
      {label}
    </button>
  );
}

/** The alarm's shape beside MIL ON, so the colour is not the only signal. */
function Octagon({ color, size }: { color: string; size: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 16 16" style={{ flexShrink: 0, alignSelf: 'center' }}>
      <polygon points="5,0 11,0 16,5 16,11 11,16 5,16 0,11 0,5" fill={color} />
    </svg>
  );
}

export function CodesCard() {
  const t: Theme = useTheme();
  const ch = useChrome();
  const c = useSession((s) => s.codes);
  const actions = useSession((s) => s.codeActions);
  const stalls = useSession((s) => s.stall.count);
  const [clearArmedAt, setClearArmedAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    if (clearArmedAt === null) return;
    const id = setTimeout(() => setClearArmedAt(null), CLEAR_ARM_MS);
    return () => clearTimeout(id);
  }, [clearArmedAt]);
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  const milOn = c.mil === true;
  const busy = c.busy !== '' || !actions;
  const clearArmed = clearArmedAt !== null;
  const onClear = () => {
    if (!actions) return;
    if (!clearArmed) {
      setClearArmedAt(Date.now());
      return;
    }
    setClearArmedAt(null);
    actions.clear();
  };
  const headInk = milOn ? t.onAlarm : t.fg;
  const headInk2 = milOn ? t.onAlarm : t.fg2;
  const rail = milOn ? t.alarm : t.accent;
  // an error is pinned above the buttons; any other status scrolls with the codes
  const showError = c.busy === '' && c.error !== '';
  const status = (
    <div data-testid="codes-status" style={{ flexShrink: 0, fontSize: TYPE.label, fontWeight: 600, lineHeight: 1.3, padding: '6px 12px', color: showError ? t.alarm : t.fg2, borderTop: showError ? `1px solid ${t.line}` : undefined }}>
      {statusLine(c, nowMs)}
    </div>
  );
  return (
    // the border is one shorthand (alarm colour while the MIL is on); the 4 px rail is drawn by the body
    <Panel
      t={t}
      testId="codes-card"
      label="Trouble codes"
      rail={false}
      style={{ height: ch.touch ? 300 : 268, flexShrink: 0, border: `1px solid ${milOn ? t.alarm : t.line}` }}
      bodyStyle={{ display: 'flex', flexDirection: 'column', borderLeft: `4px solid ${rail}` }}
    >
      <div data-mil={milOn ? 'on' : undefined} style={{ flexShrink: 0, padding: '6px 12px 6px', background: milOn ? t.alarm : undefined, color: headInk, borderBottom: `1px solid ${milOn ? t.alarm : t.line}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
          <span style={{ fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.07em', color: headInk2, whiteSpace: 'nowrap' }}>TROUBLE CODES</span>
          <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 7, whiteSpace: 'nowrap' }}>
            {milOn && <Octagon color={t.onAlarm} size={16} />}
            <span data-testid="mil-word" style={{ fontFamily: FONTS.mono, fontSize: ch.touch ? 22 : 20, fontWeight: 800, letterSpacing: '-0.02em', color: milOn ? t.onAlarm : c.mil === false ? t.ok : t.fg2 }}>
              {c.mil === null ? 'MIL ?' : milOn ? 'MIL ON' : 'MIL OFF'}
            </span>
          </span>
        </div>
        <div data-testid="mil-line" style={{ fontSize: TYPE.label, fontWeight: 700, color: headInk2, fontFamily: FONTS.mono, letterSpacing: '-0.02em', marginTop: 1 }}>{milLine(c, nowMs)}</div>
      </div>
      <div style={{ flexGrow: 1, minHeight: 0, overflowY: 'auto' }}>
        {c.codes.map((code) => <CodeRow key={`${code.code}:${code.status}`} c={code} t={t} nowMs={nowMs} touch={ch.touch} />)}
        {!showError && status}
      </div>
      {showError && status}
      <div style={{ flexShrink: 0, borderTop: `1px solid ${t.line}`, padding: `${ch.touch ? 8 : 6}px 12px`, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Button testId="codes-read" label={c.busy === 'reading' ? 'READING…' : 'READ'} onClick={() => actions?.read()} disabled={busy} t={t} hit={ch.hit} tight={ch.touch} />
        <Button testId="codes-clear" label={c.busy === 'clearing' ? 'CLEARING…' : clearArmed ? 'TAP AGAIN' : 'CLEAR'} onClick={onClear} disabled={busy} hot={clearArmed} t={t} hit={ch.hit} tight={ch.touch} />
        <span style={{ marginLeft: 'auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', fontSize: TYPE.label, fontWeight: 700, color: t.fg2, whiteSpace: 'nowrap', textAlign: 'right' }}>
          Stalls <span style={{ fontFamily: FONTS.mono, fontSize: TYPE.title, fontWeight: 800, color: t.fg }} data-testid="stall-count">{stalls}</span>
        </span>
      </div>
    </Panel>
  );
}
