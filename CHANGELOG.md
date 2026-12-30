# Changelog

All notable changes, grouped by area. Dates are commit dates. The version
number in `pyproject.toml` is still 0.1.0; everything after the first
commit is listed under "Unreleased".

Almost nothing here has been run on the car yet. "Tested" below means
against the simulators and the host builds of the firmware cores.

## Unreleased

- **Offline maps for the UK** (F8 Setup → Map): seven files (England in four parts, Scotland, Wales, Northern
  Ireland), 80 to 310 MB each, in the same list as the US states. They need no app update: the list comes from the
  site. The files were cut and checked on a PC; none has been opened on a radio in the UK yet.

### Version 0.4.0

- **Every screen has the Map view's look**: dark panels with an accent rail, big figures with a thin bar under them, a
  value that fills with its warning or alarm colour, and buttons, tabs and rows a finger can hit on the 1280 x 720
  radio. With a mouse the laptop keeps its density and its keys. The screen's edge glows with the worst alarm on every
  screen.
- **F1 Live**: a header band with rpm, speed, gear, coolant and volts; each sensor tile has a bar for where the value
  sits in its range; "Other ECU data" opens from a button.
- **F5 Power: Earlier drives…** opens the same drive list as Replay (date, length, notes, search, every day on file),
  so an old drive's pulls can be looked at on the radio.
- **F6 GPS**: the map fills the screen and the panels float over it; they can be hidden.
- **F2 Drive, gauges**: the MARK pad lists the last three marks of the drive being recorded; the launch margin stays
  quiet with the engine off.
- **F4 Replay**: a finger-high scrubber on touch; the map's arrow points the way the car was going.
- The top bar is taller on touch and hides the F-key labels there.
- Checked in Chrome on a PC at 1280 x 720 (touch) and 1366 x 768 (mouse), both themes, with the simulator; 1510 web
  tests pass. Not run on the radio yet. Alarm and stall states, and real saved drives in the Power list, were not seen
  on screen.

### Version 0.3.0

- **Offline maps, one file per US state** (F8 Setup → Map): a list of all 50 states with their sizes, each with a
  Download button. The files are on this repo's Releases page (`maps-2026.12`; vector tiles down to street level). A
  download that is cut off goes on from where it stopped, and is checked before it is used. After that the map needs no
  internet, so it works while CarPlay is on. F6 GPS and Replay use the same files.
- **A second Drive screen, "Map view"**: the map fills the screen, tilted and turned to where the car is heading, with
  the readings over it: tach arc, speed, gear, coolant, volts, intake, MAP, trim, AFR, timing, throttle, trouble codes,
  alarms and MARK. The road behind the car is coloured by rpm. **Gauges** goes back; the app remembers which one you
  used last.
- **The tach arc is the shift light**: the whole arc changes colour as the revs climb, turns green from 6200 rpm (shift
  now) and red from the 6800 redline.
- The map draws less often when the radio is slow, because reading the ECU comes first.
- Checked in Chrome on a PC with the simulator and real map data; the download code was run on a PC against the real
  release. Not run on the radio yet.

### Version 0.2.7

- **Android: Export and Send to Drive no longer freeze the app.** The page copied every row of every drive through
  JavaScript on the thread that draws the screen and polls the ECU, then passed the whole file to Android as text. Now
  Android's own SQLite copies file to file on a background thread (`DrivePack.java`, `PackBridge.java`); the screen shows
  how many drives are done, and recording goes on.
- **Send to Drive uploads about a third of the bytes**: the database goes as a .zip, compressed on several cores
  (`FastZip.java`). Unzip it to open the database.
- **Export today / Export last 7 days** next to Export everything: only those days are read and written.
- An export goes straight to Download/hondalog and says where; a full or damaged storage gives a message, and a damaged
  file is never deleted.
- Checked on a PC against the old export: the same rows, views and tables for 65 drives, and for black box chunks,
  repeated names and drives left in two files. Not run on Android yet.

### Version 0.2.6

- **Android: Send to Google Drive** (F8 Setup → Files). **Send new** puts the drives that have not gone yet into one
  database file and opens the Drive app's own save screen on it; **Send everything** sends every finished drive. Drive
  uploads with its own sign-in, so SkonData holds no keys. The drive being recorded is never included.
- **Drives not sent yet are counted** in the top bar ("6 to send"); a tap opens Setup → Files. A drive counts as sent
  once Drive has read the file to its end (kept in `sent.json`), also when that happens with SkonData closed. A
  cancelled send leaves its drives unsent. Android does not say whether the upload itself finished, so the last send can
  be taken back ("Not in Drive? Count as not sent"). "Mark all as sent" is for drives already copied another way.
