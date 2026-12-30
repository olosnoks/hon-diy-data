/**
 * F8 Setup (design: "Alarms, the CYD black box (map push, SD drives,
 * firmware), units, cable and map files"). Tabs: Alarms, CYD black box,
 * Units, Cable, Files, Theme, Downloads, About.
 *
 * The router renders screens without props, so the integrator registers
 * what the tabs need once with registerSetupDeps (alarm engine, CYD client,
 * drive store, map store); everything has a safe default.
 *
 * The look is the shared kit's (0.4.0): the tabs are one row of joined
 * segments, each card is a panel with an accent rail, a pick-one is a
 * segment row, and every button, select and row is `hit` high (52 on the
 * radio, 36 with a mouse). The pieces below (SetupPanel, Row, Hint, Line)
 * are this file's own; the other tabs draw theirs from bytes/controls.
 */

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import type { DriveStore, PortInfo, TransportPicker } from '../../core/types';
import { useSession } from '../../core/session';
import { DARKER, DRACULA, FONTS, type Theme } from '../theme';
import { useTheme as useShellTheme } from '../shell/useTheme';
import { downloadFile, mono, Note, ProgressBlock, readFileAsBytes, Select, ThemeContext, useTheme } from '../bytes/controls';
import { Btn, Panel, panelFill, Seg, TYPE, useChrome } from '../kit';
import { SHIPPED_MAP } from '../bytes/deps';
import { CAR_MAP_TEXT } from '../../core/addressmap/car-map';
import { tryParse } from '../bytes/MapView';
import { validateMap } from '../bytes/model/mapdoc';
import { AlarmsTab, type AlarmSource } from './AlarmsTab';
import { DownloadsTab } from './DownloadsTab';
import { isNativeApp, nativeAppVersion } from '../../platform/native';
import type { CydClient } from './cyd/client';
import { CydTab, type Confirm } from './cyd/CydTab';
import { useCable, type Protocol } from './settings';
import { registeredSetupDeps, setupDepsVersion, subscribeSetupDeps, type ConnectionControl, type DriveSendControl, type PlatformFacts, type SetupDeps, type StorageControl } from './deps';
import { MapTab } from './MapTab';
import { SendCard } from './SendCard';
import { StorageCard } from './StorageCard';
import pkg from '../../../package.json';

export type SetupTab = 'alarms' | 'cyd' | 'units' | 'cable' | 'files' | 'map' | 'theme' | 'downloads' | 'about';
export const TABS: readonly (readonly [SetupTab, string])[] = [
  ['alarms', 'Alarms'], ['cyd', 'CYD black box'], ['units', 'Units'], ['cable', 'Cable'], ['files', 'Files'], ['map', 'Map'], ['theme', 'Theme'], ['downloads', 'Downloads'], ['about', 'About'],
];

/** The tabs shown: the Android app on the car radio does the CYD's job itself (ECU, GPS, logging, stall
 *  catcher), so the CYD's tab is left out there unless a CYD is actually connected. */
export function tabsFor(app: boolean, cydOn: boolean): readonly (readonly [SetupTab, string])[] {
  return app && !cydOn ? TABS.filter(([k]) => k !== 'cyd') : TABS;
}

export type { ConnectionControl, PlatformFacts, SetupDeps } from './deps';
export { registerSetupDeps } from './deps';

function defaultPlatform(): PlatformFacts {
  return { platform: 'web', serial: typeof navigator !== 'undefined' && 'serial' in navigator ? 'webserial' : 'none', files: 'unknown', notes: [] };
}

export function defaultSetupDeps(): SetupDeps {
  return {
    alarms: null, cyd: null, store: null, storage: null, driveSend: null, picker: null, mapText: SHIPPED_MAP, saveMap: null, platform: defaultPlatform,
    versions: { app: pkg.version }, confirm: (text) => window.confirm(text), connection: null,
  };
}

/** A card of this screen: a kit panel with its title, padded, never squeezed by the column it sits in. */
function SetupPanel(props: { title: string; children: ReactNode; style?: CSSProperties }) {
  const t = useTheme();
  const ch = useChrome();
  return (
    <Panel t={t} title={props.title} style={{ flexShrink: 0, ...props.style }} bodyStyle={{ padding: ch.touch ? '12px 14px 14px' : '10px 12px 12px', fontSize: TYPE.body }}>
      {props.children}
    </Panel>
  );
}

