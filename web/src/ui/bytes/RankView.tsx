/** Rank addresses: the correlation finder on the sweep history. Rank against
 *  a channel of the map, a shape you make by hand, or a typed value; give the
 *  best address to a channel through the map editor (rawtools.py RankCard,
 *  backends.py PollerMapper.rank / assign).
 *
 *  Drawn with the shared kit (0.4.0): one panel, the candidates as a list of
 *  rows a finger can pick (the chosen one filled, with an accent stripe), the
 *  score as a thin bar beside its figure. */

import { useState, type CSSProperties } from 'react';
import { Meter, Panel, panelStyle, TYPE, useChrome } from '../kit';
import { Button, mono, Note, Select, TextInput, useTheme } from './controls';
import { candLabel, findValue, matchFormula, rankAgainstChannel, rankShape, type Candidate } from './model/correlate';
import { hex2 } from './model/hex';
import { assignAddress, type ParsedMap } from './model/mapdoc';
import type { MemoryScanner } from './model/scanner';
import { mappedAt, useScannerRevision } from './ScannerView';

export const MIN_SWEEPS = 5;

export interface RankRow {
  candidate: Candidate; label: string; score: number; r: number; formula: string; lo: number; hi: number; mapped: string; note: string;
}

export interface RankRef { key: string; label: string; kind: 'channel' | 'shape' | 'value'; verified: boolean }

export function rankReferences(map: ParsedMap | null): RankRef[] {
  const chans = (map?.channels ?? []).filter((c) => c.kind === 'value')
    .map((c) => ({ key: c.name, label: c.label, kind: 'channel' as const, verified: c.status === 'verified' }))
    .sort((a, b) => Number(b.verified) - Number(a.verified));
  return [...chans, { key: 'shape:rise', label: 'Rises steadily', kind: 'shape', verified: false },
    { key: 'shape:fall', label: 'Falls steadily', kind: 'shape', verified: false },
    { key: 'value', label: 'A value you type (tach, meter)', kind: 'value', verified: false }];
}

/** The finder on the scanner's sweeps. Returns rows, or a reason when empty. */
export function rankNow(scanner: MemoryScanner, map: ParsedMap | null, ref: string, top = 8,
  typed?: { target: number; formula: string }): { rows: RankRow[]; why: string } {
  const rec = scanner.recording();
  if (rec.length < (ref === 'value' ? 1 : MIN_SWEEPS)) {
    return { rows: [], why: `${rec.length} sweeps so far: sweep for a few seconds while the signal changes, then rank` };
  }
  const span = (c: Candidate) => {
    const addrs = Array.from({ length: c.width }, (_, k) => Math.min(255, c.addr + k));
    return [Math.min(...addrs.map((a) => scanner.minv[a]!)), Math.max(...addrs.map((a) => scanner.maxv[a]!))] as const;
  };
  try {
    if (ref === 'value') {
      if (!typed || !Number.isFinite(typed.target)) return { rows: [], why: 'type the value the gauge shows' };
      const hits = findValue(rec, typed.target, typed.formula || 'x', 0, 0.05, [1, 2], top);
      const rows = hits.map((h) => {
        const [lo, hi] = span(h.candidate);
        return { candidate: h.candidate, label: candLabel(h.candidate), score: Math.max(0, 1 - h.error / Math.max(1e-9, Math.abs(typed.target) * 0.05)),
          r: 1, formula: typed.formula, lo, hi, mapped: mappedAt(map, h.candidate.addr)?.name ?? '',
          note: `reads ${Number(h.decoded.toPrecision(4))}, moves ${Number(h.spread.toPrecision(3))}` };
      });
      return { rows, why: rows.length ? '' : 'nothing reads that value with this formula' };
    }
    const shape = ref.startsWith('shape:');
    if (!shape && !map) return { rows: [], why: 'the address map does not load' };
    const t = rec.t;
    const matches = shape ? rankShape(rec, ref.split(':')[1] as 'rise' | 'fall', t[0]!, t[t.length - 1]!, { top })
      : rankAgainstChannel(rec, map!, ref, { top });
    const rows = matches.map((m) => {
      const [lo, hi] = span(m.candidate);
      return { candidate: m.candidate, label: candLabel(m.candidate), score: m.score, r: shape ? m.rho : m.r, formula: shape ? '' : matchFormula(m),
        lo, hi, mapped: mappedAt(map, m.candidate.addr)?.name ?? '', note: m.notes.join('; ') };
    });
    return { rows, why: rows.length ? '' : 'nothing moved with it in these sweeps' };
  } catch (e) {
    return { rows: [], why: `!! ${(e as Error).message}` };
  }
}

