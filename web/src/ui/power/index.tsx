/**
 * F5 Power: a dyno from a logged pull (design canvas "3 · F5 Power"), in the
 * shared look of the Map view (ui/kit).
 *
 * Left, a panel with the pulls found automatically (one gear, throttle held,
 * rpm rising) and their quality; middle, the curve (torque and hp vs rpm with
 * the band, the dashed D16Y8 reference, the VTEC zone and the highest rpm
 * logged), the pull trace, or time in cell (the old Map 3D, flat); right, the
 * result (peak torque and power as big figures, each with a bar against the
 * published D16Y8 figure), the inputs in a panel that can be closed (open
 * with a mouse, closed on touch), then compare, baseline, CSV. Numbers are
 * "measured + modelled": the acceleration is measured, mass, losses, road
 * load and grade are assumptions.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { LoadedDrive } from '../../core/types';
import { useTheme } from '../shell/useTheme';
import { FONTS, type Theme } from '../theme';
import { useSession } from '../../core/session';
import { Btn, btnStyle, Meter, panelStyle, rowStyle, Seg, Stat, TYPE, useChrome } from '../kit';
import { saveText, type SaveFn } from '../gps/save';
import {
  analyseDrive, computeResult, curveCsv, DEFAULT_INPUTS, loadBaseline, ordinal, pullDetail, QUALITY_LABEL, REFERENCE_D16Y8,
  saveBaseline, thousands, tyreRadius, validInputs, type Baseline, type PowerInputs, type PowerResult, type PullItem,
} from './analysis';
import { buildCells } from './cells';
import CellView from './CellMap';
import { curveData, curveOptions, traceData, traceOptions, type Overlay } from './charts';
import { UPlotChart } from './UPlotChart';
import { useDrive } from './useDrive';
import { DrivePicker } from '../replay/DrivePicker';
import { useDriveSource } from '../replay/source';
import { DriveSelect, Empty, H2, inputStyle, Swatch } from './widgets';

type Tab = 'curve' | 'trace' | 'cells';
const INPUTS_KEY = 'hondalog.power.inputs';

function loadInputs(): PowerInputs {
  try {
    const raw = localStorage.getItem(INPUTS_KEY);
    const v = raw ? { ...DEFAULT_INPUTS, ...(JSON.parse(raw) as Partial<PowerInputs>) } : DEFAULT_INPUTS;
    return validInputs(v) ? DEFAULT_INPUTS : v;
  } catch {
    return DEFAULT_INPUTS;
  }
}

export function wallClock(drive: LoadedDrive | null, t: number): string {
  const start = drive?.info?.startedUnix;
  if (!start) return `${t.toFixed(1)} s`;
  const d = new Date((start + t) * 1000);
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
}

const qualityColour = (t: Theme, q: PullItem['quality']) => (q === 'full' ? t.ok : q === 'part' ? t.unverified : t.comment);

type Draft = Record<keyof PowerInputs, string>;

function draftOf(i: PowerInputs): Draft {
  return {
    massKg: String(i.massKg), tyre: i.tyre, drivetrainLossPct: String(i.drivetrainLossPct), rollN: String(i.rollN),
    aeroK: String(i.aeroK), gradePct: i.gradePct == null ? '' : String(i.gradePct),
  };
}

function parseDraft(d: Draft): PowerInputs | null {
  const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));
  const v: PowerInputs = {
    massKg: num(d.massKg), tyre: d.tyre, drivetrainLossPct: num(d.drivetrainLossPct), rollN: num(d.rollN), aeroK: num(d.aeroK),
    gradePct: d.gradePct.trim() === '' ? null : num(d.gradePct),
  };
  if ([v.massKg, v.drivetrainLossPct, v.rollN, v.aeroK].some((x) => !Number.isFinite(x))) return null;
  if (v.gradePct != null && !Number.isFinite(v.gradePct)) return null;
  return v;
}

/** An input of the inputs panel: as high as a finger needs, a little wider on touch. */
function fieldStyle(t: Theme, hit: number, width: number): CSSProperties {
  const touch = hit >= 48;
  return { ...inputStyle(t, touch ? Math.round(width * 1.3) : width), minHeight: hit, fontSize: touch ? TYPE.body : TYPE.label };
}