/** A label with its control: `hit` high, a hairline under it. */
function Row(props: { label: string; children: ReactNode }) {
  const t = useTheme();
  const ch = useChrome();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `${ch.touch ? 240 : 220}px minmax(0, 1fr)`, gap: 12, alignItems: 'center', minHeight: ch.hit, padding: '4px 0', borderBottom: `1px solid ${t.line}` }}>
      <span style={{ fontWeight: 700, fontSize: TYPE.body }}>{props.label}</span><div style={{ minWidth: 0 }}>{props.children}</div>
    </div>
  );
}

/** A note under the controls, at the smallest size a driver reads. */
function Hint(props: { children: ReactNode; style?: CSSProperties }) {
  return <Note style={{ fontSize: TYPE.label, margin: '8px 0 0', ...props.style }}>{props.children}</Note>;
}

/** A row of buttons that wraps. */
const buttons = (gap: number, extra: CSSProperties = {}): CSSProperties => ({ display: 'flex', gap, flexWrap: 'wrap', ...extra });

/** A select as high as a finger needs, never wider than its row. */
function selectStyle(t: Theme, hit: number, extra: CSSProperties = {}): CSSProperties {
  return { minHeight: hit, fontSize: hit >= 48 ? 17 : TYPE.body, fontWeight: 600, background: t.sunk, maxWidth: '100%', ...extra };
}

/** A mono status line. */
const line: CSSProperties = { ...mono, fontSize: TYPE.body, fontWeight: 700 };

function UnitsTab() {
  const units = useSession((s) => s.units);
  const setUnits = useSession((s) => s.setUnits);
  const t = useTheme();
  return (
    <SetupPanel title="Units" style={{ maxWidth: 760 }}>
      <Row label="Display units">
        <Seg t={t} label="Display units" wrap value={units} onChange={setUnits}
          items={[['imperial', 'US (°F, mph, mi, inHg, gal/h)'], ['metric', 'Metric (°C, km/h, kPa, L/h)']]} />
      </Row>
      <Hint>Only the screens change: logs, the database and exports stay metric, as in the Python app. The CYD has its own `units` line in HANDHELD.CFG (CYD black box &gt; Config).</Hint>
    </SetupPanel>
  );
}

/** In the Android app with no CYD connected: the radio does the CYD's job, so its controls are left out. */
function useNoCyd(): boolean {
  const off = useSession((s) => s.cyd.state === 'off');
  return off && isNativeApp();
}

/** The simulator is for development only: shown with ?sim in the address. The owner's app never shows made-up data. */
function devSim(): boolean {
  try { return new URLSearchParams(window.location.search).has('sim'); } catch { return false; }
}

const SOURCE_TEXT: Record<'kkl' | 'cyd' | 'sim' | '', string> = {
  kkl: 'KKL cable', cyd: 'through the CYD', sim: 'simulator (dev)', '': 'not connected',
};

function ConnectionCard(props: { connection: ConnectionControl; picker: TransportPicker | null; ports: PortInfo[]; onPorts: (p: PortInfo[]) => void }) {
  const t = useTheme();
  const ch = useChrome();
  const ecu = useSession((s) => s.ecu);
  const cable = useCable();
  const [msg, setMsg] = useState('');
  const run = async (f: () => Promise<void>) => {
    setMsg('');
    try { await f(); } catch (e) { setMsg((e as Error).message); }
  };
  const connectCable = () => run(async () => {
    let ports = props.ports.length ? props.ports : props.picker ? await props.picker.list() : [];
    let port = ports.find((p) => p.id === cable.ecuPort) ?? ports.find((p) => p.guess === 'ecu');
    if (!port && props.picker?.request) {
      const asked = await props.picker.request();
      if (asked) { ports = [...ports.filter((p) => p.id !== asked.id), asked]; port = asked; }
    }
    props.onPorts(ports);
    if (!port) { setMsg(props.picker ? 'No KKL cable picked.' : 'No serial access on this platform: use the simulator.'); return; }
    cable.set({ ecuPort: port.id });
    await props.connection.connectPort(port);
  });
  const current = props.connection.current();
  const source = props.connection.source?.() ?? (current ? 'kkl' : '');
  const connectCyd = props.connection.connectCyd;
  const noCyd = useNoCyd();
  return (
    <SetupPanel title="Connection" style={{ maxWidth: 860, marginBottom: ch.gap }}>
      <div style={{ ...line, marginBottom: 4 }} data-testid="connection-source">
        {`Source: ${SOURCE_TEXT[source]}`}
      </div>
      <div style={{ ...line, marginBottom: 10, color: current ? t.fg : t.fg2 }} data-testid="connection-state">
        {current ? `${current}: ${ecu.state}${ecu.detail ? ` (${ecu.detail})` : ''}` : 'not connected'}
      </div>
      <div style={buttons(ch.gap)}>
        <Btn t={t} primary={!current} onClick={() => void connectCable()} disabled={!props.picker}>Connect the KKL cable</Btn>
        {connectCyd && !noCyd && <Btn t={t} onClick={() => void run(() => connectCyd())} disabled={!props.picker}>Connect through the CYD</Btn>}
        {devSim() && <Btn t={t} onClick={() => void run(() => props.connection.connectSim())}>Simulator (dev)</Btn>}
        <Btn t={t} onClick={() => void run(() => props.connection.disconnect())} disabled={!current}>Disconnect</Btn>
      </div>
      {!noCyd && <Hint>With no KKL cable on the laptop the app reads the ECU through the CYD (its own K-line cable, over its USB-C); a KKL cable plugged in takes over.</Hint>}
      <Hint>An OBD2 (ISO 9141-2) slow init takes about 3 s: keep SkonData in front while it connects (a hidden tab slows its timers and the init fails).</Hint>
      {msg && <Hint style={{ color: t.alarm, fontWeight: 700 }}>{msg}</Hint>}
    </SetupPanel>
  );
}

