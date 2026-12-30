/**
 * Small controls shared by F7 Bytes and F8 Setup: buttons, cards, tabs,
 * inputs and the progress block. They wear the shared look of ui/kit (the
 * Map view's): a card is a panel with a hairline and an accent rail, a button
 * is the kit's button, and every button, tab, input, select and checkbox row
 * is at least useChrome().hit high (52 for a finger, 36 with a mouse). Only
 * theme tokens are used, so Dracula and Darker both work.
 *
 * The theme comes from ThemeContext; the screens wrap themselves in
 * <ThemeContext.Provider value={theme}>.
 */

import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';
import { btnStyle, panelStyle, panelFill, TYPE, useChrome } from '../kit';
import { DRACULA, FONTS, type Theme } from '../theme';

export const ThemeContext = createContext<Theme>(DRACULA);
export const useTheme = () => useContext(ThemeContext);

export const mono: CSSProperties = { fontFamily: FONTS.mono };

export function Button(props: {
  children: ReactNode; onClick?: () => void; kind?: 'normal' | 'primary' | 'danger'; disabled?: boolean;
  hotkey?: string; title?: string; active?: boolean; style?: CSSProperties; type?: 'button' | 'submit'; 'aria-label'?: string; testId?: string;
}) {
  const t = useTheme();
  const ch = useChrome();
  const { kind = 'normal', disabled, active } = props;
  const ink = kind === 'danger' ? t.onAlarm : kind === 'primary' || active ? t.onAccent : t.fg;
  return (
    <button
      type={props.type ?? 'button'}
      onClick={props.onClick}
      disabled={disabled}
      title={props.title}
      aria-label={props['aria-label']}
      aria-pressed={active}
      data-testid={props.testId}
      style={{
        ...btnStyle(t, { hit: ch.hit, primary: kind === 'primary', danger: kind === 'danger', pressed: active, disabled }),
        borderRadius: 0, ...props.style,
      }}
    >
      {props.hotkey && <span style={{ ...mono, fontSize: TYPE.tiny, fontWeight: 700, border: `1px solid ${ink}`, padding: '0 4px' }}>{props.hotkey}</span>}
      {props.children}
    </button>
  );
}

