/**
 * F2 Drive, two layouts: the full-screen map with the numbers over it (Hud.tsx),
 * and the gauges here: big numbers for the road (screens/drive.py). Six huge readouts,
 * rpm vs idle target and the launch margin under them; on the right (340 px) the
 * "Map view" button (a kit button with an accent outline, as high as a finger needs), the trouble codes
 * and the MARK pad. Gaps and padding come from the kit's useChrome().
 */
import { useEffect, useLayoutEffect, useState } from 'react';
import { FONTS } from '../theme';
import { btnStyle, setMapViewShowing, useChrome } from '../kit';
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
  // the kit's edge glow stays off while the Map view (which has its own) is up
  useLayoutEffect(() => {
    setMapViewShowing(layout === 'map');
    return () => setMapViewShowing(false);
  }, [layout]);
  const pick = (l: DriveLayout) => {
    setLayout(l);
    try { localStorage.setItem(LAYOUT_KEY, l); } catch { /* storage full */ }
  };
  return layout === 'map' ? <Hud onGauges={() => pick('gauges')} /> : <Gauges onMap={() => pick('map')} />;
}

function Gauges({ onMap }: { onMap(): void }) {
  const t = useTheme();
  const ch = useChrome();
  return (
    <div style={{ flexGrow: 1, minHeight: 0, display: 'flex', gap: ch.gap, padding: ch.pad, background: t.bg, color: t.fg, fontFamily: FONTS.sans }}>
      <div style={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: ch.gap }}>
        <div style={{ flexGrow: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gridTemplateRows: 'repeat(2, minmax(0, 1fr))', gap: ch.gap }}>
          {DRIVE_SLOTS.map((n) => <BigTile key={n} name={n} />)}
        </div>
        <div style={{ display: 'flex', gap: ch.gap, flexShrink: 0 }}>
          <IdleTargetBar />
          <LaunchMarginBar />
        </div>
      </div>
      <div style={{ width: SIDE_W, flexShrink: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: ch.gap }}>
        <button type="button" data-testid="drive-map" onClick={onMap}
          style={{ ...btnStyle(t, { hit: ch.hit }), width: '100%', flexShrink: 0, border: `2px solid ${t.accent}`, borderLeft: `4px solid ${t.accent}` }}>
          ◈ Map view
        </button>
        <CodesCard />
        <MarkPad />
      </div>
    </div>
  );
}