- The file is lent through `ShareProvider` (not exported, read only, only the file sent); the app's cache keeps the last
  two files.
- Tested: 9 new web tests, and the app in Chrome at 1280x720 with a stand-in for the Android side. Not run on the radio
  or with the real Drive app yet.

### Version 0.2.5

- **Android: live data no longer freezes every few seconds.** While recording, the app saved `hondalog.db` every 10 s
  by rewriting the whole file, every drive ever recorded included, on the same thread that polls the ECU. As drives
  piled up each save took longer, so the dash showed a few seconds of data, then froze for a few seconds. Now:
  - **Day files.** `hondalog.db` holds only today. At start-up, finished drives from earlier days move into
    `days/YYYY-MM-DD.db` (same format), listed by `days/index.json` so the drive list shows them without opening the
    files. A day file is opened only to load, mark keep, note or delete one of its drives (one at a time in memory).
    The move writes the day file before the drives leave `hondalog.db`, and copies that are already there are skipped,
    so a power cut mid-move loses nothing and duplicates nothing. On by default in the Android app only
    (`archiveDays`); the browser and desktop builds are unchanged.
  - **Export hondalog.db** combines every day file and today into one file, as before, so the laptop and analysis
    workflow do not change.
  - **Storage limits** (age, size, number of drives) and Setup → Files → Storage count the day files too.
  - **Saves give the page a turn between pieces:** the file goes to app storage in 192 KB pieces with a yield between
    each, so ECU polling keeps running during a save (longest stall during a 77 MB save in the test: 5 ms, from 1.3 s).
- **Trouble codes on screen (web and Android app).** F2 Drive's stall catcher card (it only ever said ARMED while
  recording) is now **TROUBLE CODES**: MIL on/off and since when (wall time, drive and time in it), every stored and
  pending code with its description and when it was first seen, **READ**, and **CLEAR** (Mode 04; asks for a second
  tap; works with the engine running on the P2P, no key cycle), then a read to show what is left. Stalls caught stay
  in its footer and a caught stall still raises the banner. F1 Live's "Stalls caught / catcher armed" tile is now
  **Trouble codes** (first code, MIL since, stalls in the note).
  - Codes are read once the link has been up 4 s, when the MIL bit (0x0B bit 5) turns on and stays on 2 s, and on
    READ. The read borrows the K-line from the poller (`Poller.borrowLine`): 5-baud init, Mode 03 + 07, back to the
    Honda baud, then Honda reads start over with the wake frame. Live data pauses about 8 s (simulator); nothing is
    reported as a link loss, so the stall catcher does not fire.
  - Every read, clear and MIL change is a `dtc` / `mil` event in the drive being recorded, so a code can be found in
    Replay. First sightings are kept in `codes.json` next to hondalog.db, so a code already stored keeps its time
    across restarts; a code that goes away is forgotten (it gets a new time if it comes back).
- F1 Live: the coolant tile no longer says "reads ~14 °C low?" (the sensor was replaced on 2026-12-02; it reads right).
- **Android: saves send only what changed.** Each 10 s save compares the new database with the last one written and
  sends only the changed 4 KB pages (about 430 KB per save on a real 6 MB day file, instead of the whole file, and it
  does not grow with the file). The app applies them with a rollback journal (`.<name>.journal`, original bytes of
  every range and of a cut-off tail, synced before the file is touched), so a power cut mid-save rolls back to the
  last complete save at the next start. Falls back to the whole file when more than half changed, when a patch fails,
  or in an app older than 0.2.5. Java logic tested on a JVM: 200 rounds, half of them cut off mid-write.
- Store: `copyDrives` (copy chosen drives between two open databases; `importDatabase` uses it) and `planEntries`
  (the retention plan over any list of drives; `retentionPlan` uses it).
- Tested: 1482 web tests, 18 of them new (5 for trouble codes against the simulated P2P: read on connect, MIL turn-on,
  clear, first sightings across a restart, a failed read; 2 for the card; the rest below) (day files: moving, reopening,
  rebuilding a lost index, a crash mid-move, export, keep / notes / delete in a day file, storage limits, start-up in
  the controller). Not run on the radio yet.

### Version 0.2.4

- **The app is called SkonData** on screen: the top bar, the page and PWA name, the Android app's label, its notification
  and its dialogs. Nothing an install depends on changed: the Android package is still `com.olosnoks.hondalog` (so the
  update installs over hondalog and keeps the drives), the database is still `hondalog.db`, exports still go to
  `Download/hondalog`, and the Python package, the repository and the site address keep their names.
