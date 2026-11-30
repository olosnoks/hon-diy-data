package com.olosnoks.hondalog;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;

import org.json.JSONObject;

/**
 * The radio's own GPS for the page: once a second a fix goes to
 * window.__hondalogGps('fix', json), and what the receiver is doing to
 * window.__hondalogGps('state', json) ("ok", "asking", "denied", "off" = the
 * radio's location switch is off, "none" = no GPS receiver, "stopped").
 * Only the GPS receiver is used (no network location), so it works with no
 * internet. The page turns it into the drive's "gps" stream (web/src/platform/nativegps.ts).
 */
final class GpsBridge implements LocationListener {
    private static final String TAG = "hondalog-gps";
    static final int REQ_PERMISSION = 8;

    private final Activity activity;
    private final Js js;
    private final LocationManager lm;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private boolean wanted;
    private boolean listening;
    private boolean asked;
    private String state = "stopped";

    GpsBridge(Activity activity, Js js) {
        this.activity = activity;
        this.js = js;
        this.lm = (LocationManager) activity.getSystemService(Context.LOCATION_SERVICE);
    }

    static boolean granted(Context c) {
        return c.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    /** The page asks for fixes (any thread). The answer comes as a 'state' event. */
    void start() {
        ui.post(new Runnable() {
            @Override public void run() {
                wanted = true;
                begin(true);
            }
        });
    }

    void stop() {
        ui.post(new Runnable() {
            @Override public void run() {
                wanted = false;
                end();
                setState("stopped");
            }
        });
    }

    /** The current state again, for a page that has just loaded. */
    String state() { return state; }

    /** The permission dialog was answered (MainActivity.onRequestPermissionsResult). */
    void permissionResult() {
        if (wanted) begin(false);
    }

    /** The app came back to the front: the owner may have switched location on, or allowed it in Settings. */
    void resumed() {
        if (wanted && !listening) begin(false);
    }

    void shutdown() {
        wanted = false;
        end();
    }

    private void begin(boolean mayAsk) {
        if (listening) {
            setState(state);          // a reloaded page hears where things stand
            return;
        }
        if (lm == null || !lm.getAllProviders().contains(LocationManager.GPS_PROVIDER)) {
            setState("none");
            return;
        }
        if (!granted(activity)) {
            if (mayAsk && !asked) {
                asked = true;
                setState("asking");
                activity.requestPermissions(new String[] {
                        Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, REQ_PERMISSION);
            } else {
                setState("denied");
            }
            return;
        }
        try {
            lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, this, Looper.getMainLooper());
            listening = true;
            // The logging service holds the "location" type from here on, so fixes keep coming behind other apps.
            DashService.start(activity);
            setState(lm.isProviderEnabled(LocationManager.GPS_PROVIDER) ? "ok" : "off");
        } catch (SecurityException e) {
            setState("denied");
        } catch (Exception e) {
            Log.e(TAG, "requestLocationUpdates", e);
            setState("none");
        }
    }

    private void end() {
        if (!listening) return;
        listening = false;
        try {
            lm.removeUpdates(this);
        } catch (Exception ignored) {
        }
    }

    private void setState(String s) {
        state = s;
        try {
            JSONObject o = new JSONObject();
            o.put("state", s);
            js.eval("window.__hondalogGps&&window.__hondalogGps('state'," + JSONObject.quote(o.toString()) + ")");
        } catch (Exception ignored) {
        }
    }

    // ---- LocationListener ----

    @Override public void onLocationChanged(Location l) {
        if (l == null) return;
        try {
            JSONObject o = new JSONObject();
            o.put("lat", l.getLatitude());
            o.put("lon", l.getLongitude());
            if (l.hasSpeed()) o.put("speed", (double) l.getSpeed());          // m/s
            if (l.hasBearing()) o.put("bearing", (double) l.getBearing());    // degrees
            if (l.hasAccuracy()) o.put("accuracy", (double) l.getAccuracy()); // metres
            if (l.hasAltitude()) o.put("altitude", l.getAltitude());
            o.put("utc", l.getTime());                                        // ms since 1970, from the satellites
            Bundle x = l.getExtras();
            if (x != null && x.containsKey("satellites")) o.put("sats", x.getInt("satellites"));
            // how old the fix is by the time the page hears of it (the page takes it off its own clock)
            o.put("ageMs", Math.max(0L, (SystemClock.elapsedRealtimeNanos() - l.getElapsedRealtimeNanos()) / 1000000L));
            if (!"ok".equals(state)) state = "ok";
            js.eval("window.__hondalogGps&&window.__hondalogGps('fix'," + JSONObject.quote(o.toString()) + ")");
        } catch (Exception e) {
            Log.e(TAG, "fix", e);
        }
    }

    @Override public void onProviderEnabled(String provider) {
        if (listening && LocationManager.GPS_PROVIDER.equals(provider)) setState("ok");
    }

    @Override public void onProviderDisabled(String provider) {
        if (listening && LocationManager.GPS_PROVIDER.equals(provider)) setState("off");
    }

    @SuppressWarnings("deprecation")
    @Override public void onStatusChanged(String provider, int status, Bundle extras) { }
}
