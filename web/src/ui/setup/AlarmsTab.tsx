/**
 * Setup > Alarms (hondalog/ui/screens/alarms.py): the rules of the address
 * map, the live state of every rule, the alarm list (newest first) and
 * acknowledge. The engine is agent #3's AlarmEngine (src/core/alarms); the
 * tab reads it through AlarmSource so a test or the session can stand in.
 *
 * Look (0.4.0, docs/design/UI-REFRESH.md): every row is as high as a finger
 * needs (useChrome().hit). An active alarm fills its row with its colour and
 * carries its shape (triangle = warning, octagon = alarm); the log has a
 * stripe in the colour of what happened; a rule shows its level as a filled
 * tag with the same shape, and its state fills while the rule is raised.
 */

import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties } from 'react';
import type { AlarmEngine, AlarmEvent } from '../../core/alarms';
import { useSession } from '../../core/session';
import { Button, Card, mono, Note, useTheme } from '../bytes/controls';
import { tryParse } from '../bytes/MapView';
import type { MapAlarm } from '../bytes/model/mapdoc';
import { levelColours, TYPE, useChrome, type Level } from '../kit';

export interface AlarmRow {
  name: string; label: string; severity: 'warn' | 'critical'; state: 'idle' | 'pending' | 'active' | 'latched';
  acknowledged: boolean; message: string; value: number | null; raisedAt: number | null; count: number; unverified: boolean; channel: string;
}
export interface AlarmLogRow { t: number; kind: 'raised' | 'cleared' | 'acknowledged'; name: string; severity: 'warn' | 'critical'; message: string }

export interface AlarmSource {
  rows(): AlarmRow[];
  log(): AlarmLogRow[];
  acknowledge(name?: string | null): void;
  subscribe(fn: () => void): () => void;
  revision(): number;
  now(): number;
}

/** AlarmSource over agent #3's AlarmEngine: statuses as rows, events into a log (newest first, 50 kept). */
export function alarmSourceFromEngine(engine: AlarmEngine, clock: () => number): AlarmSource {
  const log: AlarmLogRow[] = [];
  const listeners = new Set<() => void>();
  let rev = 0;
  const bump = () => { rev++; listeners.forEach((f) => f()); };
  engine.subscribe((e: AlarmEvent) => {
    log.unshift({ t: e.t, kind: e.kind, name: e.name, severity: e.severity, message: e.message });
    log.length = Math.min(log.length, 50);
    bump();
  });
  return {
    rows: () => engine.statuses().map((s) => ({
      name: s.name, label: s.rule.label || s.name, severity: s.severity, state: s.state, acknowledged: s.acknowledged, message: s.message,
      value: s.value, raisedAt: s.raisedAt, count: s.count, unverified: s.unverified, channel: s.rule.channel,
    })),
    log: () => log,
    acknowledge: (name = null) => { engine.acknowledge(name ?? null, clock()); bump(); },
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    revision: () => rev,
    now: clock,
  };
}

/** The condition of a rule in words. */
export function ruleText(a: MapAlarm): string {
  const parts: string[] = [];
  const ch = (a.channel as string) || '';
  if (a.low !== undefined && a.low !== null) parts.push(`${ch} < ${a.low}`);
  if (a.high !== undefined && a.high !== null) parts.push(`${ch} > ${a.high}`);
  if (a.rate_low !== undefined && a.rate_low !== null) parts.push(`${ch} falls faster than ${a.rate_low}/s`);
  if (a.rate_high !== undefined && a.rate_high !== null) parts.push(`${ch} rises faster than ${a.rate_high}/s`);
  if (a.when) parts.push(String(a.when));
  let text = parts.join(' or ') || '(no condition)';
  if (a.hold_s) text += ` for ${a.hold_s} s`;
  if (a.gate) text += ` while ${a.gate}`;
  return text;
}

/** Shape, its meaning, and how its tile is drawn in the key. */
const SHAPES: [string, string, 'ok' | 'plain' | 'warn' | 'alarm' | 'guess'][] = [
  ['■', 'filled square: link up, data flowing', 'ok'], ['□', 'hollow square: off or not connected', 'plain'], ['◐', 'half circle: working on it', 'plain'],
  ['○', 'ring: stall catcher armed', 'plain'], ['▲', 'triangle + yellow band: warning limit', 'warn'], ['⯃', 'octagon + filled tile: alarm limit', 'alarm'],
  ['┆', 'dashed box: address is a guess', 'guess'],
];

