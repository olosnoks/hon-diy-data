/**
 * Setup > Files > Storage: how much room the drives take, limits that delete
 * the oldest drives by themselves (at start-up and whenever a recording
 * stops), and purging by hand. Nothing here ever deletes the drive being
 * recorded, the newest drive, or a drive marked Keep (or with notes or
 * tags); a drive that caught a stall goes only when the box says so.
 *
 * It wears the shared look (ui/kit): the figures are Stats with a Meter under
 * the database's size (its share of the size limit, or of the room on the
 * device when no size limit is set), filled with the warning colour while the
 * drives are over the limits. The purge buttons sit in their own block with
 * an alarm rail and ask before they delete, as before.
 */
import { useCallback, useEffect, useState } from 'react';
import type { RetentionPolicy } from '../../core/store/library';
import { Meter, panelStyle, Stat, TYPE, useChrome, type Level } from '../kit';
import { Button, Card, Check, Note, Select, useTheme } from '../bytes/controls';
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
  const ch = useChrome();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 12, alignItems: 'center', marginBottom: ch.gap, minHeight: ch.hit }}>
      <span style={{ fontWeight: 700, fontSize: ch.touch ? TYPE.body : TYPE.label }}>{props.label}</span><div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>{props.children}</div>
    </div>
  );
}

/** "123.4 MB" as the figure and its unit. */
function parts(bytes: number): [string, string] {
  const [v = '', u = ''] = sizeText(bytes).split(' ');
  return [v, u];
}

/** Read by a screen reader and the tests, not drawn: the Stats beside it show the same figures. */
const UNSEEN: React.CSSProperties = { position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' };

export function StorageCard(props: { storage: StorageControl | null; confirm: Confirm }) {
  const t = useTheme();
  const ch = useChrome();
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

  // the look: over the limits (as the line under the selects says) is the warning
  const over = !!pending?.names.length;
  const level: Level = over ? 1 : 0;
  const size = ch.touch ? TYPE.value : 22;
  const free = usage && usage.freeBytes !== null && usage.freeBytes !== undefined ? usage.freeBytes : null;
  const limitBytes = limits.maxTotalMb > 0 ? limits.maxTotalMb * 1e6 : null;
  const room = usage ? limitBytes ?? (free !== null ? usage.dbBytes + free : null) : null;
  const frac = usage && room ? usage.dbBytes / room : null;
  const db = usage ? parts(usage.dbBytes) : null;
  // the size figure warns only when the size limit itself is reached (an age or count limit does not fill it)
  const full: Level = limitBytes !== null && frac !== null && frac >= 1 ? 1 : 0;
  const fr = free !== null ? parts(free) : null;

  return (
    <Card title="Storage" right={<Button onClick={refresh} testId="storage-refresh">Refresh</Button>}>
      <div style={{ position: 'relative', marginBottom: ch.gap + 2 }}>
        <div style={usage ? UNSEEN : { fontSize: ch.touch ? TYPE.body : TYPE.label, fontWeight: 600, color: t.fg2 }} data-testid="storage-usage">
          {usage ? [
            `${sizeText(usage.dbBytes)} in ${usage.drives} drive${usage.drives === 1 ? '' : 's'}`,
            usage.oldestUnix ? `oldest ${new Date(usage.oldestUnix * 1000).toISOString().slice(0, 10)}` : '',
            usage.kept ? `${usage.kept} kept (Keep, notes or a stall)` : '',
            usage.freeBytes !== null && usage.freeBytes !== undefined ? `${sizeText(usage.freeBytes)} free on this device` : '',
          ].filter(Boolean).join(' · ') : 'The drive store is not connected in this build.'}
        </div>
        {usage && db && (
          <div aria-hidden style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: `${ch.gap}px ${ch.gap * 2}px`, alignItems: 'start' }}>
            <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <Stat t={t} label="Database" value={db[0]} unit={db[1]} size={size} level={full}
                note={`in ${usage.drives} drive${usage.drives === 1 ? '' : 's'}`} />
              {frac !== null && <Meter t={t} frac={frac} color={full ? t.warn : undefined} />}
              {frac !== null && room !== null && (
                <span style={{ fontSize: TYPE.label, fontWeight: 600, color: t.fg2 }}>
                  {Math.round(Math.min(9.99, frac) * 100)}% of {limitBytes !== null ? `the ${sizeText(room)} limit` : 'the room on this device'}
                </span>
              )}
            </div>
            {usage.oldestUnix ? <Stat t={t} label="Oldest" value={new Date(usage.oldestUnix * 1000).toISOString().slice(0, 10)} size={size} /> : null}
            {usage.kept ? <Stat t={t} label="Kept" value={usage.kept} size={size} note="Keep, notes or a stall" /> : null}
            {fr ? <Stat t={t} label="Free" value={fr[0]} unit={fr[1]} size={size} note="on this device" /> : null}
          </div>
        )}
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
        <span data-level={level || undefined} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0, fontSize: ch.touch ? TYPE.body : TYPE.label, fontWeight: over ? 800 : 600,
          ...(over ? { background: t.warn, color: t.onWarn, padding: '4px 10px' } : { color: t.fg2 }) }}>
          {over && <span aria-hidden>▲</span>}
          <span data-testid="storage-pending">
            {!policy ? 'No limit set: nothing is deleted by itself.'
              : pending?.names.length ? `Over the limits by ${planText(pending)}: deleted when the next recording stops, or now.`
                : 'Within the limits.'}
          </span>
        </span>
      </div>
      <Note>With a limit set, the oldest drives are deleted when the app starts and whenever a recording stops, until the limits hold.
        Never the drive being recorded, the newest drive, a drive marked Keep in Replay&apos;s drive list (or with notes), or a drive that caught a stall.</Note>

      <div style={{ ...panelStyle(t, { rail: t.alarm, cut: false }), background: t.sunk, margin: `${ch.gap + 2}px 0 ${ch.gap}px`, padding: `${ch.pad}px ${ch.pad + 4}px ${ch.pad - 4}px` }}>
        <Row label="Purge old drives">
          <Select aria-label="purge drives older than" value={purgeAge} options={PURGE_AGES} onChange={setPurgeAge} style={{ background: t.bg }} />
          <Button kind="danger" disabled={!storage || busy} testId="storage-purge-age"
            onClick={() => void purge({ maxAgeDays: Number(purgeAge), ...extra }, `Drives older than ${PURGE_AGES.find(([k]) => k === purgeAge)![1]}`)}>Delete older drives…</Button>
        </Row>
        <Row label="Purge everything">
          <Button kind="danger" disabled={!storage || busy} testId="storage-purge-all"
            onClick={() => void purge({ maxDrives: 0, ...extra }, 'Every drive except the newest and the kept ones')}>Delete all but the newest…</Button>
        </Row>
        <Check checked={stalls} onChange={setStalls}>Purging also deletes drives that caught a stall (not ones marked Keep)</Check>
      </div>
      <Note>Export hondalog.db above first if you want the drives on the laptop. Each purge asks before it deletes and says how much it frees.</Note>
      {msg && (
        <Note style={{ margin: '8px 0 2px', padding: '6px 10px', fontWeight: 700, borderLeft: `4px solid ${msg.startsWith('NO') ? t.onAlarm : msg.startsWith('OK') ? t.ok : t.rule}`,
          ...(msg.startsWith('NO') ? { background: t.alarm, color: t.onAlarm } : { background: t.sunk, color: t.fg }) }}>{msg}</Note>
      )}
    </Card>
  );
}
