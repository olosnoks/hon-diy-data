/** Unknown bytes: what the analysis says about every byte and bit the map
 *  does not decode with confidence, with the owner's notes and confidence.
 *
 *  Drawn with the shared kit (0.4.0): the list and the notes are two panels
 *  side by side as before; the list's rows are as high as a finger needs, the
 *  chosen one filled with an accent stripe, the heading row stays in view. */

import { useMemo, useState, type CSSProperties } from 'react';
import { Btn, Panel, TYPE, useChrome } from '../kit';
import { mono, Note, Select, TextArea, TextInput, useTheme } from './controls';
import { hex2 } from './model/hex';
import type { MemoryScanner } from './model/scanner';
import { CONFIDENCES, editEntry, mergedEntries, type Confidence, type NotesStore, type UnknownEntry } from './model/unknown';
import { useScannerRevision } from './ScannerView';

export function UnknownView(props: { store: NotesStore; scanner: MemoryScanner; onPick: (addr: number) => void;
  onChange?: (entries: UnknownEntry[]) => void }) {
  const t = useTheme();
  const ch = useChrome();
  const [rev, setRev] = useState(0);
  const entries = useMemo(() => mergedEntries(props.store), [props.store, rev]);
  const [filter, setFilter] = useState('');
  const [conf, setConf] = useState<'all' | Confidence>('all');
  const [sel, setSel] = useState<string | null>(null);
  useScannerRevision(props.scanner);
  const shown = entries.filter((e) => (conf === 'all' || e.confidence === conf)
    && (!filter || `${e.key} ${e.name} ${e.what} ${e.notes}`.toLowerCase().includes(filter.toLowerCase())));
  const edit = (key: string, change: Partial<Pick<UnknownEntry, 'notes' | 'confidence' | 'name'>>) => {
    editEntry(props.store, key, change);
    setRev((r) => r + 1);
    props.onChange?.(mergedEntries(props.store));
  };
  const current = entries.find((e) => e.key === sel) ?? null;
  const confColor = (c: Confidence) => (c === 'high' ? t.ok : c === 'medium' ? t.warn : c === 'low' ? t.unverified : t.comment);
  const num: CSSProperties = { ...mono, fontSize: TYPE.body, fontWeight: 700, letterSpacing: '-0.02em', whiteSpace: 'nowrap' };
  const cell: CSSProperties = { padding: '5px 8px', verticalAlign: 'middle' };
  // the heading row stays put while the list scrolls; its rule is a shadow because a collapsed border would scroll away
  const head: CSSProperties = { position: 'sticky', top: 0, zIndex: 1, padding: '6px 8px', background: t.panel, color: t.fg2, boxShadow: `inset 0 -1px 0 ${t.line}`,
    fontSize: TYPE.tiny, fontWeight: 800, letterSpacing: '0.06em', whiteSpace: 'nowrap' };
  const field: CSSProperties = { display: 'block', fontSize: TYPE.label, fontWeight: 700 };
  const control: CSSProperties = { minHeight: ch.hit };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 380px', gap: ch.gap, height: '100%', minHeight: 0 }}>
      <Panel t={t} title={`Unknown bytes · ${shown.length} of ${entries.length}`} bodyStyle={{ overflow: 'auto' }} right={
        <div style={{ display: 'flex', gap: 8 }}>
          <TextInput aria-label="filter" value={filter} onChange={setFilter} placeholder="filter" style={{ ...control, width: 160 }} />
          <Select aria-label="confidence filter" value={conf} onChange={setConf} style={control}
            options={[['all', 'all'], ...CONFIDENCES.map((c) => [c, c] as const)]} />
        </div>
      }>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: TYPE.label }}>
          <thead>
            <tr style={{ ...mono, textAlign: 'left' }}>
              <th style={{ ...head, paddingLeft: 13 }}>ADDR</th><th style={head}>NAME</th><th style={head}>WHAT IT IS</th><th style={head}>NOW</th><th style={head}>CONFIDENCE</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((e) => {
              const on = e.key === sel;
              const v = props.scanner.cur[e.addr]!;
              const now = v < 0 ? '--' : e.bit === null ? hex2(v) : String((v >> e.bit) & 1);
              return (
                <tr key={e.key} onClick={() => { setSel(e.key); props.onPick(e.addr); }} aria-selected={on}
                  style={{ height: ch.hit, background: on ? t.sunk : 'transparent', color: t.fg, cursor: 'pointer', borderBottom: `1px solid ${t.line}`, touchAction: 'manipulation' }}>
                  <td style={{ ...cell, ...num, paddingLeft: 13, boxShadow: on ? `inset 5px 0 0 ${t.accent}` : 'none' }}>{e.bit === null ? e.key : `${e.key.split('.')[0]} b${e.bit}`}</td>
                  <td style={{ ...cell, ...num }}>{e.name}</td>
                  <td style={{ ...cell, lineHeight: 1.4, color: on ? t.fg : t.fg2 }}>{e.what}{e.notes ? <em style={{ color: t.fg }}> · {e.notes}</em> : null}</td>
                  <td style={{ ...cell, ...num, fontWeight: 800 }}>{now}</td>
                  <td style={cell}><span style={{ ...num, fontSize: TYPE.label, color: confColor(e.confidence), borderBottom: `2px solid ${confColor(e.confidence)}` }}>{e.confidence}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
      <Panel t={t} label={current ? `${current.key} · ${current.name}` : undefined} bodyStyle={{ padding: 10, overflow: 'auto' }}
        title={current ? <span title={`${current.key} · ${current.name}`} style={{ ...mono, textTransform: 'none', letterSpacing: 0, display: 'inline-block', maxWidth: 340, overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'bottom' }}>{`${current.key} · ${current.name}`}</span> : 'Notes'}>
        {current ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: ch.gap }}>
            <Note style={{ color: t.fg, fontSize: TYPE.label, margin: 0, padding: '6px 10px', background: t.sunk, borderLeft: `4px solid ${confColor(current.confidence)}` }}>{current.what}</Note>
            <Note style={{ fontSize: TYPE.label, margin: 0 }}><strong>Evidence:</strong> {current.evidence} <em>({current.source})</em></Note>
            <label style={field}>Name
              <TextInput aria-label="name" value={current.name} onChange={(v) => edit(current.key, { name: v })} monospace style={{ ...control, width: '100%' }} />
            </label>
            <label style={field}>Confidence{' '}
              <Select aria-label="confidence" value={current.confidence} onChange={(v) => edit(current.key, { confidence: v })} style={control}
                options={CONFIDENCES.map((c) => [c, c] as const)} />
            </label>
            <label style={field}>Your notes
              <TextArea aria-label="notes" value={current.notes} onChange={(v) => edit(current.key, { notes: v })} rows={6} />
            </label>
            <div><Btn t={t} onClick={() => props.onPick(current.addr)}>Show in the scanner</Btn></div>
          </div>
        ) : <Note style={{ fontSize: TYPE.label, margin: 0 }}>Pick a byte. Seeded from the 2026-11-26 analysis (README and drive-bytes); your notes and confidence are kept on this device.</Note>}
      </Panel>
    </div>
  );
}
