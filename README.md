# hondalog (SkonData)
\nLive site: https://skondata.olosnoks.com

A home-made Hondata for a 2000 Honda Civic EX (D16Y8, OBD2B, stock P2P ECU).
It reads the ECU over the K-line with a cheap KKL USB cable, shows every
sensor live, records every drive into a SQLite database, reads and clears
trouble codes, and catches the moment the engine stalls.

One app runs in three places: on the car's Android radio (where it is
called **SkonData**), in a browser, and as a desktop app on Linux and
Windows. It was built to chase an intermittent stall. It reads; it never
writes to the stock ECU.

![F2 Drive on the simulated ECU, at the radio's 1280x720](docs/screenshots/app/f2-drive.png)

## Get it

| For | What | Where |
|---|---|---|
| The car's Android radio, or a phone | `hondalog-<version>-android.apk` | [newest APK](https://skondata.olosnoks.com/hondalog-android.apk) |
| A browser (Chrome or Edge, no install) | the web app | [skondata.olosnoks.com](https://skondata.olosnoks.com/) |
| Windows | `hondalog-<version>-windows-x64.zip` | [latest release](https://github.com/olosnoks/hon-diy-data/releases/latest) |
| Linux (x64) | `hondalog-<version>-linux-x64.tar.gz` | [latest release](https://github.com/olosnoks/hon-diy-data/releases/latest) |
| The handheld (CYD) | `hondalog-handheld-<version>.bin` | [latest release](https://github.com/olosnoks/hon-diy-data/releases/latest) |

Inside the app, F8 Setup → Downloads lists the same files, marks the one
for the device you are on, and says when a newer version is out. The
Android app can update itself from there.

You need a KKL 409.1 USB cable with a genuine **FTDI FT232R** chip. See
[Hardware](docs/hardware.md).

## Where it stands

- **On the car:** the P2P answers the Honda read (`20 05 addr len cksum`)
  at 10400 baud, and only after a wake frame. The Android app has recorded
  drives on the radio, and trouble codes read over the same cable.
- **The address map** is still part guess: 59 channels, 41 of them not
  verified yet. An unverified channel is marked on every screen until you
  check it ([Mapping the P2P](docs/mapping-the-p2p.md)).
- **Tested off the car:** 1,509 web tests against the ECU simulator, plus
  the Python suite. Each release note in the [changelog](CHANGELOG.md) says
  what was and was not run on the radio.
- **Not built or not tried:** the black box, and the ROM tools on a real
  P28. The rest is [listed in the docs](docs/README.md#what-is-not-verified-yet).

## Screens

All taken from the app running on its built-in ECU simulator, at the
radio's 1280x720. F9 switches between the Dracula theme shown here and a
darker one.

| | |
|---|---|
| **F1 Live**: every channel at once, grouped, with its history ![F1 Live](docs/screenshots/app/f1-live.png) | **F2 Drive, Gauges**: the six numbers that matter, trouble codes, MARK ![F2 Drive](docs/screenshots/app/f2-drive.png) |
| **F2 Drive, Map view**: readings over a full-screen map; the tach arc is the shift light (here before a GPS fix, so the map is empty) ![F2 Drive, Map view](docs/screenshots/app/f2-drive-map.png) | **F3 Events**: stalls, near-stalls, dropouts and key-offs of each drive, with a verdict ![F3 Events](docs/screenshots/app/f3-events.png) |
| **F4 Replay**: a recorded drive with its track, lanes and every sensor at the cursor ![F4 Replay](docs/screenshots/app/f4-replay.png) | **F5 Power**: torque and power from a logged pull, against the published D16Y8 curve ![F5 Power](docs/screenshots/app/f5-power.png) |
| **F6 GPS**: the track coloured by any channel, with stalls and marks pinned ![F6 GPS](docs/screenshots/app/f6-gps.png) | **F7 Bytes**: sweep the ECU's memory, watch bytes change, verify the address map ![F7 Bytes](docs/screenshots/app/f7-bytes.png) |
| **F8 Setup, Cable** ![F8 Setup, Cable](docs/screenshots/app/f8-setup-cable.png) | **F8 Setup, Downloads** ![F8 Setup, Downloads](docs/screenshots/app/f8-setup-downloads.png) |

The desktop app has the same eight screens, plus a Tune tab while a ROM is
open: [Tune](docs/screenshots/redesign/tune-dracula.png),
[time in cell in 3D](docs/screenshots/redesign/power-timeincell-map3d-dracula.png),
[handheld tools](docs/screenshots/redesign/setup-handheld-dracula.png). Every
screen is in the [user guide](docs/user-guide.md).

The handheld, from its PC simulator:

![Handheld gauges](firmware/handheld/docs/screenshots/dracula-1-gauges.png)

To retake the screenshots after a change, see the top of
`web/scripts/screenshots.mjs`.

## What is in it

**The app** (`web/`; React and TypeScript, one code base for the radio, the
browser and a phone)

- Live ECU data over the Honda diagnostic protocol, with recovery from
  key-off or a pulled cable. If the Honda reads stay unanswered it falls
  back to standard OBD2 (ISO 9141-2) on the same cable.
- Eight screens on F1 to F8: Live, Drive, Events, Replay, Power, GPS, Bytes,
  Setup. Every action has a key, and everything works by touch.
- Trouble codes on screen: MIL state, stored and pending codes with their
  descriptions, READ and CLEAR.
- A stall catcher, alarms and math channels defined in the address map, and
  a MARK button for "it just stumbled".
- Every drive recorded in `hondalog.db`, with the raw bytes of every read.

**On the Android radio** (`android/`; [guide](docs/android.md))

- A standalone APK: the whole app is inside it, with no Chrome, no internet
  and no keys needed. It opens and connects when the cable is plugged in.
- It keeps polling and recording behind other apps, and uses the radio's
  own GPS for position, speed and heading.
- Offline maps: one file per US state, downloaded in F8 Setup → Map, so the
  map works with no internet (for example while CarPlay is on).
- Getting drives off the radio: export today, the last 7 days or everything
  to Download/hondalog, or **Send to Drive** through the Google Drive app's
  own save screen.
- Made for a 1280x720 touch head unit; Android 6 or newer.

**The desktop app** (`hondalog/`; Python, PySide6, pyqtgraph, pyserial)

- The same screens on Linux and Windows, plus the Tune tab, MegaLogViewer
  (`.mlg`, `.msl`), CSV and NPZ exports, and the `hondalog-log` and
  `hondalog-firstcontact` command-line tools.
- Reads the same `hondalog.db` the radio exports, so drives move between
  the two.
- Simulators for the ECU and the black box, and a demo mode.

**The handheld** (`firmware/handheld/`; Sunton ESP32-4827S043N, "CYD")

- Reads the ECU through the same KKL cable on USB host (or an L9637D),
  shows live values on a 4.3 inch screen with one button, logs to SD with
  GPS, catches stalls, sleeps after key-off.
- Managed from the app (F8 Setup → CYD black box): flashing, its address
  map, and importing its drives into the same database.

**The black box** (`firmware/blackbox/`; ESP32-S3)

- Watches battery, ECU +B, fuel pump feed, IG1, tach, ignition trigger and
  an injector 1000 times a second; saves 30 s before and 10 s after a
  trigger to microSD; works with no laptop.
- Not built yet; the firmware compiles and its core is tested on the PC.

**The ROM tools** (chipped OBD1 P28)

- TunerPro XDF and native definitions, a table editor with undo, checksum
  fixing, ROM diff, auto-tune from a wideband log, a `minipro` burner
  wrapper and an Ostrich driver.
- No P28 definition ships; no real ROM, burner or Ostrich has been tried.

## Quick start

**On the radio.** Install the APK from a USB stick or the radio's browser
([steps](docs/android.md)), plug the KKL cable into the radio's USB port and
the OBD2 socket, and turn the key to ON. The app opens, connects and starts
recording.

**In a browser.** Open [the web app](https://skondata.olosnoks.com/)
in Chrome or Edge, plug in the cable, and pick it in F8 Setup → Cable.

**On Debian 13 (trixie), from source:**

```sh
git clone https://github.com/olosnoks/hon-diy-data
cd hon-diy-data
./install.sh          # Debian packages, /opt/hondalog, dialout group, udev rule, menu entry
```

Log out and back in (for the `dialout` group). Then, with no car:

```sh
hondalog --demo                      # every screen, made-up data, nothing recorded
hondalog --port sim: --connect       # the real code path against a simulated ECU and black box
```

In the car, KKL cable in the OBD2 socket, key ON:

```sh
hondalog-firstcontact                # once: which protocol answers, and a report
hondalog --port /dev/hondalog --connect
```

Afterwards:

```sh
hondalog-log list                    # drives and stall captures
hondalog-log export last out.mlg     # for MegaLogViewer
hondalog-log sql "SELECT drive, minutes, stalls FROM drive_summary"
```

**Working on the web app:**

```sh
cd web
npm ci
npm run dev                          # add ?sim to the address for the ECU simulator
npm test
```

The firmware, on Linux or WSL:

```sh
scripts/build-firmware.sh            # host tests, simulator checks, both builds
scripts/build-firmware.sh handheld --flash /dev/ttyUSB0
```

## Querying your drives with SQL

The database is ordinary SQLite. On the radio or in the browser, export it first (F8 Setup → Files → Export). Open it with `hondalog-log sql`, the
`sqlite3` shell or DB Browser for SQLite (read-only while the app records).
Times (`t`) are seconds since the app connected.

| name | what |
|---|---|
| `drive_2026_11_16_0712` | one view per drive: a row per RPM read, every channel as a column (slower channels hold their last value, black box channels show their one-second mean), plus `wall_time` |
| `drive_..._blackbox` | the same drive's black box streams, a row per second: `<channel>_min`, `_mean`, `_max` |
| `drive_summary` | a row per drive: when, how long, stalls, markers, status, notes |
| `stalls` | every stall capture of every drive: when, why, the window |
| `readings` | every K-line and math value in long form: drive, channel, t, value |
| `blackbox_1s` | every black box channel per second: min, mean, max |
| `ecu_reads` | the raw bytes of every K-line read, with its latency |
| `markers` | markers, trigger firings and alarms |

The queries below run as written (the test suite checks them). Tables,
more examples and Python access: [Data and SQL](docs/data-and-sql.md#querying-with-sql).

```sql
-- every drive, newest first
SELECT drive, started, minutes, stalls, markers, status, notes
FROM drive_summary ORDER BY started DESC;

-- the last 5 seconds before every stall: RPM as it was read, and ECU +B
-- from the black box (the lowest value in each second)
SELECT s.name AS stall, 'rpm' AS channel, round(r.t - s.t_trigger, 2) AS seconds, r.value
FROM stalls s JOIN readings r ON r.drive_id = s.drive_id AND r.channel = 'rpm'
WHERE r.t BETWEEN s.t_trigger - 5 AND s.t_trigger
UNION ALL
SELECT s.name, 'ecu +B', b.t - s.t_trigger, b.min
FROM stalls s JOIN blackbox_1s b ON b.drive_id = s.drive_id AND b.channel = 'bb_ecub'
WHERE b.t BETWEEN s.t_trigger - 5 AND s.t_trigger
ORDER BY 1, 2, 3;

-- one drive as a table: where was it lean at a warm idle?
SELECT t, wall_time, rpm, map, o2, stft
FROM drive_2026_11_16_0712
WHERE ect > 80 AND rpm < 1000 AND o2 < 0.2;

-- lowest battery voltage the ECU reported, per drive
SELECT drive, min(value) AS lowest_batt, count(*) AS reads
FROM readings WHERE channel = 'batt' GROUP BY drive;

-- the raw K-line bytes within a second of each marker
SELECT m.drive, m.text, e.t, e.block, e.raw_hex, e.latency_ms
FROM markers m JOIN ecu_reads e ON e.drive_id = m.drive_id
WHERE m.kind = 'marker' AND e.t BETWEEN m.t - 1 AND m.t + 1;
```

## Documentation

Start at the [documentation index](docs/README.md), which has a reading
order. The main pages:

| Page | For |
|---|---|
| [Getting started](docs/getting-started.md) | Installing, the simulators, WSL2 |
| [Android radio](docs/android.md) | Installing and using SkonData on the head unit |
| [Hardware](docs/hardware.md) | What to buy and wire for each piece |
| [Cable day: first contact](docs/monday-first-contact.md) | The first time on the car |
| [User guide](docs/user-guide.md) | Every screen and key |
| [Mapping the P2P](docs/mapping-the-p2p.md) | Turning guessed addresses into verified ones |
| [Stall hunting](docs/stall-hunting.md) | What to record and how to read it |
| [Data and SQL](docs/data-and-sql.md) | The database, exports, queries |
| [Handheld](docs/handheld.md) | The CYD, including using it in the car without the laptop |
| [Tuning a P28](docs/tuning-p28.md) | The ROM tools |
| [Troubleshooting](docs/troubleshooting.md), [FAQ](docs/faq.md), [Glossary](docs/glossary.md) | Look-ups |
| [Development](docs/development.md), [Firmware development](docs/firmware-dev.md), [Architecture](docs/ARCHITECTURE.md) | Changing the code |
| [CHANGELOG.md](CHANGELOG.md) | What changed, release by release |

Tests run locally: `npm test` in `web/`, and
`QT_QPA_PLATFORM=offscreen python3 -m pytest` for the desktop app.
