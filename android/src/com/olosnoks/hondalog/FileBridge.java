package com.olosnoks.hondalog;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.util.Base64;

import org.json.JSONArray;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.EOFException;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * The page's file store (src/platform/native.ts) in the app's private storage,
 * plus exports into the public Download/hondalog folder. Writes go to a temp
 * file that replaces the old one only once it is complete and synced, so a
 * power cut mid-write (the radio losing ignition) leaves the last good copy.
 */
final class FileBridge {
    private final Context ctx;
    private final File root;
    private final Map<String, Pending> pending = new ConcurrentHashMap<String, Pending>();
    /** held while a stored file is replaced or patched, and while one is copied for an export */
    private final Object saves = new Object();
    private final Map<String, Patch> patches = new ConcurrentHashMap<String, Patch>();

    /**
     * A patch: only the changed byte ranges of a file are sent (hondalog.db is
     * saved every 10 s while recording; a few pages change). Crash safe like
     * SQLite's rollback journal: the original bytes of every range and the
     * original length go to "." + name + ".journal" and are synced before the
     * file itself is touched; the journal is deleted once the file is synced.
     * A journal left behind (power cut mid-patch) is rolled back at start-up,
     * which gives back the last complete save.
     */
    private static final class Patch {
        final File target, journal;
        final List<long[]> at = new ArrayList<long[]>();     // {offset}
        final List<byte[]> data = new ArrayList<byte[]>();
        final long newLength;

        Patch(File target, File journal, long newLength) {
            this.target = target;
            this.journal = journal;
            this.newLength = newLength;
        }
    }

    private static final class Pending {
        final File temp, target;
        final FileOutputStream out;
        final String mime;     // exports only

        Pending(File temp, File target, String mime) throws IOException {
            this.temp = temp;
            this.target = target;
            this.mime = mime;
            this.out = new FileOutputStream(temp);
        }
    }

    FileBridge(Context ctx) {
        this.ctx = ctx.getApplicationContext();
        this.root = new File(this.ctx.getFilesDir(), "hondalog");
        //noinspection ResultOfMethodCallIgnored
        root.mkdirs();
        // Patches cut short: back to the last complete save. Then leftovers of writes cut short.
        rollBackJournals(root);
        cleanTemps(root);
    }

    File root() { return root; }

    static File journalOf(File target) {
        return new File(target.getParentFile(), "." + target.getName() + ".journal");
    }

    private static void rollBackJournals(File dir) {
        File[] fs = dir.listFiles();
        if (fs == null) return;
        for (File f : fs) {
            if (f.isDirectory()) { rollBackJournals(f); continue; }
            String n = f.getName();
            if (!n.startsWith(".") || !n.endsWith(".journal")) continue;
            File target = new File(dir, n.substring(1, n.length() - ".journal".length()));
            try { rollBack(f, target); } catch (IOException ignored) { /* keep the journal for the next start */ }
        }
    }

    /** Put back the original bytes a journal holds (complete records only), then drop it. */
    static void rollBack(File journal, File target) throws IOException {
        if (target.exists()) {
            DataInputStream in = new DataInputStream(new BufferedInputStream(new FileInputStream(journal)));
            RandomAccessFile raf = new RandomAccessFile(target, "rw");
            try {
                long origLength = in.readLong();
                while (true) {
                    long off;
                    byte[] b;
                    try {
                        off = in.readLong();
                        b = new byte[in.readInt()];
                        in.readFully(b);
                    } catch (EOFException e) {
                        break;
                    }
                    raf.seek(off);
                    raf.write(b);
                }
                raf.setLength(origLength);
                raf.getFD().sync();
            } catch (EOFException e) {
                // not even the header: the file was never touched
            } finally {
                raf.close();
                in.close();
            }
        }
        //noinspection ResultOfMethodCallIgnored
        journal.delete();
    }

    private static void cleanTemps(File dir) {
        File[] fs = dir.listFiles();
        if (fs == null) return;
        for (File f : fs) {
            if (f.isDirectory()) cleanTemps(f);
            else if (f.getName().contains(".tmp-")) //noinspection ResultOfMethodCallIgnored
                f.delete();
        }
    }

    File file(String name) throws IOException {
        if (name == null || name.isEmpty()) throw new IOException("bad file name");
        for (String part : name.split("/")) {
            if (part.isEmpty() || part.equals(".") || part.equals("..")) throw new IOException("bad file name: " + name);
        }
        File f = new File(root, name);
        if (!f.getCanonicalPath().startsWith(root.getCanonicalPath() + File.separator)) throw new IOException("bad file name: " + name);
        return f;
    }

    static byte[] readAll(File f) throws IOException {
        byte[] b = new byte[(int) f.length()];
        InputStream in = new FileInputStream(f);
        try {
            int o = 0;
            while (o < b.length) {
                int n = in.read(b, o, b.length - o);
                if (n < 0) break;
                o += n;
            }
        } finally {
            in.close();
        }
        return b;
    }