- **F1 Live: the CYD cell is gone; a GPS · TRIP section takes its place** (every platform): GPS speed, gear (from rpm ÷
  ECU speed against the car's measured ratios; N with the clutch in), heading with the compass point, satellites and
  accuracy, altitude, speedo minus GPS, trip distance by GPS since the app started, and stalls caught with the catcher's
  state. The fixes carry heading, position, altitude and accuracy into the session for it. Columns: Engine, Ignition,
  Electrical | Idle control, GPS · trip | Fuel.
- **F6 GPS and F5 Power are live unless a drive is loaded.** While a drive is being recorded and none has been picked,
  both follow it: the drive is read again every 5 s (or five times as long as the read took, if that is more), the GPS
  map's cursor sits on the newest fix ("NOW"), and Power finds pulls as they are made, keeping the selected one. Picking
  a drive, or coming from "Show on GPS map" / "Open in Power", stops following; "● Live" at the top of the drive list
  starts it again.
### Version 0.2.3

- **The web and Android apps start from the car map.** The P2P map worked out on the car (p2p-guess-7, #8f3b481ce1dd, 59
  channels: the laptop's `~/.config/hondalog/addressmap.toml`) is bundled as `web/src/core/addressmap/car-map.ts`. A fresh
  install uses it, and a stored map that is still the untouched generic default (p2p-guess-2, 27 channels) is replaced by
  it on start-up; a map the owner edited or loaded is never touched. Setup > Files has "Back to the shipped car map" and
  "Generic first-guess map". The Python default and the web's `default-map.ts` are unchanged.
- **F1 Live shows every channel the map has.** Under the groups an **OTHER ECU DATA** band lists every value no group
  names (the raw bytes not identified yet, the smoothed copies) as small label-and-value tiles, and flags the switches
  strip does not name are added to it. Electrical moved under Engine so the three columns carry about the same; a crowded
  group draws its tiles down to 0.72x before it scrolls, so no tile is cut off at 1280x720 with the 59-channel map.
### Version 0.2.2

- **The Android app uses the head unit's GPS.** `GpsBridge.java` reads the radio's GPS receiver once a second (GPS
  only, no network location, nothing sent anywhere) and the page records the fixes in the drive's `gps` stream as source
  `device`, on the ECU source's time axis less the fix's age. F6 GPS, Replay's map and the GPX/KML exports then work
  with no CYD. F1 Live shows a **GPS** box (GPS speed, satellites, "this device", or why there is no fix: location not
  allowed, switched off, waiting). A CYD with a fix of its own still wins, as the handheld does over the laptop's
  location on the desktop. New permission: location (asked on first start). The logging service is a `location`
  foreground service once it is granted, so fixes keep coming behind other apps. Not yet run on the radio.
- **Update from inside the Android app.** Setup > Downloads has **Update to (version) now**: the app downloads the
  release APK itself (`UpdateBridge.java`; only files under this project's GitHub releases), checks it against the
  release's `SHA256SUMS`, writes the drives to disk and hands it to Android's installer, which asks to confirm (and,
  the first time, to allow hondalog to install apps). The app reopens after the update. New permission:
  `REQUEST_INSTALL_PACKAGES`. Works from 0.2.2 on: 0.2.1 still has to be updated through the browser once.
- **Storage limits and purge** (Setup > Files > Storage, every platform): what the drives take (and, in the Android app,
  what is free on the device); limits on the database size, the age of the oldest drive and the number of drives, applied
  when the app starts and whenever a recording stops; and purge by hand (drives older than N days, or all but the
  newest), each asking first and saying how much it frees. It is the drive library's retention policy, which already
  existed but had no settings: never the drive being recorded, the newest drive, a drive marked Keep (or with notes or
  tags), nor, unless the box is ticked for a purge by hand, a drive that caught a stall.
- **The Android app no longer shows the CYD.** The radio does its job (ECU, GPS, logging, stall catcher), so with no CYD
  connected the app has no "CYD off" in the top bar, no CYD black box tab in Setup and no CYD rows on the Cable tab.
  Plug a CYD in and they come back; nothing was removed from the desktop or the browser.
- The newest Android APK is also hosted on the web app's site, https://olosnoks.github.io/hon-diy-data/hondalog-android.apk
  (`deploy-pages.ps1 -Apk <signed apk>`; a deploy without `-Apk` keeps the one already there). Setup > Downloads links it.
- The GPS speed tile is now fed by every GPS source (the CYD's too), and goes stale 5 s after the last fix.

- **F1 Live fills the screen.** The groups sit in three columns (Engine; Idle control, Ignition, Electrical; Fuel, CYD),
  share each column's height by tile count, and every group sizes its tiles (1 to 4 across, text up to 2.4x) to the room
  it has, measured on the device. The CYD group is left out while no CYD is connected and none of its channels are in the map.
- Live shows more of what the map works out: Baro and RPM rate (Engine), Injector duty, Fuel flow and AFR estimate (Fuel),
  Battery low 5 s (Electrical). Still only in the Raw drawer: `rpm_smooth`, `map_avg`, `total_trim` (already on the Long trim
  tile) and `calc_load`.

### Version 0.2.1

- Setup > **Downloads** (web app, desktop browsers and the Android app): direct links to the newest GitHub release for
  Android, Windows, Linux (tar.gz and AppImage), the CYD firmware and the offline web app, with sizes, release
  notes, SHA256SUMS and the CYD flashing steps. The build for this device is marked, and an update is flagged when
  the release is newer than what's running. It asks api.github.com only when the tab opens and keeps the last
  answer for offline. On the radio, Download opens the browser and the APK installs over the running version.
- Head-unit screen (a 1280×720 touch radio): in the Android app the layout is picked from the panel's real pixels,
  so a 1280×720 radio gets the full 1366-wide layout at any density setting. At 240 dpi it used to drop into the
  cramped phone layout, which cut values off. Touch screens and the app show no keyboard hints (bottom strip,
  "Space" on MARK). The app also has no tap flash, no long-press selection and no overscroll.
- 0.2.1 everywhere (web, desktop, drive headers, TWA manifest). The Android versionCode is 201, so the standalone APK
  installs over the 0.2.0 TWA from the v0.2.0 release when both are signed with the release key.

### Standalone Android app for the head unit

- `android/`: the web app built into the APK and run in the app's own WebView, replacing the Chrome TWA for the radio
  (`web/android-twa` stays as a fallback). No Chrome and no internet needed. Logging, ECU polling and the stall
  catcher keep running behind other apps (foreground service, wake lock, page kept "visible"). The app opens and
  connects by itself when the KKL cable (FTDI) or the CYD (CH340) is plugged in. Optional start at boot. Drives
  live in app storage (atomic writes). Exports go to `Download/hondalog`. Warns when the WebView is older than 100.
- USB: a `navigator.usb` shim over Android's USB host API (`assets/hondalog-android.js`, `UsbBridge.java`), so the
  web app's FTDI/CH340 WebUSB drivers run unchanged. The web app uses its `NativeFileStore`
  (`web/src/platform/native.ts`) and the USB bridge when `window.HondalogAndroid` is there, and no service worker.
- Build: `android\build.ps1` on Windows (SDK build-tools, signs with the release key; `build-all.ps1 -Only android`
  uses it) or `android/build.sh` from Debian/Ubuntu packages. versionCode = major·10000 + minor·100 + patch.
- Install plan and first-start steps for the radio: `docs/android.md`.
- Tested: the shim in front of the P2P simulator with the app's own link, transport and FTDI driver (wakes at 10400,
  reads RAM). In headless Chrome at 1024×600, the APK's own assets with a faked bridge connect by themselves, poll at
  about 13 Hz and record. Not yet run on a real radio or on the car.

### Handheld shows US units

- The CYD's screen shows °F, mph, mi (ft on the map scale bar), inHg and gal/h by default; `units = metric` in
  `HANDHELD.CFG` brings back the address map's own units. Display only (`main/ui/ui_units.c`): tile ranges, bars
  and alarm-banner limits convert with the value; the engine, alarms, drive files, serial stream and relay keep
  the map's units. Factors and decimals as the laptop's `hondalog/units.py`. Tested: a host C test of the
  conversions (`hhunitstest`), the config parser, the simulator's layout and contrast checks in both unit sets.

### Handheld tab in the laptop app, and the HL text session

- A **Handheld** tab (F10) in the PySide6 app: port picker with CH340 detection and one Connect that stays open
  across the sub-views Status, SD card (tree, download, upload, delete), Config (`HANDHELD.CFG` as a form or
  text, with the lines the handheld will skip), Map (folder picker, percent, MB, ETA, resume; sent over the binary
  map-upload commands), Console (live log, send a line, record to a file) and Install firmware (esptool 5, merged
  image check, progress, the port released before flashing and reopened after). Serial work runs on a worker
  thread. Needs the `esptool` package (now a dependency).
- `hondalog-handheld ls`, `get`, `put`, `rm`, `cfg get|put`, `stat`, `mark`, `time`, `reboot` and `flash`: thin
  wrappers on `hondalog/handheld/hl_client.py`, the same client the tab uses. `put-map` stays the one map command.
- Firmware: the HL text session (`components/hhcore/hh_hl.c`, SERIAL.md "The HL session"): hello, stat, ls, get,
  put with resume, cfg, rm, mark, time, reboot, a 30 s idle timeout, base64 lines in a window of three, writes
  limited to `MAP/` and the two settings files, deletes to those and `DRIVES/`, the drive being recorded refused.
  It pauses the binary stream while open and is not built into the GPS-on-P1 firmware. The UART receive buffer is
  now 16 KB. `port/hh_serfs.c` gained path-based list, read and remove.
- `hondalog-cydsim` speaks HL (`--wire-baud`, `--sd-kbps` model the cable and the card; `--no-logs`). Tested: a host
  C test for line parsing, base64, CRC32, PUT with resume and a bad checksum, the path rules and the timeout
  (`hhhltest`); the laptop client against the firmware C (`tests/test_hh_hl.py`); the client against the simulator
  over in-process and pty ports; the screen offscreen against the simulator. Not run on the board yet.

### Link and protocol (Track A)

- Read planner: merges nearby addresses into the fewest requests using a
  measured cost model, with fast / medium / slow rate classes (targets 20,
  5 and 1 reads per second) and a priority scheduler. About 17 Hz on the
  fast channels against 11.4 Hz in 0.1.0, at true 9600 baud byte timing.
- Robust exchanges: adaptive reply and inter-byte timeouts, one retry after
  draining the line, per-read timestamps corrected for data age, counters
  for timeouts, checksum failures, echo mismatches, resyncs and retries.
- Recovery from key off and on, or a pulled cable, within about 2 to 3
  seconds, without a restart.
- Read-only guard: only read requests and the wake-up bytes go out unless
  the expert unlock is on; frames sent that way are recorded.
- OBD2 over ISO 9141-2: 5-baud init with KWP2000 fast init as a fallback,
  supported PIDs, live PIDs, stored and pending codes with Honda P1xxx text,
  freeze frame, readiness, and clear codes (typed confirmation, engine off).
- `hondalog-firstcontact`: a read-only first run on the car that checks the
  adapter, the echo, the Honda read with and without wake-up bytes, other
  framings, the ECU id, block length, reply time, a RAM sweep and ISO
  9141-2, and writes a report and a byte trace. `--udev` prints the udev
  rule.
- Simulator: true byte timing, line faults (`--faults`, `flaky`), cable
  unplug, a dead cable, ISO-only ECU, repeatable runs (`--seed`), and the
  in-process ports `sim:` and `sim:flaky`.
- `tools/bench_link.py`: per-channel read rates before and after.

### Address map, mapping and expressions

- Address map schema 2: ECU variants, per-channel verification status and
  evidence, rate classes, math channels and alarms. `hondalog-map upgrade`
  converts a 0.1.0 map in place and keeps its comments.
- One safe expression engine (parsed, never `eval`) for formulas, math
  channels, alarms, filters and triggers, with functions over time
  (`avg`, `slope`, `minw`, `maxw`, `smooth` and more) and a unit system.
- Math channels (injector duty, fuel flow, total trim, RPM rate, load, an
  AFR estimate, filtered values) and alarms (coolant, battery low and high,
  over-rev, idle collapse, lean under load), with an alarm state machine.
- `hondalog-map`: guided verification scripts (`koeo`, `tps_sweep`, `idle`,
  `steady_3000`, `warmup`, `drive`, `ac_switch`) with pass / plausible /
  fail / skip verdicts and saved evidence; the correlation finder; the ISO
  PID cross-check; `status`, `diff`, `hash`.

### Data

- `stall_locations` finds the nearest GPS fix with `min(abs())` instead of a
  correlated `ORDER BY`, which SQLite 3.45.0/3.45.1 rejected ("no such column:
  c.t_trigger"); ties now pick the earlier fix.
- Every drive goes into one crash-safe SQLite database,
  `~/hondalog/hondalog.db`, committed every half second, with the raw bytes
  of every K-line read. A short-lived `.hlog` file format came first and was
  replaced by the database.
- A view per drive with a column per channel, and the views
  `drive_summary`, `stalls`, `readings`, `blackbox_1s`, `ecu_reads`,
  `markers`, `gps_track` and `stall_locations` for plain SQL.
- `hondalog-log`: `record`, `list`, `info`, `import`, `export`, `compare`,
  `report`, `redecode`, `prune`, `rm`, `keep`, `vacuum`, `sql`, `stalls`.
- Exports to MegaLogViewer MLG (v1 and v2) and MSL, CSV, NPZ and a database
  copy; imports of 0.1.0 CSV, MSL and MLG.
- Analysis: filters, table histograms (with bins from a ROM's own axes),
  scatter, cursors, compare two drives, plot decimation.
- A general trigger engine; the stall catcher is two of its rules.
- One live path from the link to the database (`LiveSession`), used by the
  app, `hondalog-log record` and the smoke test.
- Delete one drive or one capture (`hondalog-log rm`, Delete in the drive
  picker), and mark drives keep.
- With the black box connected, a drive stays open while the box sees the
  key on, so a stall with the ECU dead is recorded in one drive.

### The app

- Fixed a crash at start on Debian trixie (`QListView.update() takes exactly one
  argument`): repainting every child after a theme or unit change now calls
  `QWidget.update(w)`, since Debian's PySide6 binds item views' `update(index)`.
- A new UI designed at 1366x768 for the ThinkPad T430, replacing the 0.1.0
  window: Sensors, Drive, Map 3D, Replay, Raw tools, Tune, Alarms and Map
  on F1 to F8, Daylight and Night themes (F9), every action on a key, state
  shown by shape as well as colour.
- Display units, US by default, chosen under Settings > Units; storage and
  exports stay metric.
- Replay: drive picker with search, stacked lanes drawn as min/max per
  pixel column, two cursors, compare a second drive in grey, stall
  forensics.
- Raw tools: continuous sweep, hex console, guided mapper, Rank addresses
  with Assign to channel.
- Tune: opens ROMs and definitions in the app, edits with undo, saves with
  the checksum fixed, draws the live cell and its trail on the table.
- `--demo`, `--profile`, `--no-gl`; `tools/bench_ui.py`,
  `tools/screenshots.py` and `tools/smoke.py`. All sensors use under 20% of
  a core with the simulated black box (measured on a desktop CPU, not the
  T430).

### GPS and the map

- The Map screen (F8): the GPS track of the drive Replay has open, coloured
  by speed, RPM, MAP, AFR or any channel, with shape-coded pins for marks,
  alarms, stalls and other captures; a click on the track moves Replay's
  cursor there, and Replay's cursor is a dot on the map. While Replay is
  live: the car now and the last ten minutes. "All stalls": every stall of
  the database on one map, filtered by date and trigger reason, with the
  biggest group in one place named; a pin opens its capture in Replay.
- OpenStreetMap raster tiles under the OSM tile usage policy (a User-Agent
  naming hondalog, only the tiles on screen, two connections, the server's
  cache headers, the attribution on the map), offline first: a disk cache
  in `~/.cache/hondalog/tiles` with a size cap, a lower zoom's tile or a
  plain grid where nothing is cached, the track, scale bar and north arrow
  without any tiles. Tiles inverted and dimmed at night. The server is a
  setting (Settings > Map tiles). No new packages.
- An hour of driving with a fix every 0.1 s (36 000 points) draws and pans
  at 30 fps in `tools/bench_ui.py`: decimated per zoom, drawn once per zoom
  into an image (a slice per frame after a zoom) that panning moves.
- Exports: GPX (track with times, waypoints for marks, alarms and captures)
  and KML (coloured by a channel), from the screen and with
  `hondalog-log export DRIVE OUT --format gpx|kml [--channel C]`;
  `hondalog-log stalls [--geojson OUT]` lists every stall with its place and
  groups them.
- SQL views `gps_track` (every fix of every drive) and `stall_locations`
  (every capture with the fix nearest its trigger); schema version 2.
- The handheld's live GPS reaches the app's bus (source GPS); the CYD
  simulator and the demo drive a loop of streets in Pearl, MS, and the car
  stops where the engine stalls. `hondalog.data.synth.write_gps_drives`
  makes test drives with stalls on one rough stretch;
  `tools/fixture_tiles.py` draws stand-in tiles so no test or tool asks a
  tile server for anything.

### Black box (Track B)

- Portable C core (`bbcore`) with a Python mirror and host tests: 1 kHz
  sampling of the battery, ECU +B, fuel pump, IG1, tach, ignition trigger
  and injector, trigger rules, a 30 s ring buffer and capture files.
- ESP32-S3 firmware (ESP-IDF, PlatformIO project), the USB protocol, the
  file format and the hardware plan with a bench test.
- Laptop side: `hondalog-bb` (live, list, fetch, info, csv, config,
  selftest, cal), `hondalog-bbsim`, alignment with the ECU log, verdicts on
  what fell first.

### Handheld

- No deep sleep while the laptop is talking: the ECU-silent sleep
  (`sleep_after_s` + `drive_gap_s`, 7 min by default) waits until the USB-C
  link has been quiet for 2 min. On the bench with no car it used to unmount
  the card and drop the link 7 min after boot, in the middle of a map upload.
- Map upload survives a failed card write: the temporary file is kept and the
  upload stays active, the handheld logs the step and errno (`serfs` warning),
  and `put-map` / `cyd_debug.py --put-map` retry the chunk (up to 8 times)
  instead of throwing the file away and starting again.
- A `sys:` log line every 10 s with the last reset reason (PANIC, TASK_WDT,
  BROWNOUT, ...), uptime and free internal/PSRAM heap, to explain reboots.
- Hardware plan and pin header for the Sunton ESP32-4827S043N (CYD), with
  two ways to reach the K-line (the KKL cable on USB host, or an L9637D on
  a UART).
- UI for the 480x272 panel driven by one button, with a PC simulator,
  contrast and layout checks and screenshots.
- `hhcore`, a portable C port of the laptop's link, planner, expressions,
  alarms and stall rules, tested against the Python it came from.
- ESP-IDF firmware: K-line over USB host (vendored `usb_host_cdc_acm`
  2.4.1 and `usb_host_ftdi_vcp` 2.1.1) or UART, power-cut-safe logging to
  SD, GPS, ISO 9141-2 fallback, deep sleep.
- Laptop side: `hondalog-handheld export-map`, `import`, `info`.
- Serial link to the laptop over the USB-C (CH340, COBS + CRC16 frames, 921600 baud
  with fallback): live ECU reads, GPS, alarms and stalls stream to the app, which
  records them as a normal drive (`--port cyd:`, "CYD (serial)" in the menu).
  Two-way with the GPS on GPIO18: `hondalog-handheld sync` (resumable SD download),
  `push-map`, `set-time`, `status`, `command`. One-way with `--gps-p1`.
  `hondalog-cydsim` simulates the handheld for testing.
- A build option for the GPS on header P1 (`--gps-p1`), and GPS sentence
  counters (`GPS OK/BAD`) on the Link screen.
- GPS on header P3: data on GPIO18 and the PPS output on GPIO17 (replacing the
  optional second button in the normal build). PPS rising edges are
  time-stamped by an ISR, the firmware swaps the UART to the PPS pin at run
  time if P3 is wired the other way round, and the `gps diag` line now reports
  both pins.
- Map screen: an offline road map from `MAP/` on the SD card, north up and
  centred on the GPS fix, in the press cycle between GPS trip and Link.
  Roads by class (black on white, white on black at night), water, dashed
  railways, towns by population, fuel stations; route shields (`I-55`,
  `US 49`), street and place names placed around each other; a heading arrow,
  the drive's trail as breadcrumbs, octagon pins for stalls and diamonds for
  marks on this drive; a scale bar in miles; "© OpenStreetMap contributors"
  always on screen. Four zoom levels follow the speed (under 30, 60, 90
  km/h and over) with hysteresis; the optional second button steps the zoom.
  `NO GPS FIX` banner with the last fix, or the last known position kept in
  NVS at the end of each drive (Jackson before any fix). Without `MAP/` the
  screen says so and gives the `map-build` command.
- The map is drawn by `components/hhmap` (portable C: reader, LRU tile cache,
  anti-aliased renderer) in a low-priority task on core 0, into PSRAM
  canvases the UI swaps in; the UI never waits on the card, and redraws the
  map only when the car has moved 24 px, the zoom or theme changes, or a pin
  is added. The SD mount allows 6 open files (was 4).
- `hondalog-handheld map-build --pbf FILE... --center LAT,LON --radius-mi N
  --out SDCARD [--zip FILE]`: builds `MAP/` from Geofabrik OpenStreetMap
  extracts with pyosmium: 4 detail levels with Douglas-Peucker
  simplification each, tiles clipped exactly at their edges, int16
  coordinates, a CRC per tile, an index for one-seek lookup. 100 miles
  around Jackson from the Mississippi and Louisiana extracts: 17.3 MB,
  about 2 minutes. Format: `firmware/handheld/MAPFORMAT.md`.
  `hondalog-handheld info CARD` checks a `MAP/` folder tile by tile.
- Simulator: Map scenes on real Jackson roads (downtown on State Street,
  I-55 at 70 mph, no fix, no map) from a committed 12-mile map
  (`sim/testmap`, `make testmap` rebuilds it), with layout, 3:1 contrast
  checks for the map's graphics, and the render budget.
- Fonts: the © sign added to the text fonts.
- Map upload over the USB-C cable (two-way build): four new link commands
  (`MAPUP_OPEN`, `MAPUP_WRITE`, `MAPUP_STATUS`, `MAPUP_COMMIT`, capability
  bit 16, SERIAL.md "Map upload") put files into the card's `MAP/` folder:
  names `MAP/` plus an 8.3 name only (no path tricks, refused in the
  `--gps-p1` build), a CRC32 on every chunk and on the whole file, a status
  query for resuming, and a commit that reads the temporary file back from
  the card, checks length and CRC32 and only then renames it over the real
  file. The Map screen's files are closed for the length of an upload
  (`MAP BEING UPDATED`) and reopened after the last commit, an abort, or 10 s
  of silence (the upload then waits, resumable). `hondalog-handheld put-map
  DIR` (progress bar, resume, verification) and `tools/cyd_debug.py PORT
  --put-map DIR` (Python and pyserial only, a progress line every 5 %) send
  `README.TXT`, `MAP.DAT` and `MAP.IDX`; `cydsim` keeps the files in its
  `--sd` folder. About 40-55 kB/s expected on the cable (5-7 minutes for the
  17 MB map; not yet measured on the board). Host C tests cover chunking,
  resume, bad chunk and whole-file CRCs, refused names and the
  temporary-file-then-rename sequence.
- The firmware runs its code and read-only data from PSRAM
  (`CONFIG_SPIRAM_XIP_FROM_PSRAM`, ESP-IDF's advice for RGB panels with
  frame buffers in PSRAM): a flash write such as an NVS commit no longer
  stops the LCD interrupt's reads of the frames.
- Wall clock from the GPS pulse: each PPS edge is paired with the UTC second of
  the GGA/RMC that follows within 900 ms, and an alpha-beta filter keeps the
  device clock's offset and drift, so `unix_us` is good to tens of microseconds
  while the pulse is there (portable `hh_pps.c`, host tests with simulated
  pulses, jitter, missing and noise pulses, a lost fix and a clock step). Noise
  pulses (not 1 s +- 1 ms) and pairs far from the prediction are ignored. With
  no pulse or no fix it falls back to the sentences' time as before. The
  snapshot has `time_source` (none / GPS sentences / PPS / laptop) and the error
  estimate; the Link screen shows `TIME PPS +-20us`; drive files get a TIME
  record (new source 4, with the error and drift) when the source changes and
  every minute; the serial link's hello has a PPS flag and STATS gains
  `time_source` and `time_err_us` (104 bytes, the first 96 unchanged), and its
  `t_us` and `unix_us` are now read at the same instant. The `gps time` log
  line shows the offset, drift and jitter. The laptop reads the new codes
  (`hondalog-handheld status`, the importer's epoch) and still reads files and
  frames from older firmware. The Link screen's STALL row is shortened to make
  room for TIME.

### Tuning (Track C)

- ROM definitions in TunerPro XDF and a native TOML form, with conversion
  between them; ROM images, an editing session with undo, a table editor
  and ROM diff.
- Live table cursor, auto-tune from a wideband log, knock map.
- `minipro` burner wrapper and an Ostrich 2.0 driver with a simulator.
- `hondalog-tune` and a synthetic demo ROM. No P28 definition ships.

### Build, tests and documentation

- `scripts/build-firmware.sh`: host tests, simulator checks and the build
  for both firmwares, with PlatformIO or an ESP-IDF already installed.
- GitHub Actions workflows run only when started by hand.
- About a thousand tests, all runnable offscreen without hardware.
- Documentation: a user guide, hardware, cable day, mapping, stall
  hunting, data and SQL, handheld, tuning, troubleshooting, FAQ, glossary,
  development and firmware development pages under `docs/`; the
  architecture map; the UI design handoff and its mockups; the commercial
  tool survey and feature list.

## 0.1.0 (2026-11-15)

First version.

- Live data from the ECU over a KKL 409.1 cable with the Honda diagnostic
  protocol (`20 05 addr len cksum`, 9600 8N1).
- Logging to CSV.
- Stall catcher: RPM to 0, or the ECU going silent.
- Raw tools: memory sweep and hex console.
- Replay of a log.
- An address map (the kerpz P2T map as a starting guess) with a `?` on
  every channel until it is marked verified.
- A simulated ECU on a pseudo-terminal (`hondalog-sim`).
- `install.sh` for Debian: packages, `/opt/hondalog`, the `dialout` group,
  a udev rule for `/dev/hondalog`, a menu launcher.