export function RankView(props: { scanner: MemoryScanner; map: ParsedMap | null; mapText: string; setMapText: (t: string) => void;
  onPick: (addr: number) => void; confirm?: (text: string) => boolean }) {
  const t = useTheme();
  const ch = useChrome();
  const { scanner, map } = props;
  useScannerRevision(scanner);
  const refs = rankReferences(map);
  const [ref, setRef] = useState(refs[0]?.key ?? 'shape:rise');
  const [rows, setRows] = useState<RankRow[]>([]);
  const [why, setWhy] = useState('');
  const [ranked, setRanked] = useState(false);
  const [sel, setSel] = useState(0);
  const [target, setTarget] = useState('');
  const [formula, setFormula] = useState('x');
  const [assignTo, setAssignTo] = useState(map?.channels[0]?.name ?? '');
  const [msg, setMsg] = useState('');
  const confirm = props.confirm ?? ((text: string) => window.confirm(text));
  const cur = refs.find((r) => r.key === ref) ?? refs[0]!;

  const instruction = cur.kind === 'shape'
    ? `Clear changes (C), then move one thing steadily ${ref.endsWith('rise') ? 'up' : 'down'} while it sweeps (a slow pedal press, the engine warming). Then Rank now.`
    : cur.kind === 'value'
      ? 'Hold the condition steady (tach at 3000, meter reading), type the value and the formula to decode with, then Rank now.'
      : `Sweep while ${cur.label} changes. The addresses that moved with it are listed; its own bytes are left out.${cur.verified ? '' : ' It is unverified itself: a weak reference.'}`;

  const doRank = () => {
    const out = rankNow(scanner, map, ref, 8, { target: Number(target), formula });
    setRows(out.rows); setWhy(out.why); setRanked(true); setSel(0);
    if (out.rows[0]) props.onPick(out.rows[0].candidate.addr);
  };
  const row = rows[sel];
  const assign = () => {
    if (!row || !assignTo) return;
    const chan = map?.channels.find((c) => c.name === assignTo);
    const was = chan ? `${chan.label} (${chan.name}) now 0x${hex2(chan.addr)}` : assignTo;
    if (!confirm(`${was}\n\nwill read ${row.label} from now on. It is marked unverified and the map's version moves on. The formula is not changed.`)) return;
    try {
      props.setMapText(assignAddress(props.mapText, assignTo, row.candidate.addr, row.candidate.width, row.candidate.endian));
      setMsg(`${assignTo} now reads ${row.label} (unverified; save the map on the Address map tab)`);
    } catch (e) { setMsg(`!! ${(e as Error).message}`); }
  };

  const hit = ch.hit;
  const cell: CSSProperties = { padding: '4px 8px', height: hit, boxSizing: 'border-box' };
  const head: CSSProperties = { padding: '6px 8px', fontWeight: 800, letterSpacing: '0.06em', color: t.fg2, borderBottom: `1px solid ${t.line}`, whiteSpace: 'nowrap' };
  const num: CSSProperties = { ...mono, fontWeight: 700, letterSpacing: '-0.02em' };
  const band: CSSProperties = { display: 'flex', gap: ch.gap, alignItems: 'center', flexWrap: 'wrap' };

  return (
    <Panel t={t} title="Rank addresses · what followed a signal" style={{ minWidth: 0, minHeight: 0 }}
      bodyStyle={{ padding: ch.pad + 2, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: ch.gap }}>
      <div style={band}>
        <Select aria-label="reference" value={ref} onChange={(v) => { setRef(v); setRows([]); setRanked(false); }} style={{ minWidth: 280, minHeight: hit }}
          options={refs.map((r) => [r.key, r.kind === 'channel' ? `Follows: ${r.label}${r.verified ? '  (verified)' : '  (unverified)'}` : r.label] as const)} />
        {cur.kind === 'value' && <>
          <TextInput aria-label="typed value" value={target} onChange={setTarget} placeholder="3000" monospace style={{ width: 100, minHeight: hit }} />
          <TextInput aria-label="decode formula" value={formula} onChange={setFormula} placeholder="x / 4" monospace style={{ width: 140, minHeight: hit }} />
        </>}
        <Button hotkey="G" kind="primary" onClick={doRank} disabled={!scanner.available() && scanner.recording().length === 0} style={{ minHeight: hit }}>Rank now</Button>
        <span style={{ ...num, fontSize: TYPE.label, background: t.sunk, border: `1px solid ${t.line}`, padding: '4px 10px' }}>{scanner.recording().length} sweeps in the history</span>
      </div>
      <Note style={{ color: t.fg, fontSize: TYPE.label, margin: 0, padding: '6px 10px', background: t.bg, borderLeft: `4px solid ${t.accent}` }}>{instruction}</Note>
      <div style={{ ...panelStyle(t, { rail: false, cut: false }), background: t.panel, overflowX: 'auto', flexShrink: 0 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: TYPE.body }}>
          <thead><tr style={{ ...mono, fontSize: TYPE.tiny, textAlign: 'left' }}><th style={{ ...head, paddingLeft: 13 }}>ADDRESS</th><th style={head}>FOLLOWS IT</th><th style={head}>RANGE</th><th style={head}>NOW</th><th style={head}>FIT / NOTE</th><th style={{ ...head, textAlign: 'right' }}>IN THE MAP AS</th></tr></thead>
          <tbody>
            {rows.map((r, i) => {
              const on = i === sel;
              const v = scanner.cur[r.candidate.addr]!;
              return (
                <tr key={r.label} onClick={() => { setSel(i); props.onPick(r.candidate.addr); }} aria-selected={on}
                  style={{ background: on ? t.sunk : 'transparent', color: t.fg, cursor: 'pointer', borderBottom: `1px solid ${t.line}`,
                    outline: on ? `2px solid ${t.accent}` : undefined, outlineOffset: -2, touchAction: 'manipulation' }}>
                  <td style={{ ...cell, ...num, fontWeight: 800, paddingLeft: 13, boxShadow: `inset 5px 0 0 ${on ? t.accent : 'transparent'}`, whiteSpace: 'nowrap' }}>{r.label}</td>
                  <td style={{ ...cell, whiteSpace: 'nowrap' }}>
                    <span style={{ display: 'inline-block', width: 110, verticalAlign: 'middle' }}>
                      <Meter t={t} frac={r.score} height={8} />
                    </span>
                    <span style={{ ...num, fontWeight: 800, marginLeft: 8 }}>{r.score.toFixed(2)}{r.r >= 0 ? '↑' : '↓'}</span>
                  </td>
                  <td style={{ ...cell, ...num, whiteSpace: 'nowrap' }}>{r.lo}–{r.hi}</td>
                  <td style={{ ...cell, ...num }}>{v >= 0 ? hex2(v) : '--'}</td>
                  <td style={{ ...cell, ...mono, fontSize: TYPE.tiny, color: t.fg2 }}>{[r.formula ? `fits ${r.formula}` : '', r.note].filter(Boolean).join('; ')}</td>
                  <td style={{ ...cell, textAlign: 'right', fontWeight: 700, color: r.mapped ? t.fg : t.fg2 }}>{r.mapped || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <Note style={{ fontSize: TYPE.label, margin: 0, padding: '10px 13px' }}>{ranked ? why || 'Nothing moved with it in these sweeps.' : 'Not ranked yet.'}</Note>}
      </div>
      <div style={{ ...band, padding: `${ch.pad}px 10px`, background: t.bg, border: `1px solid ${t.line}`, borderLeft: `4px solid ${t.accent}`, fontSize: TYPE.body, fontWeight: 600 }}>
        <span>Give {row ? <strong style={{ ...num, fontWeight: 800 }}>{row.label}</strong> : 'the selected address'} to</span>
        <Select aria-label="assign to channel" value={assignTo} onChange={setAssignTo} style={{ minHeight: hit, minWidth: 0 }}
          options={(map?.channels ?? []).map((c) => [c.name, `${c.label} (${c.name}) now 0x${hex2(c.addr)}${c.status === 'verified' ? '  verified' : ''}`] as const)} />
        <Button kind="primary" onClick={assign} disabled={!row || !map} style={{ minHeight: hit }}>Assign to channel…</Button>
      </div>
      {msg && <Note style={{ color: t.fg, fontSize: TYPE.label, margin: 0, fontWeight: 700 }}>{msg}</Note>}
    </Panel>
  );
}