    String read(String name) throws IOException {
        File f = file(name);
        if (!f.isFile()) return null;
        return Base64.encodeToString(readAll(f), Base64.NO_WRAP);
    }

    String list() {
        JSONArray a = new JSONArray();
        walk(root, "", a);
        return a.toString();
    }

    private static void walk(File dir, String prefix, JSONArray out) {
        File[] fs = dir.listFiles();
        if (fs == null) return;
        for (File f : fs) {
            if (f.isDirectory()) walk(f, prefix + f.getName() + "/", out);
            else if (!f.getName().contains(".tmp-") && !f.getName().endsWith(".journal")) out.put(prefix + f.getName());
        }
    }

    void remove(String name) throws IOException {
        //noinspection ResultOfMethodCallIgnored
        file(name).delete();
    }

    String writeBegin(String name) throws IOException {
        File target = file(name);
        //noinspection ResultOfMethodCallIgnored
        target.getParentFile().mkdirs();
        String token = UUID.randomUUID().toString();
        pending.put(token, new Pending(new File(target.getParentFile(), "." + target.getName() + ".tmp-" + token), target, null));
        return token;
    }

    void writeChunk(String token, String b64) throws IOException {
        Pending p = pending.get(token);
        if (p == null) throw new IOException("no such write");
        p.out.write(Base64.decode(b64, Base64.NO_WRAP));
    }

    void writeCommit(String token) throws IOException {
        Pending p = pending.remove(token);
        if (p == null) throw new IOException("no such write");
        try {
            p.out.flush();
            p.out.getFD().sync();
        } finally {
            p.out.close();
        }
        boolean moved;
        synchronized (saves) { moved = p.temp.renameTo(p.target); }
        if (!moved) {
            //noinspection ResultOfMethodCallIgnored
            p.temp.delete();
            throw new IOException("could not replace " + p.target.getName());
        }
    }

    void writeAbort(String token) {
        Pending p = pending.remove(token);
        if (p == null) return;
        try { p.out.close(); } catch (IOException ignored) {}
        //noinspection ResultOfMethodCallIgnored
        p.temp.delete();
    }

    // ---- patches (changed ranges only) ----

    String patchBegin(String name, String newLength) throws IOException {
        File target = file(name);
        if (!target.isFile()) throw new IOException("no file to patch: " + name);
        File journal = journalOf(target);
        if (journal.exists()) rollBack(journal, target);
        String token = UUID.randomUUID().toString();
        patches.put(token, new Patch(target, journal, Long.parseLong(newLength)));
        return token;
    }

    void patchWrite(String token, String offset, String b64) throws IOException {
        Patch p = patches.get(token);
        if (p == null) throw new IOException("no such patch");
        p.at.add(new long[] { Long.parseLong(offset) });
        p.data.add(Base64.decode(b64, Base64.NO_WRAP));
    }

    void patchCommit(String token) throws IOException {
        Patch p = patches.remove(token);
        if (p == null) throw new IOException("no such patch");
        synchronized (saves) { apply(p); }
    }

    private static void apply(Patch p) throws IOException {
        RandomAccessFile raf = new RandomAccessFile(p.target, "rw");
        try {
            long origLength = raf.length();
            // 1. the journal: original length, then the original bytes under every range
            FileOutputStream jf = new FileOutputStream(p.journal);
            DataOutputStream j = new DataOutputStream(new BufferedOutputStream(jf, 65536));
            try {
                j.writeLong(origLength);
                for (int i = 0; i < p.data.size(); i++) {
                    long off = p.at.get(i)[0];
                    int n = (int) Math.max(0, Math.min(p.data.get(i).length, origLength - off));
                    if (n == 0) continue;
                    byte[] old = new byte[n];
                    raf.seek(off);
                    raf.readFully(old);
                    j.writeLong(off);
                    j.writeInt(n);
                    j.write(old);
                }
                if (p.newLength < origLength) {
                    // a shorter file: the tail that the new length cuts off goes in too
                    long off = p.newLength;
                    while (off < origLength) {
                        int n = (int) Math.min(1 << 20, origLength - off);
                        byte[] old = new byte[n];
                        raf.seek(off);
                        raf.readFully(old);
                        j.writeLong(off);
                        j.writeInt(n);
                        j.write(old);
                        off += n;
                    }
                }
                j.flush();
                jf.getFD().sync();
            } finally {
                j.close();
            }
            // 2. the new bytes, the new length, synced
            for (int i = 0; i < p.data.size(); i++) {
                raf.seek(p.at.get(i)[0]);
                raf.write(p.data.get(i));
            }
            raf.setLength(p.newLength);
            raf.getFD().sync();
        } finally {
            raf.close();
        }
        // 3. done: the journal goes
        //noinspection ResultOfMethodCallIgnored
        p.journal.delete();
    }

    void patchAbort(String token) {
        patches.remove(token);     // nothing was touched before commit
    }

    // ---- exports (the page's downloads) ----

