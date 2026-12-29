package com.olosnoks.hondalog;

import android.database.sqlite.SQLiteException;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Makes the one database file of an export or a Send to Drive (src/platform/
 * nativepack.ts) on its own thread: the page only gets told how far it is,
 * through window.__hondalogPack(job, kind, json).
 */
final class PackBridge {
    private static final String TAG = "hondalog-pack";

    interface Toast { void show(String text); }

    private final FileBridge files;
    private final Js js;
    private final Toast toast;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();

    PackBridge(FileBridge files, Js js, Toast toast) {
        this.files = files;
        this.js = js;
        this.toast = toast;
    }

    /** spec: {files: [hondalog.db, days/...], names: [...] or null, to: "share" or "download", name}. A name ending in .zip: the database is compressed into it. */
    void start(final String job, String spec) throws Exception {
        JSONObject o = new JSONObject(spec);
        final List<String> from = strings(o.getJSONArray("files"));
        final Set<String> names = o.isNull("names") ? null : new HashSet<String>(strings(o.getJSONArray("names")));
        final boolean share = "share".equals(o.getString("to"));
        final String name = o.getString("name");
        worker.execute(new Runnable() {
            @Override public void run() { pack(job, from, names, share, name); }
        });
    }

    private void pack(final String job, List<String> from, Set<String> names, boolean share, String name) {
        long t0 = System.currentTimeMillis();
        File snapshot = null, out = null;
        try {
            out = files.packTarget(share, name);
            // hondalog.db goes on being saved while a drive is recorded: work on a copy of it
            snapshot = new File(out.getParentFile(), ".today");
            List<File> sources = new ArrayList<File>();
            for (int i = 0; i < from.size(); i++) {
                if (i == 0) files.snapshot(from.get(0), snapshot);
                sources.add(i == 0 ? snapshot : files.file(from.get(i)));
            }
            final boolean zip = name.endsWith(".zip");
            File made = zip ? new File(out.getParentFile(), ".drives.db") : out;
            AndroidSql db = new AndroidSql(made);
            int n;
            try {
                n = DrivePack.run(db, sources, names, new DrivePack.Progress() {
                    @Override public void drives(int done, int total) { event(job, "progress", "{\"done\":" + done + ",\"total\":" + total + "}"); }
                });
            } finally {
                db.close();
            }
            //noinspection ResultOfMethodCallIgnored
            snapshot.delete();     // before the page hears "done": the folder then holds the one file
            if (names != null && n == 0) throw new IOException("none of these drives are in the files");
            if (zip) {
                // two cores stay free for the screen and the recording
                int cores = Math.max(1, Math.min(6, Runtime.getRuntime().availableProcessors() - 2));
                FastZip.zip(made, name.substring(0, name.length() - 4) + ".db", out, cores, new FastZip.Progress() {
                    private long told;
                    @Override public void bytes(long done, long total) {
                        if (done < total && done - told < total / 50) return;
                        told = done;
                        event(job, "progress", "{\"done\":" + done + ",\"total\":" + total + ",\"stage\":\"zip\"}");
                    }
                });
                //noinspection ResultOfMethodCallIgnored
                made.delete();
            }
            long bytes = out.length();
            String result = share ? out.getParentFile().getName() : files.toDownloads(out, FileBridge.guessMime(name));
            Log.i(TAG, n + " drives, " + bytes + " bytes in " + (System.currentTimeMillis() - t0) + " ms");
            if (!share) toast.show("Saved " + result);
            event(job, "done", new JSONObject().put("result", result).put("bytes", bytes).put("drives", n).toString());
        } catch (Throwable e) {
            Log.w(TAG, "pack", e);
            if (out != null) FileBridge.removeTree(out.getParentFile());
            String m = e.getMessage() == null ? e.toString() : e.getMessage();
            if (e instanceof SQLiteException && m.contains("full")) m = "the radio's storage is full";
            event(job, "error", "{\"message\":" + JSONObject.quote(m) + "}");
        } finally {
            if (snapshot != null) //noinspection ResultOfMethodCallIgnored
                snapshot.delete();
            if (!share && out != null) FileBridge.removeTree(out.getParentFile());
        }
    }

    private void event(String job, String kind, String json) {
        js.eval("window.__hondalogPack&&window.__hondalogPack(" + JSONObject.quote(job) + "," + JSONObject.quote(kind) + "," + JSONObject.quote(json) + ")");
    }

    private static List<String> strings(JSONArray a) throws Exception {
        List<String> out = new ArrayList<String>();
        for (int i = 0; i < a.length(); i++) out.add(a.getString(i));
        return out;
    }
}
