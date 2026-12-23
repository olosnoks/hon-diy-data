package com.olosnoks.hondalog;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.system.Os;
import android.system.OsConstants;
import android.util.Log;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;

/**
 * Lends one file to another app (Setup > Files > Send to Drive): the file is
 * cache/share/TOKEN/NAME, its address content://com.olosnoks.hondalog.share/TOKEN/NAME.
 * Not exported: an app can open an address only if the send granted it, and
 * only for reading.
 *
 * It also tells when the other app has read the file to its end, which is as
 * much as Android lets us know (no app reports that an upload finished). That
 * is kept in the preferences, since Drive may read it after this app's screen
 * is gone; the page asks for it at the next start (Bridge.shareState).
 */
public final class ShareProvider extends ContentProvider {
    private static final String TAG = "hondalog-share";
    static final String AUTHORITY = "com.olosnoks.hondalog.share";
    private static final String PREF_TAKEN = "share_taken";
    /** A reader that took the raw descriptor over says nothing when it is done: look this often, this many times. */
    private static final long LOOK_MS = 2000;
    private static final int LOOKS = 150;

    interface Listener { void taken(String token); }

    static volatile Listener listener;

    static File dir(Context ctx) { return new File(ctx.getCacheDir(), "share"); }

    static Uri uri(String token, String name) {
        return new Uri.Builder().scheme("content").authority(AUTHORITY).appendPath(token).appendPath(name).build();
    }

    /** The newest sent file was read to its end. */
    static boolean wasTaken(Context ctx, String token) {
        return token != null && token.equals(ctx.getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE).getString(PREF_TAKEN, ""));
    }

    private File file(Uri uri) throws FileNotFoundException {
        java.util.List<String> p = uri.getPathSegments();
        if (p.size() != 2 || !p.get(0).matches("[A-Za-z0-9-]+") || !p.get(1).matches("[A-Za-z0-9_-][A-Za-z0-9._-]*"))
            throw new FileNotFoundException("no such file");
        File f = new File(new File(dir(getContext()), p.get(0)), p.get(1));
        if (!f.isFile()) throw new FileNotFoundException("no such file");
        return f;
    }

    @Override public boolean onCreate() { return true; }

    @Override public String getType(Uri uri) { return FileBridge.guessMime(String.valueOf(uri.getLastPathSegment())); }

    @Override public Cursor query(Uri uri, String[] projection, String selection, String[] args, String sort) {
        File f;
        try { f = file(uri); } catch (FileNotFoundException e) { return null; }
        String[] cols = projection == null ? new String[] { "_display_name", "_size" } : projection;
        Object[] row = new Object[cols.length];
        for (int i = 0; i < cols.length; i++) {
            if ("_display_name".equals(cols[i])) row[i] = f.getName();
            else if ("_size".equals(cols[i])) row[i] = f.length();
        }
        MatrixCursor c = new MatrixCursor(cols, 1);
        c.addRow(row);
        return c;
    }

    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new FileNotFoundException("read only");
        final File f = file(uri);
        final String token = uri.getPathSegments().get(0);
        final long length = f.length();
        final Handler h = new Handler(Looper.getMainLooper());
        // A second descriptor on the same open file shares its read position, so it shows how far the reader got.
        final ParcelFileDescriptor[] same = new ParcelFileDescriptor[1];
        try {
            ParcelFileDescriptor out = ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY, h,
                    new ParcelFileDescriptor.OnCloseListener() {
                        @Override public void onClose(IOException e) { look(h, same[0], token, length, e == null ? 1 : LOOKS); }
                    });
            same[0] = ParcelFileDescriptor.dup(out.getFileDescriptor());
            return out;
        } catch (IOException e) {
            throw new FileNotFoundException(String.valueOf(e.getMessage()));
        }
    }

    private void look(final Handler h, final ParcelFileDescriptor fd, final String token, final long length, final int left) {
        if (fd == null) return;
        boolean done = false;
        try {
            done = Os.lseek(fd.getFileDescriptor(), 0, OsConstants.SEEK_CUR) >= length;
        } catch (Exception e) {
            Log.w(TAG, "position", e);
        }
        if (!done && left > 1) {
            h.postDelayed(new Runnable() {
                @Override public void run() { look(h, fd, token, length, left - 1); }
            }, LOOK_MS);
            return;
        }
        try { fd.close(); } catch (IOException ignored) { }
        if (!done) return;
        getContext().getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE).edit().putString(PREF_TAKEN, token).apply();
        Listener l = listener;
        if (l != null) l.taken(token);
    }

    @Override public Uri insert(Uri uri, ContentValues v) { throw new UnsupportedOperationException(); }

    @Override public int delete(Uri uri, String s, String[] a) { throw new UnsupportedOperationException(); }

    @Override public int update(Uri uri, ContentValues v, String s, String[] a) { throw new UnsupportedOperationException(); }
}