function CableTab(props: { picker: TransportPicker | null; notes: string[]; connection: ConnectionControl | null }) {
  const t = useTheme();
  const ch = useChrome();
  const cable = useCable();
  const [ports, setPorts] = useState<PortInfo[]>([]);
  const [msg, setMsg] = useState('');
  const noCyd = useNoCyd();
  const list = async () => {
    if (!props.picker) { setMsg('No serial access on this platform: the simulator still works.'); return; }
    try { setPorts(await props.picker.list()); setMsg(''); } catch (e) { setMsg((e as Error).message); }
  };
  const request = async () => {
    if (!props.picker?.request) return;
    try {
      const p = await props.picker.request();
      if (p) {
        setPorts((xs) => [...xs.filter((x) => x.id !== p.id), p]);
        if (p.guess === 'cyd') cable.set({ cydPort: p.id }); else cable.set({ ecuPort: p.id });
      }
    } catch (e) { setMsg((e as Error).message); }
  };
  const opts = (current: string, prefer: 'ecu' | 'cyd') => [
    ['', prefer === 'ecu' ? 'Ask / first FTDI (KKL)' : 'Ask / first CH340 (CYD)'] as const,
    ...ports.map((p) => [p.id, `${p.label}${p.guess !== 'unknown' ? `  (${p.guess === 'ecu' ? 'KKL cable' : 'CYD'})` : ''}`] as const),
    ...(current && !ports.some((p) => p.id === current) ? [[current, `${current} (last used)`] as const] : []),
  ];
  return (
    <>
    {props.connection && <ConnectionCard connection={props.connection} picker={props.picker} ports={ports} onPorts={setPorts} />}
    <SetupPanel title="Cable and ports" style={{ maxWidth: 860 }}>
      <div style={buttons(ch.gap, { marginBottom: 8 })}>
        <Btn t={t} onClick={() => void list()}>List ports</Btn>
        {props.picker?.request && <Btn t={t} onClick={() => void request()}>Add a port…</Btn>}
      </div>
      <Row label="ECU (KKL cable)"><Select aria-label="ECU port" value={cable.ecuPort} onChange={(v) => cable.set({ ecuPort: v })} options={opts(cable.ecuPort, 'ecu')} style={selectStyle(t, ch.hit, { minWidth: 360 })} /></Row>
      {!noCyd && <Row label="CYD black box (USB-C)"><Select aria-label="CYD port" value={cable.cydPort} onChange={(v) => cable.set({ cydPort: v })} options={opts(cable.cydPort, 'cyd')} style={selectStyle(t, ch.hit, { minWidth: 360 })} /></Row>}
      <Row label="Baud">
        <Select aria-label="baud" value={String(cable.baud)} onChange={(v) => cable.set({ baud: Number(v) as 0 | 9600 | 10400 })} style={selectStyle(t, ch.hit)}
          options={[['0', 'From the address map (10400 on the P2P)'], ['10400', '10400 (with the wake frame)'], ['9600', '9600 (kerpz P2T)']]} />
      </Row>
      <Row label="Protocol">
        <Select aria-label="protocol" value={cable.protocol} onChange={(v: Protocol) => cable.set({ protocol: v })} style={selectStyle(t, ch.hit)}
          options={[['auto', 'Auto: Honda reads, OBD2 (ISO 9141-2) if they stay unanswered'], ['honda', 'Honda reads only'], ['obd2', 'OBD2 (ISO 9141-2) only']]} />
      </Row>
      <div style={buttons(ch.gap, { marginTop: 10 })}><Btn t={t} onClick={cable.reset}>Defaults</Btn></div>
      {cable.ecuPort && cable.ecuPort === cable.cydPort && <Hint style={{ color: t.warn, fontWeight: 700 }}>The ECU and the CYD cannot share a port.</Hint>}
      {msg && <Hint>{msg}</Hint>}
      {props.notes.map((n) => <Hint key={n}>{n}</Hint>)}
      {!noCyd && <Hint>The CYD is the black box: when it relays, the ECU frames come through its USB-C and the KKL cable is not needed.</Hint>}
    </SetupPanel>
    </>
  );
}

