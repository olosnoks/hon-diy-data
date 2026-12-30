/**
 * Setup > Map: a file per region (each US state, and the UK in seven parts), kept on the radio, so the map
 * works with no internet (CarPlay on). The regions are rows in a scrolling panel: one that is on the radio has a green stripe and a ticked
 * box, the others an empty box; Download / Delete are finger sized. A running download shows its
 * percent over a thin bar.
 */
import { useEffect, useState } from 'react';
import { canKeepMaps, cancelMaps, downloadMaps, loadCatalog, removeMap, useMaps, type MapCatalog } from '../../platform/nativemaps';
import { deviceFreeBytes } from '../../platform/nativeupdate';
import { Card, mono, Note, useTheme } from '../bytes/controls';
import { Btn, levelColours, Meter, rowStyle, TYPE, useChrome } from '../kit';
import type { Confirm } from './cyd/CydTab';

export const sizeText = (bytes: number): string => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`);
/** Kept free for the drives. */
const SPARE = 500e6;

export function MapTab(props: { confirm: Confirm; load?: () => Promise<MapCatalog> }) {
  const t = useTheme();
  const ch = useChrome();
  const m = useMaps();
  const [catalog, setCatalog] = useState<MapCatalog | null>(null);
  const [problem, setProblem] = useState('');
  const can = canKeepMaps();
  useEffect(() => {
    if (can) (props.load ?? loadCatalog)().then(setCatalog, (e: Error) => setProblem(e.message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!can) return <Card title="Offline maps"><Note style={{ marginTop: 0 }}>Offline maps are kept by the Android app on the radio. Here the map comes from OpenStreetMap, and what you have seen stays for later.</Note></Card>;
  const packs = catalog?.packs ?? [];
  const missing = packs.filter((p) => !m.installed[p.id] && p.id !== m.active?.id && !m.queue.some((q) => q.id === p.id));
  const free = deviceFreeBytes();
  const used = Object.values(m.installed).reduce((a, b) => a + b, 0);
  const all = missing.reduce((a, p) => a + p.bytes, 0);
  const active = m.active && packs.find((p) => p.id === m.active!.id);
  const fits = (bytes: number) => free === null || bytes + SPARE < free;
  const pct = m.active && m.active.total ? (100 * m.active.done) / m.active.total : null;
  const alarm = levelColours(t, 2);
  const actW = ch.touch ? 132 : 104;
  const box = ch.touch ? 26 : 20;
  return (
    <Card title="Offline maps">
      <div style={{ ...mono, fontSize: TYPE.body, fontWeight: 700, letterSpacing: '-0.01em', marginBottom: 6 }} data-testid="map-status">
        {Object.keys(m.installed).length ? `${Object.keys(m.installed).length} on the radio, ${sizeText(used)}` : 'None on the radio yet'}{free !== null ? ` · ${sizeText(free)} free` : ''}
      </div>
      <Note style={{ marginTop: 0 }}>Pick the states or regions you drive in and download them once on Wi-Fi (CarPlay off). After that the map needs no internet. Streets down to house level.</Note>
      {m.active && (
        <div style={{ display: 'flex', alignItems: 'center', gap: ch.gap + 4, marginBottom: 12, padding: '8px 12px', background: t.sunk, borderLeft: `4px solid ${t.accent}` }}>
          <div role="status" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, minWidth: 0 }}>
              <span style={{ ...mono, fontSize: TYPE.value, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em' }}>{pct === null ? '' : `${Math.round(pct)}%`}</span>
              <span style={{ fontSize: TYPE.body, fontWeight: 700, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{`Downloading ${active?.name ?? m.active.id}`}</span>
            </div>
            <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct ?? undefined}>
              <Meter t={t} frac={pct === null ? null : pct / 100} height={8} />
            </div>
            <span style={{ ...mono, fontSize: TYPE.label, fontWeight: 700, color: t.fg2 }}>{`${sizeText(m.active.done)} of ${sizeText(m.active.total)}${m.queue.length ? ` · ${m.queue.length} more after this` : ''}`}</span>
          </div>
          <Btn t={t} onClick={cancelMaps} testId="map-stop" style={{ flexShrink: 0 }}>Stop</Btn>
        </div>
      )}
      {(m.error || problem) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: ch.hit, boxSizing: 'border-box', padding: '4px 12px', margin: '6px 0', background: alarm.bg, color: alarm.ink, fontSize: TYPE.body, fontWeight: 800 }}>
          <span aria-hidden>▲</span>
          <span style={{ minWidth: 0 }}>{m.error || problem}</span>
        </div>
      )}
      <div style={{ maxHeight: ch.touch ? 372 : 420, overflowY: 'auto', WebkitOverflowScrolling: 'touch', marginTop: 10, background: t.panel, border: `1px solid ${t.line}`, boxSizing: 'border-box' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', columnGap: 12 }}>
          {packs.map((p) => {
            const here = m.installed[p.id];
            const waiting = p.id === m.active?.id ? 'downloading' : m.queue.some((q) => q.id === p.id) ? 'waiting' : '';
            return (
              <div key={p.id} data-testid={`map-${p.id}`} data-installed={here ? true : undefined}
                style={{ ...rowStyle(t, { hit: ch.hit, colour: here ? t.ok : waiting ? t.accent : 'transparent' }), cursor: 'default', padding: `${ch.touch ? 0 : 3}px 8px ${ch.touch ? 0 : 3}px 10px` }}>
                <span style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 10, fontSize: ch.touch ? TYPE.title : TYPE.body, fontWeight: 700, color: here ? t.ok : t.fg }}>
                  {here
                    ? <span style={{ width: box, height: box, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', background: t.ok, color: t.bg, fontSize: box * 0.7, fontWeight: 800, lineHeight: 1 }}>{'✓ '}</span>
                    : <span aria-hidden style={{ width: box, height: box, flexShrink: 0, boxSizing: 'border-box', border: `2px solid ${t.rule}` }} />}
                  <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                </span>
                <span style={{ ...mono, fontSize: TYPE.label, fontWeight: 700, letterSpacing: '-0.02em', color: t.fg2, flexShrink: 0 }}>{sizeText(p.bytes)}</span>
                {here ? <Btn t={t} style={{ width: actW, flexShrink: 0 }} onClick={() => { if (props.confirm(`Delete the map of ${p.name}? It can be downloaded again.`)) removeMap(p.id); }}>Delete</Btn>
                  : waiting ? <span style={{ width: actW, flexShrink: 0, textAlign: 'center', fontSize: TYPE.label, fontWeight: 800, color: t.accent }}>{waiting}</span>
                    : <Btn t={t} primary style={{ width: actW, flexShrink: 0 }} disabled={!fits(p.bytes)} onClick={() => downloadMaps(catalog!, [p])}>Download</Btn>}
              </div>
            );
          })}
        </div>
      </div>
      {missing.length > 1 && (
        <div style={{ marginTop: 14 }}>
          <Btn t={t} testId="map-all" disabled={!fits(all)} style={{ whiteSpace: 'normal' }} onClick={() => { if (props.confirm(`Download the other ${missing.length} maps? ${sizeText(all)}.`)) downloadMaps(catalog!, missing); }}>
            Download all the others ({sizeText(all)}){fits(all) ? '' : ': not enough room'}
          </Btn>
        </div>
      )}
      <Note>Map data © OpenStreetMap contributors (ODbL), tiles by Protomaps.</Note>
    </Card>
  );
}
