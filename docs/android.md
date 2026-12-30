# SkonData (hondalog) on the car's Android radio

The app shows as **SkonData** on the radio from 0.2.4 on. Files, folders and
the project keep the name hondalog, so this guide uses both.

The radio runs the same app as the browser version: Live, Drive, Events,
Replay, GPS, Bytes and Setup, all on the radio. The KKL cable plugs into one
of the radio's USB ports.

- **No Chrome and no internet needed.** The whole app is inside the APK.
- **It keeps logging behind other apps.** Switch to maps or music and the ECU
  polling, the recording and the stall catcher keep running. A notification
  shows while it runs.
- **It opens by itself when you plug in the cable**, and connects with no taps.
- **It uses the radio's own GPS.** Position, speed and heading go into every
  drive, so the GPS screen, Replay's map and the GPX/KML exports work with no
  CYD connected. Nothing is sent anywhere.
- **Drives stay on the radio** until you export them for the laptop.

Made for a 1280×720 touch head unit: the app always uses the full layout on a
1280×720 panel, whatever density the radio is set to, and shows no keyboard
hints. Needs Android 6 or newer (made for Android 10+ head units), with
"Android System WebView" version 100 or newer. The app checks this and tells you
if it's too old.

## Putting it on the radio (free)

You need the signed APK, `hondalog-<version>-android.apk`. `android\build.ps1`
on the PC makes it and asks for the signing-key password, or take it from a
GitHub release. Use the signed one. A test-signed APK can't be updated by a
signed one later without uninstalling it first, and uninstalling deletes the
drives on the radio.

### Way 1: USB stick (simplest, no tools)

1. Copy the APK onto a USB stick (FAT32 or exFAT) on the PC.
2. Plug the stick into the radio. Open the radio's **File Manager** (or its
   "USB" app) and tap the APK.
3. Android asks to allow **Install unknown apps** for the File Manager. Allow
   it, go back, and tap **Install**.
4. Take the stick out. You can turn "Install unknown apps" off again.

If the File Manager can't open APKs, install a free file manager from the Play
Store (Files by Google, or Material Files if there's no Play Store, from
F-Droid as an APK on the same stick) and open the APK from it.

### Way 2: adb over Wi-Fi from the PC (best for updates and debugging)

adb is already on the PC (scoop). Do this once:

1. On the radio: **Settings → About → tap "Build number" 7 times.** Some head
   units hide it, or ask for a factory code to show it. Common codes are
   `8888`, `1234`, `0000`, `3368`, `123456`; check yours with the seller.
2. **Developer options → USB debugging on.** If the radio has **Wireless
   debugging** (Android 11+) or **ADB over network**, turn that on too.
3. Put the PC and the radio on the same Wi-Fi (a phone hotspot works).

Then, every time:

```powershell
# Android 11+ "Wireless debugging": pair once with the code it shows, then connect
adb pair 192.168.x.y:PAIRPORT
adb connect 192.168.x.y:PORT
# older radios with "ADB over network": port 5555
adb connect 192.168.x.y:5555

adb install -r android\build\hondalog-0.2.0-android.apk   # -r keeps the drives
```

An update installs over the old version and keeps the drives, as long as it's
signed with the same key and has a higher version.

### Way 3: download on the radio

Every GitHub release has the APK (`scripts\release\build-all.ps1` then
`publish-release.ps1`). On the radio, over a hotspot, open
https://github.com/olosnoks/hon-diy-data/releases/latest in the browser, download
`hondalog-<version>-android.apk` and tap it. Steps 3–4 of Way 1 apply.

The newest APK is also on the web app's own site, one address to type on the
radio: https://olosnoks.github.io/hon-diy-data/hondalog-android.apk

Once hondalog 0.2.2 or newer is on the radio, it updates itself: **F8 Setup →
Downloads** shows the newest release and says **UPDATE AVAILABLE**. With the
radio on a hotspot, tap **Update to … now**. The app downloads the APK, checks
it, and Android asks to install it: tap **Update**. The first time Android also
asks to let hondalog install apps: allow it and go back. The app closes, updates
and reopens, and the drives and settings stay.

(0.2.1 has no Update button: there, tap Download, then open the APK from the
browser's downloads.)

## First start (2 minutes, once)

1. **Open hondalog** from the app list, before plugging in the cable. Android
   asks *"Allow hondalog to access this device's location?"*. Tap **While
   using the app** (or **Allow**): that is the radio's GPS for the drives.
2. **Plug in the KKL cable.** Android asks *"Open hondalog when FT232R USB UART
   is connected?"*. Tick **Use by default** and tap **OK**. From now on,
   plugging in the cable opens the app and connects with no questions.
3. **Pull down the notification → App settings:**
   - **Battery: allow background.** Android then won't stop logging behind
     other apps.
   - **Start hondalog with the radio** (optional). On Android 10+ it then asks
     for **Display over other apps**. Allow it, or the radio won't let the app
     open at boot.
   - Check the line **WebView NNN**: it should be 100 or more.
4. **The radio's own app killer.** Most Chinese head units (FYT/UIS, TopWay,
   PX5/PX6 and others) close apps when the car sleeps. Look in Settings (often
   under *Factory*, *Extra* or *Car settings*) for *Background apps*, *Keep
   alive*, *Whitelist* or *Sleep* and add hondalog. Without this, recording
   stops when the radio sleeps. When it wakes, the app reopens on the cable
   plug-in event.

## Using it

- Top bar: **ECU** shows the poll rate once the cable answers, **REC** the
  recording time, **Stall armed** the stall catcher.
