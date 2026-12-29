/**
 * Hand a file to the Google Drive app from inside the standalone Android app
 * (android/src/.../Bridge.java shareBegin.., ShareProvider.java). Drive does
 * the upload with its own sign-in. Android never says whether an upload
 * finished; the most it tells is that Drive read the file to its end
 * ("taken"). Only in the app.
 */
import { checked } from './native';

export type ShareEvent = { kind: 'taken'; token: string } | { kind: 'error'; token: string; message: string };

export interface FileSharer {
  /** Open Drive's save screen on the file a pack made ({to: 'share'}, nativepack.ts); its events carry the token. */
  open(token: string): void;
  /** Drive read this file to its end (asked at start-up: it may have happened with this app closed). */
  taken(token: string): boolean;
  onEvent(fn: (e: ShareEvent) => void): void;
}

interface ShareBridge {
  shareOpen(token: string): string;
  shareState(token: string): string;
}
interface ShareWindow {
  HondalogAndroid?: Partial<ShareBridge>;
  __hondalogShare?: (kind: string, token: string, message: string) => void;
}

const win = (): ShareWindow | undefined => (typeof window === 'undefined' ? undefined : (window as unknown as ShareWindow));

export function getFileSharer(w: ShareWindow | undefined = win()): FileSharer | null {
  if (!w || typeof w.HondalogAndroid?.shareOpen !== 'function') return null;
  const b = w.HondalogAndroid as ShareBridge;
  return {
    open(token) { checked(b.shareOpen(token)); },
    taken: (token) => b.shareState(token) === 'taken',
    onEvent(fn) {
      w.__hondalogShare = (kind, token, message) => {
        if (kind === 'taken') fn({ kind, token });
        else if (kind === 'error') fn({ kind, token, message });
      };
    },
  };
}