function FilesTab(props: { store: DriveStore | null; storage: StorageControl | null; driveSend: DriveSendControl | null; mapText: string; saveMap: ((t: string) => Promise<void>) | null; confirm: Confirm }) {
  const t = useTheme();
  const ch = useChrome();
  const [msg, setMsg] = useState('');
  const [exporting, setExporting] = useState<{ done: number; total: number } | null>(null);
  const dbInput = useRef<HTMLInputElement>(null);
  const mapInput = useRef<HTMLInputElement>(null);
  const map = tryParse(props.mapText).map;
  const exportDb = async (range: 'today' | 'week' | 'all' = 'all') => {
    if (!props.store) return;
    try {
      if (props.store.exportToDownloads) {
        setMsg('');
        setExporting({ done: 0, total: 0 });
        const r = await props.store.exportToDownloads(range, setExporting);
        setMsg(`Saved to ${r.where} (${(r.bytes / 1048576).toFixed(1)} MB)`);
        return;
      }
      const data = await props.store.exportDb();
      downloadFile('hondalog.db', data);
      setMsg(`hondalog.db exported (${(data.length / 1048576).toFixed(1)} MB)`);
    } catch (e) { setMsg(`not exported: ${(e as Error).message}`); } finally { setExporting(null); }
  };
  const importDb = async (f: File | undefined) => {
    if (!f || !props.store) return;
    try { const n = await props.store.importDb(await readFileAsBytes(f)); setMsg(`${n} drives imported from ${f.name}`); } catch (e) { setMsg(`not imported: ${(e as Error).message}`); }
  };
  const loadMap = async (f: File | undefined, text?: string) => {
    const body = text ?? (f ? new TextDecoder().decode(await readFileAsBytes(f)) : '');
    const problems = validateMap(body).filter((p) => !p.startsWith('note:'));
    if (problems.length) { setMsg(`NO  ${problems[0]}`); return; }
    const m = tryParse(body).map!;
    if (!props.saveMap) { setMsg(`OK  ${m.version} #${m.hash}, but this build has no map store to save it to.`); return; }
    if (!props.confirm(`Use ${m.version} (#${m.hash}) as the address map from now on?`)) return;
    try {
      await props.saveMap(body);
      setMsg(`OK  ${m.version} #${m.hash} is the address map now. Push it to the CYD (CYD black box > Map) so the hashes match.`);
    } catch (e) { setMsg((e as Error).message); }
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: ch.gap, maxWidth: 860 }}>
      {props.driveSend && <SendCard control={props.driveSend} confirm={props.confirm} />}
      <SetupPanel title="Drive database (hondalog.db)">
        <Hint style={{ margin: '0 0 8px' }}>The same SQLite file as the Python app: drives move between the two.</Hint>
        <div style={buttons(ch.gap)}>
          {props.store?.exportToDownloads && <Btn t={t} disabled={!!exporting} onClick={() => void exportDb('today')}>Export today</Btn>}
          {props.store?.exportToDownloads && <Btn t={t} disabled={!!exporting} onClick={() => void exportDb('week')}>Export last 7 days</Btn>}
          <Btn t={t} disabled={!props.store || !!exporting} onClick={() => void exportDb()}>{props.store?.exportToDownloads ? 'Export everything' : 'Export hondalog.db'}</Btn>
          <Btn t={t} disabled={!props.store} onClick={() => dbInput.current?.click()}>Import a hondalog.db…</Btn>
          <input ref={dbInput} type="file" hidden accept=".db,.sqlite" aria-label="database to import" onChange={(e) => { void importDb(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        {exporting && <ProgressBlock stage="Making the file" pct={exporting.total ? (100 * exporting.done) / exporting.total : 0} detail={exporting.total ? `${exporting.done} of ${exporting.total} drives` : undefined} />}
        {!props.store && <Hint>The drive store is not connected in this build.</Hint>}
      </SetupPanel>
      <StorageCard storage={props.storage} confirm={props.confirm} />
      <SetupPanel title="Address map files">
        <div style={{ ...line, marginBottom: 8 }} data-testid="map-in-use">
          {map ? `in use: ${map.version} #${map.hash} (${map.variant || 'no variant'}, ${map.channels.length} channels)` : 'the map in use does not load'}
        </div>
        <div style={buttons(ch.gap)}>
          <Btn t={t} onClick={() => downloadFile('addressmap.toml', props.mapText, 'text/plain')}>Export addressmap.toml</Btn>
          <Btn t={t} onClick={() => mapInput.current?.click()}>Load a map file…</Btn>
          <Btn t={t} onClick={() => void loadMap(undefined, CAR_MAP_TEXT)}>Back to the shipped car map</Btn>
          <Btn t={t} onClick={() => void loadMap(undefined, SHIPPED_MAP)}>Generic first-guess map</Btn>
          <input ref={mapInput} type="file" hidden accept=".toml" aria-label="map file to load" onChange={(e) => { void loadMap(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        <Hint>Edit the map on F7 Bytes &gt; Address map. A map is checked before it is used; the version hash goes into every drive and the CYD compares it.</Hint>
      </SetupPanel>
      {msg && <Hint style={{ color: msg.startsWith('NO') ? t.alarm : t.fg, fontSize: TYPE.body, fontWeight: 700, margin: 0 }}>{msg}</Hint>}
    </div>
  );
}

function ThemeTab() {
  const theme = useSession((s) => s.theme);
  const setTheme = useSession((s) => s.setTheme);
  const ch = useChrome();
  // each swatch is a small panel drawn in its own theme; the chosen one has the accent outline and the tick
  const swatch = (th: Theme, name: 'dracula' | 'darker', title: string) => {
    const on = theme === name;
    return (
      <button key={name} type="button" onClick={() => setTheme(name)} aria-pressed={on}
        style={{ background: panelFill(th), color: th.fg, border: `2px solid ${on ? th.accent : th.rule}`, borderLeft: `${on ? 8 : 4}px solid ${th.accent}`, boxSizing: 'border-box',
          padding: ch.touch ? '14px 16px' : '12px 14px', width: 300, maxWidth: '100%', minHeight: ch.hit, textAlign: 'left', cursor: 'pointer', borderRadius: 0, fontFamily: FONTS.sans, touchAction: 'manipulation' }}>
        <div style={{ fontWeight: 800, fontSize: ch.touch ? 20 : TYPE.title, letterSpacing: '0.02em' }}>{title}{on ? '  ✓' : ''}</div>
        <div style={{ display: 'flex', gap: 4, marginTop: 10, flexWrap: 'wrap' }}>
          {[th.panel, th.sunk, th.accent, th.warn, th.alarm, th.ok, ...th.series].map((c, i) => <span key={i} style={{ width: 22, height: 22, background: c, border: `1px solid ${th.line}` }} />)}
        </div>
      </button>
    );
  };
  return (
    <SetupPanel title="Theme" style={{ maxWidth: 760 }}>
      <div style={buttons(12)}>{swatch(DRACULA, 'dracula', 'Dracula')}{swatch(DARKER, 'darker', 'Darker')}</div>
      <Hint>F9 switches anywhere. There are only dark themes: no white screens. The CYD uses the same palette.</Hint>
    </SetupPanel>
  );
}

function AboutTab(props: { versions: Record<string, string>; platform: PlatformFacts; mapText: string }) {
  const map = tryParse(props.mapText).map;
  const cyd = useSession((s) => s.cyd);
  const rows: [string, string][] = [
    ...Object.entries(props.versions).map(([k, v]) => [k === 'app' ? 'SkonData (web)' : k, v] as [string, string]),
    ['platform', `${props.platform.platform} · serial ${props.platform.serial} · files ${props.platform.files}`],
    ['address map', map ? `${map.version} #${map.hash}` : 'does not load'],
    ['CYD firmware', cyd.hello ? `${cyd.hello.fw} (${cyd.hello.variant}, map #${cyd.hello.mapHash})` : 'not connected'],
  ];
  return (
    <SetupPanel title="About" style={{ maxWidth: 760 }}>
      {rows.map(([k, v]) => <Row key={k} label={k}><span style={{ ...line, overflowWrap: 'anywhere' }}>{v}</span></Row>)}
      {props.platform.notes.map((n) => <Hint key={n}>{n}</Hint>)}
      <Hint>No network at runtime except cached OpenStreetMap tiles on the GPS map and the Downloads tab's release check. No analytics. Drives (their GPS track included) leave the device only when you export them or send them to Drive.</Hint>
    </SetupPanel>
  );
}

export interface SetupScreenProps { deps?: Partial<SetupDeps>; theme?: Theme; initialTab?: SetupTab }

export default function SetupScreen(props: SetupScreenProps) {
  const sessionTheme = useShellTheme();
  const theme = props.theme ?? sessionTheme;
  const depsVersion = useSyncExternalStore(subscribeSetupDeps, setupDepsVersion);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const deps = useMemo<SetupDeps>(() => ({ ...defaultSetupDeps(), ...registeredSetupDeps(), ...props.deps }), [props.deps, depsVersion]);
  const [tab, setTab] = useState<SetupTab>(props.initialTab ?? 'alarms');
  const wanted = useSession((s) => s.setupTab);
  useEffect(() => {
    if (!wanted) return;
    if (TABS.some(([k]) => k === wanted)) setTab(wanted as SetupTab);
    useSession.getState().openSetup(null);
  }, [wanted]);
  const [mapText, setMapText] = useState(deps.mapText);
  const saveMap = deps.saveMap ? async (t: string) => { await deps.saveMap!(t); setMapText(t); } : null;
  const ecuPort = useCable((s) => s.ecuPort);
  const platform = useMemo(() => { try { return deps.platform(); } catch { return defaultPlatform(); } }, [deps]);
  const map = tryParse(mapText).map;
  const setCyd = useSession((s) => s.setCyd);
  const cydOn = useSession((s) => s.cyd.state !== 'off');
  const tabs = tabsFor(isNativeApp(), cydOn || tab === 'cyd');
  const ch = useChrome();
  return (
    <ThemeContext.Provider value={theme}>
      <div data-testid="setup-screen" style={{ background: theme.bg, color: theme.fg, fontFamily: FONTS.sans, height: '100%', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <div style={{ flexShrink: 0, padding: `${ch.touch ? ch.pad : 0}px ${ch.pad}px`, borderBottom: `1px solid ${theme.line}`, background: theme.panel }}>
          <Seg t={theme} tabs wrap label="Setup tabs" value={tab} onChange={setTab} items={tabs.map(([k, text]): [SetupTab, ReactNode] => [k, text])} />
        </div>
        <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: ch.pad }}>
          {tab === 'alarms' && <AlarmsTab source={deps.alarms} mapText={mapText} />}
          {tab === 'cyd' && (
            <CydTab client={deps.cyd} mapText={mapText} mapLabel={map ? `${map.version} #${map.hash}` : 'the map does not load'} confirm={deps.confirm} ecuPort={ecuPort}
              onHello={(h) => setCyd({ mapHash: h.map, mapMatch: map && h.map ? h.map === map.hash : null })} />
          )}
          {tab === 'units' && <UnitsTab />}
          {tab === 'cable' && <CableTab picker={deps.picker} notes={platform.notes} connection={deps.connection} />}
          {tab === 'files' && <FilesTab store={deps.store} storage={deps.storage} driveSend={deps.driveSend} mapText={mapText} saveMap={saveMap} confirm={deps.confirm} />}
          {tab === 'map' && <MapTab confirm={deps.confirm} />}
          {tab === 'theme' && <ThemeTab />}
          {tab === 'downloads' && <DownloadsTab running={nativeAppVersion() ?? deps.versions.app ?? pkg.version} />}
          {tab === 'about' && <AboutTab versions={deps.versions} platform={platform} mapText={mapText} />}
        </div>
      </div>
    </ThemeContext.Provider>
  );
}

export type { AlarmSource } from './AlarmsTab';
export { alarmSourceFromEngine } from './AlarmsTab';
export type { CydClient } from './cyd/client';
