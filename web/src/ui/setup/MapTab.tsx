/** Setup > Map: a file per US state, kept on the radio, so the map works with no internet (CarPlay on). */
import { useEffect, useState } from 'react';
import { canKeepMaps, cancelMaps, downloadMaps, loadCatalog, removeMap, useMaps, type MapCatalog } from '../../platform/nativemaps';
import { deviceFreeBytes } from '../../platform/nativeupdate';
import { Button, Card, mono, Note, ProgressBlock, useTheme } from '../bytes/controls';
import type { Confirm } from './cyd/CydTab';

export const sizeText = (bytes: number): string => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`);
/** Kept free for the drives. */
const SPARE = 500e6;

export function MapTab(props: { confirm: Confirm; load?: () => Promise<MapCatalog> }) {
  const t = useTheme();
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
  return (
    <Card title="Offline maps">
      <div style={{ ...mono, marginBottom: 6 }} data-testid="map-status">
        {Object.keys(m.installed).length ? `${Object.keys(m.installed).length} on the radio, ${sizeText(used)}` : 'None on the radio yet'}{free !== null ? ` · ${sizeText(free)} free` : ''}
      </div>
      <Note style={{ marginTop: 0 }}>Pick your states and download them once on Wi-Fi (CarPlay off). After that the map needs no internet. Streets down to house level.</Note>
      {m.active && (
        <div style={{ marginBottom: 12 }}>
          <ProgressBlock stage={`Downloading ${active?.name ?? m.active.id}`} pct={m.active.total ? (100 * m.active.done) / m.active.total : null}
            detail={`${sizeText(m.active.done)} of ${sizeText(m.active.total)}${m.queue.length ? ` · ${m.queue.length} more after this` : ''}`} />
          <Button onClick={cancelMaps} testId="map-stop">Stop</Button>
        </div>
      )}
      {(m.error || problem) && <Note style={{ color: t.alarm }}>{m.error || problem}</Note>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '8px 20px', marginTop: 10 }}>
        {packs.map((p) => {
          const here = m.installed[p.id];
          const waiting = p.id === m.active?.id ? 'downloading' : m.queue.some((q) => q.id === p.id) ? 'waiting' : '';
          return (
            <div key={p.id} data-testid={`map-${p.id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 40 }}>
              <span style={{ flex: 1, fontSize: 16, fontWeight: 700, color: here ? t.ok : t.fg }}>{here ? '✓ ' : ''}{p.name}</span>
              <span style={{ ...mono, color: t.fg2 }}>{sizeText(p.bytes)}</span>
              {here ? <Button onClick={() => { if (props.confirm(`Delete the map of ${p.name}? It can be downloaded again.`)) removeMap(p.id); }}>Delete</Button>
                : waiting ? <span style={{ width: 92, textAlign: 'center' }}>{waiting}</span>
                  : <Button kind="primary" disabled={!fits(p.bytes)} onClick={() => downloadMaps(catalog!, [p])}>Download</Button>}
            </div>
          );
        })}
      </div>
      {missing.length > 1 && (
        <div style={{ marginTop: 14 }}>
          <Button testId="map-all" disabled={!fits(all)} onClick={() => { if (props.confirm(`Download the other ${missing.length} states? ${sizeText(all)}.`)) downloadMaps(catalog!, missing); }}>
            Download all the others ({sizeText(all)}){fits(all) ? '' : ': not enough room'}
          </Button>
        </div>
      )}
      <Note>Map data © OpenStreetMap contributors (ODbL), tiles by Protomaps.</Note>
    </Card>
  );
}