function NumField({ t, hit, label, value, onChange, unit, width = 70, placeholder }: {
  t: Theme; hit: number; label: string; value: string; onChange(v: string): void; unit?: string; width?: number; placeholder?: string;
}) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <input aria-label={label} inputMode="decimal" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} style={fieldStyle(t, hit, width)} />
      {unit && <span>{unit}</span>}
    </span>
  );
}

export interface PowerViewProps {
  t: Theme;
  drive: LoadedDrive | null;
  /** select the pull that overlaps this span (Replay's "Open in Power") */
  focus?: { t0: number; t1: number; seq: number } | null;
  header?: ReactNode;
  save?: SaveFn;
}

/** The screen without its data source (tests drive it directly). */
export function PowerView({ t, drive, focus, header, save = saveText }: PowerViewProps) {
  const [inputs, setInputs] = useState<PowerInputs>(loadInputs);
  const [draft, setDraft] = useState<Draft>(() => draftOf(loadInputs()));
  const [tab, setTab] = useState<Tab>('curve');
  const [selected, setSelected] = useState<string | null>(null);
  const [compare, setCompare] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [baseline, setBaseline] = useState<Baseline | null>(loadBaseline);
  const [showBaseline, setShowBaseline] = useState(false);
  const [note, setNote] = useState('');
  const ch = useChrome();
  // the inputs panel: open with a mouse, closed on touch, until the button is used
  const [inputsChoice, setInputsChoice] = useState<boolean | null>(null);
  const inputsOpen = inputsChoice ?? !ch.touch;

  const analysis = useMemo(() => analyseDrive(drive), [drive]);
  const pulls = useMemo(() => analysis?.pulls ?? [], [analysis]);

  const driveName = drive?.info.name ?? null;
  const pullsOf = useRef<string | null>(null);
  useEffect(() => {
    // a followed drive is read again every few seconds: the pull being looked at stays selected, and so does
    // the comparison (a pick in progress too); another drive starts over
    const same = pullsOf.current === driveName;
    pullsOf.current = driveName;
    setCompare((cur) => (same && cur && pulls.some((p) => p.id === cur) ? cur : null));
    if (!same) setPicking(false);
    setSelected((cur) => (cur && pulls.some((p) => p.id === cur) ? cur : pulls.find((p) => p.quality === 'full')?.id ?? pulls[0]?.id ?? null));
  }, [pulls, driveName]);

  useEffect(() => {
    if (!focus || !pulls.length) return;
    const hit = pulls.find((p) => p.pull.t0 <= focus.t1 && p.pull.t1 >= focus.t0);
    if (hit) { setSelected(hit.id); setTab('curve'); }
  }, [focus?.seq, pulls]); // eslint-disable-line react-hooks/exhaustive-deps

  const item = pulls.find((p) => p.id === selected) ?? null;
  const result = useMemo<PowerResult | null>(() => (drive && analysis && item ? computeResult(drive, analysis, item, inputs) : null),
    [drive, analysis, item, inputs]);
  const other = pulls.find((p) => p.id === compare) ?? null;
  const otherResult = useMemo(() => (drive && analysis && other ? computeResult(drive, analysis, other, inputs) : null),
    [drive, analysis, other, inputs]);
  const overlays: Overlay[] = useMemo(() => {
    const out: Overlay[] = [];
    if (otherResult) out.push({ label: `${wallClock(drive, otherResult.item.pull.t0)} pull`, points: otherResult.points, colour: t.series[2] });
    if (showBaseline && baseline) out.push({ label: `baseline ${baseline.label}`, points: baseline.points, colour: t.series[3] });
    return out;
  }, [otherResult, showBaseline, baseline, drive, t]);

  const title = item ? `${wallClock(drive, item.pull.t0)} pull` : '';
  const options = useMemo(() => curveOptions(t, overlays, analysis?.rpmMax ?? null, ''), [t, overlays, analysis]);
  const data = useMemo(() => curveData(result, overlays), [result, overlays]);
  const trace = useMemo(() => (analysis && item ? {
    options: traceOptions(t, item.pull.t1 - item.pull.t0),
    data: traceData(analysis.grid, item.pull.t0, item.pull.t1),
  } : null), [t, analysis, item]);
  const cells = useMemo(() => buildCells(drive), [drive]);

  const commit = (k: keyof PowerInputs, text: string) => {
    const next = { ...draft, [k]: text };
    setDraft(next);
    const parsed = parseDraft(next);
    const err = parsed ? validInputs(parsed) : 'numbers only';
    if (parsed && !err) {
      setInputs(parsed);
      try { localStorage.setItem(INPUTS_KEY, JSON.stringify(parsed)); } catch { /* blocked */ }
      setNote('');
    } else {
      setNote(`Check the inputs: ${err}.`);
    }
  };

  const pick = (p: PullItem) => {
    if (picking) {
      if (p.id !== selected) setCompare(p.id);
      setPicking(false);
      return;
    }
    setSelected(p.id);
    if (compare === p.id) setCompare(null);
  };

  const onCompare = () => {
    if (compare) { setCompare(null); setPicking(false); return; }
    if (!pulls.some((p) => p.id !== selected)) { setNote('No other pull in this drive to compare with.'); return; }
    setPicking(!picking);
  };

  const onBaseline = () => {
    if (!result) return;
    const b = saveBaseline(result, `${drive?.info.name ?? 'drive'} ${title}`);
    setBaseline(b);
    setShowBaseline(false);
    setNote(`Saved as the baseline: ${b.label}.`);
  };

  const onCsv = () => {
    if (!result) return;
    const name = `${drive?.info.name ?? 'drive'}_power_${wallClock(drive, result.item.pull.t0).replace(/[:.\s]/g, '')}`;
    save(`${name}.csv`, 'text/csv', curveCsv(result, inputs, drive?.info.name ?? ''));
    setNote(`Saved ${name}.csv on this device.`);
  };

  const small = ch.touch ? TYPE.label : TYPE.tiny;
  const text = ch.touch ? TYPE.body : TYPE.label;
  const head: CSSProperties = { fontSize: TYPE.label, letterSpacing: '0.07em' };
  const card = (cut: number | false = false): CSSProperties => ({ ...panelStyle(t, { cut }), display: 'flex', flexDirection: 'column', gap: 6, padding: '8px 12px 10px', flexShrink: 0 });
  /** One line of the inputs panel: its name on the left, the field or the figure on the right. */
  const line = (label: string, children: ReactNode, color?: string) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: ch.touch ? ch.hit : 28, fontSize: text }}>
      <span style={{ fontWeight: 600 }}>{label}</span>
      <span style={{ fontFamily: FONTS.mono, fontWeight: 700, color }}>{children}</span>
    </div>
  );

  return (
    <div style={{ height: '100%', minHeight: 0, display: 'flex', gap: ch.gap, padding: ch.pad, boxSizing: 'border-box', background: t.bg, color: t.fg, fontFamily: FONTS.sans }}>
      <aside aria-label="Pulls found" style={{ ...panelStyle(t, { cut: false }), width: 'clamp(210px, 21%, 290px)', flexShrink: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ padding: '8px 12px', borderBottom: `1px solid ${t.line}`, display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
          {header}
          <H2 style={head}>PULLS FOUND</H2>
          <div style={{ fontSize: TYPE.tiny, color: t.fg2, lineHeight: 1.4 }}>Found automatically: throttle at 50 % or more for 1.5 s in one gear, rpm rising. Full throttle = 80 % or more for 1 s of it; the rest are part-throttle pulls.</div>
        </div>
        <div role="listbox" aria-label="Pulls" style={{ overflowY: 'auto', minHeight: 0 }}>
          {pulls.map((p) => {
            const on = p.id === selected, cmp = p.id === compare;
            return (
              <div key={p.id} role="option" aria-selected={on} tabIndex={0} onClick={() => pick(p)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(p); } }}
                style={{ ...rowStyle(t, { hit: ch.hit, selected: on, ...(cmp && !on ? { colour: t.series[2] } : {}) }), flexDirection: 'column', alignItems: 'stretch', justifyContent: 'center', gap: 2, padding: '8px 12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <span style={{ fontFamily: FONTS.mono, fontSize: ch.touch ? TYPE.title : TYPE.body, fontWeight: 800, letterSpacing: '-0.02em' }}>{wallClock(drive, p.pull.t0)}</span>
                  <span style={{ fontSize: small, fontWeight: 800, color: qualityColour(t, p.quality), textAlign: 'right' }}>{QUALITY_LABEL[p.quality]}</span>
                </div>
                <div style={{ fontSize: text, fontWeight: 700 }}>{ordinal(p.pull.gear)} · {thousands(p.pull.rpm0)}–{thousands(p.pull.rpm1)} rpm{cmp ? ' · compared' : ''}</div>
                <div style={{ fontSize: small, fontWeight: 600, color: t.fg2 }}>{pullDetail(p)}</div>
              </div>
            );
          })}
          {!pulls.length && <div style={{ padding: '10px 12px', fontSize: text, color: t.fg2 }}>{drive ? 'No pulls in this drive.' : 'No drive open.'}</div>}
        </div>
        <div style={{ flexGrow: 1 }} />
        {picking && <div style={{ padding: '8px 12px', background: t.accent, color: t.onAccent, fontSize: text, fontWeight: 800, flexShrink: 0 }}>Pick the pull to compare with.</div>}
        <div style={{ padding: '8px 12px', borderTop: `1px solid ${t.line}`, fontSize: TYPE.tiny, lineHeight: 1.4, background: t.sunk, flexShrink: 0 }}>
          For a full curve: 3rd gear, 2,000 → 6,500 rpm, then the same road the other way.
        </div>
      </aside>

      <section aria-label="Power curve" style={{ flex: '1 1 0', minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: ch.gap }}>
        <div style={{ display: 'flex', gap: '4px 12px', alignItems: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
          <Seg t={t} tabs label="View" value={tab} onChange={setTab} items={[['curve', 'Curve'], ['trace', 'Pull trace'], ['cells', 'Time in cell']]} />
          <div style={{ flexGrow: 1 }} />
          {tab === 'curve' && <>
            <Swatch color={t.series[0]} label="torque" />
            <Swatch color={t.series[1]} label="hp" />
            <Swatch color={t.comment} dashed label="D16Y8 published (approx.)" />
            {overlays.map((o) => <Swatch key={o.label} color={o.colour} label={o.label} />)}
          </>}
        </div>
        <figure style={{ margin: 0, flexGrow: 1, minHeight: 0, minWidth: 0, position: 'relative', boxSizing: 'border-box', ...(tab === 'cells' ? {} : { background: t.panel, border: `1px solid ${t.line}` }) }}>
          {tab === 'curve' && (result
            ? <UPlotChart label={`Torque and horsepower against rpm for the ${title}, with the published D16Y8 curve`} options={options} data={data} />
            : <Empty t={t} title={drive ? 'No curve yet' : 'No drive open'}>{drive
              ? 'This drive has no pull to measure. Log a pull in one gear (full throttle is best); it shows up on the left.'
              : 'Pick a drive. Drives come from the recorder, the CYD\'s SD card or an imported hondalog.db.'}</Empty>)}
          {tab === 'trace' && (trace
            ? <UPlotChart label={`rpm, speed, throttle and MAP through the ${title}`} options={trace.options} data={trace.data} />
            : <Empty t={t} title="No pull selected" />)}
          {tab === 'cells' && <CellView t={t} cells={cells} title={drive?.info.name ?? 'drive'} />}
        </figure>
        {tab === 'curve' && <div style={{ fontSize: TYPE.tiny, color: t.fg2, flexShrink: 0 }}>Measured + modelled. Reference: {REFERENCE_D16Y8.ratedHp} hp @ {thousands(REFERENCE_D16Y8.ratedHpRpm)}, {REFERENCE_D16Y8.ratedNm} N·m @ {thousands(REFERENCE_D16Y8.ratedNmRpm)}; the shape between is approximate. Band = grade, mass, drivetrain and tyre uncertainty.</div>}
      </section>

      <aside aria-label="Result" style={{ width: 'clamp(230px, 22%, 300px)', flexShrink: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: ch.gap, overflowY: 'auto' }}>
        <div style={{ ...card(14), gap: 8 }}>
          <H2 style={head}>RESULT{title ? ` · ${title.toUpperCase()}` : ''}</H2>
          {result && item ? <>
            <div>
              <Stat t={t} size={TYPE.big} label="Peak torque" value={`${Math.round(result.peakNm)}`} unit="N·m" note={`at ${thousands(result.peakNmRpm)} rpm`} />
              <Meter t={t} frac={result.peakNm / REFERENCE_D16Y8.ratedNm} color={t.series[0]} />
            </div>
            <div>
              <Stat t={t} size={TYPE.big} label="Power" value={`${Math.round(result.peakHp)}`} unit="hp" note={`at ${thousands(result.peakHpRpm)}${result.peakHpAtEnd ? ' (end of pull)' : ' rpm'}`} />
              <Meter t={t} frac={result.peakHp / REFERENCE_D16Y8.ratedHp} color={t.series[1]} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, paddingTop: 6, borderTop: `1px solid ${t.line}` }}>
              <Stat t={t} size={21} label="vs D16Y8" value={`≈ ${Math.round(result.vsRefPct)} %`} note={item.pull.rpm1 < 5000 ? 'below 5,000 rpm' : 'over the pull'} />
              <Stat t={t} size={21} label="Uncertainty" value={`± ${Math.round(result.uncertaintyPct)} %`} note={result.gradeKnown ? 'grade given' : 'grade unknown'} />
            </div>
          </> : <div style={{ fontSize: text, color: t.fg2 }}>Pick a pull.</div>}
        </div>

        <div style={{ ...card(), paddingTop: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <H2 style={head}>INPUTS</H2>
            <button type="button" data-testid="power-inputs-toggle" aria-expanded={inputsOpen} aria-controls="power-inputs" onClick={() => setInputsChoice(!inputsOpen)}
              style={{ ...btnStyle(t, { hit: ch.hit }), marginLeft: 'auto', flexShrink: 0 }}>{inputsOpen ? 'Hide ▴' : 'Show ▾'}</button>
          </div>
          {/* closed: the two inputs that matter most, as they are used (not a half-typed draft), on a line of their own */}
          {!inputsOpen && <div style={{ fontFamily: FONTS.mono, fontSize: TYPE.label, fontWeight: 700, color: t.fg2, overflowWrap: 'anywhere' }}>{inputs.massKg} kg · {inputs.tyre}</div>}
          {inputsOpen && <div id="power-inputs" style={{ display: 'flex', flexDirection: 'column', gap: ch.touch ? 2 : 4 }}>
            {line('Car + driver', <NumField t={t} hit={ch.hit} label="Car + driver, kg" value={draft.massKg} onChange={(v) => commit('massKg', v)} unit="kg" />)}
            {line('Tyre', <input aria-label="Tyre size" value={draft.tyre} onChange={(e) => commit('tyre', e.target.value)} style={fieldStyle(t, ch.hit, 108)} />)}
            {line('Gear (rpm ÷ speed)', item ? `${ordinal(item.pull.gear)} ✓` : '---', item ? t.ok : t.fg2)}
            {line('Road grade', <NumField t={t} hit={ch.hit} label="Road grade, % (empty = unknown)" value={draft.gradePct} placeholder="unknown" onChange={(v) => commit('gradePct', v)} unit="%" />, inputs.gradePct == null ? t.alarm : t.fg)}
            {line('Intake air', result?.iat != null ? `${Math.round(result.iat)} °C` : '---')}
            {line('Baro', result?.baro != null ? `${result.baro.toFixed(1)} kPa` : '---')}
            {line('Drivetrain loss', <NumField t={t} hit={ch.hit} label="Drivetrain loss, %" value={draft.drivetrainLossPct} onChange={(v) => commit('drivetrainLossPct', v)} unit="%" />)}
            {line('Road load', <span style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <NumField t={t} hit={ch.hit} label="Road load, rolling N" value={draft.rollN} onChange={(v) => commit('rollN', v)} width={52} />
              <span>+</span>
              <NumField t={t} hit={ch.hit} label="Road load, aero N per (m/s)²" value={draft.aeroK} onChange={(v) => commit('aeroK', v)} width={52} />
              <span>v²</span>
            </span>)}
            <div style={{ fontSize: TYPE.tiny, color: t.fg2 }}>Tyre radius {((tyreRadius(inputs.tyre) ?? 0) * 1000).toFixed(0)} mm. Road load in N, v in m/s.</div>
          </div>}
        </div>

        <div style={{ ...card(), gap: ch.touch ? 8 : 6, paddingTop: 10 }}>
          <Btn t={t} primary={!compare} pressed={picking} onClick={onCompare} disabled={!result} style={{ whiteSpace: 'normal', padding: '4px 10px' }}>{compare ? 'Stop comparing' : picking ? 'Pick a pull on the left…' : 'Compare with another pull'}</Btn>
          <Btn t={t} onClick={onBaseline} disabled={!result}>Save as baseline</Btn>
          {baseline && <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: ch.hit, fontSize: text, fontWeight: 600, cursor: 'pointer' }}>
            <input type="checkbox" checked={showBaseline} onChange={(e) => setShowBaseline(e.target.checked)} style={{ width: ch.touch ? 26 : 16, height: ch.touch ? 26 : 16, margin: 0, flexShrink: 0, accentColor: t.accent }} /> Show baseline ({baseline.label})
          </label>}
          <Btn t={t} onClick={onCsv} disabled={!result}>Export CSV</Btn>
          <div role="status" style={{ fontSize: small, color: t.fg2, minHeight: 16 }}>{note}</div>
        </div>
      </aside>
    </div>
  );
}

/** F5 Power: the drive from the shared drive source (Replay's), the pull from Replay's "Open in Power". */
export default function PowerScreen() {
  const t = useTheme();
  const focus = useSession((s) => s.powerFocus);
  const ds = useDrive(focus?.drive ?? null);
  const { source } = useDriveSource();
  // earlier drives: the same list Replay opens from (date, length, stalls, search), every day on file.
  // Picking the drive being recorded there keeps following it (it is the "Live" entry by another road).
  const [picking, setPicking] = useState(false);
  /** The picker does not give focus back: return it to the button that opened it (keys keep working on the laptop). */
  const refocusOpen = () => setTimeout(() => document.querySelector<HTMLElement>('[data-testid="power-open-drive"]')?.focus(), 0);
  const header = (
    <div style={{ marginBottom: 6, display: 'flex', flexDirection: 'column', gap: 6 }}>
      <DriveSelect t={t} drives={ds.drives} value={ds.name} onChange={ds.open} live={ds.live} recording={ds.recording} onLive={ds.follow} />
      <Btn t={t} testId="power-open-drive" onClick={() => setPicking(true)} style={{ width: '100%' }}>Earlier drives…</Btn>
      {ds.live && <div data-testid="power-live" style={{ fontSize: TYPE.label, color: t.ok, fontWeight: 700 }}>LIVE: pulls from this drive appear as you make them. Pick a drive to look at an old one.</div>}
      {ds.loading && <div style={{ fontSize: TYPE.label, color: t.fg2 }}>Loading…</div>}
      {ds.error && <div style={{ fontSize: TYPE.label, color: t.alarm }}>{ds.error}</div>}
    </div>
  );
  return (
    <>
      <PowerView t={t} drive={ds.drive} focus={focus && focus.drive === ds.name ? focus : null} header={header} />
      {picking && (
        <DrivePicker source={source} theme={t} title="Open a drive in Power" onClose={() => { setPicking(false); refocusOpen(); }}
          onOpen={(name) => { setPicking(false); if (name === ds.recording) ds.follow(); else ds.open(name); }} />
      )}
    </>
  );
}
