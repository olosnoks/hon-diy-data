package com.olosnoks.hondalog;

import android.webkit.JavascriptInterface;

/**
 * window.HondalogAndroid. File calls are synchronous and return a string;
 * a failure comes back as "\u0001" + message (never a Java exception, which
 * older WebViews turn into a crash). USB calls are async (Js.done).
 */
final class Bridge {
    static final String ERR = "\u0001";

    interface Host {
        void toast(String text);
        String versionName();
        /** Hand cache/share/TOKEN/NAME to the Google Drive app. */
        void share(String token, String name);
        boolean shareTaken(String token);
    }

    private final FileBridge files;
    private final UsbBridge usb;
    private final GpsBridge gps;
    private final UpdateBridge update;
    private final MapBridge maps;
    private final PackBridge pack;
    private final java.io.File shareDir;
    private final Host host;

    Bridge(FileBridge files, UsbBridge usb, GpsBridge gps, UpdateBridge update, MapBridge maps, PackBridge pack, java.io.File shareDir, Host host) {
        this.files = files;
        this.usb = usb;
        this.gps = gps;
        this.update = update;
        this.maps = maps;
        this.pack = pack;
        this.shareDir = shareDir;
        this.host = host;
    }

    private static String err(Exception e) {
        String m = e.getMessage();
        return ERR + (m == null ? e.toString() : m);
    }

    @JavascriptInterface public String appVersion() { return host.versionName(); }

    // ---- file store ----

    @JavascriptInterface public String fileRead(String name) {
        try { return files.read(name); } catch (Exception e) { return err(e); }
    }

    @JavascriptInterface public String fileList() { return files.list(); }

    @JavascriptInterface public String fileRemove(String name) {
        try { files.remove(name); return ""; } catch (Exception e) { return err(e); }
    }

    @JavascriptInterface public String fileWriteBegin(String name) {
        try { return files.writeBegin(name); } catch (Exception e) { return err(e); }
    }

    @JavascriptInterface public String fileWriteChunk(String token, String b64) {
        try { files.writeChunk(token, b64); return ""; } catch (Exception e) { return err(e); }
    }

    @JavascriptInterface public String fileWriteCommit(String token) {
        try { files.writeCommit(token); return ""; } catch (Exception e) { return err(e); }
    }

    @JavascriptInterface public String fileWriteAbort(String token) {
        files.writeAbort(token);
        return "";
    }

    // Patches: only the changed ranges of a file (0.2.5+). Offsets and lengths as decimal strings.
    @JavascriptInterface public String filePatchBegin(String name, String newLength) {
        try { return files.patchBegin(name, newLength); } catch (Exception e) { return err(e); }
    }

    @JavascriptInterface public String filePatchWrite(String token, String offset, String b64) {
        try { files.patchWrite(token, offset, b64); return ""; } catch (Exception e) { return err(e); }
    }

    @JavascriptInterface public String filePatchCommit(String token) {
        try { files.patchCommit(token); return ""; } catch (Exception e) { return err(e); }
    }

    @JavascriptInterface public String filePatchAbort(String token) {
        files.patchAbort(token);
        return "";
    }

    // ---- exports (downloads) ----

    @JavascriptInterface public String exportBegin(String name, String mime) {
        try { return files.exportBegin(name, mime); } catch (Exception e) { return err(e); }
    }

    @JavascriptInterface public String exportChunk(String token, String b64) {
        try { files.writeChunk(token, b64); return ""; } catch (Exception e) { return err(e); }
    }

    @JavascriptInterface public String exportCommit(String token) {
        try {
            String where = files.exportCommit(token);
            host.toast("Saved " + where);
            return where;
        } catch (Exception e) {
            host.toast("Not saved: " + e.getMessage());
            return err(e);
        }
    }

    // ---- one database file of many drives (progress comes back through window.__hondalogPack) ----

    @JavascriptInterface public String packStart(String job, String spec) {
        try { pack.start(job, spec); return ""; } catch (Exception e) { return err(e); }
    }

    // ---- Send to Drive (0.2.6+; what happens next comes back through window.__hondalogShare) ----

    /** Open Drive on the file a pack made (its "done" result). */
    @JavascriptInterface public String shareOpen(String token) {
        java.io.File[] f = token.matches("[A-Za-z0-9-]+") ? new java.io.File(shareDir, token).listFiles() : null;
        if (f == null || f.length != 1) return ERR + "the file to send is gone";
        host.share(token, f[0].getName());
        return "";
    }

    /** "taken" once the other app has read the whole file, else "". */
    @JavascriptInterface public String shareState(String token) { return host.shareTaken(token) ? "taken" : ""; }

    // ---- offline maps (progress comes back through window.__hondalogMaps) ----

    @JavascriptInterface public String mapList() { return maps.list(); }

    @JavascriptInterface public String mapDownload(String id, String url, String bytes, String sha256) {
        try { maps.download(id, url, Long.parseLong(bytes), sha256); return ""; } catch (Exception e) { return err(e); }
    }

    @JavascriptInterface public void mapCancel() { maps.cancel(); }

    @JavascriptInterface public String mapRemove(String id) {
        try { maps.remove(id); return ""; } catch (Exception e) { return err(e); }
    }

    // ---- storage ----

    /** {"free": bytes the app can still write, "total": bytes of the volume its files are on}. */
    @JavascriptInterface public String storageInfo() {
        java.io.File root = files.root();
        return "{\"free\":" + root.getUsableSpace() + ",\"total\":" + root.getTotalSpace() + "}";
    }

    // ---- update from inside the app (progress comes back through window.__hondalogUpdate) ----

    @JavascriptInterface public void updateStart(String apkUrl, String sumsUrl) { update.start(apkUrl, sumsUrl); }

    // ---- the radio's GPS (fixes and states come back through window.__hondalogGps) ----

    @JavascriptInterface public void gpsStart() { gps.start(); }

    @JavascriptInterface public void gpsStop() { gps.stop(); }

    @JavascriptInterface public String gpsState() { return gps.state(); }

    // ---- navigator.usb ----

    @JavascriptInterface public void usbGetDevices(int cb) { usb.getDevices(cb); }

    @JavascriptInterface public void usbRequestDevice(int cb, String filters) { usb.requestDevice(cb, filters); }

    @JavascriptInterface public void usbOpen(int cb, String id) { usb.open(cb, id); }

    @JavascriptInterface public void usbClose(int cb, String id) { usb.close(cb, id); }

    @JavascriptInterface public void usbSelectConfiguration(int cb, String id, int value) { usb.selectConfiguration(cb, id, value); }

    @JavascriptInterface public void usbClaimInterface(int cb, String id, int n) { usb.claimInterface(cb, id, n); }

    @JavascriptInterface public void usbReleaseInterface(int cb, String id, int n) { usb.releaseInterface(cb, id, n); }

    @JavascriptInterface public void usbControl(int cb, String id, int requestType, int request, int value, int index, String dataB64, int length) {
        usb.control(cb, id, requestType, request, value, index, dataB64, length);
    }

    @JavascriptInterface public void usbTransferIn(int cb, String id, int endpoint, int length) { usb.transferIn(cb, id, endpoint, length); }

    @JavascriptInterface public void usbTransferOut(int cb, String id, int endpoint, String dataB64) { usb.transferOut(cb, id, endpoint, dataB64); }

    @JavascriptInterface public void usbClearHalt(int cb, String id, boolean in, int endpoint) { usb.clearHalt(cb, id, in, endpoint); }
}
