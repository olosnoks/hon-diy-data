/**
 * uPlot in a React box: built when the options change, fed new data in
 * place, sized to its container. The title and the legend are HTML that
 * uPlot puts above and below the canvas, so their height comes off the
 * canvas and the whole chart stays inside the box. The legend is set at a
 * size a driver can read (13.5 px labels, mono figures); its colour comes
 * from the page, so both themes work.
 */
import { useEffect, useRef } from 'react';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { FONTS } from '../theme';

export type ChartOptions = Omit<uPlot.Options, 'width' | 'height'>;

/** Legend text: nothing under TYPE.label (13.5). */
const LEGEND_PX = 13.5;

function styleLegend(root: HTMLElement): void {
  const legend = root.querySelector<HTMLElement>('.u-legend');
  if (!legend) return;
  legend.style.fontFamily = FONTS.sans;
  legend.style.fontSize = `${LEGEND_PX}px`;
  legend.style.fontWeight = '700';
  legend.style.lineHeight = '1.3';
  legend.querySelectorAll<HTMLElement>('.u-value').forEach((v) => {
    v.style.fontFamily = FONTS.mono;
    v.style.fontWeight = '800';
    v.style.letterSpacing = '-0.02em';
  });
}

/** Height of uPlot's own HTML around the canvas (title, legend). */
function chromeHeight(root: HTMLElement): number {
  let h = 0;
  root.querySelectorAll<HTMLElement>('.u-title, .u-legend').forEach((e) => { h += e.offsetHeight || 0; });
  return h;
}

export function UPlotChart({ options, data, label }: { options: ChartOptions; data: uPlot.AlignedData; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const plot = useRef<uPlot | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const size = (extra = 0) => ({ width: Math.max(200, el.clientWidth || 800), height: Math.max(160, (el.clientHeight || 400) - extra) });
    const u = new uPlot({ ...options, ...size() }, dataRef.current, el);
    plot.current = u;
    styleLegend(u.root);
    const fit = () => u.setSize(size(chromeHeight(u.root)));
    if (chromeHeight(u.root) > 0) fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    return () => {
      ro?.disconnect();
      u.destroy();
      plot.current = null;
    };
  }, [options]);

  useEffect(() => {
    plot.current?.setData(data);
  }, [data]);

  return <div ref={box} role="img" aria-label={label} style={{ position: 'absolute', inset: 0, overflow: 'hidden', fontFamily: FONTS.sans }} />;
}
