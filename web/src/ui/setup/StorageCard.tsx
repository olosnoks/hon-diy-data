/**
 * Setup > Files > Storage: how much room the drives take, limits that delete
 * the oldest drives by themselves (at start-up and whenever a recording
 * stops), and purging by hand. Nothing here ever deletes the drive being
 * recorded, the newest drive, or a drive marked Keep (or with notes or
 * tags); a drive that caught a stall goes only when the box says so.
 */
import { useCallback, useEffect, useState } from 'react';
import type { RetentionPolicy } from '../../core/store/library';
import { Button, Card, Check, mono, Note, Select, useTheme } from '../bytes/controls';
import type { Confirm } from './cyd/CydTab';
import type { PurgeResult, StorageControl, StorageUsage } from './deps';
import { retentionOf, useStorageLimits } from './settings';

export function sizeText(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`;
  return `${Math.max(0, Math.round(bytes / 1e3))} kB`;
}

const SIZES = [['0', 'No limit'], ['100', '100 MB'], ['250', '250 MB'], ['500', '500 MB'], ['1000', '1 GB'], ['2000', '2 GB'], ['4000', '4 GB']] as const;
const AGES = [['0', 'No limit'], ['7', '1 week'], ['30', '30 days'], ['90', '90 days'], ['180', '6 months'], ['365', '1 year']] as const;
const COUNTS = [['0', 'No limit'], ['10', '10 drives'], ['25', '25 drives'], ['50', '50 drives'], ['100', '100 drives'], ['250', '250 drives']] as const;
const PURGE_AGES = [['1', '1 day'], ['7', '1 week'], ['30', '30 days'], ['90', '90 days'], ['180', '6 months']] as const;

/** A select's options with the value in use added when it is not one of them (a limit set elsewhere). */
function withValue(options: readonly (readonly [string, string])[], value: number, unit: string): (readonly [string, string])[] {
  const v = String(value);
  return options.some(([k]) => k === v) ? [...options] : [...options, [v, `${v} ${unit}`] as const];
}

/** "3 drives, about 12.4 MB" */
export function planText(p: PurgeResult): string {
  return `${p.names.length} drive${p.names.length === 1 ? '' : 's'}, about ${sizeText(p.bytes)}`;
}

function Row(props: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 12, alignItems: 'center', marginBottom: 8 }}>
      <span style={{ fontWeight: 700 }}>{props.label}</span><div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>{props.children}</div>
    </div>
  );
}

export function StorageCard(props: { storage: StorageControl | null; confirm: Confirm }) {
  const t = useTheme();
  const limits = useStorageLimits();
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const [msg, setMsg] = useState('');
  const [purgeAge, setPurgeAge] = useState('30');
  const [stalls, setStalls] = useState(false);
  const [busy, setBusy] = useState(false);
  const storage = props.storage;
  const refresh = useCallback(() => { try { setUsage(storage ? storage.usage() : null); } catch { setUsage(null); } }, [storage]);
  useEffect(refresh, [refresh]);

  const policy = retentionOf(limits);
  const pending = storage && policy ? storage.plan(policy) : null;

  const purge = async (p: RetentionPolicy, what: string) => {
    if (!storage || busy) return;
    const plan = storage.plan(p);
    if (!plan.names.length) { setMsg(`Nothing to delete: ${what} matches no drive that may go.`); return; }
    if (!props.confirm(`Delete ${planText(plan)}?\n\n${what}. Oldest: ${plan.names[0]}. This cannot be undone.`)) return;
    setBusy(true);
    try {
      const done = await storage.purge(p);
      setMsg(`OK  deleted ${planText(done)}.`);
    } catch (e) {
      setMsg(`NO  ${(e as Error).message}`);
    } finally {
      setBusy(false);
      refresh();
    }
  };
  const extra: RetentionPolicy = stalls ? { keepCaptures: false } : {};

  return (
    <Card title="Storage" right={<Button onClick={refresh} testId="storage-refresh">Refresh</Button>}>
      <div style={{ ...mono, marginBottom: 10 }} data-testid="storage-usage">
        {usage ? [
          `${sizeText(usage.dbBytes)} in ${usage.drives} drive${usage.drives === 1 ? '' : 's'}`,
          usage.oldestUnix ? `oldest ${new Date(usage.oldestUnix * 1000).toISOString().slice(0, 10)}` : '',
          usage.kept ? `${usage.kept} kept (Keep, notes or a stall)` : '',
          usage.freeBytes !== null && usage.freeBytes !== undefined ? `${sizeText(usage.freeBytes)} free on this device` : '',
        ].filter(Boolean).join(' · ') : 'The drive store is not connected in this build.'}
      </div>

      <Row label="Largest database">
        <Select aria-label="largest database" value={String(limits.maxTotalMb)} options={withValue(SIZES, limits.maxTotalMb, 'MB')} onChange={(v) => limits.set({ maxTotalMb: Number(v) })} />
      </Row>
      <Row label="Delete drives older than">
        <Select aria-label="oldest drive kept" value={String(limits.maxAgeDays)} options={withValue(AGES, limits.maxAgeDays, 'days')} onChange={(v) => limits.set({ maxAgeDays: Number(v) })} />
      </Row>
      <Row label="Keep at most">
        <Select aria-label="most drives kept" value={String(limits.maxDrives)} options={withValue(COUNTS, limits.maxDrives, 'drives')} onChange={(v) => limits.set({ maxDrives: Number(v) })} />
      </Row>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button disabled={!storage || !policy || busy || !pending?.names.length} onClick={() => void purge(policy!, 'The limits above')} testId="storage-apply">Apply the limits now</Button>
        <span style={{ fontSize: 13, color: t.fg2 }} data-testid="storage-pending">
          {!policy ? 'No limit set: nothing is deleted by itself.'
            : pending?.names.length ? `Over the limits by ${planText(pending)}: deleted when the next recording stops, or now.`
              : 'Within the limits.'}
        </span>
      </div>
      <Note>With a limit set, the oldest drives are deleted when the app starts and whenever a recording stops, until the limits hold.
        Never the drive being recorded, the newest drive, a drive marked Keep in Replay&apos;s drive list (or with notes), or a drive that caught a stall.</Note>

      <div style={{ borderTop: `1px solid ${t.rule}`, margin: '10px 0 8px' }} />
      <Row label="Purge old drives">
        <Select aria-label="purge drives older than" value={purgeAge} options={PURGE_AGES} onChange={setPurgeAge} />
        <Button kind="danger" disabled={!storage || busy} testId="storage-purge-age"
          onClick={() => void purge({ maxAgeDays: Number(purgeAge), ...extra }, `Drives older than ${PURGE_AGES.find(([k]) => k === purgeAge)![1]}`)}>Delete older drives…</Button>
      </Row>
      <Row label="Purge everything">
        <Button kind="danger" disabled={!storage || busy} testId="storage-purge-all"
          onClick={() => void purge({ maxDrives: 0, ...extra }, 'Every drive except the newest and the kept ones')}>Delete all but the newest…</Button>
      </Row>
      <Check checked={stalls} onChange={setStalls}>Purging also deletes drives that caught a stall (not ones marked Keep)</Check>
      <Note>Export hondalog.db above first if you want the drives on the laptop. Each purge asks before it deletes and says how much it frees.</Note>
      {msg && <Note style={{ color: msg.startsWith('NO') ? t.alarm : t.fg }}>{msg}</Note>}
    </Card>
  );
}
