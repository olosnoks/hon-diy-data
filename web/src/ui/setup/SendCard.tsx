/**
 * Setup > Files > Send to Google Drive (the Android app on the car radio): the
 * drives as one hondalog.db, handed to the Drive app, which uploads it with
 * its own sign-in. Shows how many drives have not gone yet.
 */
import { useSession } from '../../core/session';
import { Button, Card, mono, Note, ProgressBlock, useTheme } from '../bytes/controls';
import type { Confirm } from './cyd/CydTab';
import type { DriveSendControl } from './deps';

const drives = (n: number) => `${n} drive${n === 1 ? '' : 's'}`;

function when(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function SendCard(props: { control: DriveSendControl; confirm: Confirm }) {
  const t = useTheme();
  const v = useSession((s) => s.driveSend);
  if (!v) return null;
  const c = props.control;
  return (
    <Card title="Send to Google Drive">
      <div style={{ ...mono, marginBottom: 10 }} data-testid="send-status">
        {!v.total ? 'No finished drives yet.' : v.unsent ? `${drives(v.unsent)} not sent yet (${v.total} on the radio)` : `All ${drives(v.total)} sent`}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button kind="primary" disabled={v.busy || !v.unsent} onClick={() => void c.send('new')} testId="send-new">
          {v.busy ? 'Preparing…' : `Send new${v.unsent ? ` (${v.unsent})` : ''}`}
        </Button>
        <Button disabled={v.busy || !v.total} onClick={() => void c.send('all')} testId="send-all">Send everything</Button>
        <Button disabled={v.busy || !v.unsent} testId="send-mark"
          onClick={() => { if (props.confirm(`Count ${drives(v.unsent)} as sent without sending them? For drives you already copied another way.`)) void c.markAll(); }}>Mark all as sent</Button>
      </div>
      {v.busy && <ProgressBlock stage={v.progress?.stage === 'zip' ? 'Compressing' : 'Making the file'} pct={v.progress?.total ? (100 * v.progress.done) / v.progress.total : 0} detail={v.progress?.total && !v.progress.stage ? `${v.progress.done} of ${v.progress.total} drives` : undefined} />}
      {v.pending && !v.busy && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }} data-testid="send-pending">
          <span>{drives(v.pending.drives)} offered to Drive at {when(v.pending.atMs)}. Drive has not picked the file up yet, so they still count as not sent.</span>
          <Button onClick={() => void c.confirm()} testId="send-confirm">It is in Drive</Button>
        </div>
      )}
      {!v.pending && v.last && !v.busy && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }} data-testid="send-last">
          <span>Handed to Drive at {when(v.last.atMs)}{v.last.drives ? ` (${drives(v.last.drives)} new)` : ''}.</span>
          {v.last.drives > 0 && <Button onClick={() => void c.undo()} testId="send-undo">Not in Drive? Count as not sent</Button>}
        </div>
      )}
      {v.error && <Note style={{ color: t.alarm }}>{v.error}</Note>}
      <Note>Sent as a .zip, about a third of the size: unzip it to open the database. Tap Save on Drive&apos;s screen. The upload needs internet, which the radio does not have while CarPlay is on: Drive should finish it on Wi-Fi.
        The drives stay on the radio either way.</Note>
    </Card>
  );
}
