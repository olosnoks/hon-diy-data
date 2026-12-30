/**
 * Setup > Downloads: direct links to the newest GitHub release for every
 * platform (Windows, Linux, Android, the CYD firmware, the offline web app).
 * The release list comes from the GitHub API, asked only when this tab opens.
 * The last answer is kept so the tab still shows something offline. Each
 * platform is one row; the build for the device you're on has the accent
 * rail and the filled Download button. An update is flagged when the release
 * is newer than what's running, and in the Android app the Update now button
 * downloads and installs it here, with a bar that fills as it downloads.
 */
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { getAppUpdater, type AppUpdater, type UpdateEvent } from '../../platform/nativeupdate';
import { FONTS } from '../theme';
import { Btn, btnStyle, Meter, Panel, panelStyle, TYPE, useChrome } from '../kit';
import { mono, Note, useTheme } from '../bytes/controls';

export const REPO = 'olosnoks/hon-diy-data';
export const RELEASES_PAGE = `https://github.com/${REPO}/releases/latest`;
/** The newest Android APK, also hosted next to the web app (scripts/release/deploy-pages.ps1 -Apk). */
export const SITE_APK = 'https://olosnoks.github.io/hon-diy-data/hondalog-android.apk';
const API_LATEST = `https://api.github.com/repos/${REPO}/releases/latest`;
const CACHE_KEY = 'hondalog.latestRelease';

export interface ReleaseAsset { name: string; browser_download_url: string; size: number }
export interface Release { tag_name: string; name?: string | null; published_at?: string | null; html_url: string; assets: ReleaseAsset[] }

export type Target = 'windows' | 'linux' | 'appimage' | 'android' | 'handheld' | 'web';

/** What each release file is, in the order shown. Names follow scripts/release/build-all.ps1. */
export const TARGETS: readonly { key: Target; label: string; what: string; match: RegExp }[] = [
  { key: 'android', label: 'Android', what: 'the car radio or a phone: install over the old version, drives are kept', match: /-android\.apk$/ },
  { key: 'windows', label: 'Windows', what: 'desktop app: unzip and run hondalog.exe', match: /-windows-x64\.zip$/ },
  { key: 'linux', label: 'Linux', what: 'desktop app (x64): unpack and run ./hondalog', match: /-linux-x64\.tar\.gz$/ },
  { key: 'appimage', label: 'Linux AppImage', what: 'desktop app as one file: chmod +x and run', match: /\.AppImage$/ },
  { key: 'handheld', label: 'CYD firmware', what: 'merged image for the handheld (Setup > CYD black box, or esptool)', match: /^hondalog-handheld-.*\.bin$/ },
  { key: 'web', label: 'Web app', what: 'this app to run from a folder with no internet', match: /-web\.zip$/ },
];

export interface Download { key: Target; label: string; what: string; asset: ReleaseAsset }

/** The release's files, one per platform it has. */
export function pickDownloads(r: Release): Download[] {
  const out: Download[] = [];
  for (const t of TARGETS) {
    const asset = r.assets.find((a) => t.match.test(a.name));
    if (asset) out.push({ key: t.key, label: t.label, what: t.what, asset });
  }
  return out;
}

export function versionOf(tag: string): string {
  return tag.replace(/^v/i, '').trim();
}

/** a > b for dotted versions ("0.2.10" > "0.2.9"); anything after "-" is ignored. */
export function isNewer(a: string, b: string): boolean {
  const pa = versionOf(a).split('-')[0]!.split('.').map((x) => parseInt(x, 10) || 0);
  const pb = versionOf(b).split('-')[0]!.split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d > 0;
  }
  return false;
}

/** Which file is for the device this runs on. */
export function thisDevice(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): Target | null {
  if (typeof window !== 'undefined' && 'HondalogAndroid' in window) return 'android';
  if (/Android/i.test(ua)) return 'android';
  if (/Windows/i.test(ua)) return 'windows';
  if (/Linux|X11/i.test(ua)) return 'linux';
  return null;
}

