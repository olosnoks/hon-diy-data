/**
 * F2 Drive, two layouts: the full-screen map with the numbers over it (Hud.tsx),
 * and the gauges here: big numbers for the road (screens/drive.py). Six huge readouts,
 * rpm vs idle target and the launch margin under them, the trouble codes
 * and the MARK pad on the right (340 px).
 */
import { useEffect, useState } from 'react';
import { FONTS } from '../theme';
import { useTheme } from '../shell/useTheme';
import { IdleTargetBar, LaunchMarginBar } from './Bars';
import { BigTile } from './BigTile';
import { MarkPad } from './MarkPad';
import { CodesCard } from './CodesCard';
import Hud from './Hud';
import { recordTrail } from './trail';

/** session.py DRIVE_DEFAULT, with throttle in the slot of the unmapped "fpv". */
export const DRIVE_SLOTS = ['rpm', 'vss', 'ect', 'batt', 'tps', 'stft'];
export const SIDE_W = 340;

const LAYOUT_KEY = 'hondalog.drive.layout';
export type DriveLayout = 'gauges' | 'map';

function savedLayout(): DriveLayout {
  try { return localStorage.getItem(LAYOUT_KEY) === 'map' ? 'map' : 'gauges'; } catch { return 'gauges'; }
}

/** The two layouts; the last one used comes back. */
export default function DriveScreen() {
  const [layout, setLayout] = useState<DriveLayout>(savedLayout);
  useEffect(recordTrail, []);
  const pick = (l: DriveLayout) => {
    setLayout(l);
    try { localStorage.setItem(LAYOUT_KEY, l); } catch { /* storage full */ }
  };
  return layout === 'map' ? <Hud onGauges={() => pick('gauges')} /> : <Gauges onMap={() => pick('map')} />;
}

function Gauges({ onMap }: { onMap(): void }) {
  const t = useTheme();
  return (
    <div style={{ flexGrow: 1, minHeight: 0, display: 'flex', gap: 8, padding: 8, background: t.bg, color: t.fg, fontFamily: FONTS.sans }}>
      <div style={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ flexGrow: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gridTemplateRows: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          {DRIVE_SLOTS.map((n) => <BigTile key={n} name={n} />)}
        </div>
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <IdleTargetBar />
          <LaunchMarginBar />
        </div>
      </div>
      <div style={{ width: SIDE_W, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button type="button" data-testid="drive-map" onClick={onMap}
          style={{ height: 52, flexShrink: 0, border: `2px solid ${t.accent}`, background: t.sunk, color: t.fg, font: `800 19px ${FONTS.sans}`, touchAction: 'manipulation' }}>
          ◈ Map view
        </button>
        <CodesCard />
        <MarkPad />
      </div>
    </div>
  );
}