    String exportBegin(String name, String mime) throws IOException {
        String safe = name == null ? "download" : name.replaceAll("[\\\\/:*?\"<>|]+", "_");
        if (safe.isEmpty()) safe = "download";
        File dir = new File(ctx.getCacheDir(), "exports");
        //noinspection ResultOfMethodCallIgnored
        dir.mkdirs();
        String token = UUID.randomUUID().toString();
        pending.put(token, new Pending(new File(dir, token), new File(dir, safe), mime == null || mime.isEmpty() ? guessMime(safe) : mime));
        return token;
    }

    // ---- files lent to another app (Send to Drive) ----

    /**
     * Where a packed database goes: a new folder TOKEN in cache/share (lent to Drive from there) or
     * cache/pack (on its way to Download). The last file shared stays, Drive may still be reading it;
     * older ones go, and so does whatever a pack cut short left behind.
     */
    File packTarget(boolean share, String name) throws IOException {
        if (name == null || !name.matches("[A-Za-z0-9_-][A-Za-z0-9._-]*")) throw new IOException("bad file name");
        File parent = share ? ShareProvider.dir(ctx) : new File(ctx.getCacheDir(), "pack");
        File[] old = parent.listFiles();
        if (old != null) {
            File newest = null;
            if (share) for (File d : old) if (newest == null || d.lastModified() > newest.lastModified()) newest = d;
            for (File d : old) if (d != newest) removeTree(d);
        }
        File dir = new File(parent, UUID.randomUUID().toString());
        if (!dir.mkdirs()) throw new IOException("no room in the app's cache");
        return new File(dir, name);
    }

    static void removeTree(File f) {
        File[] fs = f.listFiles();
        if (fs != null) for (File x : fs) removeTree(x);
        //noinspection ResultOfMethodCallIgnored
        f.delete();
    }

    /** A copy of a stored file as its last complete save left it (no save runs during the copy). */
    void snapshot(String name, File to) throws IOException {
        synchronized (saves) {
            File from = file(name);
            File journal = journalOf(from);
            if (journal.exists()) rollBack(journal, from);
            OutputStream out = new FileOutputStream(to);
            try { copy(from, out); } finally { out.close(); }
        }
    }

    /** Finish an export: copy it into Download/hondalog. Returns where it went, for the toast. */
    String exportCommit(String token) throws IOException {
        Pending p = pending.remove(token);
        if (p == null) throw new IOException("no such export");
        p.out.close();
        try {
            return toDownloads(p.temp, p.target.getName(), p.mime);
        } finally {
            //noinspection ResultOfMethodCallIgnored
            p.temp.delete();
        }
    }

    String toDownloads(File from, String mime) throws IOException { return toDownloads(from, from.getName(), mime); }

    /** Copy a file into Download/hondalog. Returns where it went. */
    private String toDownloads(File from, String name, String mime) throws IOException {
        if (Build.VERSION.SDK_INT >= 29) {
            ContentResolver cr = ctx.getContentResolver();
            ContentValues v = new ContentValues();
            v.put("_display_name", name);
            v.put("mime_type", mime);
            v.put("relative_path", Environment.DIRECTORY_DOWNLOADS + "/hondalog");
            Uri uri = cr.insert(Uri.parse("content://media/external/downloads"), v);
            if (uri == null) throw new IOException("Download folder is not available");
            OutputStream out = cr.openOutputStream(uri);
            if (out == null) throw new IOException("Download folder is not writable");
            try {
                copy(from, out);
            } finally {
                out.close();
            }
            return Environment.DIRECTORY_DOWNLOADS + "/hondalog/" + name;
        }
        File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "hondalog");
        if (!dir.isDirectory() && !dir.mkdirs()) {
            dir = new File(ctx.getExternalFilesDir(null), "exports");   // no storage permission: app folder
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        File dest = new File(dir, name);
        for (int i = 1; dest.exists(); i++) dest = new File(dir, stem(name) + " (" + i + ")" + ext(name));
        OutputStream out = new FileOutputStream(dest);
        try {
            copy(from, out);
        } finally {
            out.close();
        }
        return dest.getAbsolutePath();
    }

    private static void copy(File from, OutputStream out) throws IOException {
        InputStream in = new FileInputStream(from);
        try {
            byte[] b = new byte[1 << 20];
            int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
        } finally {
            in.close();
        }
    }

    private static String stem(String n) { int i = n.lastIndexOf('.'); return i > 0 ? n.substring(0, i) : n; }

    private static String ext(String n) { int i = n.lastIndexOf('.'); return i > 0 ? n.substring(i) : ""; }

    static String guessMime(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".db") || n.endsWith(".sqlite")) return "application/x-sqlite3";
        if (n.endsWith(".zip")) return "application/zip";
        if (n.endsWith(".csv")) return "text/csv";
        if (n.endsWith(".gpx")) return "application/gpx+xml";
        if (n.endsWith(".kml")) return "application/vnd.google-earth.kml+xml";
        if (n.endsWith(".json") || n.endsWith(".geojson")) return "application/json";
        if (n.endsWith(".txt") || n.endsWith(".toml") || n.endsWith(".msl")) return "text/plain";
        return "application/octet-stream";
    }
}