const levelOf = (severity: unknown): Level => (severity === 'critical' ? 2 : 1);
const shapeOf = (level: Level) => (level === 2 ? '⯃' : '▲');

export function AlarmsTab(props: { source: AlarmSource | null; mapText: string }) {
  const t = useTheme();
  const ch = useChrome();
  const src = props.source;
  useSyncExternalStore((fn) => (src ? src.subscribe(fn) : () => undefined), () => (src ? src.revision() : 0));
  const sessionAlarms = useSession((s) => s.alarms);
  const ackSession = useSession((s) => s.acknowledgeAlarms);
  const rules = useMemo(() => tryParse(props.mapText).map?.alarms ?? [], [props.mapText]);
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(id); }, []);

  const rows: AlarmRow[] = src ? src.rows() : sessionAlarms.map((a) => ({
    name: a.name, label: a.name, severity: a.level === 'alarm' ? 'critical' : 'warn', state: 'active', acknowledged: a.acked, message: a.message,
    value: null, raisedAt: null, count: 1, unverified: false, channel: a.channel ?? '',
  }));
  const active = rows.filter((r) => r.state === 'active' || r.state === 'latched')
    .sort((a, b) => Number(b.severity === 'critical') - Number(a.severity === 'critical') || (b.raisedAt ?? 0) - (a.raisedAt ?? 0));
  const log = src?.log() ?? [];
  const now = src?.now() ?? 0;
  const ack = () => { if (src) src.acknowledge(null); ackSession(); };
  const unacked = active.some((r) => !r.acknowledged);
  const age = (secs: number) => (secs < 90 ? `${secs.toFixed(0)} s ago` : `${(secs / 60).toFixed(0)} min ago`);

  const row: CSSProperties = { display: 'flex', gap: 12, alignItems: 'center', minHeight: ch.hit, boxSizing: 'border-box', padding: '4px 12px', fontSize: TYPE.body };
  const num: CSSProperties = { ...mono, fontWeight: 700, letterSpacing: '-0.02em', whiteSpace: 'nowrap' };
  const cell: CSSProperties = { height: ch.touch ? ch.hit : 30, padding: '4px 8px', boxSizing: 'border-box' };   // nothing to press in a rule row: dense with a mouse
  const head: CSSProperties = { padding: '4px 8px 6px', fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.07em', color: t.fg2, borderBottom: `1px solid ${t.rule}` };
  const tag: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px 9px', fontSize: TYPE.label, fontWeight: 800, whiteSpace: 'nowrap' };
  const stripe = (e: AlarmLogRow) => (e.kind === 'cleared' ? t.ok : e.kind === 'acknowledged' ? t.comment : e.severity === 'critical' ? t.alarm : t.warn);
  const tile = ch.touch ? 34 : 26;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 380px', gap: ch.gap, alignItems: 'start' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: ch.gap, minWidth: 0 }}>
        <Card title="Alarm list · live, newest first" right={<Button kind={unacked ? 'primary' : 'normal'} disabled={!unacked} onClick={ack}>Acknowledge (Esc)</Button>}>
          {active.length === 0 && log.length === 0 && <Note>Nothing yet. Warnings and alarms appear here as they happen.</Note>}
          {active.map((r) => {
            const level = levelOf(r.severity);
            const c = levelColours(t, level);
            return (
              <div key={`a-${r.name}`} data-testid="alarm-active" data-level={level}
                style={{ ...row, marginBottom: 2, background: c.bg, color: c.ink, borderLeft: `5px solid ${c.rail}`, fontWeight: 700 }}>
                <span style={{ fontSize: ch.touch ? 26 : 20, lineHeight: 1, width: 28, textAlign: 'center' }}>{shapeOf(level)}</span>
                <span style={{ fontWeight: 800, letterSpacing: '0.06em', width: 70 }}>{level === 2 ? 'ALARM' : 'WARN'}</span>
                <span style={{ flex: 1, minWidth: 0 }}>{r.message || r.label}{r.unverified ? ' (unverified input)' : ''}</span>
                <span style={num}>{r.state === 'latched' ? 'latched' : 'active'}{r.acknowledged ? ' · ack' : ''}</span>
              </div>
            );
          })}
          {log.map((e, i) => (
            <div key={`l-${i}`} style={{ ...row, borderLeft: `5px solid ${stripe(e)}`, borderBottom: `1px solid ${t.line}`, fontWeight: 600 }}>
              <span style={{ fontSize: TYPE.label, fontWeight: 800, letterSpacing: '0.06em', width: 132 }}>{e.kind.toUpperCase()}</span>
              <span style={{ flex: 1, minWidth: 0 }}>{e.name}: {e.message}</span>
              <span style={{ ...num, color: t.fg2 }}>{age(Math.max(0, now - e.t))}</span>
            </div>
          ))}
        </Card>
        <Card title={`Rules · from the address map (${rules.length})`}>
          {rules.length === 0 ? <Note>The map has no [[alarm]] rules{tryParse(props.mapText).map ? '' : ' (it does not load)'}.</Note> : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: TYPE.label }}>
              <thead><tr style={{ textAlign: 'left' }}><th style={head}>RULE</th><th style={head}>CONDITION</th><th style={head}>LEVEL</th><th style={head}>LATCH</th><th style={head}>STATE</th></tr></thead>
              <tbody>
                {rules.map((a) => {
                  const st = rows.find((r) => r.name === a.name);
                  const level = levelOf(a.severity);
                  const c = levelColours(t, level);
                  const off = a.enabled === false;
                  const raised = !off && !!st && (st.state === 'active' || st.state === 'latched');
                  const pending = !off && st?.state === 'pending';
                  return (
                    <tr key={a.name} data-level={raised ? level : undefined} style={{ borderBottom: `1px solid ${t.line}`, opacity: off ? 0.5 : 1 }}>
                      <td style={{ ...cell, ...mono, fontSize: TYPE.body, fontWeight: 800, borderLeft: `5px solid ${raised ? c.bg : 'transparent'}` }}>{a.name}</td>
                      <td style={{ ...cell, ...mono, fontWeight: 600 }}>{ruleText(a)}</td>
                      <td style={cell}>
                        <span style={{ ...tag, padding: '0 7px', border: `2px solid ${c.bg}`, ...(raised ? { background: c.bg, color: c.ink } : { color: t.fg }) }}>
                          <span aria-hidden style={{ fontSize: TYPE.body, lineHeight: 1 }}>{shapeOf(level)}</span>{level === 2 ? 'alarm' : 'warn'}
                        </span>
                      </td>
                      <td style={{ ...cell, fontWeight: 700 }}>{a.latching ? 'yes' : ''}</td>
                      <td style={cell}>
                        <span style={{ ...tag, ...num, padding: raised || pending ? '2px 9px' : '2px 0', ...(raised ? { background: c.bg, color: c.ink } : pending ? { border: `2px dashed ${c.bg}` } : { color: st && !off ? t.fg : t.fg2 }) }}>
                          {off ? 'off' : st ? `${st.state}${st.count ? ` · ${st.count}×` : ''}` : '—'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <Note>Rules live in the address map ([[alarm]]): edit them on F7 Bytes &gt; Address map. A rule that reads an unverified address says so.</Note>
        </Card>
      </div>
      <Card title="Shape key">
        {SHAPES.map(([icon, text, kind]) => (
          <div key={text} style={{ display: 'flex', gap: 12, alignItems: 'center', minHeight: Math.max(tile + 6, ch.touch ? 44 : 32), fontSize: TYPE.label, fontWeight: 700 }}>
            <span style={{ ...mono, width: tile, height: tile, flexShrink: 0, boxSizing: 'border-box', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontSize: ch.touch ? 20 : 16, fontWeight: 800, lineHeight: 1,
              ...(kind === 'alarm' ? { background: t.alarm, color: t.onAlarm } : kind === 'warn' ? { background: t.warn, color: t.onWarn }
                : kind === 'guess' ? { border: `2px dashed ${t.unverified}`, color: t.unverified } : { background: t.sunk, color: kind === 'ok' ? t.ok : t.fg }) }}>{icon}</span>
            {text}
          </div>
        ))}
      </Card>
    </div>
  );
}
