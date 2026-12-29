package com.olosnoks.hondalog;

import android.content.Context;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/**
 * Offline map files (one PMTiles archive per US state) in the app's storage:
 * downloads them from the project's "maps-" releases on GitHub, picks a cut
 * off download up where it stopped, checks the SHA-256, and gives the page
 * pieces of them (AssetServer, /__maps/ID?o=offset&n=length). Progress goes to
 * the page as window.__hondalogMaps(kind, json):
 *   'progress' {id, done, total}   'done' {id}   'error' {id, message}
 */
final class MapBridge {
    private static final String TAG = "hondalog-maps";
    private static final int MAX_PIECE = 8 * 1024 * 1024;

    private final File dir;
    private final Js js;
    private volatile String busy = "";
    private volatile boolean cancelled;

    MapBridge(Context ctx, Js js) {
        dir = new File(ctx.getApplicationContext().getFilesDir(), "maps");
        //noinspection ResultOfMethodCallIgnored
        dir.mkdirs();
        this.js = js;
    }

    private File file(String id) throws IOException {
        if (id == null || !id.matches("[a-z]{2}")) throw new IOException("no such map");
        return new File(dir, id + ".pmtiles");
    }

    /** [{"id":"ms","bytes":n}, ...] of the complete ones. */
    String list() {
        JSONArray a = new JSONArray();
        File[] fs = dir.listFiles();
        if (fs != null) for (File f : fs) {
            if (!f.getName().matches("[a-z]{2}\\.pmtiles")) continue;
            try { a.put(new JSONObject().put("id", f.getName().substring(0, 2)).put("bytes", f.length())); } catch (Exception ignored) { }
        }
        return a.toString();
    }

    void remove(String id) throws IOException {
        File f = file(id);
        //noinspection ResultOfMethodCallIgnored
        f.delete();
        //noinspection ResultOfMethodCallIgnored
        new File(f.getPath() + ".part").delete();
    }

    void cancel() { cancelled = true; }

    byte[] piece(String id, long offset, int length) throws IOException {
        if (length < 0 || length > MAX_PIECE || offset < 0) throw new IOException("bad range");
        RandomAccessFile f = new RandomAccessFile(file(id), "r");
        try {
            byte[] b = new byte[(int) Math.max(0, Math.min(length, f.length() - offset))];
            f.seek(offset);
            f.readFully(b);
            return b;
        } finally {
            f.close();
        }
    }

    synchronized void download(final String id, final String url, final long bytes, final String sha256) throws IOException {
        final File target = file(id);
        if (!UpdateBridge.allowed(url) || !url.startsWith(UpdateBridge.PREFIX + "maps-") || !url.endsWith(".pmtiles")) throw new IOException("not a SkonData map file");
        if (busy.length() > 0) throw new IOException("another map is downloading");
        final File part = new File(target.getPath() + ".part");
        if (dir.getUsableSpace() < bytes - part.length() + 100L * 1024 * 1024) throw new IOException("not enough room on the radio");
        busy = id;
        cancelled = false;
        new Thread(new Runnable() {
            @Override public void run() {
                String error = null;
                try {
                    fetch(id, url, bytes, part);
                    check(part, bytes, sha256);
                    if (!part.renameTo(target)) throw new IOException("could not save the map");
                } catch (Exception e) {
                    Log.w(TAG, "download " + id, e);
                    error = cancelled ? "stopped" : e.getMessage() == null ? e.toString() : e.getMessage();
                }
                busy = "";
                if (error == null) event("done", id, null, 0, 0);
                else event("error", id, error, 0, 0);
            }
        }, "hondalog-map").start();
    }

    /** Fetch into part; a lost connection is tried again from where it stopped, as long as it gets further. */
    private void fetch(String id, String url, long bytes, File part) throws Exception {
        int idle = 0;
        while (part.length() < bytes) {
            long before = part.length();
            try {
                fetchFrom(id, url, bytes, part);
            } catch (IOException e) {
                if (cancelled) throw e;
                idle = part.length() > before ? 0 : idle + 1;
                if (idle >= 4) throw new IOException("the download stopped: is the radio on Wi-Fi? Try again, it goes on from here");
                Thread.sleep(3000L * (idle + 1));
            }
        }
    }

    private void fetchFrom(String id, String url, long bytes, File part) throws IOException {
        long done = part.length();
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(20000);
        c.setReadTimeout(30000);
        c.setRequestProperty("User-Agent", "hondalog-android");
        c.setRequestProperty("Accept-Encoding", "identity");
        if (done > 0) c.setRequestProperty("Range", "bytes=" + done + "-");
        try {
            int code = c.getResponseCode();
            if (code != 200 && code != 206) throw new IOException("GitHub answered " + code);
            RandomAccessFile out = new RandomAccessFile(part, "rw");
            InputStream in = c.getInputStream();
            try {
                if (code == 200) done = 0;
                out.setLength(done);
                out.seek(done);
                byte[] b = new byte[256 * 1024];
                long told = 0;
                int n;
                while ((n = in.read(b)) > 0) {
                    if (cancelled) throw new IOException("stopped");
                    out.write(b, 0, n);
                    done += n;
                    if (done > bytes) { out.setLength(0); throw new IOException("the file is not the one expected"); }
                    long now = System.currentTimeMillis();
                    if (now - told > 400) { told = now; event("progress", id, null, done, bytes); }
                }
                out.getFD().sync();
            } finally {
                in.close();
                out.close();
            }
        } finally {
            c.disconnect();
        }
    }

    private static void check(File f, long bytes, String sha256) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        InputStream in = new FileInputStream(f);
        try {
            byte[] b = new byte[1 << 20];
            int n;
            while ((n = in.read(b)) > 0) md.update(b, 0, n);
        } finally {
            in.close();
        }
        StringBuilder got = new StringBuilder();
        for (byte x : md.digest()) got.append(String.format("%02x", x & 0xff));
        if (f.length() != bytes || !got.toString().equalsIgnoreCase(sha256)) {
            //noinspection ResultOfMethodCallIgnored
            f.delete();
            throw new IOException("the download was damaged: try again");
        }
    }

    private void event(String kind, String id, String message, long done, long total) {
        try {
            JSONObject o = new JSONObject().put("id", id).put("done", done).put("total", total);
            if (message != null) o.put("message", message);
            js.eval("window.__hondalogMaps&&window.__hondalogMaps(" + JSONObject.quote(kind) + "," + JSONObject.quote(o.toString()) + ")");
        } catch (Exception ignored) {
        }
    }
}