function sizeText(bytes: number): string {
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} kB`;
}

function readCache(): Release | null {
  try {
    const s = localStorage.getItem(CACHE_KEY);
    return s ? (JSON.parse(s) as Release) : null;
  } catch {
    return null;
  }
}

export async function fetchLatest(fetchFn: typeof fetch = fetch): Promise<Release> {
  const r = await fetchFn(API_LATEST, { headers: { Accept: 'application/vnd.github+json' } });
  if (r.status === 404) throw new Error('no release published yet');
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
  const rel = (await r.json()) as Release;
  if (!rel || !Array.isArray(rel.assets)) throw new Error('unexpected answer from GitHub');
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(rel)); } catch { /* storage full or blocked */ }
  return rel;
}

/** What the in-app update is doing, as one line. */
export function updateText(e: UpdateEvent | null): string {
  if (!e) return '';
  if (e.kind === 'error') return `Not updated: ${e.message}`;
  if (e.kind === 'progress') return e.total > 0 ? `Downloading ${sizeText(e.done)} of ${sizeText(e.total)} (${Math.floor((e.done / e.total) * 100)} %)` : `Downloading ${sizeText(e.done)}`;
  return ({ downloading: 'Downloading…', checking: 'Checking the download against the release…', confirm: 'Handing it to Android…',
    installing: "Android asks to install it: tap Update (the first time, allow SkonData to install apps, then come back). SkonData closes and reopens." } as const)[e.state];
}

export function DownloadsTab(props: { running: string; fetchFn?: typeof fetch; updater?: AppUpdater | null }) {
  const t = useTheme();
  const ch = useChrome();
  const updater = props.updater === undefined ? getAppUpdater() : props.updater;
  const [progress, setProgress] = useState<UpdateEvent | null>(null);
  const updating = progress !== null && progress.kind !== 'error';
  const [release, setRelease] = useState<Release | null>(readCache);
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setState('loading');
    fetchLatest(props.fetchFn).then((r) => { setRelease(r); setState('ok'); })
      .catch((e: unknown) => { setError((e as Error).message || String(e)); setState('error'); });
  }, [props.fetchFn]);
  useEffect(load, [load]);

  const mine = thisDevice();
  const downloads = release ? pickDownloads(release) : [];
  const latest = release ? versionOf(release.tag_name) : '';
  const update = release ? isNewer(latest, props.running) : false;
  const sums = release?.assets.find((a) => a.name === 'SHA256SUMS');
  const flash = release?.assets.find((a) => a.name === 'FLASH-handheld.txt');
  // a link in a note: as high as a button on touch, so a finger can hit it
  const link: CSSProperties = { color: t.accent, fontWeight: 700, display: ch.touch ? 'inline-flex' : undefined, alignItems: ch.touch ? 'center' : undefined, minHeight: ch.touch ? ch.hit : undefined };
  const apk = downloads.find((d) => d.key === 'android');
  const startUpdate = () => {
    if (!updater || !apk || updating) return;
    setProgress({ kind: 'state', state: 'downloading' });
    try {
      updater.start(apk.asset.browser_download_url, sums?.browser_download_url ?? '', setProgress);
    } catch (e) {
      setProgress({ kind: 'error', message: (e as Error).message || String(e) });
    }
  };

  // the bar under Update now: how much is down, full while Android checks and installs, red when it failed
  const frac = !progress ? null : progress.kind === 'progress' ? (progress.total > 0 ? progress.done / progress.total : 0)
    : progress.kind === 'error' || progress.state !== 'downloading' ? 1 : 0;
  const num = { fontFamily: FONTS.mono, fontWeight: 800, letterSpacing: '-0.02em' } as const;

  return (
    <Panel t={t} label="Downloads"
      // the title may wrap: a long release name must not push Check again off a narrow screen
      title={<span style={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>{release ? `Downloads · ${(release.name ?? '').replace(/^hondalog\b/i, 'SkonData') || `SkonData ${latest}`}` : 'Downloads'}</span>}
      right={<Btn t={t} onClick={load} disabled={state === 'loading'} testId="downloads-refresh">{state === 'loading' ? 'Checking…' : 'Check again'}</Btn>}
      style={{ maxWidth: 1100 }} bodyStyle={{ padding: `${ch.pad}px 12px 12px` }}
    >
      <div data-testid="downloads-status" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: ch.gap, fontSize: TYPE.body, fontWeight: 600 }}>
        <span>Running <span style={{ ...num, fontSize: TYPE.title }}>{props.running}</span></span>
        {release && <span>· latest <span style={{ ...num, fontSize: TYPE.title }}>{latest}</span>{release.published_at ? ` (${release.published_at.slice(0, 10)})` : ''}</span>}
        {release && (update
          ? <span data-testid="downloads-update" style={{ background: t.accent, color: t.onAccent, fontWeight: 800, letterSpacing: '0.05em', padding: '3px 10px' }}>UPDATE AVAILABLE</span>
          : <span style={{ color: t.ok, fontWeight: 800 }}>up to date</span>)}
        {state === 'error' && <span style={{ color: t.alarm, fontWeight: 700 }}>{release ? `offline, showing the last check: ${error}` : `could not check: ${error}`}</span>}
      </div>

      {updater && apk && (
        <div data-testid="downloads-inapp" style={{ ...panelStyle(t, { rail: update ? t.accent : t.rule, cut: false }), marginBottom: ch.gap + 2 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', padding: `${ch.pad}px 12px` }}>
            <Btn t={t} primary={update} disabled={updating} onClick={startUpdate} testId="downloads-update-now">
              {updating ? 'Updating…' : update ? `Update to ${latest} now` : `Install ${latest} again`}
            </Btn>
            <span style={{ flex: '1 1 260px', fontSize: TYPE.label, color: progress?.kind === 'error' ? t.alarm : progress ? t.fg : t.fg2, fontWeight: progress ? 700 : 500, minWidth: 0 }} data-testid="downloads-progress">
              {progress ? updateText(progress) : `Downloads ${apk.asset.name} (${sizeText(apk.asset.size)}) and installs it here. The drives and settings stay.`}
            </span>
          </div>
          {progress && <Meter t={t} frac={frac} color={progress.kind === 'error' ? t.alarm : undefined} />}
        </div>
      )}

      {downloads.length > 0 ? (
        <div role="table" aria-label="release downloads" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {downloads.map((d) => {
            const here = d.key === mine || (mine === 'linux' && d.key === 'appimage' && !downloads.some((x) => x.key === 'linux'));
            return (
              <div key={d.key} role="row" data-here={here || undefined}
                style={{ ...panelStyle(t, { rail: here ? t.accent : t.line, cut: false }), display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 4, padding: '6px 10px 6px 12px' }}>
                <span role="cell" style={{ flex: '0 0 auto', minWidth: 250, maxWidth: '100%', fontWeight: 800, fontSize: TYPE.title, whiteSpace: 'nowrap' }}>
                  {d.label}{here && <span style={{ marginLeft: 8, fontSize: TYPE.tiny, fontWeight: 800, letterSpacing: '0.05em', background: t.accent, color: t.onAccent, padding: '1px 6px', verticalAlign: 'middle' }}>THIS DEVICE</span>}
                </span>
                <span role="cell" style={{ flex: '1 1 260px', fontSize: TYPE.label, color: t.fg2, minWidth: 0 }}>
                  <span style={{ ...mono, color: t.fg, fontWeight: 700, overflowWrap: 'anywhere' }}>{d.asset.name}</span> · {d.what}
                </span>
                <span role="cell" style={{ ...num, flex: '0 0 84px', textAlign: 'right', fontSize: TYPE.body, whiteSpace: 'nowrap' }}>{sizeText(d.asset.size)}</span>
                <a role="cell" data-testid={`download-${d.key}`} href={d.asset.browser_download_url} target="_blank" rel="noopener noreferrer"
                  style={{ ...btnStyle(t, { hit: ch.hit, primary: here }), flexShrink: 0, textDecoration: 'none' }}>Download</a>
              </div>
            );
          })}
        </div>
      ) : state !== 'loading' && (
        <Note>No files to show. All releases: <a href={RELEASES_PAGE} target="_blank" rel="noopener noreferrer" style={link}>{RELEASES_PAGE}</a></Note>
      )}

      {release && (
        <Note style={{ marginTop: 12 }}>
          <a href={release.html_url} target="_blank" rel="noopener noreferrer" style={link}>Release notes</a>
          {sums && <> · <a href={sums.browser_download_url} target="_blank" rel="noopener noreferrer" style={link}>SHA256SUMS</a></>}
          {flash && <> · <a href={flash.browser_download_url} target="_blank" rel="noopener noreferrer" style={link}>CYD flashing steps</a></>}
          {' · '}<a href={`https://github.com/${REPO}/releases`} target="_blank" rel="noopener noreferrer" style={link}>all releases</a>
          {' · '}<a href={SITE_APK} target="_blank" rel="noopener noreferrer" style={link} data-testid="download-site-apk">Android APK on the site</a>
        </Note>
      )}
      {mine === 'android' && (updater ? (
        <Note>Update now needs internet on the radio (a phone hotspot). The download is checked against the release&apos;s SHA256SUMS, and Android
          only installs an APK signed with the same key as this app. The Download buttons below open the browser instead.</Note>
      ) : (
        <Note>On the radio, Download opens the browser. When the APK has downloaded, open it to update: it installs over this
          version and keeps the drives. A test-signed APK can&apos;t update a release-signed one. From 0.2.2 on the app updates itself here.</Note>
      ))}
      <Note>This tab asks GitHub (api.github.com) for the newest release when it opens. Nothing about you or your drives is sent.</Note>
    </Panel>
  );
}
