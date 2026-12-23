/**
 * Hand a file to the Google Drive app from inside the standalone Android app
 * (android/src/.../Bridge.java shareBegin.., ShareProvider.java). Drive does
 * the upload with its own sign-in. Android never says whether an upload
 * finished; the most it tells is that Drive read the file to its end
 * ("taken"). An app older than 0.2.6 has none of this.
 */
import { CHUNK, checked, toBase64, yieldToPage } from './native';

export type ShareEvent = { kind: 'taken'; token: string } | { kind: 'error'; token: string; message: string };

export interface FileSharer {
  /** Write the file for Drive to read and open Drive's save screen. Returns the token its events carry.
   *  ``ready`` gets the token before Drive opens. */
  send(name: string, bytes: Uint8Array, ready: (token: string) => Promise<void>): Promise<string>;
  /** Drive read this file to its end (asked at start-up: it may have happened with this app closed). */
  taken(token: string): boolean;
  onEvent(fn: (e: ShareEvent) => void): void;
}

interface ShareBridge {
  shareBegin(name: string): string;
  shareChunk(token: string, b64: string): string;
  shareCommit(token: string): string;
  shareAbort(token: string): string;
  shareState(token: string): string;
}
interface ShareWindow {
  HondalogAndroid?: Partial<ShareBridge>;
  __hondalogShare?: (kind: string, token: string, message: string) => void;
}

const win = (): ShareWindow | undefined => (typeof window === 'undefined' ? undefined : (window as unknown as ShareWindow));

export function getFileSharer(w: ShareWindow | undefined = win()): FileSharer | null {
  if (!w || typeof w.HondalogAndroid?.shareBegin !== 'function') return null;
  const b = w.HondalogAndroid as ShareBridge;
  return {
    async send(name, bytes, ready) {
      const token = checked(b.shareBegin(name));
      try {
        for (let i = 0; i < bytes.length; i += CHUNK) {
          checked(b.shareChunk(token, toBase64(bytes.subarray(i, i + CHUNK))));
          await yieldToPage();
        }
        await ready(token);
        checked(b.shareCommit(token));
      } catch (e) {
        try { b.shareAbort(token); } catch { /* already gone */ }
        throw e;
      }
      return token;
    },
    taken: (token) => b.shareState(token) === 'taken',
    onEvent(fn) {
      w.__hondalogShare = (kind, token, message) => {
        if (kind === 'taken') fn({ kind, token });
        else if (kind === 'error') fn({ kind, token, message });
      };
    },
  };
}
