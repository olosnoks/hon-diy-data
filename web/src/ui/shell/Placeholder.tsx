/**
 * Shown by the placeholder index files of screens that have not landed yet:
 * one centred panel with the screen's key, its name and what it will do.
 */
import { panelStyle, TYPE, useChrome } from '../kit/index';
import { FONTS } from '../theme';
import { useTheme } from './useTheme';

export function Placeholder({ fkey, name, what }: { fkey: string; name: string; what: string }) {
  const t = useTheme();
  const ch = useChrome();
  return (
    <div style={{ flexGrow: 1, minHeight: 0, height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: ch.pad * 2, boxSizing: 'border-box' }}>
      <div style={{ ...panelStyle(t), maxWidth: 680, padding: ch.touch ? '22px 30px 26px 26px' : '18px 26px 22px 22px', display: 'flex', flexDirection: 'column', gap: 12, fontFamily: FONTS.sans }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontFamily: FONTS.mono, fontWeight: 800, fontSize: TYPE.body, letterSpacing: '-0.02em', background: t.accent, color: t.onAccent, padding: '3px 9px' }}>{fkey}</span>
          <span style={{ fontSize: TYPE.value, fontWeight: 800, lineHeight: 1.1 }}>{name}</span>
        </div>
        <p style={{ margin: 0, fontSize: ch.touch ? TYPE.title : TYPE.body, fontWeight: 600, color: t.fg2, lineHeight: 1.45 }}>{what}</p>
        <p style={{ margin: 0, fontSize: TYPE.label, fontWeight: 700, color: t.fg2 }}>This screen is still being ported.</p>
      </div>
    </div>
  );
}
