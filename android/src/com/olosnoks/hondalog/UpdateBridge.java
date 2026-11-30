package com.olosnoks.hondalog;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.os.Build;
import android.util.Log;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/**
 * Update from inside the app: downloads a release APK from the project's
 * GitHub releases, checks it against the release's SHA256SUMS, and hands it
 * to Android's package installer (which asks the owner to confirm, and to
 * allow hondalog to install apps the first time). Android itself refuses an
 * APK that is not signed with the key this app was signed with.
 *
 * Progress goes to the page as window.__hondalogUpdate(kind, json):
 *   'progress' {done, total}   'state' {state: downloading|checking|confirm|installing}
 *   'error' {message}          (a successful install ends the app: no event)
 */
final class UpdateBridge {
    private static final String TAG = "hondalog-update";
    /** Only files of this project's releases are ever fetched. */
    static final String PREFIX = "https://github.com/olosnoks/hon-diy-data/releases/download/";
    private static final String ACTION_STATUS = "com.olosnoks.hondalog.INSTALL_STATUS";
    private static final long MAX_APK = 200L * 1024 * 1024;

    interface Host {
        /** Write the drives to disk now: the install stops the app. */
        void flushNow();
    }

    private final Activity activity;
    private final Js js;
    private final Host host;
    private volatile boolean busy;
    private BroadcastReceiver receiver;

    UpdateBridge(Activity activity, Js js, Host host) {
        this.activity = activity;
        this.js = js;
        this.host = host;
    }

    static boolean allowed(String url) {
        return url != null && url.startsWith(PREFIX) && url.indexOf("..") < 0 && url.indexOf('?') < 0 && url.indexOf('#') < 0;
    }

    /** Download apkUrl (its file name must be listed in the SHA256SUMS at sumsUrl, '' = no check) and install it. */
    void start(final String apkUrl, final String sumsUrl) {
        if (busy) {
            event("error", "message", "an update is already running");
            return;
        }
        if (!allowed(apkUrl) || !apkUrl.endsWith(".apk") || (sumsUrl != null && sumsUrl.length() > 0 && !allowed(sumsUrl))) {
            event("error", "message", "not a SkonData release file");
            return;
        }
        busy = true;
        new Thread(new Runnable() {
            @Override public void run() {
                try {
                    File apk = download(apkUrl);
                    if (sumsUrl != null && sumsUrl.length() > 0) {
                        event("state", "state", "checking");
                        check(apk, apkUrl.substring(apkUrl.lastIndexOf('/') + 1), sumsUrl);
                    }
                    host.flushNow();
                    Thread.sleep(1500);          // the page writes hondalog.db; the install then stops the app
                    install(apk);
                } catch (Exception e) {
                    Log.e(TAG, "update", e);
                    busy = false;
                    String m = e.getMessage();
                    event("error", "message", m == null ? e.toString() : m);
                }
            }
        }, "hondalog-update").start();
    }

    private HttpURLConnection open(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(20000);
        c.setReadTimeout(30000);
        c.setInstanceFollowRedirects(true);          // GitHub redirects to its file host (https to https)
        c.setRequestProperty("User-Agent", "hondalog-android");
        int code = c.getResponseCode();
        if (code != 200) {
            c.disconnect();
            throw new Exception("GitHub answered " + code);
        }
        return c;
    }

    private File download(String url) throws Exception {
        event("state", "state", "downloading");
        File dir = new File(activity.getCacheDir(), "update");
        if (!dir.isDirectory() && !dir.mkdirs()) throw new Exception("no room for the download");
        File[] old = dir.listFiles();
        if (old != null) for (File f : old) f.delete();
        File out = new File(dir, "hondalog.apk");
        HttpURLConnection c = open(url);
        try {
            long total = c.getContentLength();
            if (total > MAX_APK) throw new Exception("the file is too large to be a SkonData APK");
            InputStream in = c.getInputStream();
            OutputStream os = new FileOutputStream(out);
            try {
                byte[] buf = new byte[64 * 1024];
                long done = 0, told = 0;
                int n;
                while ((n = in.read(buf)) > 0) {
                    os.write(buf, 0, n);
                    done += n;
                    if (done > MAX_APK) throw new Exception("the file is too large to be a SkonData APK");
                    if (done - told >= 256 * 1024) {
                        told = done;
                        progress(done, total);
                    }
                }
                progress(done, total);
                if (total > 0 && done != total) throw new Exception("the download stopped early (" + done + " of " + total + " bytes)");
            } finally {
                os.close();
                in.close();
            }
        } finally {
            c.disconnect();
        }
        return out;
    }

