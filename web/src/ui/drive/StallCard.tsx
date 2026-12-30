/**
 * The stall catcher card (screens/drive.py StallCard): a panel with the
 * catcher's state as a shape and a word, the buffer as a thin bar, and the
 * count of stalls. It fills with the alarm colour while saving or triggered.
 */
import { useSession, type StallStatus } from '../../core/session';
import { FONTS, type Theme } from '../theme';
import { useTheme } from '../shell/useTheme';
import { Meter, TYPE, levelColours, panelStyle, type Level } from '../kit';

export const STATE_WORD: Record<StallStatus['state'], string> = {
  off: 'OFF', standby: 'STANDBY', armed: 'ARMED', saving: 'SAVING', triggered: 'TRIGGERED',
};

export function stallSentence(st: StallStatus): string {
  const g = (n: number) => String(Number(n.toFixed(2)));
  if (st.state === 'triggered' && st.lastFile) return `Saved ${st.lastFile}. Enter opens it in Replay, Esc dismisses.`;
  if (st.state === 'off') return 'Off: the catcher runs while recording. Ctrl+R starts a recording.';
  if (st.state === 'standby')
    return `Recording. Arms once the engine runs, then fires on RPM = 0 or ECU silent 1 s. Saves ${g(st.preS)} s before and ${g(st.postS)} s after.`;
  return `Fires on RPM = 0 after running, or ECU silent 1 s. Saves ${g(st.preS)} s before and ${g(st.postS)} s after.`;
}

function StateIcon({ state, ink }: { state: StallStatus['state']; ink: string }) {
  return (
    <svg width={44} height={44} viewBox="0 0 44 44" aria-hidden style={{ flexShrink: 0 }}>
      {state === 'armed' && <circle cx={22} cy={22} r={15} fill="none" stroke={ink} strokeWidth={8} />}
      {state === 'standby' && (
        <>
          <circle cx={22} cy={22} r={17} fill="none" stroke={ink} strokeWidth={5} />
          <path d="M22 3 A19 19 0 0 0 22 41 Z" fill={ink} />
        </>
      )}
      {(state === 'saving' || state === 'triggered') && <polygon points="13,0 31,0 44,13 44,31 31,44 13,44 0,31 0,13" fill={ink} />}
      {state === 'off' && <rect x={6} y={6} width={32} height={32} fill="none" stroke={ink} strokeWidth={7} />}
    </svg>
  );
}

export function StallCard() {
  const t: Theme = useTheme();
  const st = useSession((s) => s.stall);
  const hot = st.state === 'triggered' || st.state === 'saving';
  const level: Level = hot ? 2 : 0;
  const c = levelColours(t, level);
  const ink = c.ink;
  const saving = st.state === 'saving';
  // off: no bar at all, the buffer is not filling
  const frac = st.state === 'off' ? null : st.preS && st.postS ? (saving ? (st.postS - st.postLeftS) / st.postS : st.bufferS / st.preS) : 0;
  const right = saving
    ? `+${(st.postS - st.postLeftS).toFixed(1)} / ${st.postS} s`
    : `${st.bufferS.toFixed(1)} / ${st.preS} s`;
  const word = STATE_WORD[st.state];
  return (
    <section
      data-testid="stall-card"
      aria-label="Stall catcher"
      data-level={level || undefined}
      style={{ ...panelStyle(t, { level }), height: 268, flexShrink: 0, padding: '8px 14px 12px 12px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
    >
      <div style={{ fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.07em', color: c.ink2 }}>STALL CATCHER</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, height: 62 }}>
        <StateIcon state={st.state} ink={ink} />
        <span style={{ fontSize: word.length > 7 ? 38 : 52, fontWeight: 800, letterSpacing: '-0.02em' }}>{word}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: TYPE.label, fontWeight: 700, marginTop: 2, marginBottom: 6 }}>
        <span>{saving ? 'Saving after trigger' : 'Pre-trigger buffer'}</span>
        <span style={{ fontFamily: FONTS.mono, fontSize: TYPE.body, fontWeight: 800, letterSpacing: '-0.02em' }}>{right}</span>
      </div>
      <Meter t={t} frac={frac} level={level} height={10} />
      <p style={{ margin: '10px 0 0', fontSize: TYPE.label, fontWeight: 600, lineHeight: '20px', flexGrow: 1, overflow: 'hidden' }}>{stallSentence(st)}</p>
      <div style={{ borderTop: `1px solid ${hot ? ink : t.line}`, paddingTop: 6, paddingRight: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: TYPE.label, fontWeight: 700 }}>
        <span>Stalls this drive</span>
        <span style={{ fontFamily: FONTS.mono, fontSize: TYPE.title, fontWeight: 800 }} data-testid="stall-count">{st.count}</span>
      </div>
    </section>
  );
}
