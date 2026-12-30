/**
 * Setup > Files > Send to Google Drive (the Android app on the car radio): the
 * drives as one hondalog.db, handed to the Drive app, which uploads it with
 * its own sign-in. The count of drives that have not gone yet stands as one
 * big figure, "Send new" is the accent button beside the two quieter ones,
 * and while the file is made a bar shows how far it is, with its stage.
 */
import type { ReactNode } from 'react';
import { useSession } from '../../core/session';
import { Meter, Stat, TYPE, useChrome } from '../kit';
import { FONTS, type Theme } from '../theme';
import { Button, Card, Note, useTheme } from '../bytes/controls';
import type { Confirm } from './cyd/CydTab';
import type { DriveSendControl } from './deps';

const drives = (n: number) => `${n} drive${n === 1 ? '' : 's'}`;

function when(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** The file being made: the percentage as a figure, the stage beside it, a kit Meter as the bar, then the detail. */
function Progress({ t, stage, pct, detail }: { t: Theme; stage: string; pct: number; detail?: string }) {
  return (
    <div role="status" style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10, padding: '8px 12px 10px', background: t.sunk, borderLeft: `4px solid ${t.accent}` }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <span style={{ fontFamily: FONTS.mono, fontSize: TYPE.value, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em' }}>{`${Math.round(pct)}%`}</span>
        <span style={{ fontSize: TYPE.body, fontWeight: 700 }}>{stage}</span>
      </div>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <Meter t={t} frac={pct / 100} height={8} />
      </div>
      {detail && <span style={{ color: t.fg2, fontSize: TYPE.label, fontWeight: 600 }}>{detail}</span>}
    </div>
  );
}

/** A sentence with the button that answers it, on a sunk band with a rail of `rail`. */
function Band({ t, rail, testId, children }: { t: Theme; rail: string; testId: string; children: ReactNode }) {
  return (
    <div data-testid={testId} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 10, padding: '6px 12px', background: t.sunk, borderLeft: `4px solid ${rail}`, fontSize: TYPE.body, fontWeight: 600, lineHeight: 1.4 }}>
      {children}
    </div>
  );
}

export function SendCard(props: { control: DriveSendControl; confirm: Confirm }) {
  const t = useTheme();
  const ch = useChrome();
  const v = useSession((s) => s.driveSend);
  if (!v) return null;
  const c = props.control;
  return (
    <Card title="Send to Google Drive">
      <div style={{ display: 'flex', gap: ch.gap + 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        {/* the words stay one run of text: "6 drives not sent yet (65 on the radio)", "All 65 drives sent" */}
        <div style={{ flex: '1 1 300px', minWidth: 0, overflow: 'hidden' }}>
          {!v.total
            ? <div data-testid="send-status" style={{ fontSize: TYPE.title, fontWeight: 700, color: t.fg2, minHeight: ch.hit, display: 'flex', alignItems: 'center' }}>No finished drives yet.</div>
            : v.unsent
              ? <Stat t={t} testId="send-status" label="" value={v.unsent} unit={`${v.unsent === 1 ? 'drive' : 'drives'} not sent yet (${v.total} on the radio)`} size={TYPE.big} />
              : <Stat t={t} testId="send-status" label="All " value={v.total} unit={`${v.total === 1 ? 'drive' : 'drives'} sent`} size={TYPE.big} />}
        </div>
        <div style={{ display: 'flex', gap: ch.gap, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button kind="primary" disabled={v.busy || !v.unsent} onClick={() => void c.send('new')} testId="send-new" style={{ minWidth: ch.touch ? 200 : 140 }}>
            {v.busy ? 'Preparing…' : `Send new${v.unsent ? ` (${v.unsent})` : ''}`}
          </Button>
          <Button disabled={v.busy || !v.total} onClick={() => void c.send('all')} testId="send-all">Send everything</Button>
          <Button disabled={v.busy || !v.unsent} testId="send-mark"
            onClick={() => { if (props.confirm(`Count ${drives(v.unsent)} as sent without sending them? For drives you already copied another way.`)) void c.markAll(); }}>Mark all as sent</Button>
        </div>
      </div>
      {v.busy && <Progress t={t} stage={v.progress?.stage === 'zip' ? 'Compressing' : 'Making the file'} pct={v.progress?.total ? (100 * v.progress.done) / v.progress.total : 0} detail={v.progress?.total && !v.progress.stage ? `${v.progress.done} of ${v.progress.total} drives` : undefined} />}
      {v.pending && !v.busy && (
        <Band t={t} rail={t.warn} testId="send-pending">
          <span style={{ flex: '1 1 320px', minWidth: 0 }}>{drives(v.pending.drives)} offered to Drive at {when(v.pending.atMs)}. Drive has not picked the file up yet, so they still count as not sent.</span>
          <Button onClick={() => void c.confirm()} testId="send-confirm">It is in Drive</Button>
        </Band>
      )}
      {!v.pending && v.last && !v.busy && (
        <Band t={t} rail={t.ok} testId="send-last">
          <span style={{ flex: '1 1 320px', minWidth: 0 }}>Handed to Drive at {when(v.last.atMs)}{v.last.drives ? ` (${drives(v.last.drives)} new)` : ''}.</span>
          {v.last.drives > 0 && <Button onClick={() => void c.undo()} testId="send-undo">Not in Drive? Count as not sent</Button>}
        </Band>
      )}
      {v.error && <Note style={{ color: t.alarm }}>{v.error}</Note>}
      <Note>Sent as a .zip, about a third of the size: unzip it to open the database. Tap Save on Drive&apos;s screen. The upload needs internet, which the radio does not have while CarPlay is on: Drive should finish it on Wi-Fi.
        The drives stay on the radio either way.</Note>
    </Card>
  );
}