- **GPS:** F1 Live has a **GPS** box with the GPS speed, the satellite count
  and "this device" once the radio has a fix (a minute or so after a cold
  start, with the antenna seeing the sky). The fixes are recorded while a drive
  is recording. With a CYD connected that has a fix of its own, the CYD's GPS
  is used instead.
- **Back** sends the app to the background and it keeps running. To stop it,
  use **Quit** in the notification.
- **No CYD needed.** The radio reads the ECU, has the GPS, records the drives
  and catches stalls, so the app doesn't show the CYD anywhere. If you do plug
  a CYD in (CH340), its status and its Setup tab appear again.
- **Storage:** **F8 Setup → Files → Storage** shows how much the drives take
  and what is free on the radio. Set a limit (database size, age, or number of
  drives) and the oldest drives are deleted by themselves when the app starts
  and when a recording stops. **Purge old drives** deletes by hand, after
  asking. Drives marked **Keep** in Replay's drive list, drives with notes, and
  drives that caught a stall are never deleted by a limit.
- **Trouble codes (0.2.5 and newer):** F2 Drive shows **TROUBLE CODES** where
  the stall catcher card was: the MIL, since when, and each stored or pending
  code with when it was first seen (the drive and the second in it, to find it
  in Replay). The app reads the codes a few seconds after it connects, again
  when the check engine light comes on, and when you tap **READ**. Each read
  pauses the live data for about 8 seconds while the app talks standard OBD2 on
  the same wire. **CLEAR** (tap twice) erases the codes and the readiness
  monitors, then reads again.
- **Day files (0.2.5 and newer):** the app keeps only today's drives in
  `hondalog.db`, the file it holds in memory and saves every few seconds while
  recording. When it starts, drives from earlier days move into one file per
  day (`days/YYYY-MM-DD.db` in the app's storage) and stay in the drive list;
  a day's file is opened only when you load, mark, note or delete one of its
  drives. Before this, every save rewrote every drive ever recorded, so the
  live data froze for longer and longer as drives piled up. The first start of
  0.2.5 moves all the old drives at once and can take a little while.
- Sending to Google Drive: **F8 Setup → Files → Send new** (or tap "6 to send"
  in the top bar), then **Save** on Drive's screen. The Drive app must be on the
  radio and signed in. The upload needs internet, which the radio does not have
  while CarPlay is on. A drive counts as sent once Drive has read the file;
  check Drive itself to see that the upload finished.
- **Offline maps (0.3.0 and newer):** **F8 Setup → Map**, then **Download** next to
  each state you drive in (the UK is in the list too, in seven parts). Do it on Wi-Fi
  with CarPlay off; after that the map needs no internet. Most are 50 to 500 MB. A download that is cut off
  goes on from where it stopped when you tap Download again. **Delete** frees the space.
- **Map view (0.3.0 and newer):** F2 Drive → **Map view** fills the screen with the
  map and puts the readings over it. **−** and **+** zoom, **3D** switches to a flat
  map with north up, **Gauges** goes back to the gauges. The app opens on
  the one you used last. The tach arc changes colour
  as the revs climb: green (6200 to 6800 rpm) is where to shift, red is past the
  redline. The trail behind the car is coloured by rpm.
- Exporting for the laptop: **F8 Setup → Files → Export hondalog.db** saves to
  **Download/hondalog/** on the radio. The export holds every drive, the day
  files' too, in one `hondalog.db`. Copy it onto a USB stick with the File
  Manager, or pull it with adb:

  ```powershell
  adb pull /sdcard/Download/hondalog/hondalog.db
  ```

  On the laptop it is the same file format as `~/hondalog/hondalog.db`. Open it
  with `hondalog-log --db hondalog.db list` (or `report`, `stalls`, `export`),
  or import it in the web app (Replay → Import file). GPS, CSV and other exports
  from the app's screens land in the same folder.

## When something's wrong

| What you see | What to do |
|---|---|
| "App not installed" | Another hondalog signed with a different key is on the radio. Export the drives, uninstall it, install again. |
| "Android System WebView is too old" | Update *Android System WebView* in the Play Store. With no Play Store, sideload a newer WebView APK for the radio's CPU (usually arm64-v8a) the same way as hondalog. |
| Blank screen and "hondalog did not start" | Same as above. If the WebView is new enough, connect adb and open `chrome://inspect` on the PC to see the error. |
| ECU stays off with the cable in | Unplug and replug the cable, and tap OK on the prompt. Setup → Cable shows the port. The app has drivers for FTDI FT232R and CH340 cables only. |
| Logging stops when the screen shows maps | App settings → Battery: allow background, and add hondalog to the radio's keep-alive list (step 4 above). |
| GPS speed says "location not allowed" | Notification → App settings shows *Location: not allowed*. Open the radio's Settings → Apps → hondalog → Permissions → Location → Allow, then reopen hondalog. |
| GPS speed says "location is switched off" | Turn on Location in the radio's settings (the same switch its maps app needs). |
| GPS speed stays on "waiting for a fix" | The radio's GPS antenna isn't plugged in or can't see the sky. Check that the radio's own maps app finds your position. |
| No GPS box at all | The app is older than 0.2.2 (Setup → Downloads), or the radio has no GPS receiver. |
| Update now says "GitHub answered …" or stops | The radio has no internet, or the hotspot dropped. Try again; nothing is installed until the whole file has arrived and its checksum matches. |
| Update now says "Android refused it" | The release APK is signed with a different key than the app on the radio (a test build). Export the drives, uninstall, install the release APK. |
| Only one USB port and it's taken | Use a powered USB hub. Radios supply little current. |

Developers: [android/README.md](../android/README.md).
