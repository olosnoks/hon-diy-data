/**
 * F2 Drive's TROUBLE CODES card (in place of the stall catcher card, which
 * only ever said ARMED while recording). The MIL now and since when, every
 * stored and pending code with when it was first seen (drive and time in it,
 * to find it in Replay), READ and CLEAR (CLEAR asks for a second tap). Stalls
 * caught this drive stay in the footer; a caught stall still raises the banner.
 */
import { useEffect, useState } from 'react';
import { useSession, type CodesView, type TroubleCodeView } from '../../core/session';
import { FONTS, type Theme } from '../theme';
import { useTheme } from '../shell/useTheme';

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

function CodeRow({ c, t, nowMs }: { c: TroubleCodeView; t: Theme; nowMs: number }) {
  const at = driveText(c.drive, c.driveT);
  return (
    <div data-testid="code-row" style={{ borderTop: `1px solid ${t.line}`, padding: '4px 0' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 800, color: c.status === 'pending' ? t.warn : t.alarm }}>{c.code}</span>
        <span style={{ fontSize: 13, fontWeight: 700, color: t.fg2 }}>{c.status === 'pending' ? 'PENDING' : 'STORED'}{c.stallRelated ? ' · stall-related' : ''}</span>
      </div>
      <div style={{ fontSize: 13, fontWeight: 600, lineHeight: '17px' }}>{c.description}</div>
      <div style={{ fontSize: 12, fontWeight: 600, color: t.fg2, fontFamily: FONTS.mono }}>
        first seen {whenText(c.firstSeenUnixMs, nowMs)}{at ? ` · ${at}` : ''}
      </div>
    </div>
  );
}

function Button({ label, onClick, disabled, hot, t, testId }: { label: string; onClick: () => void; disabled: boolean; hot?: boolean; t: Theme; testId: string }) {
  return (
    <button
      type="button"
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      style={{
        font: `800 14px ${FONTS.sans}`, letterSpacing: '0.04em', padding: '6px 12px', minHeight: 34,
        background: hot ? t.alarm : t.sunk, color: hot ? t.onAlarm : t.fg, border: `2px solid ${hot ? t.alarm : t.rule}`,
        opacity: disabled ? 0.45 : 1, cursor: disabled ? 'default' : 'pointer',
      }}
    >
      {label}
    </button>
  );
}

export function CodesCard() {
  const t: Theme = useTheme();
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
  return (
    <section
      data-testid="codes-card"
      aria-label="Trouble codes"
      style={{ height: 268, flexShrink: 0, background: t.panel, color: t.fg, border: `2px solid ${milOn ? t.alarm : t.rule}`, padding: '8px 12px', display: 'flex', flexDirection: 'column' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.06em', color: t.fg2 }}>TROUBLE CODES</span>
        <span data-testid="mil-word" style={{ fontSize: 18, fontWeight: 800, color: milOn ? t.alarm : c.mil === false ? t.ok : t.fg2 }}>
          {c.mil === null ? 'MIL ?' : milOn ? 'MIL ON' : 'MIL OFF'}
        </span>
      </div>
      <div data-testid="mil-line" style={{ fontSize: 12, fontWeight: 600, color: t.fg2, fontFamily: FONTS.mono, marginTop: 2 }}>{milLine(c, nowMs)}</div>
      <div style={{ flexGrow: 1, minHeight: 0, overflowY: 'auto', marginTop: 4 }}>
        {c.codes.map((code) => <CodeRow key={`${code.code}:${code.status}`} c={code} t={t} nowMs={nowMs} />)}
        <div data-testid="codes-status" style={{ fontSize: 13, fontWeight: 600, lineHeight: '17px', padding: '4px 0', color: c.error ? t.alarm : t.fg2 }}>
          {statusLine(c, nowMs)}
        </div>
      </div>
      <div style={{ borderTop: `2px solid ${t.line}`, paddingTop: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Button testId="codes-read" label={c.busy === 'reading' ? 'READING…' : 'READ'} onClick={() => actions?.read()} disabled={busy} t={t} />
        <Button testId="codes-clear" label={c.busy === 'clearing' ? 'CLEARING…' : clearArmed ? 'TAP AGAIN' : 'CLEAR'} onClick={onClear} disabled={busy} hot={clearArmed} t={t} />
        <span style={{ marginLeft: 'auto', fontSize: 13, fontWeight: 700 }}>
          Stalls <span style={{ fontFamily: FONTS.mono }} data-testid="stall-count">{stalls}</span>
        </span>
      </div>
    </section>
  );
}
