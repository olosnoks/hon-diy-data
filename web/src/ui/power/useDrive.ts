/**
 * The drive F5 Power and F6 GPS work on: the list from the shared drive
 * source (the same one Replay and Events use), the chosen drive loaded.
 *
 * Live: while a drive is being recorded and the owner has not picked one,
 * the screens follow that drive, read again every few seconds (what the
 * recorder has written so far). Picking a drive, or coming from another
 * screen's "show on the map" / "open in Power", stops following; "Live" in
 * the drive list starts it again. With nothing recording they start on the
 * drive open in Replay, else the newest whole drive.
 *
 * A change of the drive list (Keep, Delete or Import in a drive picker) reads
 * the list again but leaves the drive on screen alone: it is loaded again
 * only when it left the list (the next one opens) or when its own entry
 * changed on file (an import over it, the drive still being recorded).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { DriveInfo, LoadedDrive } from '../../core/types';
import { useDriveSource } from '../replay/source';
import { useSession } from '../../core/session';

/** A followed drive is read again this often (seconds), or five times as long as the last read took if that is more. */
export const LIVE_REFRESH_S = 5;

export interface DriveState {
  drives: DriveInfo[];
  name: string | null;
  drive: LoadedDrive | null;
  loading: boolean;
  error: string | null;
  demo: boolean;
  /** Following the drive being recorded. */
  live: boolean;
  /** The drive being recorded (null: none), for the "Live" entry of the drive list. */
  recording: string | null;
  open(name: string): void;
  /** Follow the drive being recorded again. */
  follow(): void;
}

export function newestDrive(drives: DriveInfo[]): string | null {
  const whole = drives.filter((d) => d.kind === 'drive');
  const pool = whole.length ? whole : drives;
  return pool.length ? [...pool].sort((a, b) => b.startedUnix - a.startedUnix)[0]!.name : null;
}

export function useDrive(want: string | null = null, refreshS = LIVE_REFRESH_S): DriveState {
  const { source, demo, version } = useDriveSource();
  const recording = useSession((s) => (s.recording.active ? s.recording.drive?.name ?? null : null));
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [name, setName] = useState<string | null>(null);
  const [drive, setDrive] = useState<LoadedDrive | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState(want !== null);       // opened from another screen's request: not following
  const [tick, setTick] = useState(0);
  const shown = useRef<string | null>(null);
  const nameNow = useRef<string | null>(null);
  nameNow.current = name;
  /** the open drive's entry in the list as last seen, to tell when the drive itself changed on file */
  const onFile = useRef<{ name: string; sig: string } | null>(null);
  const live = !picked && recording !== null;

  useEffect(() => {
    let alive = true;
    source.listDrives().then((list) => {
      if (!alive) return;
      setDrives(list);
      const pick = (cur: string | null): string | null => {
        if (cur && list.some((d) => d.name === cur)) return cur;
        const replay = useSession.getState().replayDrive;
        if (replay && list.some((d) => d.name === replay)) return replay;
        return newestDrive(list);
      };
      setName(pick);
      // the list changed, the open drive did not: no reload. Only when its own entry is another one now.
      const shownNow = pick(nameNow.current);
      const info = shownNow ? list.find((d) => d.name === shownNow) : undefined;
      if (shownNow && info) {
        const sig = `${info.id}|${info.startedUnix}|${info.rows}|${info.durationS}`;
        if (onFile.current?.name === shownNow && onFile.current.sig !== sig) setTick((n) => n + 1);
        onFile.current = { name: shownNow, sig };
      }
    }).catch((e: unknown) => alive && setError(String(e)));
    return () => { alive = false; };
  }, [source, version]);

  // another screen asked for a drive: that is a pick
  useEffect(() => {
    if (want) { setName(want); setPicked(true); }
  }, [want]);

  // following: the drive being recorded is the one shown
  useEffect(() => {
    if (live && recording) setName(recording);
  }, [live, recording]);

  useEffect(() => {
    if (!name) { setDrive(null); shown.current = null; return; }
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const again = shown.current === name;          // a refresh of the followed drive: keep what is on screen meanwhile
    if (!again) setLoading(true);
    setError(null);
    const t0 = Date.now();
    source.loadDrive(name).then((d) => { if (alive) { setDrive(d); shown.current = name; } })
      .catch((e: unknown) => { if (alive && !again) { setDrive(null); setError(String(e instanceof Error ? e.message : e)); } })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
        if (live && name === recording) {
          timer = setTimeout(() => setTick((n) => n + 1), Math.max(refreshS * 1000, (Date.now() - t0) * 5));
        }
      });
    return () => { alive = false; if (timer) clearTimeout(timer); };
  }, [source, name, tick, live, recording, refreshS]);

  const open = useCallback((n: string) => { setPicked(true); setName(n); }, []);
  const follow = useCallback(() => setPicked(false), []);
  return { drives, name, drive, loading, error, demo, live, recording, open, follow };
}