export function Card(props: { title?: ReactNode; right?: ReactNode; children: ReactNode; style?: CSSProperties; bodyStyle?: CSSProperties }) {
  const t = useTheme();
  const ch = useChrome();
  return (
    <section style={{ ...panelStyle(t, { cut: false }), background: panelFill(t), display: 'flex', flexDirection: 'column', ...props.style }}>
      {(props.title || props.right) && (
        <header style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', flexShrink: 0, borderBottom: `1px solid ${t.line}` }}>
          <h3 style={{ margin: 0, fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', flex: 1, minWidth: 0 }}>{props.title}</h3>
          {props.right}
        </header>
      )}
      <div style={{ padding: ch.pad + 2, minHeight: 0, flex: 1, overflow: 'auto', ...props.bodyStyle }}>{props.children}</div>
    </section>
  );
}

export function Tabs<K extends string>(props: { items: readonly (readonly [K, string])[]; value: K; onChange: (k: K) => void; label: string }) {
  const t = useTheme();
  const ch = useChrome();
  return (
    <div role="tablist" aria-label={props.label} style={{ display: 'flex', flexWrap: 'wrap', rowGap: 4, paddingBottom: 4, borderBottom: `1px solid ${t.line}` }}>
      {props.items.map(([k, text], i) => {
        const on = k === props.value;
        return (
          <button
            key={k}
            role="tab"
            aria-selected={on}
            onClick={() => props.onChange(k)}
            style={{ ...btnStyle(t, { hit: ch.hit, pressed: on }), borderRadius: 0, ...(i === 0 ? {} : { marginLeft: -2 }) }}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}

/** Style of an input, select or text area: sunk into the panel, 36 high unless `extra` says more (the controls below pass the finger height). */
export function inputStyle(t: Theme, extra: CSSProperties = {}): CSSProperties {
  return {
    background: t.bg, color: t.fg, border: `2px solid ${t.rule}`, borderRadius: 0, padding: '6px 10px', fontSize: 14,
    fontFamily: FONTS.sans, fontWeight: 600, minHeight: 36, boxSizing: 'border-box', ...extra,
  };
}

/** The sizes an input takes from the screen: hit height, larger type for a finger. */
function fieldSize(ch: { touch: boolean; hit: number }): CSSProperties {
  return { minHeight: ch.hit, ...(ch.touch ? { fontSize: 16 } : {}) };
}

export function TextInput(props: { value: string; onChange: (v: string) => void; placeholder?: string; monospace?: boolean;
  style?: CSSProperties; onEnter?: () => void; 'aria-label'?: string; disabled?: boolean; type?: string }) {
  const t = useTheme();
  const ch = useChrome();
  return (
    <input
      type={props.type ?? 'text'}
      value={props.value}
      disabled={props.disabled}
      aria-label={props['aria-label']}
      placeholder={props.placeholder}
      onChange={(e) => props.onChange(e.target.value)}
      onKeyDown={(e) => { if (e.key === 'Enter') props.onEnter?.(); e.stopPropagation(); }}
      style={inputStyle(t, { ...fieldSize(ch), ...(props.monospace ? { ...mono, fontWeight: 700 } : {}), ...(props.disabled ? { opacity: 0.45 } : {}), ...props.style })}
    />
  );
}

export function Select<V extends string>(props: { value: V; options: readonly (readonly [V, string])[]; onChange: (v: V) => void;
  'aria-label'?: string; style?: CSSProperties; disabled?: boolean }) {
  const t = useTheme();
  const ch = useChrome();
  return (
    <select
      value={props.value}
      disabled={props.disabled}
      aria-label={props['aria-label']}
      onChange={(e) => props.onChange(e.target.value as V)}
      style={inputStyle(t, { ...fieldSize(ch), background: t.sunk, fontWeight: 700, cursor: props.disabled ? 'default' : 'pointer', ...(props.disabled ? { opacity: 0.45 } : {}), ...props.style })}
    >
      {props.options.map(([v, text]) => <option key={v} value={v} style={{ background: t.bg, color: t.fg }}>{text}</option>)}
    </select>
  );
}

export function TextArea(props: { value: string; onChange?: (v: string) => void; rows?: number; readOnly?: boolean;
  style?: CSSProperties; 'aria-label'?: string; placeholder?: string }) {
  const t = useTheme();
  return (
    <textarea
      value={props.value}
      readOnly={props.readOnly}
      rows={props.rows ?? 8}
      aria-label={props['aria-label']}
      placeholder={props.placeholder}
      spellCheck={false}
      onChange={(e) => props.onChange?.(e.target.value)}
      onKeyDown={(e) => e.stopPropagation()}
      style={inputStyle(t, { ...mono, fontSize: TYPE.label, fontWeight: 500, width: '100%', resize: 'vertical', lineHeight: 1.4,
        ...(props.readOnly ? { border: `1px solid ${t.line}`, borderLeft: `4px solid ${t.rule}` } : {}), ...props.style })}
    />
  );
}

export function Check(props: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; disabled?: boolean }) {
  const t = useTheme();
  const ch = useChrome();
  const box = ch.touch ? 26 : 18;
  return (
    <label style={{ display: 'inline-flex', alignItems: 'center', gap: ch.touch ? 12 : 8, minHeight: ch.hit, fontSize: ch.touch ? TYPE.body : undefined,
      cursor: props.disabled ? 'default' : 'pointer', fontWeight: 600, opacity: props.disabled ? 0.45 : 1, touchAction: 'manipulation' }}>
      <input
        type="checkbox"
        checked={props.checked}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.target.checked)}
        style={{ width: box, height: box, margin: 0, flexShrink: 0, accentColor: t.accent }}
      />
      {props.children}
    </label>
  );
}

/** Percentage, stage, a bar and a detail line; kind '' working, 'ok' done, 'err' failed (the words say it too). */
export function ProgressBlock(props: { stage: string; pct: number | null; detail?: string; kind?: '' | 'ok' | 'err' }) {
  const t = useTheme();
  const color = props.kind === 'ok' ? t.ok : props.kind === 'err' ? t.alarm : t.accent;
  return (
    <div role="status" style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 8, padding: '6px 10px 8px', background: t.sunk, borderLeft: `4px solid ${color}` }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <span style={{ ...mono, fontSize: TYPE.value, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em' }}>{props.pct === null ? '' : `${Math.round(props.pct)}%`}</span>
        <span style={{ fontSize: TYPE.body, fontWeight: 700 }}>{props.stage}</span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={props.pct ?? undefined}
        style={{ height: 8, background: t.line, position: 'relative' }}
      >
        <div style={{ position: 'absolute', inset: 0, width: props.pct === null ? '30%' : `${Math.max(0, Math.min(100, props.pct))}%`, background: color }} />
      </div>
      {props.detail && <span style={{ color: t.fg2, fontSize: TYPE.label, fontWeight: 600 }}>{props.detail}</span>}
    </div>
  );
}

/** A status mark that carries its meaning in the shape and word, colour second. */
export function StatusMark(props: { status: string }) {
  const t = useTheme();
  const s = props.status;
  const style: CSSProperties = { ...mono, fontSize: TYPE.tiny, fontWeight: 800, padding: '2px 7px', display: 'inline-block', whiteSpace: 'nowrap', boxSizing: 'border-box', border: '2px solid transparent' };
  if (s === 'verified') return <span style={{ ...style, background: t.ok, borderColor: t.ok, color: t.bg }}>✓ verified</span>;
  if (s === 'suspect') return <span style={{ ...style, background: t.alarm, borderColor: t.alarm, color: t.onAlarm }}>✗ suspect</span>;
  return <span style={{ ...style, border: `2px dashed ${t.unverified}`, color: t.unverified }}>? unverified</span>;
}

export function Note(props: { children: ReactNode; style?: CSSProperties }) {
  const t = useTheme();
  return <p style={{ color: t.fg2, fontSize: TYPE.label, margin: '6px 0', lineHeight: 1.45, ...props.style }}>{props.children}</p>;
}

/** Save text or bytes as a file (browser download; the Tauri shell may replace this). */
export function downloadFile(name: string, data: string | Uint8Array, type = 'application/octet-stream'): void {
  const blob = new Blob([typeof data === 'string' ? data : new Uint8Array(data)], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function readFileAsBytes(file: Blob): Promise<Uint8Array> {
  if (typeof file.arrayBuffer === 'function') return file.arrayBuffer().then((b) => new Uint8Array(b));
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(new Uint8Array(r.result as ArrayBuffer));
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(file);
  });
}
