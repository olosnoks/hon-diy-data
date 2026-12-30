/**
 * "Map a channel · guided" on the Verify page (the desktop's WizardCard,
 * screens/rawtools.py): the step row, the one emphasised instruction box, the
 * channel list (step 0) or the candidate addresses (step 3), and Back (B) /
 * Not it, try again / the primary button (N). The steps are model/wizard.ts.
 *
 * Drawn with the shared look (ui/kit): the instruction box is a panel with
 * the accent rail and the cut corner, each step has a thin bar under it
 * (green done, accent now), the lists are kit rows and the buttons are as
 * high as a finger needs (useChrome().hit).
 */
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { panelStyle, rowStyle, TYPE, useChrome } from '../kit';
import { Button, Card, mono, useTheme } from './controls';
import type { ParsedMap } from './model/mapdoc';
import type { MemoryScanner } from './model/scanner';
import { MapWizard } from './model/wizard';

const hex2 = (v: number) => (v >= 0 ? v.toString(16).toUpperCase().padStart(2, '0') : '--');

export function MapWizardCard(props: { scanner: MemoryScanner; map: ParsedMap | null; mapText: string; setMapText: (t: string) => void; clock: () => number }) {
  const t = useTheme();
  const ch = useChrome();
  const { scanner, map } = props;
  const wizard = useMemo(() => new MapWizard(scanner, props.clock), [scanner, props.clock]);
  const [, setTick] = useState(0);
  const bump = () => setTick((n) => n + 1);

  useEffect(() => {
    const off = scanner.onSweep((mem) => wizard.addSweep(mem));
    const timer = setInterval(() => { wizard.tick(); bump(); }, 250);
    return () => { off(); clearInterval(timer); };
  }, [scanner, wizard]);

  const next = () => {
    const text = wizard.next(map, props.mapText);
    if (text !== null) props.setMapText(text);
    bump();
  };
  const back = () => { wizard.back(); bump(); };
  const retry = () => { wizard.retry(map); bump(); };

  // N next, B back (desktop RawScreen.key), not while typing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'n' || e.key === 'N') { next(); e.preventDefault(); }
      else if (e.key === 'b' || e.key === 'B') { back(); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const w = wizard.view(map);
  const sel = wizard.picked ?? w.candidates[0]?.addr ?? null;
  const primaryOff = (w.step === 0 && w.primary !== 'Next') || w.primary === 'Recording…';
  // a list row: the kit's row (stripe on the left, filled and outlined when chosen), laid out as a grid
  const row = (selected: boolean, columns: string): CSSProperties => ({ ...rowStyle(t, { hit: ch.hit, selected }), display: 'grid', gridTemplateColumns: columns, columnGap: 10, padding: '2px 12px' });
  // the caps line over a list, lined up with the rows under it
  const head: CSSProperties = { ...mono, fontSize: TYPE.tiny, fontWeight: 800, letterSpacing: '0.06em', color: t.fg2, padding: '2px 12px 4px 17px' };
  const cell: CSSProperties = { ...mono, fontSize: TYPE.body, fontWeight: 700, whiteSpace: 'nowrap' };
  const COLS = '80px minmax(0, 1fr) 110px 50px';
  const btn: CSSProperties = { minHeight: ch.hit, ...(ch.touch ? { fontSize: 17, padding: '0 18px' } : {}) };

  return (
    <Card title="Map a channel · guided" right={w.target ? <span data-testid="wizard-target" style={{ fontSize: TYPE.label, fontWeight: 800, color: t.accent, whiteSpace: 'nowrap' }}>Target: {w.target}</span> : null}
      style={{ height: '100%' }} bodyStyle={{ display: 'flex', flexDirection: 'column', gap: ch.gap, overflow: 'hidden' }}>
      <ol aria-label="Steps" style={{ display: 'grid', gridTemplateColumns: `repeat(${w.steps.length}, minmax(0, 1fr))`, gap: 6, margin: 0, padding: 0, listStyle: 'none', flexShrink: 0 }}>
        {w.steps.map((name, i) => {
          const done = i < w.step, on = i === w.step;
          return (
            <li key={name} aria-current={on ? 'step' : undefined}
              style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, paddingBottom: 5, borderBottom: `4px solid ${done ? t.ok : on ? t.accent : t.line}` }}>
              <span style={{ ...mono, width: 28, height: 28, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: TYPE.label, fontWeight: 800,
                background: done ? t.ok : on ? t.accent : t.bg, color: done ? t.panel : on ? t.onAccent : t.fg2, border: `1px solid ${done ? t.ok : on ? t.accent : t.line}`, boxSizing: 'border-box' }}>
                {done ? '✓' : i + 1}
              </span>
              <span style={{ fontSize: on ? TYPE.body : TYPE.label, fontWeight: on ? 800 : 700, color: done || on ? t.fg : t.fg2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
            </li>
          );
        })}
      </ol>
      <div data-testid="wizard-box" style={{ ...panelStyle(t), background: t.bg, padding: '10px 18px 12px 14px', flexShrink: 0, position: 'relative' }}>
        <div data-testid="wizard-title" style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.01em', lineHeight: 1.15, paddingRight: w.busy !== null ? 180 : 0 }}>{w.title}</div>
        <div style={{ fontSize: TYPE.body, fontWeight: 600, marginTop: 4, lineHeight: 1.35, maxHeight: 62, overflow: 'hidden', color: t.fg }}>{w.body}</div>
        {w.busy !== null && (
          <div aria-label="Progress" style={{ position: 'absolute', right: 18, top: 16, width: 160, height: 8, background: t.line, boxShadow: `0 0 0 1px ${t.rule}` }}>
            <div style={{ position: 'absolute', inset: 0, width: `${Math.round(w.busy * 100)}%`, background: t.accent }} />
          </div>
        )}
      </div>
      <div role="listbox" aria-label={w.column} style={{ flex: '1 1 0', minHeight: 0, overflowY: 'auto' }}>
        {w.step === 0 && (
          <>
            <div style={head}>{w.column}</div>
            {w.targets.map((text, i) => (
              <div key={text} role="option" aria-selected={i === w.targetIndex} onClick={() => { wizard.pickTarget(i); bump(); }}
                style={row(i === w.targetIndex, 'minmax(0, 1fr)')}>
                <span style={{ ...cell, overflow: 'hidden', textOverflow: 'ellipsis' }}>{text}</span>
              </div>
            ))}
            {!w.targets.length && <div style={{ padding: '8px 12px', fontSize: TYPE.label, fontWeight: 600, color: t.fg2 }}>The address map does not load: fix it on the Address map tab first.</div>}
          </>
        )}
        {w.step === 3 && w.candidates.length > 0 && (
          <>
            <div style={{ ...head, display: 'grid', gridTemplateColumns: COLS, columnGap: 10, alignItems: 'center', borderBottom: `1px solid ${t.line}` }}>
              <span>ADDR</span><span>{w.column}</span><span>RANGE SEEN</span><span style={{ textAlign: 'right' }}>NOW</span>
            </div>
            {w.candidates.map((c) => (
              <div key={c.addr} role="option" aria-selected={c.addr === sel} data-addr={c.addr} onClick={() => { wizard.pickCandidate(c.addr); bump(); }}
                style={row(c.addr === sel, COLS)}>
                <span style={{ ...cell, fontWeight: 800 }}>0x{hex2(c.addr)}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <span style={{ flex: '0 1 210px', height: 8, background: t.line, boxShadow: `0 0 0 1px ${t.rule}`, position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.round(Math.min(1, Math.max(0, c.score)) * 100)}%`, background: t.accent }} />
                  </span>
                  <span style={cell}>{c.score.toFixed(2)}</span>
                </span>
                <span style={cell}>{c.lo}–{c.hi}</span>
                <span style={{ ...cell, fontWeight: 800, textAlign: 'right' }}>{hex2(scanner.cur[c.addr] ?? -1)}</span>
              </div>
            ))}
          </>
        )}
      </div>
      <div style={{ display: 'flex', gap: ch.gap, flexShrink: 0 }}>
        <Button hotkey="B" onClick={back} disabled={!w.canBack} style={btn}>Back</Button>
        <div style={{ flexGrow: 1 }} />
        <Button onClick={retry} disabled={!w.canRetry || !scanner.available()} style={btn}>Not it, try again</Button>
        <Button kind="primary" hotkey="N" onClick={next} disabled={primaryOff} testId="wizard-primary" style={{ ...btn, minWidth: ch.touch ? 190 : 150, justifyContent: 'center' }}>{w.primary}</Button>
      </div>
    </Card>
  );
}