    /** The file's SHA-256 must be the one the release lists for its name. */
    private void check(File apk, String name, String sumsUrl) throws Exception {
        HttpURLConnection c = open(sumsUrl);
        String sums;
        try {
            InputStream in = c.getInputStream();
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int n;
            while ((n = in.read(buf)) > 0 && b.size() < 65536) b.write(buf, 0, n);
            in.close();
            sums = b.toString("UTF-8");
        } finally {
            c.disconnect();
        }
        String want = null;
        for (String line : sums.split("\n")) {
            String[] parts = line.trim().split("\\s+", 2);
            if (parts.length == 2 && parts[1].replace("*", "").trim().equals(name)) want = parts[0].toLowerCase();
        }
        if (want == null) throw new Exception("the release's SHA256SUMS does not list " + name);
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        InputStream in = new FileInputStream(apk);
        try {
            byte[] buf = new byte[64 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) md.update(buf, 0, n);
        } finally {
            in.close();
        }
        StringBuilder got = new StringBuilder();
        for (byte x : md.digest()) got.append(String.format("%02x", x & 0xff));
        if (!got.toString().equals(want)) throw new Exception("the download is damaged (its checksum is not the release's): try again");
    }

    private void install(File apk) throws Exception {
        event("state", "state", "confirm");
        listen();
        PackageInstaller pi = activity.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(activity.getPackageName());
        int id = pi.createSession(params);
        PackageInstaller.Session session = pi.openSession(id);
        try {
            OutputStream os = session.openWrite("hondalog", 0, apk.length());
            InputStream in = new FileInputStream(apk);
            try {
                byte[] buf = new byte[64 * 1024];
                int n;
                while ((n = in.read(buf)) > 0) os.write(buf, 0, n);
                session.fsync(os);
            } finally {
                in.close();
                os.close();
            }
            Intent status = new Intent(ACTION_STATUS).setPackage(activity.getPackageName());
            PendingIntent done = PendingIntent.getBroadcast(activity, id, status, Compat.mutableFlags());
            session.commit(done.getIntentSender());
        } finally {
            session.close();
        }
    }

    /** The installer's answers: it wants the owner to confirm, it failed, or (on success) the app is replaced. */
    private void listen() {
        if (receiver != null) return;
        receiver = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) {
                int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
                if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                    Intent confirm = i.getParcelableExtra(Intent.EXTRA_INTENT);
                    if (confirm == null) return;
                    try {
                        activity.startActivity(confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                        event("state", "state", "installing");
                    } catch (Exception e) {
                        busy = false;
                        event("error", "message", "could not open Android's installer: " + e.getMessage());
                    }
                    return;
                }
                busy = false;
                if (status == PackageInstaller.STATUS_SUCCESS) return;      // the app is being replaced
                String m = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
                String why = status == PackageInstaller.STATUS_FAILURE_ABORTED ? "cancelled"
                        : status == PackageInstaller.STATUS_FAILURE_STORAGE ? "not enough room on the radio"
                        : status == PackageInstaller.STATUS_FAILURE_CONFLICT || status == PackageInstaller.STATUS_FAILURE_INCOMPATIBLE
                                ? "Android refused it (signed with another key, or older than this version)"
                        : "Android did not install it";
                event("error", "message", why + (m == null || m.length() == 0 ? "" : " (" + m + ")"));
            }
        };
        IntentFilter f = new IntentFilter(ACTION_STATUS);
        if (Build.VERSION.SDK_INT >= 33) {
            try {       // Context.RECEIVER_NOT_EXPORTED (API 33)
                Context.class.getMethod("registerReceiver", BroadcastReceiver.class, IntentFilter.class, int.class)
                        .invoke(activity, receiver, f, 4);
                return;
            } catch (Exception ignored) {
            }
        }
        activity.registerReceiver(receiver, f);
    }

    void shutdown() {
        if (receiver == null) return;
        try {
            activity.unregisterReceiver(receiver);
        } catch (Exception ignored) {
        }
        receiver = null;
    }

    private void progress(long done, long total) {
        try {
            JSONObject o = new JSONObject();
            o.put("done", done);
            o.put("total", total);
            send("progress", o);
        } catch (Exception ignored) {
        }
    }

    private void event(String kind, String key, String value) {
        try {
            JSONObject o = new JSONObject();
            o.put(key, value);
            send(kind, o);
        } catch (Exception ignored) {
        }
    }

    private void send(String kind, JSONObject o) {
        js.eval("window.__hondalogUpdate&&window.__hondalogUpdate(" + JSONObject.quote(kind) + "," + JSONObject.quote(o.toString()) + ")");
    }
}
