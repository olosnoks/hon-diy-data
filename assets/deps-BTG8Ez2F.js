const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/lib-CnjNvqeo.js","assets/index-bvW_csKi.js","assets/index-BfGNun7I.css"])))=>i.map(i=>d[i]);
import{s as X,u as Pe,q as w,_ as Bt,z as it}from"./index-bvW_csKi.js";import{u as It,z as Ce,C as de,N as me,m as j,B as Et,L as Tt,O as Pt,Q as Ct,R as $e,U as Me,p as $t,s as ot}from"./MapView-DGYhNRBI.js";const ra=`# hondalog address map
#
# This is a BEST GUESS for a stock P2P. The addresses and formulas come from
# kerpz/ArduinoHondaOBD (hobd_uni2), which was tested on a P2T (OBD2) and a
# chipped P30 (OBD1) - not on a P2P. Every entry is marked "unverified" until
# you have checked it against the real car. Use Raw tools > Memory scanner to
# find what really lives where, then edit this file and reconnect.
#
# The app reads ~/.config/hondalog/addressmap.toml (copied from the shipped
# default on first run). Bump "version" when you change it: the version is
# written into every log header.
#
# Channel fields:
#   name     column name in the CSV (letters, digits, underscore)
#   label    text on the dashboard
#   addr     RAM address, 0x00-0xFF
#   length   bytes to read (1-4)
#   formula  Python-style expression. x = the bytes as one unsigned
#            big-endian number, b[0], b[1].. = the single bytes.
#            Helpers: bit(x, n)  signed(x, bits)  poly(x, c0, c1, ...)
#                     abs min max round
#   units    free text
#   min/max  gauge and plot range
#   decimals digits after the point
#   kind     "value" (default) or "flag" (0/1 lamp)
#   gauge    show a big number on the dashboard
#   plot     plotted by default
#   status   "unverified", "verified" or "suspect" (checked and it failed)
#   rate     poll rate class: "fast", "medium" or "slow". How often the
#            channel is read (see rate_*_hz under [protocol]). Left out, the
#            name decides (rpm map tps inj ign are fast, o2 stft ltft vss
#            medium, anything else slow).
#   endian   "big" (default) or "little": byte order of x for 2-4 byte channels
#   source   where the address and formula came from
#   notes    free text
#
# [channel.evidence] is written by the verification tool when you confirm a
# channel: date, method, result, summary, log, map_version, map_hash, reference.
#
# [channel.variants.NAME] overrides addr, length, formula, endian, units,
# min, max, decimals, rate, label, source, notes for another ECU, or drops the
# channel there with absent = true. Verified marks never carry over to
# another ECU: each variant has its own status and evidence.
#
# Further down: [constants], [[math]] channels and [[alarm]] rules.

schema = 2
version = "p2p-guess-7 (2026-11-26 drive findings: flags, purge, rpm indexes)"
ecu = "P2P expected, not confirmed"
ecu_variant = "P2P"                     # which of the [variants] below to load

# The plain channel entries describe the first variant listed here.
[variants.P2P]
description = "2000 Civic EX, D16Y8, OBD2B. The target. Not confirmed on the car."

[variants.P2T]
description = "kerpz's OBD2 test ECU. The addresses in this file are his."

[variants.P28]
description = "Chipped OBD1 P28. Needs the OBD1 datalog link, not this K-line protocol."

# Where the ECU ID bytes are thought to live (kerpz: 20 05 76 0A 5B).
[ecu_id]
addr = 0x78                 # 0x76-0x77 is the live idle target (sweep 2026-11-26)
length = 8

# Framing overrides. Defaults are in hondalog/protocol.py (class Framing).
# Uncomment to change. init_sequence = "" sends no wake-up bytes.
[protocol]
baud = 10400               # the P2P answers Honda reads at 10400 with the wake frame (probe 2026-11-25)
# cmd_read = 0x20
# reply_header = 0x00        # -1 accepts any first byte
# reply_timeout_s = 0.2
# init_sequence = "68 6a f5 af bf b3 b2 c1 db b3 e9"
# init_delay_s = 0.3
# max_read_len = 16          # largest block the ECU answers (hondalog-firstcontact probes it)
# Read rates the scheduler aims for, in reads per second per rate class:
# rate_fast_hz = 20
# rate_medium_hz = 5
# rate_slow_hz = 1
# Link timing. reply_timeout_s and inter_request_delay_s above are the ceiling
# and the floor; the link adapts between them from what it measures.
# adaptive_timing = true
# min_reply_timeout_s = 0.02
# inter_byte_timeout_s = 0.05
# inter_request_delay_s = 0.002
# max_inter_request_delay_s = 0.05
# retries = 1                # extra attempts per read before it counts as failed

[[channel]]
name = "rpm"
label = "RPM"
addr = 0x00
length = 2
formula = "x / 4"                       # OBD1 ECUs: 1875000 / (x + 1)
units = "rpm"
min = 0
max = 7200
decimals = 0
gauge = true
plot = true
status = "verified"
rate = "fast"
source = "kerpz hobd_uni2 (P2T)"

[channel.variants.P28]            # OBD1 stores the period, not the speed (kerpz)
formula = "1875000 / (x + 1)"
source = "kerpz hobd_uni2 (OBD1 branch)"

[channel.evidence]
date = "2026-11-25T19:45"
method = "crosscheck:iso"
result = "pass"
summary = "Honda read vs OBD2 PID at warm idle (tools/crosscheck_car.py), within tolerance"
reference = "PID 0C"
map_version = "p2p-guess-5 (kerpz P2T map + raw bytes, 0x27/0x29 named)"
map_hash = "7d33ae3e6e0b"
[[channel]]
name = "vss"
label = "Speed"
addr = 0x02
length = 1
formula = "x"
units = "km/h"
min = 0
max = 200
decimals = 0
gauge = true
status = "verified"
rate = "medium"
source = "kerpz hobd_uni2 (P2T)"

[channel.evidence]
date = "2026-11-25T19:45"
method = "crosscheck:iso"
result = "pass"
summary = "Honda read vs OBD2 PID at warm idle (tools/crosscheck_car.py), within tolerance"
reference = "PID 0D"
map_version = "p2p-guess-5 (kerpz P2T map + raw bytes, 0x27/0x29 named)"
map_hash = "7d33ae3e6e0b"
[[channel]]
name = "ect"
label = "Coolant"
addr = 0x10
length = 1
formula = "poly(x, 155.04149, -3.0414878, 0.03952185, -0.00029383913, 0.0000010792568, -0.0000000015618437)"
units = "°C"
min = -20
max = 120
decimals = 0
gauge = true
status = "verified"
rate = "slow"
source = "kerpz hobd_uni2 (P2T)"

[channel.evidence]
date = "2026-11-25T19:45"
method = "crosscheck:iso"
result = "pass"
summary = "Honda read vs OBD2 PID at warm idle (tools/crosscheck_car.py), within tolerance"
reference = "PID 05"
map_version = "p2p-guess-5 (kerpz P2T map + raw bytes, 0x27/0x29 named)"
map_hash = "7d33ae3e6e0b"
[[channel]]
name = "iat"
label = "Intake air"
addr = 0x11
length = 1
formula = "poly(x, 155.04149, -3.0414878, 0.03952185, -0.00029383913, 0.0000010792568, -0.0000000015618437)"
units = "°C"
min = -20
max = 80
decimals = 0
gauge = true
status = "verified"
rate = "slow"
source = "kerpz hobd_uni2 (P2T)"

[channel.evidence]
date = "2026-11-25T19:45"
method = "crosscheck:iso"
result = "pass"
summary = "Honda read vs OBD2 PID at warm idle (tools/crosscheck_car.py), within tolerance"
reference = "PID 0F"
map_version = "p2p-guess-5 (kerpz P2T map + raw bytes, 0x27/0x29 named)"
map_hash = "7d33ae3e6e0b"
[[channel]]
name = "map"
label = "MAP"
addr = 0x12
length = 1
formula = "x * 0.716 - 5"               # about 101 at key-on/WOT, 25-40 at idle
units = "kPa"
min = 0
max = 110
decimals = 0
gauge = true
plot = true
status = "verified"
rate = "fast"
source = "kerpz hobd_uni2 (P2T)"

[channel.evidence]
date = "2026-11-25T19:45"
method = "crosscheck:iso"
result = "pass"
summary = "Honda read vs OBD2 PID at warm idle (tools/crosscheck_car.py), within tolerance"
reference = "PID 0B"
map_version = "p2p-guess-5 (kerpz P2T map + raw bytes, 0x27/0x29 named)"
map_hash = "7d33ae3e6e0b"
[[channel]]
name = "baro"
label = "Baro"
addr = 0x13
length = 1
formula = "x * 0.716 - 5"
units = "kPa"
min = 60
max = 110
decimals = 0
status = "verified"
rate = "slow"
source = "kerpz hobd_uni2 (P2T)"
notes = "2026-11-26: equals key-on engine-off MAP raw-for-raw (147 = 100.3 kPa); max MAP ever 147"

[[channel]]
name = "tps"
label = "Throttle"
addr = 0x14
length = 1
formula = "x / 2.55"
units = "%"
min = 0
max = 100
decimals = 0
gauge = true
plot = true
status = "verified"
rate = "fast"
source = "P30 (fedorenkoalex) + S2000 (mr-sneezy) bit positions; tps = PID 11 byte on this car"

[channel.evidence]
date = "2026-11-25T19:45"
method = "crosscheck:iso"
result = "pass"
summary = "raw byte equals the PID 11 byte: 7.8 % at idle both ways"
reference = "PID 11"
map_version = "p2p-guess-5 (kerpz P2T map + raw bytes, 0x27/0x29 named)"
map_hash = "7d33ae3e6e0b"
[[channel]]
name = "o2"
label = "O2"
addr = 0x15
length = 1
formula = "x / 51.3"
units = "V"
min = 0
max = 1.2
decimals = 2
gauge = true
plot = true
status = "verified"
rate = "medium"
source = "kerpz hobd_uni2 (P2T)"
notes = "2026-11-26: warm closed-loop idle matches OBD2 PID 14 within ~0.02 V. 185-200 raw for ~10 s after start is an ECU start-up value"

[[channel]]
name = "batt"
label = "Battery"
addr = 0x17
length = 1
formula = "x / 10.45"
units = "V"
min = 8
max = 16
decimals = 1
gauge = true
plot = true
status = "unverified"
rate = "slow"
source = "kerpz hobd_uni2 (P2T)"
notes = "Plausible: 14.0-14.5 V running, 12.6-13.1 V key-on, 10.9 V cranking. Confirm once with a meter"

[[channel]]
name = "alt_fr"
label = "Alternator load"
addr = 0x18
length = 1
formula = "x / 2.55"
units = "%"
min = 0
max = 100
decimals = 0
status = "unverified"
rate = "slow"
source = "kerpz hobd_uni2 (P2T)"
notes = "Behaves like field duty: +16 counts per ~7.5 A load step at constant rpm. Scale unproven"

[[channel]]
name = "eld"
label = "Electrical load"
addr = 0x19
length = 1
formula = "77.06 - x / 2.5371"
units = "A"
min = 0
max = 80
decimals = 1
status = "unverified"
rate = "slow"
source = "kerpz hobd_uni2 (P2T)"
notes = "Fan steps -19 counts (+7.5 A), A/C -32..-35 (+13 A): slope plausible, zero point unproven"

[[channel]]
name = "stft"
label = "Short trim"
addr = 0x20
length = 1
formula = "(x / 128 - 1) * 100"
units = "%"
min = -30
max = 30
decimals = 1
gauge = true
status = "verified"
rate = "medium"
source = "kerpz hobd_uni2 (P2T)"

[channel.evidence]
date = "2026-11-25T19:45"
method = "crosscheck:iso"
result = "pass"
summary = "Honda read vs OBD2 PID at warm idle (tools/crosscheck_car.py), within tolerance"
reference = "PID 06"
map_version = "p2p-guess-5 (kerpz P2T map + raw bytes, 0x27/0x29 named)"
map_hash = "7d33ae3e6e0b"
[[channel]]
name = "ltft"
label = "Long trim"
addr = 0x22                             # kerpz uses 0x21 in one place and 0x22 in another
length = 1
formula = "(x / 128 - 1) * 100"
units = "%"
min = -30
max = 30
decimals = 1
gauge = true
status = "verified"
rate = "medium"
source = "kerpz hobd_uni2 (P2T)"

[channel.evidence]
date = "2026-11-25T19:45"
method = "crosscheck:iso"
result = "pass"
summary = "Honda read vs OBD2 PID at warm idle (tools/crosscheck_car.py), within tolerance"
reference = "PID 07"
map_version = "p2p-guess-5 (kerpz P2T map + raw bytes, 0x27/0x29 named)"
map_hash = "7d33ae3e6e0b"
[[channel]]
name = "inj"
label = "Injector"
addr = 0x24
length = 2
formula = "x / 250"
units = "ms"
min = 0
max = 16
decimals = 2
gauge = true
status = "unverified"
rate = "fast"
source = "kerpz hobd_uni2 (P2T)"
notes = "Physics fits: 2.44 ms warm idle = ~1.0 ms dead time + 1.44 ms; 0 in decel cut; 9-11 ms cranking"

[[channel]]
name = "ign"
label = "Ignition"
addr = 0x26
length = 1
formula = "(x - 46) / 4"
units = "° BTDC"
min = -10
max = 50
decimals = 1
gauge = true
status = "unverified"
rate = "fast"
source = "kerpz hobd_uni2 (P2T)"
notes = "2026-11-26: offset fitted to OBD2 PID 0E (raw 94 = 12.0 deg at warm idle; KOEO raw 43 = ~0). Was (x - 24) / 4, ~5.5 deg high"

[[channel]]
name = "ign_limit"
label = "RPM x MAP index"
addr = 0x27
length = 1
formula = "x"
units = ""
min = 0
max = 10
decimals = 0
notes = "Not an ignition value. Idle: 0 below ~845 rpm, +1 per ~50 rpm to 4; 5 key-on, 10 cranking. Off idle: 4 below ~42 kPa, then ~0.85 per kPa (drive-bytes.md)"
status = "suspect"
rate = "slow"
source = "kerpz hobd_uni2 (P2T)"

[[channel]]
name = "iacv"
label = "Idle valve"
addr = 0x28
length = 1
formula = "x / 2.55"
units = "%"
min = 0
max = 100
decimals = 0
status = "unverified"
rate = "slow"
source = "kerpz hobd_uni2 (P2T)"
notes = "Lagged fixed curve of iac_cmd (0x29, r 0.95). Reads 0 at warm idle: scale unproven"

[[channel]]
name = "knock"
label = "RPM index 0x3C"
addr = 0x3C
length = 1
formula = "x"
units = ""
min = 0
max = 12
decimals = 0
status = "suspect"
rate = "slow"
source = "kerpz hobd_uni2 (P2T)"

# ---- status flags -----------------------------------------------------------
notes = "Steps 1-11 with rpm only; maybe knock-sensor noise level, not knock retard (drive-bytes.md)"

[[channel]]
name = "ac_sw"
label = "A/C"
addr = 0x08
length = 1
formula = "bit(x, 1)"
kind = "flag"
status = "verified"
rate = "slow"
source = "P30 (fedorenkoalex) + S2000 (mr-sneezy) bit positions; tps = PID 11 byte on this car"

[channel.evidence]
date = "2026-11-25T19:45"
method = "manual"
result = "pass"
summary = "bit 1 of 0x08 followed the A/C button twice (user confirmed)"
reference = "A/C button"
map_version = "p2p-guess-5 (kerpz P2T map + raw bytes, 0x27/0x29 named)"
map_hash = "7d33ae3e6e0b"
[[channel]]
name = "vtec"
label = "VTEC"
addr = 0x0A
length = 1
formula = "bit(x, 2)"
kind = "flag"
status = "unverified"
rate = "slow"
source = "P30 (fedorenkoalex) + S2000 (mr-sneezy) bit positions; tps = PID 11 byte on this car"
notes = "Seen on 2026-11-26 23:03:11.7-12.7 at ~5,400 rpm WOT 2nd gear (with 0x0C b3)"

[[channel]]
name = "mil"
label = "MIL"
addr = 0x0B
length = 1
formula = "bit(x, 5)"
kind = "flag"
status = "verified"
rate = "slow"
source = "kerpz hobd_uni2 (P2T)"

[channel.evidence]
date = "2026-11-25T19:45"
method = "manual"
result = "pass"
summary = "bit 5 of 0x0B on at key on (bulb check), off running"
reference = "key-on bulb check"
map_version = "p2p-guess-5 (kerpz P2T map + raw bytes, 0x27/0x29 named)"
map_hash = "7d33ae3e6e0b"
[[channel]]
name = "closed_loop"
label = "Closed loop"
addr = 0x0F
length = 1
formula = "bit(x, 0)"
kind = "flag"
status = "verified"
rate = "slow"
source = "kerpz hobd_uni2 (P2T)"

# ---- constants --------------------------------------------------------------
# Named numbers for the expressions below. Check them against your engine.

[constants]
cylinders = 4
displacement_l = 1.590                  # D16Y8
inj_flow_cc_min = 240                   # stock D16Y8 injector at 3 bar (not measured here)
fuel_density_g_cc = 0.745               # petrol
ve_assumed = 0.85                       # volumetric efficiency guess for afr_est

# ---- math channels ----------------------------------------------------------
# Worked out from other channels at poll rate, and again on replay.
#
#   name     column name, like a channel
#   expr     [rpm] or rpm = a channel, [rpm-1] = its previous sample, constants
#            by name. Operators: + - * / // % **  < <= > >= == !=  && || !
#            (also and/or/not)  a ? b : c  (also b if a else c)  & | ^ << >> ~
#            Over time: avg(x, ms) slope(x, ms) minw(x, ms) maxw(x, ms)
#                       stdev(x, ms) smooth(x, n) median(x, n) ema(x, ms)
#                       prev(x, n) delta(x) rate(x) integ(x) held(cond, ms)
#            Plain:     abs min max round int floor ceil sqrt exp ln log10 pow
#                       sign clamp(x, lo, hi) between(x, lo, hi) bit signed
#                       poly table(x, x0, y0, x1, y1, ...) thermistor
#            Other:     valid(x) coalesce(a, b) time()
#   label units min max decimals gauge plot kind description enabled
#
# A math channel may use another math channel. Loops are refused.
# It is only as good as its inputs: all of these are built on unverified addresses.

[channel.evidence]
date = "2026-11-25T19:45"
method = "manual"
result = "pass"
summary = "bit 0 of 0x0F off when revved to 1600-2400 rpm, on again at idle"
reference = "rev test"
map_version = "p2p-guess-5 (kerpz P2T map + raw bytes, 0x27/0x29 named)"
map_hash = "7d33ae3e6e0b"
[[channel]]
name = "fuel_pump"
label = "Fuel pump"
addr = 0x0B
length = 1
formula = "bit(x, 0)"
kind = "flag"
status = "verified"
rate = "slow"
source = "PGM-FI main relay output: P30 (fedorenkoalex) + S2000 (mr-sneezy); should be on 2 s at key on"

[channel.evidence]
date = "2026-11-25T19:45"
method = "manual"
result = "pass"
summary = "bit 0 of 0x0B on at key on (pump prime) and while running"
reference = "key-on prime"
map_version = "p2p-guess-5 (kerpz P2T map + raw bytes, 0x27/0x29 named)"
map_hash = "7d33ae3e6e0b"
[[channel]]
name = "ac_clutch"
label = "A/C clutch"
addr = 0x0B
length = 1
formula = "bit(x, 1)"
kind = "flag"
status = "verified"
rate = "slow"
source = "A/C compressor clutch relay output: P30 (fedorenkoalex) + S2000 (mr-sneezy)"

[channel.evidence]
date = "2026-11-25T19:45"
method = "manual"
result = "pass"
summary = "bit 1 of 0x0B came on after the A/C request with idle-up to ~1050 rpm, off with it"
reference = "A/C button"
map_version = "p2p-guess-5 (kerpz P2T map + raw bytes, 0x27/0x29 named)"
map_hash = "7d33ae3e6e0b"
[[channel]]
name = "brake"
label = "Brake"
addr = 0x08
length = 1
formula = "bit(x, 3)"
kind = "flag"
status = "verified"
rate = "slow"
source = "P30 (fedorenkoalex) + S2000 (mr-sneezy)"

# ---- raw unknown bytes (2026-11-26) ------------------------------------------
# Addresses no channel decodes yet: one byte each (0-255), logged once a
# second so they are in the database around every stall.
notes = "Set in 97 % of reads when slowing faster than 4 km/h/s (drives 2026-11-26)"

[[channel]]
name = "raw_03"
label = "Raw 0x03"
addr = 0x03
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_04"
label = "Raw 0x04"
addr = 0x04
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_05"
label = "Raw 0x05"
addr = 0x05
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_06"
label = "Raw 0x06"
addr = 0x06
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_07"
label = "Raw 0x07"
addr = 0x07
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_0d"
label = "Raw 0x0D"
addr = 0x0D
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_0e"
label = "Raw 0x0E"
addr = 0x0E
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_16"
label = "Raw 0x16"
addr = 0x16
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_1a"
label = "Raw 0x1A"
addr = 0x1A
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_1b"
label = "Raw 0x1B"
addr = 0x1B
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_1d"
label = "Raw 0x1D"
addr = 0x1D
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_1e"
label = "Raw 0x1E"
addr = 0x1E
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_1f"
label = "Raw 0x1F"
addr = 0x1F
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "iac_cmd"
label = "IAC command"
addr = 0x29
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "2026-11-26 analysis: IACV (0x28) follows it on a fixed curve, a moment later; hondamotor.ru lists IAC at 0x29"

[[channel]]
name = "iac_learn"
label = "IAC learn"
addr = 0x2A
length = 1
formula = "x"
units = ""
min = 0
max = 8
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"
notes = "Learned idle air 0-6: follows iac_cmd at fully warm idle (~40 s), frozen off idle (slow-bytes.md, drive-bytes.md)"

[[channel]]
name = "raw_2b"
label = "Raw 0x2B"
addr = 0x2B
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_2c"
label = "Raw 0x2C"
addr = 0x2C
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_2d"
label = "Raw 0x2D"
addr = 0x2D
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_2e"
label = "Raw 0x2E"
addr = 0x2E
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "purge_duty"
label = "Purge duty?"
addr = 0x2F
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"
notes = "Probably EVAP purge duty: restarts ~20 when the throttle settles, climbs with airflow to 255, cleared by throttle moves and decel cut; STFT falls as it rises. At idle it ran only above ~68 °C ECT (drive-bytes.md)"

[[channel]]
name = "raw_30"
label = "Raw 0x30"
addr = 0x30
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_31"
label = "Raw 0x31"
addr = 0x31
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_32"
label = "Raw 0x32"
addr = 0x32
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_34"
label = "Raw 0x34"
addr = 0x34
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_37"
label = "Raw 0x37"
addr = 0x37
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

[[channel]]
name = "raw_3b"
label = "Raw 0x3B"
addr = 0x3B
length = 1
formula = "x"
units = ""
min = 0
max = 255
decimals = 0
status = "unverified"
rate = "slow"
source = "unmapped byte, logged to find what it is"

# ---- found in the 0x40-0xFF sweep, 2026-11-26 (docs/analysis/2026-11-26/sweep-40-ff.md) ----

[[channel]]
name = "idle_target"
label = "Idle target"
addr = 0x76
length = 2
formula = "x / 4"
units = "rpm"
min = 500
max = 1500
decimals = 0
status = "unverified"
rate = "medium"
source = "sweep 2026-11-26: rpm follows it 2-3 s later (r 0.95), steps of ~13.6 rpm"

[[channel]]
name = "load_ecu"
label = "Load (ECU)"
addr = 0x9C
length = 1
formula = "x / 2.55"
units = "%"
min = 0
max = 100
decimals = 0
status = "unverified"
rate = "slow"
source = "sweep 2026-11-26: OBD2 calculated-load copy, 21-24 % at idle (PID 04 read 24.3 %)"

[[channel]]
name = "fuel_status"
label = "Fuel system"
addr = 0x9A
length = 1
formula = "x"
units = ""
min = 0
max = 16
decimals = 0
status = "unverified"
rate = "slow"
source = "sweep 2026-11-26: OBD2 fuel-system-status copy; 2 = closed loop"

[[channel]]
name = "o2_2"
label = "O2 rear"
addr = 0xA0
length = 1
formula = "x / 51.3"
units = "V"
min = 0
max = 1.1
decimals = 2
status = "unverified"
rate = "slow"
source = "sweep 2026-11-26: 0.92-0.97 V, but follows the front O2 in the same second (r 0.72): rear sensor or derived value"
notes = "Real rear O2: own warm-up after start, 0.02 V in fuel cut, 0.74 V median at cruise; tracks the front at hard driving (weak cat?) (drive-fueling.md, drive-bytes.md)"

# ---- flag bits confirmed or found on the 2026-11-26 drives (flag-bits.md, drive-bytes.md) ----

[[channel]]
name = "starter"
label = "Starter"
addr = 0x08
length = 1
formula = "bit(x, 0)"
kind = "flag"
status = "verified"
rate = "slow"
source = "flag-bits.md: set only in the first crank read of all 3 starts"

[[channel]]
name = "psp"
label = "Steering load"
addr = 0x08
length = 1
formula = "1 - bit(x, 2)"
kind = "flag"
status = "verified"
rate = "slow"
source = "drive-bytes.md: bit 2 reads 0 in 18 reads, all at junction turns or parking; 1 here = PS pressure switch on"

[[channel]]
name = "vtec_psw"
label = "VTEC press. sw"
addr = 0x0C
length = 1
formula = "bit(x, 3)"
kind = "flag"
status = "unverified"
rate = "slow"
source = "drive-bytes.md: set only with vtec at 5,400 rpm WOT (2026-11-26 23:03:11)"

[[channel]]
name = "o2_heater"
label = "O2 heater?"
addr = 0x0B
length = 1
formula = "bit(x, 6)"
kind = "flag"
status = "unverified"
rate = "slow"
source = "drive-bytes.md: off above ~3,500 rpm at MAP >= 84 kPa, on otherwise; not 'engine turning'. Alternative: alternator control"

[[math]]
name = "inj_duty"
label = "Injector duty"
expr = "[inj] * [rpm] / 1200"           # one squirt per cylinder every two turns
units = "%"
min = 0
max = 100
decimals = 1
description = "Share of the time the injector is open. Above about 85% it is out of fuel."

[[math]]
name = "fuel_flow"
label = "Fuel flow"
expr = "[inj_duty] / 100 * inj_flow_cc_min * cylinders * 60 / 1000"
units = "L/h"
min = 0
max = 60
decimals = 2
description = "Estimate from injector size and duty. Ignores injector dead time."

[[math]]
name = "total_trim"
label = "Total trim"
expr = "[stft] + [ltft]"
units = "%"
min = -40
max = 40
decimals = 1
description = "Short plus long fuel trim: how far the ECU is correcting the base fuel."

[[math]]
name = "rpm_rate"
label = "RPM rate"
expr = "slope([rpm], 500)"
units = "rpm/s"
min = -5000
max = 5000
decimals = 0
description = "How fast engine speed is changing, fitted over the last half second."

[[math]]
name = "load"
label = "Load"
expr = "[map] / [baro] * 100"
units = "%"
min = 0
max = 100
decimals = 0
description = "Manifold pressure as a share of barometric pressure."

[[math]]
name = "afr_est"
label = "AFR estimate"
expr = "clamp(([map] * displacement_l / cylinders * ve_assumed / (0.287 * ([iat] + 273.15))) / ([inj] / 60000 * inj_flow_cc_min * fuel_density_g_cc), 5, 30)"
units = "AFR"
min = 8
max = 22
decimals = 1
description = "Air mass (speed-density with an assumed VE) over fuel mass. A rough guide only: it is not a wideband."

[[math]]
name = "rpm_smooth"
label = "RPM (smoothed)"
expr = "smooth([rpm], 5)"
units = "rpm"
min = 0
max = 7200
decimals = 0
description = "Mean of the last 5 RPM readings."

[[math]]
name = "map_avg"
label = "MAP (0.5 s mean)"
expr = "avg([map], 500)"
units = "kPa"
min = 0
max = 110
decimals = 0

[[math]]
name = "batt_min_5s"
label = "Battery low (5 s)"
expr = "minw([batt], 5000)"
units = "V"
min = 8
max = 16
decimals = 1
description = "Lowest battery reading in the last 5 seconds. Catches short sags."

# ---- alarms -----------------------------------------------------------------
# Checked on every sample, on measured and math channels alike.
#
#   name        letters, digits, underscore
#   channel     the channel that low/high/rate limits look at (colours its tile)
#   low / high  trip below / above this value
#   rate_low / rate_high   trip when the value changes faster than this per
#               second (fitted over rate_window_ms, default 500)
#   when        an expression that trips the alarm, for combinations
#   clear_when  an expression that re-arms a \`when\` alarm (default: \`when\` false)
#   gate        the rule only runs while this expression is true
#   hold_s      must stay tripped this long before the alarm is raised
#   clear_hold_s  must stay clear this long before it clears
#   hysteresis  low/high: must come back inside the limit by this much to clear
#   severity    "warn" or "critical"
#   priority    higher shows first (default 50 warn, 100 critical)
#   latching    true = stays up until acknowledged
#   actions     any of "tile", "banner", "beep", "marker", "capture"
#   message     text; {value} {value:.1f} {label} {units} {high} {low} {rate}
#               and any channel name in braces are filled in
#   label enabled
#
# The limits below are sensible starting points, not Honda figures.

[[alarm]]
name = "ect_high"
label = "Coolant hot"
channel = "ect"
high = 105
hold_s = 2
hysteresis = 3
severity = "critical"
latching = true
actions = ["tile", "banner", "beep", "marker"]
message = "Coolant {value:.0f} °C"

[[alarm]]
name = "batt_low"
label = "Battery low"
channel = "batt"
low = 12.0
hold_s = 3
hysteresis = 0.3
gate = "[rpm] > 400"                    # engine running: the alternator should hold it up
severity = "warn"
actions = ["tile", "banner", "marker"]
message = "Battery {value:.1f} V with the engine running"

[[alarm]]
name = "batt_high"
label = "Overcharging"
channel = "batt"
high = 15.2
hold_s = 2
hysteresis = 0.2
severity = "warn"
actions = ["tile", "banner", "marker"]
message = "Battery {value:.1f} V"

[[alarm]]
name = "over_rev"
label = "Over-rev"
channel = "rpm"
high = 6800
hysteresis = 300
severity = "warn"
actions = ["tile", "banner", "beep"]
message = "{value:.0f} rpm"

[[alarm]]
name = "idle_collapse"
label = "Idle collapsing"
channel = "rpm"
rate_low = -400                         # rpm per second
rate_window_ms = 400
gate = "[rpm] < 600"                    # already below a normal idle and still falling
severity = "warn"
actions = ["tile", "marker"]
message = "RPM {value:.0f} falling {rate:.0f} rpm/s"

[[alarm]]
name = "lean_under_load"
label = "Lean under load"
when = "[o2] < 0.2 && [tps] > 60 && [rpm] > 3000"
hold_s = 0.5
clear_hold_s = 1
severity = "critical"
actions = ["banner", "beep", "marker"]
message = "O2 {o2:.2f} V at {tps:.0f}% throttle, {rpm:.0f} rpm"
`;function ia(e,t){const n=[],s=new Set;let a=0;const r=()=>{a++,s.forEach(i=>i())};return e.subscribe(i=>{n.unshift({t:i.t,kind:i.kind,name:i.name,severity:i.severity,message:i.message}),n.length=Math.min(n.length,50),r()}),{rows:()=>e.statuses().map(i=>({name:i.name,label:i.rule.label||i.name,severity:i.severity,state:i.state,acknowledged:i.acknowledged,message:i.message,value:i.value,raisedAt:i.raisedAt,count:i.count,unverified:i.unverified,channel:i.rule.channel})),log:()=>n,acknowledge:(i=null)=>{e.acknowledge(i??null,t()),r()},subscribe:i=>(s.add(i),()=>s.delete(i)),revision:()=>a,now:t}}function Mt(e){const t=[],n=e.channel||"";e.low!==void 0&&e.low!==null&&t.push(`${n} < ${e.low}`),e.high!==void 0&&e.high!==null&&t.push(`${n} > ${e.high}`),e.rate_low!==void 0&&e.rate_low!==null&&t.push(`${n} falls faster than ${e.rate_low}/s`),e.rate_high!==void 0&&e.rate_high!==null&&t.push(`${n} rises faster than ${e.rate_high}/s`),e.when&&t.push(String(e.when));let s=t.join(" or ")||"(no condition)";return e.hold_s&&(s+=` for ${e.hold_s} s`),e.gate&&(s+=` while ${e.gate}`),s}const Rt=[["■","filled square: link up, data flowing"],["□","hollow square: off or not connected"],["◐","half circle: working on it"],["○","ring: stall catcher armed"],["▲","triangle + yellow band: warning limit"],["⯃","octagon + filled tile: alarm limit"],["┆","dashed box: address is a guess"]];function oa(e){const t=It(),n=e.source;X.useSyncExternalStore(u=>n?n.subscribe(u):()=>{},()=>n?n.revision():0);const s=Pe(u=>u.alarms),a=Pe(u=>u.acknowledgeAlarms),r=X.useMemo(()=>Ce(e.mapText).map?.alarms??[],[e.mapText]),[,i]=X.useState(0);X.useEffect(()=>{const u=setInterval(()=>i(_=>_+1),1e3);return()=>clearInterval(u)},[]);const o=n?n.rows():s.map(u=>({name:u.name,label:u.name,severity:u.level==="alarm"?"critical":"warn",state:"active",acknowledged:u.acked,message:u.message,value:null,raisedAt:null,count:1,unverified:!1,channel:u.channel??""})),h=o.filter(u=>u.state==="active"||u.state==="latched").sort((u,_)=>+(_.severity==="critical")-+(u.severity==="critical")||(_.raisedAt??0)-(u.raisedAt??0)),d=n?.log()??[],l=n?.now()??0,p=()=>{n&&n.acknowledge(null),a()},x=h.some(u=>!u.acknowledged),y=u=>u<90?`${u.toFixed(0)} s ago`:`${(u/60).toFixed(0)} min ago`;return w.jsxs("div",{style:{display:"grid",gridTemplateColumns:"minmax(0, 1fr) 380px",gap:8,alignItems:"start"},children:[w.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:8,minWidth:0},children:[w.jsxs(de,{title:"Alarm list · live, newest first",right:w.jsx(Et,{kind:x?"primary":"normal",disabled:!x,onClick:p,children:"Acknowledge (Esc)"}),children:[h.length===0&&d.length===0&&w.jsx(me,{children:"Nothing yet. Warnings and alarms appear here as they happen."}),h.map(u=>{const _=u.severity==="critical";return w.jsxs("div",{"data-testid":"alarm-active",style:{display:"flex",gap:12,alignItems:"center",padding:"6px 10px",marginBottom:2,background:_?t.alarm:t.warn,color:_?t.onAlarm:t.onWarn,fontWeight:700},children:[w.jsx("span",{style:{fontSize:16},children:_?"⯃":"▲"}),w.jsx("span",{style:{fontWeight:800,width:70},children:_?"ALARM":"WARN"}),w.jsxs("span",{style:{flex:1},children:[u.message||u.label,u.unverified?" (unverified input)":""]}),w.jsxs("span",{style:j,children:[u.state==="latched"?"latched":"active",u.acknowledged?" · ack":""]})]},`a-${u.name}`)}),d.map((u,_)=>w.jsxs("div",{style:{display:"flex",gap:12,padding:"5px 10px",borderBottom:`2px solid ${t.sunk}`},children:[w.jsx("span",{style:{fontWeight:800,width:120},children:u.kind.toUpperCase()}),w.jsxs("span",{style:{flex:1},children:[u.name,": ",u.message]}),w.jsx("span",{style:j,children:y(Math.max(0,l-u.t))})]},`l-${_}`))]}),w.jsxs(de,{title:`Rules · from the address map (${r.length})`,children:[r.length===0?w.jsxs(me,{children:["The map has no [[alarm]] rules",Ce(e.mapText).map?"":" (it does not load)","."]}):w.jsxs("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:13},children:[w.jsx("thead",{children:w.jsxs("tr",{style:{...j,fontSize:12,textAlign:"left"},children:[w.jsx("th",{children:"RULE"}),w.jsx("th",{children:"CONDITION"}),w.jsx("th",{children:"LEVEL"}),w.jsx("th",{children:"LATCH"}),w.jsx("th",{children:"STATE"})]})}),w.jsx("tbody",{children:r.map(u=>{const _=o.find(b=>b.name===u.name);return w.jsxs("tr",{style:{borderBottom:`1px solid ${t.line}`,opacity:u.enabled===!1?.5:1},children:[w.jsx("td",{style:{...j,fontWeight:700,padding:"5px 4px"},children:u.name}),w.jsx("td",{style:j,children:Mt(u)}),w.jsx("td",{children:u.severity==="critical"?"alarm":"warn"}),w.jsx("td",{children:u.latching?"yes":""}),w.jsx("td",{style:j,children:u.enabled===!1?"off":_?`${_.state}${_.count?` · ${_.count}×`:""}`:"—"})]},u.name)})})]}),w.jsx(me,{children:"Rules live in the address map ([[alarm]]): edit them on F7 Bytes > Address map. A rule that reads an unverified address says so."})]})]}),w.jsx(de,{title:"Shape key",children:Rt.map(([u,_])=>w.jsxs("div",{style:{display:"flex",gap:10,alignItems:"center",fontWeight:700,padding:"3px 0"},children:[w.jsx("span",{style:{...j,width:20,textAlign:"center"},children:u}),_]},_))})]})}const lt=()=>typeof window>"u"?void 0:window,Nt=["downloading","checking","confirm","installing"];function Dt(e,t){let n;try{n=JSON.parse(t)}catch{return null}return e==="state"&&typeof n.state=="string"&&Nt.includes(n.state)?{kind:e,state:n.state}:e==="progress"&&typeof n.done=="number"?{kind:e,done:n.done,total:typeof n.total=="number"?n.total:-1}:e==="error"?{kind:e,message:String(n.message??"the update failed")}:null}function la(e=lt()){const t=e?.HondalogAndroid;return!e||!t||typeof t.updateStart!="function"?null:{start(n,s,a){e.__hondalogUpdate=(r,i)=>{const o=Dt(r,i);o&&a(o)},t.updateStart(n,s)}}}function ca(e=lt()){try{const t=e?.HondalogAndroid?.storageInfo?.(),n=t?JSON.parse(t).free:null;return typeof n=="number"&&Number.isFinite(n)?n:null}catch{return null}}const Ot=Uint32Array.from([1732584193,4023233417,2562383102,271733878,3285377520]),Lt=Math.pow(2,32),Ht=Array.from({length:64},(e,t)=>Math.floor(Lt*Math.abs(Math.sin(t+1)))),J=Ot.slice(0,4),fe=new Uint32Array(16);class Ut extends Pt{constructor(){super(64,16,8,!0),this.A=J[0]|0,this.B=J[1]|0,this.C=J[2]|0,this.D=J[3]|0}get(){const{A:t,B:n,C:s,D:a}=this;return[t,n,s,a]}set(t,n,s,a){this.A=t|0,this.B=n|0,this.C=s|0,this.D=a|0}process(t,n){for(let o=0;o<16;o++,n+=4)fe[o]=t.getUint32(n,!0);let{A:s,B:a,C:r,D:i}=this;for(let o=0;o<64;o++){let h,d,l;o<16?(h=Me(a,r,i),d=o,l=[7,12,17,22]):o<32?(h=Me(i,a,r),d=(5*o+1)%16,l=[5,9,14,20]):o<48?(h=a^r^i,d=(3*o+5)%16,l=[4,11,16,23]):(h=r^(a|~i),d=7*o%16,l=[6,10,15,21]),h=h+s+Ht[o]+fe[d],s=i,i=r,r=a,a=a+Ct(h,l[o%4])}s=s+this.A|0,a=a+this.B|0,r=r+this.C|0,i=i+this.D|0,this.set(s,a,r,i)}roundClean(){$e(fe)}destroy(){this.set(0,0,0,0),$e(this.buffer)}}const Ft=Tt(()=>new Ut),Re={x:1,B:1,b:1,H:2,h:2,I:4,i:4,Q:8,q:8,f:4,d:8,s:1};class g{constructor(t){this.format=t;const n=t.replace(/^[<=]/,""),s=/(\d*)([xBbHhIiQqfds])/g;let a,r=0,i=0;for(;(a=s.exec(n))!==null;){i+=a[0].length;const o=a[1]?parseInt(a[1],10):1,h=a[2];if(h==="s"||h==="x")this.items.push({code:h,count:o,size:o}),r+=o;else{for(let d=0;d<o;d++)this.items.push({code:h,count:1,size:Re[h]});r+=Re[h]*o}}if(i!==n.length)throw new Error(`bad struct format ${t}`);this.size=r}size;items=[];pack(...t){const n=new Uint8Array(this.size);return this.packInto(n,0,...t),n}packInto(t,n,...s){const a=new DataView(t.buffer,t.byteOffset,t.byteLength);let r=n,i=0;for(const o of this.items){if(o.code==="x"){r+=o.size;continue}const h=s[i++];if(h===void 0)throw new Error(`struct ${this.format}: too few values`);switch(o.code){case"s":{const d=h;t.set(d.subarray(0,o.count),r);break}case"B":a.setUint8(r,Number(h)&255);break;case"b":a.setInt8(r,Number(h));break;case"H":a.setUint16(r,Number(h)&65535,!0);break;case"h":a.setInt16(r,Number(h),!0);break;case"I":a.setUint32(r,Number(BigInt.asUintN(32,Z(h))),!0);break;case"i":a.setInt32(r,Number(BigInt.asIntN(32,Z(h))),!0);break;case"Q":a.setBigUint64(r,BigInt.asUintN(64,Z(h)),!0);break;case"q":a.setBigInt64(r,BigInt.asIntN(64,Z(h)),!0);break;case"f":a.setFloat32(r,Number(h),!0);break;case"d":a.setFloat64(r,Number(h),!0);break}r+=o.size}if(i!==s.length)throw new Error(`struct ${this.format}: ${s.length} values for ${i} fields`)}unpack(t,n=0){if(t.length-n<this.size)throw new Error(`struct ${this.format}: needs ${this.size} bytes`);const s=new DataView(t.buffer,t.byteOffset,t.byteLength),a=[];let r=n;for(const i of this.items){switch(i.code){case"x":break;case"s":a.push(t.slice(r,r+i.count));break;case"B":a.push(s.getUint8(r));break;case"b":a.push(s.getInt8(r));break;case"H":a.push(s.getUint16(r,!0));break;case"h":a.push(s.getInt16(r,!0));break;case"I":a.push(s.getUint32(r,!0));break;case"i":a.push(s.getInt32(r,!0));break;case"Q":a.push(Number(s.getBigUint64(r,!0)));break;case"q":a.push(Number(s.getBigInt64(r,!0)));break;case"f":a.push(s.getFloat32(r,!0));break;case"d":a.push(s.getFloat64(r,!0));break}r+=i.size}return a}*iter(t){for(let n=0;n+this.size<=t.length;n+=this.size)yield this.unpack(t,n)}}function Z(e){if(typeof e=="bigint")return e;const t=Number(e);return BigInt(Number.isFinite(t)?Math.trunc(t):0)}const zt=(()=>{const e=new Uint32Array(256);for(let t=0;t<256;t++){let n=t;for(let s=0;s<8;s++)n=n&1?3988292384^n>>>1:n>>>1;e[t]=n>>>0}return e})();function Ne(e,t=0){let n=(t^4294967295)>>>0;for(let s=0;s<e.length;s++)n=zt[(n^e[s])&255]^n>>>8;return(n^4294967295)>>>0}const jt=(()=>{const e=new Uint16Array(256);for(let t=0;t<256;t++){let n=t<<8;for(let s=0;s<8;s++)n=n&32768?(n<<1^4129)&65535:n<<1&65535;e[t]=n}return e})();function Be(e,t=65535){let n=t&65535;for(let s=0;s<e.length;s++)n=n<<8&65535^jt[(n>>8^e[s])&255];return n}const _e=new TextEncoder,ct=new TextDecoder("utf-8");function ye(e){return _e.encode(e)}function Vt(e){return ct.decode(e)}function ha(e){const t=new Uint8Array(e.length);for(let n=0;n<e.length;n++){const s=e.charCodeAt(n);t[n]=s<128?s:63}return t}function pe(e){const t=e.indexOf(0);return ct.decode(t<0?e:e.subarray(0,t))}function V(e,t){let n=Array.from(e),s=_e.encode(e);for(;s.length>t-1;)n=n.slice(0,-1),s=_e.encode(n.join(""));const a=new Uint8Array(t);return a.set(s),a}function $(...e){let t=0;for(const a of e)t+=a.length;const n=new Uint8Array(t);let s=0;for(const a of e)n.set(a,s),s+=a.length;return n}function qt(e,t,n=0){if(t.length===0)return n<=e.length?n:-1;const s=t[0],a=e.length-t.length;e:for(let r=Math.max(0,n);r<=a;r++)if(e[r]===s){for(let i=1;i<t.length;i++)if(e[r+i]!==t[i])continue e;return r}return-1}function ht(e){let t="";for(const n of e)t+=n.toString(16).padStart(2,"0");return t}class le{buf=new Uint8Array(256);start=0;end=0;get length(){return this.end-this.start}push(t){if(this.end+t.length>this.buf.length){const n=this.end-this.start,s=Math.max(this.buf.length,(n+t.length)*2),a=new Uint8Array(s);a.set(this.buf.subarray(this.start,this.end)),this.buf=a,this.start=0,this.end=n}this.buf.set(t,this.end),this.end+=t.length}pushByte(t){this.push(Uint8Array.of(t))}take(){const t=this.buf.slice(this.start,this.end);return this.start=this.end=0,t}shift(t){const n=Math.min(t,this.length),s=this.buf.slice(this.start,this.start+n);return this.start+=n,this.start===this.end&&(this.start=this.end=0),s}view(){return this.buf.subarray(this.start,this.end)}clear(){this.start=this.end=0}}const F="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",ee=(()=>{const e=new Int16Array(256).fill(-1);for(let t=0;t<64;t++)e[F.charCodeAt(t)]=t;return e})();function ua(e){let t="",n=0;for(;n+2<e.length;n+=3){const s=e[n]<<16|e[n+1]<<8|e[n+2];t+=F[s>>18]+F[s>>12&63]+F[s>>6&63]+F[s&63]}if(n<e.length){const s=e[n]<<16|(e[n+1]??0)<<8;t+=F[s>>18]+F[s>>12&63]+(n+1<e.length?F[s>>6&63]:"=")+"="}return t}function da(e){if(e.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(e))return null;const t=e.endsWith("==")?2:e.endsWith("=")?1:0,n=e.length/4*3-t,s=new Uint8Array(n);let a=0;for(let r=0;r<e.length;r+=4){const i=ee[e.charCodeAt(r)],o=ee[e.charCodeAt(r+1)],h=e[r+2]==="="?0:ee[e.charCodeAt(r+2)],d=e[r+3]==="="?0:ee[e.charCodeAt(r+3)];if(i<0||o<0||h<0||d<0||e[r+2]==="="&&e[r+3]!=="="||(e[r+2]==="="||e[r+3]==="=")&&r+4!==e.length)return null;const l=i<<18|o<<12|h<<6|d;a<n&&(s[a++]=l>>16),a<n&&(s[a++]=l>>8&255),a<n&&(s[a++]=l&255)}return s}function ma(e){return(e>>>0).toString(16).toUpperCase().padStart(8,"0")}const ge="ESP32-S3",Kt=460800,De=115200,Wt=115200,fa=[115200,230400,460800,921600];class L extends Error{}function pa(e){return e.pct===null||e.pct<=0||e.pct>=100||e.elapsed<2?null:e.elapsed*(100-e.pct)/e.pct}const R=(e,t=null,n=0,s=0,a="",r=0)=>({stage:e,pct:t,written:n,total:s,text:a,elapsed:r});function Gt(e,t="image"){if(e.length<36864||e[0]!==233)throw new L(`${t} is not an ESP32 firmware image`);if(e[32768]!==170||e[32769]!==80)throw new L(`${t} has no partition table at 0x8000: it is an app-only image. Use the merged image (scripts/build-firmware.sh handheld, or idf.py merge_bin), which is written at 0x0.`);if(e.length>16*1024*1024)throw new L(`${t} is ${Math.floor(e.length/1048576)} MB: more than the board's flash`);return e}const ut=/Writing at 0x([0-9a-fA-F]+)/,Qt=/(\d+(?:\.\d+)?)\s*%/,Yt=/(\d+(?:\.\d+)?)\s*(kB|KB|MB|GB|B)?\s*\/\s*(\d+(?:\.\d+)?)\s*(kB|KB|MB|GB|B|bytes)?/,Oe={B:1,bytes:1,kB:1024,KB:1024,MB:1048576,GB:1073741824},Xt=[[/Connecting/,"Connecting to the board"],[/Chip is|Chip type|Detecting chip/,"Chip found"],[/Uploading stub|Running stub|Stub running/,"Starting the flasher"],[/Changing baud ?rate|Changed\b/,"Changing speed"],[/Configuring flash size|Flash will be erased|Flash params set/,"Preparing the flash"],[/Compressed \d+ bytes/,"Erasing and writing"],[/Hash of data verified/,"Verified"],[/Hard resetting|Staying in the bootloader|Leaving/,"Resetting the board"]],Jt=/(A fatal error occurred: .*)/;function Zt(e,t){if(e=e.trim(),!e)return null;if(ut.test(e)){const a=Qt.exec(e);if(a){const r=Math.min(100,parseFloat(a[1]));let i=t.total??0,o=Math.trunc(i*r/100);if(!i){const h=Yt.exec(e.slice(a.index+a[0].length));if(h){const d=Oe[h[4]||h[2]||"B"]??1,l=Oe[h[2]||h[4]||"B"]??1;o=Math.trunc(parseFloat(h[1])*l),i=Math.trunc(parseFloat(h[3])*d),t.total=i}}return R("Writing firmware",r,o,i,e)}return R("Writing firmware",null,0,t.total??0,e)}const n=Jt.exec(e);if(n)return t.fatal=n[1],R("Failed",null,0,0,n[1]);const s=/Chip is ([A-Za-z0-9-]+)/.exec(e)??/Chip type:\s+([A-Za-z0-9-]+)/.exec(e);s&&(t.chip=s[1]);for(const[a,r]of Xt)if(a.test(e))return R(r,null,0,t.total??0,e);return null}function ga(e){return async(t,n)=>{const s=await Bt(()=>import("./lib-CnjNvqeo.js"),__vite__mapDeps([0,1,2])),a=new s.Transport(e,!1);return{loader:new s.ESPLoader({transport:a,baudrate:t,romBaudrate:Wt,terminal:n}),disconnect:async()=>{try{await a.disconnect()}catch{}}}}}function en(e){let t="";for(let n=0;n<e.length;n+=32768)t+=String.fromCharCode(...e.subarray(n,n+32768));return t}function tn(e){const t=new Uint8Array(e.length);for(let n=0;n<e.length;n++)t[n]=e.charCodeAt(n)&255;return t}async function wa(e,t,n={}){const s=Gt(e),a=n.now??(()=>Date.now()/1e3),r=n.onProgress??(()=>{}),i=n.address??0,o=n.baud??Kt,h=n.fallback===!1||o===De?[o]:[o,De],d=a(),l=[];r(R("Starting esptool",null,0,s.length));let p=null;for(let x=0;x<h.length;x++){const y=h[x],u={total:s.length};let _="";const b=v=>{l.push(v),n.onLine&&!ut.test(v)&&n.onLine(v.trimEnd());const I=Zt(v,u);I!==null&&(I.elapsed=a()-d,r(I))},D={clean:()=>{},write:v=>{_+=v;const I=_.split(/\r\n|\r|\n/);_=I.pop()??"";for(const T of I)T&&b(T)},writeLine:v=>{const I=_+v;_="";for(const T of I.split(/\r\n|\r|\n/))T&&b(T)}},M=()=>{if(n.cancelled?.())throw new L("cancelled: the board may have a half-written image. Flash it again.")};let E=null,H=!1;try{M(),E=await t(y,D);const v=E.loader;r(R("Connecting to the board",null,0,s.length,`${y} baud`,a()-d)),await v.main("default_reset");const I=v.chip?.CHIP_NAME??u.chip??"";if(I!==ge)throw new L(`This chip is ${I||"unknown"}, not ${ge}. This firmware is for the CYD's ${ge}: nothing was written.`);return M(),H=!0,await v.writeFlash({fileArray:[{data:en(s),address:i}],flashSize:"keep",flashMode:"keep",flashFreq:"keep",eraseAll:!1,compress:!0,reportProgress:(T,f,A)=>{M();const C=A?Math.min(100,100*f/A):0;r(R("Writing firmware",C,Math.trunc(s.length*C/100),s.length,"",a()-d))},calculateMD5Hash:T=>ht(Ft(tn(T)))}),r(R("Verified",100,s.length,s.length,"",a()-d)),r(R("Resetting the board",null,s.length,s.length,"",a()-d)),await v.hardReset(),r(R("Done",100,s.length,s.length,"The board is running the new firmware.",a()-d)),l}catch(v){if(p=v,v instanceof L)throw v;x+1<h.length&&r(R("Changing speed",null,0,s.length,`${y} baud failed${H?" while writing":""}: trying ${h[x+1]}`,a()-d))}finally{await E?.disconnect()}}throw nn(p,l)}function nn(e,t){const n=String(e?.message??e??""),s=t.join(" ")+" "+n;return/Failed to connect|No serial data received|Wrong boot mode|Couldn't sync|not in download mode/i.test(s)?new L("the board did not enter its bootloader. Hold BOOT, tap RESET, release BOOT, and try again."+(n?` (${n})`:"")):/Could not open|Permission denied|Resource busy|busy|already open|NetworkError/i.test(s)?new L("the serial port is in use or not allowed: close other programs that have it open. "+n):new L(n||"esptool failed")}const sn=1347242056,an=1,Le=32768,we=new g("<IHHII12s32sI"),rn=new g("<BBHI"),on=new g("<48s12shBB"),ln=new g("<IBBhBBBBB16s3s10d"),cn=new g("<16s20s8s6fBBBBBBBBHH"),hn=new g("<16s24shBBB3s8f6H"),un=new g("<5fhH"),dn=1,mn=2,fn=3,pn=4,gn=5,wn=6,bn=7,te=64,He=24,Ue=256,Fe=4,xn=64,ze=32,_n=0,yn=1,vn=2,je={fast:0,medium:1,slow:2},kn=1,An=2,Sn=4,Bn=8,In=16,En=32,Tn=64,Pn=128,Cn=0,$n=1,Mn=2,Rn=3,Nn=4,Dn=5,On=6,Ln=16,Hn=17,Un=18,Fn=19,zn={"+":32,"-":33,"*":34,"/":35,"//":36,"%":37,"**":38,"&":39,"|":40,"^":41,"<<":42,">>":43},jn={"<":48,"<=":49,">":50,">=":51,"==":52,"!=":53},Ve=56,Vn=57,qn=58,Kn=59,Wn=64,Gn=["abs","min","max","round","int","float","floor","ceil","sqrt","exp","ln","log10","pow","sin","cos","sign","clamp","between","bit","signed","poly","table","thermistor"],oe=Object.fromEntries(Gn.map((e,t)=>[e,t]));oe.log=oe.ln;new g("<IHHIIBBBBIQq12s8s12s12s10sBBIB3sQI8sI");new g("<IBBHIIQ");new g("<IBBH");new g("<IBBBB");const qe=new g("<QiiIHHBBH"),Ke=new g("<QBBHi");new g("<QQQBBHI");new g("<QqB7s");new g("<IIIIQ");const Qn=1,Yn=4,Xn=5,Jn=6,dt=7,Zn=11,es=14,ts={1:"marker",2:"link_up",3:"link_down",4:"alarm_raised",5:"alarm_cleared",6:"alarm_ack",7:"stall",8:"port_lost",9:"port_back",10:"iso_session",11:"dtc",12:"log_dropped",13:"drive_start",14:"dtc_none"},ns=new Set([Yn,Xn,Jn,dt]),ss={1:"rpm dropped to 0",2:"link lost (no reply from ECU)",3:"alarm"};function as(e){return"PCBU"[e>>14&3]+String(e>>12&3)+(e&4095).toString(16).toUpperCase().padStart(3,"0")}const mt=1,rs=1,ft=512,ne=Uint8Array.of(72,72,83,76),ba=[921600,460800,115200],xa=64,_a=65,ya=66,va=67,ka=68,Aa=69,Sa=70,Ba=71,Ia=72,Ea=73,Ta=97,Pa=99,Ca=100,$a=101,Ma=107,Ra=80,Na=81,Da=82,Oa=83,is=0,os={0:"default",1:"gps-p1"},pt=1,La=64,Ha=0,Ua=1,Fa=2,za=3,ja=4,Va={0:"no reply from the ECU",1:"connecting",2:"ok",3:"OBD2 only",4:"K-line cable not found",5:"via laptop"},ls=1,cs=2,hs=3,qa=1,Ka=2,We=new g("<4sBBH12s12s12s8s10sBBBBBBIIQqHH"),Wa=new g("<QBBH"),Ga=new g("<QHHI"),Qa=new g("<QBBBB"),Ya=new g("<QBBBB"),se=new g("<Qq6IHBB7I6I"),Ge=new g("<B3xI"),Xa=new g("<qQQ");new g("<BBhI");new g("<BBHII");new g("<BBHIII");new g("<B3xI");new g("<BxHII");new g("<B3xII");new g("<BBxxII");new g("<II");new g("<B3x");new g("<BxxxIII16s");const us=new g("<QBBH"),ds=new g("<QBBBB"),ms=new g("<QHHI"),fs=new g("<QBBBB"),Ja=new g("<q");new g("<I");function ps(e){const t=new le,n=[];for(const s of e)s===0?(t.pushByte(n.length+1),t.push(Uint8Array.from(n)),n.length=0):(n.push(s),n.length===254&&(t.pushByte(255),t.push(Uint8Array.from(n)),n.length=0));return t.pushByte(n.length+1),t.push(Uint8Array.from(n)),t.take()}function gt(e){const t=new le;let n=0;const s=e.length;for(;n<s;){const a=e[n];if(a===0||n+a>s)return null;t.push(e.subarray(n+1,n+a)),n+=a,a!==255&&n<s&&t.pushByte(0)}return t.take()}function Za(e,t=new Uint8Array(0),n=0){if(t.length>ft)throw new Error("payload too long");const s=new Uint8Array(3+t.length+2);s[0]=mt,s[1]=e&255,s[2]=n&255,s.set(t,3);const a=Be(s.subarray(0,s.length-2));return s[s.length-2]=a&255,s[s.length-1]=a>>8,$(ps(s),Uint8Array.of(0))}function gs(e){return e===null||e.length<5||e[0]!==mt||(e[e.length-2]|e[e.length-1]<<8)!==Be(e.subarray(0,e.length-2))?null:[e[1],e[2],e.slice(3,e.length-2)]}class er{buf=new le;bad=0;feed(t){const n=[];for(this.buf.push(t);;){const a=this.buf.view().indexOf(0);if(a<0)return this.buf.length>2*ft&&(this.buf.clear(),this.bad+=1),n;const r=this.buf.shift(a+1).subarray(0,a);if(!r.length)continue;const i=gs(gt(r));if(i===null){this.bad+=1;continue}n.push(i)}}}const tr=e=>!!(e.caps&pt),nr=e=>os[e.variant]??`variant ${e.variant}`,sr=e=>!!(e.flags&32);function ar(e){if(e.length<We.size||e[0]!==ne[0]||e[1]!==ne[1]||e[2]!==ne[2]||e[3]!==ne[3])return null;const[,t,n,s,a,r,i,o,h,d,l,p,x,y,u,_,b,D,M,E,H]=We.unpack(e);return{rev:t,variant:n,caps:s,fw:pe(a),device:pe(r),mapHash:pe(i),mapSha:o,ecuId:h.slice(0,Math.min(d,10)),linkState:l,backend:p,linkMode:x,nCh:y,flags:u,bootNo:_,baud:b,tUs:D,unixUs:M,helloMs:E,maxPayload:H}}function rr(e={}){return{rev:rs,variant:is,caps:pt,fw:"?",device:"?",mapHash:"",mapSha:new Uint8Array(0),ecuId:new Uint8Array(0),linkState:0,backend:0,linkMode:0,nCh:0,flags:0,bootNo:0,baud:0,tUs:0,unixUs:0,helloMs:0,maxPayload:0,...e}}function ve(e){return Math.max(0,Math.min(65535,Math.round(e)))}function ce(e){const t=typeof e=="bigint"?e:BigInt(Math.trunc(Math.max(0,Number.isFinite(e)?e:0)));return BigInt.asUintN(64,t<0n?0n:t)}function ir(e,t,n,s){return $(us.pack(ce(e),t&255,n.length,ve(s)),n)}function or(e,t,n,s=65,a=0){return $(ds.pack(ce(e),s&255,t&255,n.length,a&255),n)}function lr(e,t,n,s){return ms.pack(ce(e),ve(t),ve(n*100),BigInt.asUintN(32,BigInt(Math.trunc(s))))}function cr(e,t,n,s,a=new Uint8Array(0)){const r=a.subarray(0,10);return $(fs.pack(ce(e),t&255,n?1:0,s?1:0,r.length),r)}const ws=["t_us","unix_us","reads","errors","timeouts","checksum_failures","retries","reconnects","hz_c","link_state","flags","drive_no","log_bytes","free_mb","markers","stall_count","nmea_good","nmea_bad","tx_frames","tx_dropped","tx_bytes","rx_frames","rx_bad","ring_peak"];function hr(e){if(e.length<se.size)return null;const t=se.unpack(e),n={};ws.forEach((a,r)=>{n[a]=t[r]});const s=e.length>=se.size+Ge.size?Ge.unpack(e,se.size):[0,0];return n.time_source=s[0],n.time_err_us=s[1],n}function ur(e,t){return e===cs?t>=1e3?`PPS ±${bs(t/1e3)}ms`:`PPS ±${t}µs`:e===ls?"GPS ±1s":e===hs?"PC":"none"}function bs(e){if(e===0)return"0";const t=Number(e.toPrecision(6)),n=Math.floor(Math.log10(Math.abs(t)));if(n<-4||n>=6){const[s="",a="0"]=t.toExponential(5).split("e"),r=s.replace(/\.?0+$/,""),i=parseInt(a,10);return`${r}e${i<0?"-":"+"}${String(Math.abs(i)).padStart(2,"0")}`}return String(t)}function dr(e){if(e.length<Ke.size)return null;const[t,n,s,a,r]=Ke.unpack(e),i=ns.has(n)?new DataView(e.buffer,e.byteOffset+12,4).getFloat32(0,!0):r;return{tUs:t,code:n,src:s,aux:a,value:i}}function mr(e){if(e.length<qe.size)return null;const[t,n,s,a,r,i,o,h,d]=qe.unpack(e),l=!!o;return{t_us:t,gps_lat:l?n/1e7:null,gps_lon:l?s/1e7:null,gps_speed:l?r*.036:null,gps_heading:l?i/100:null,gps_sats:h,gps_fix:l?1:0,gps_hdop:d?d/100:null,gps_utc:a||null}}function fr(e){return e.code===dt?`stall: ${ss[e.src]??"trigger"}`:e.code===Qn?`MARK ${e.value} (handheld button)`:e.code===Zn?`trouble code ${as(Math.trunc(e.value))}`:e.code===es?"no stored trouble codes":(ts[e.code]??`event_${e.code}`).replace(/_/g," ")}const pr=30,xs=8192,_s=/^[A-Za-z0-9_.-]{1,12}$/,ys=["HANDHELD.CFG","HANDHELD.MAP"];function gr(e){if(!e.startsWith("/")||e.length>64||e.includes("\\"))return null;const t=e.split("/").slice(1);if(t.length===1&&t[0]==="")return[];t.length&&t[t.length-1]===""&&t.pop();for(const n of t)if(n==="."||n===".."||!_s.test(n)||n.replace(/^\.+|\.+$/g,"")==="")return null;return t.map(n=>n.toUpperCase())}function vs(e){return e.length===1?ys.includes(e[0]):e.length===2&&e[0]==="MAP"}function wr(e){return vs(e)||e.length===2&&e[0]==="DRIVES"}class br{buf=new le;skip=!1;bad=0;feed(t){const n=[];for(const s of t){if(s===0){this.buf.length&&!this.skip&&this.frame(n),this.buf.clear(),this.skip=!1;continue}if(this.skip)continue;const a=this.buf.view();if(s===10&&a.length&&(a.length===1||a[1]!==1)){const r=Vt(this.buf.take()).replace(/^[\r\n]+/,"").replace(/\r+$/,"");r&&n.push({kind:"line",text:r});continue}if(a.length>=xs){this.skip=!0,this.buf.clear(),this.bad+=1;continue}this.buf.pushByte(s)}return n}frame(t){const n=this.buf.view();if(n.length===1&&(n[0]===10||n[0]===13))return;const s=n.length>=2&&n[1]!==1?null:gt(n.slice());if(s===null||s.length<5||s[0]!==1||(s[s.length-2]|s[s.length-1]<<8)!==Be(s.subarray(0,s.length-2))){this.bad+=1;return}t.push({kind:"frame",frame:[s[1],s[2],s.slice(3,s.length-2)]})}}class xr extends Error{constructor(t){super(t),this.reason=t}}class O extends Error{constructor(t,n="",s=null){super(n?s===null?`${t} in ${G(n)}`:`${t} at column ${s+1} of ${G(n)}`:t),this.msg=t,this.text=n,this.pos=s}}function G(e){const t=e.includes("'")&&!e.includes('"')?'"':"'";let n=t;for(const s of e)s==="\\"?n+="\\\\":s===t?n+="\\"+t:s===`
`?n+="\\n":s==="\r"?n+="\\r":s==="	"?n+="\\t":s<" "||s===""?n+="\\x"+s.charCodeAt(0).toString(16).padStart(2,"0"):n+=s;return n+t}const Qe=2e3,ks=32,As=200,be=/(\s+)|(0[xX][0-9a-fA-F]+|0[bB][01]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|(\*\*|\/\/|<<|>>|<=|>=|==|!=|&&|\|\||[-+*/%&|^~<>!?:(),[\]])/y,xe=new Set(["and","or","not","if","else"]),Ye={true:1,True:1,false:0,False:0};function Ss(e){if(e.length>Qe)throw new O(`expression is longer than ${Qe} characters`,e.slice(0,40)+"...");const t=[];let n=0;for(;n<e.length;){be.lastIndex=n;const s=be.exec(e);if(s===null){const a=e[n];let r="";throw a==="'"||a==='"'?r=" (text is not allowed, only numbers and names)":a==="."?r=" (attribute access is not allowed)":a==="="&&(r=" (use == to compare)"),new O(`unexpected character ${G(a??"")}${r}`,e,n)}s[2]!==void 0?t.push({kind:"num",text:s[2],pos:n}):s[3]!==void 0?t.push({kind:"name",text:s[3],pos:n}):s[4]!==void 0&&t.push({kind:"op",text:s[4],pos:n}),n=be.lastIndex}return t.push({kind:"end",text:"",pos:e.length}),t}function Bs(e){const t=e.text;return t.startsWith("0x")||t.startsWith("0X")?{t:"num",value:parseInt(t.slice(2),16),isInt:!0,pos:e.pos}:t.startsWith("0b")||t.startsWith("0B")?{t:"num",value:parseInt(t.slice(2),2),isInt:!0,pos:e.pos}:/^\d+$/.test(t)?{t:"num",value:parseInt(t,10),isInt:!0,pos:e.pos}:{t:"num",value:parseFloat(t),isInt:!1,pos:e.pos}}const Xe=[["|"],["^"],["&"],["<<",">>"],["+","-"],["*","/","//","%"]];class Is{constructor(t){this.text=t,this.toks=Ss(t)}toks;i=0;depth=0;get tok(){return this.toks[this.i]}is(...t){const n=this.tok;return n.kind==="op"&&t.includes(n.text)||n.kind==="name"&&t.includes(n.text)&&xe.has(n.text)}take(){return this.toks[this.i++]}expect(t){if(!this.is(t))throw this.error(`expected ${G(t)}`);return this.take()}error(t){const n=this.tok,s=n.kind==="end"?"the end":G(n.text);return new O(`${t}, got ${s}`,this.text,n.pos)}enter(){if(this.depth+=1,this.depth>ks)throw new O("expression is nested too deeply",this.text,this.tok.pos)}atEnd(){return this.tok.kind==="end"}parse(){if(this.tok.kind==="end")throw new O("empty expression",this.text,0);const t=this.expr();if(!this.atEnd())throw this.error("expected an operator or the end");return t}expr(){this.enter();let t=this.ifelse();if(this.is("?")){const n=this.take().pos,s=this.expr();this.expect(":");const a=this.expr();t={t:"cond",test:t,then:s,other:a,pos:n}}return this.depth-=1,t}ifelse(){let t=this.or();if(this.is("if")){const n=this.take().pos,s=this.or();this.expect("else");const a=this.ifelse();t={t:"cond",test:s,then:t,other:a,pos:n}}return t}or(){const t=this.and();if(!this.is("||","or"))return t;const n=this.tok.pos,s=[t];for(;this.is("||","or");)this.take(),s.push(this.and());return{t:"bool",op:"or",values:s,pos:n}}and(){const t=this.not();if(!this.is("&&","and"))return t;const n=this.tok.pos,s=[t];for(;this.is("&&","and");)this.take(),s.push(this.not());return{t:"bool",op:"and",values:s,pos:n}}not(){if(this.is("not")){this.enter();const t=this.take().pos,n={t:"unary",op:"not",operand:this.not(),pos:t};return this.depth-=1,n}return this.compare()}compare(){const t=this.binary(0),n=["<","<=",">",">=","==","!="];if(!this.is(...n))return t;const s=this.tok.pos,a=[],r=[];for(;this.is(...n);)a.push(this.take().text),r.push(this.binary(0));return{t:"compare",left:t,ops:a,rights:r,pos:s}}binary(t){if(t===Xe.length)return this.unary();const n=Xe[t];let s=this.binary(t+1);for(;this.tok.kind==="op"&&n.includes(this.tok.text);){const a=this.take();s={t:"binary",op:a.text,left:s,right:this.binary(t+1),pos:a.pos}}return s}unary(){if(this.tok.kind==="op"&&["-","+","~","!"].includes(this.tok.text)){this.enter();const t=this.take(),n={t:"unary",op:t.text==="!"?"not":t.text,operand:this.unary(),pos:t.pos};return this.depth-=1,n}return this.power()}power(){let t=this.atom();if(this.is("**")){this.enter();const n=this.take().pos;t={t:"binary",op:"**",left:t,right:this.unary(),pos:n},this.depth-=1}return t}atom(){const t=this.tok;if(t.kind==="num")return this.take(),Bs(t);if(t.kind==="name"){if(xe.has(t.text))throw this.error("expected a value");if(this.take(),t.text in Ye)return{t:"num",value:Ye[t.text],isInt:!0,pos:t.pos};if(this.is("("))return this.call(t);if(this.is("[")){this.take();const n=this.expr();return this.expect("]"),{t:"index",name:t.text,index:n,pos:t.pos}}return{t:"var",name:t.text,lag:0,pos:t.pos}}if(this.is("(")){this.take();const n=this.expr();return this.expect(")"),n}if(this.is("["))return this.channelRef();throw this.error("expected a value")}call(t){this.expect("(");const n=[];if(!this.is(")"))for(n.push(this.expr());this.is(",");)this.take(),n.push(this.expr());return this.expect(")"),{t:"call",func:t.text,args:n,pos:t.pos}}channelRef(){const t=this.expect("[").pos,n=this.tok;if(n.kind!=="name"||xe.has(n.text))throw this.error("expected a channel name after '['");this.take();let s=0;if(this.is("-")){this.take();const a=this.tok;if(a.kind!=="num"||!/^\d+$/.test(a.text))throw this.error("expected a whole number of samples after '-'");if(this.take(),s=parseInt(a.text,10),s>1e4)throw new O("cannot look back more than 10000 samples",this.text,a.pos)}return this.expect("]"),{t:"var",name:n.text,lag:s,pos:t}}}function wt(e){switch(e.t){case"num":case"var":return[];case"index":return[e.index];case"unary":return[e.operand];case"binary":return[e.left,e.right];case"compare":return[e.left,...e.rights];case"bool":return e.values;case"cond":return[e.test,e.then,e.other];case"call":return e.args}}function*bt(e){const t=[e];for(;t.length;){const n=t.pop();yield n;const s=wt(n);for(let a=s.length-1;a>=0;a--)t.push(s[a])}}function Es(e){let t=0;const n=[[e,1]];for(;n.length;){const[s,a]=n.pop();t=Math.max(t,a);for(const r of wt(s))n.push([r,a+1])}return t}function Ts(e){return e.replace(/^[\s\x1c-\x1f\x85]+|[\s\x1c-\x1f\x85]+$/g,"")}function he(e){if(typeof e!="string")throw new O(`expression must be text, not ${typeof e}`);const t=Ts(e);let n;try{n=new Is(t).parse()}catch(s){throw s instanceof RangeError?new O("expression is nested too deeply",t):s}if(Es(n)>As)throw new O("expression is too long a chain of operators",t);return n}function Ps(e){const t=new Set;for(const n of bt(he(e)))(n.t==="var"||n.t==="index")&&t.add(n.name);return t}class k extends Error{}class Je extends k{}const Cs={abs:[1,1],min:[2,null],max:[2,null],round:[1,2],int:[1,1],float:[1,1],floor:[1,1],ceil:[1,1],sqrt:[1,1],exp:[1,1],ln:[1,1],log:[1,1],log10:[1,1],pow:[2,2],sin:[1,1],cos:[1,1],sign:[1,1],clamp:[3,3],between:[3,3],bit:[2,2],signed:[1,2],poly:[2,null],table:[5,null],thermistor:[4,5]},$s=new Set(["avg","slope","minw","maxw","stdev","smooth","median","ema","prev","delta","rate","integ","held"]);class Ms{values=[];index=new Map;scratch=new DataView(new ArrayBuffer(8));add(t){this.scratch.setFloat64(0,t,!0);const n=this.scratch.getBigUint64(0,!0).toString(16);let s=this.index.get(n);if(s===void 0){if(this.values.length>=Ue)throw new k(`more than ${Ue} different constants`);s=this.values.length,this.index.set(n,s),this.values.push(t)}return s}}class Ze{bytes=[];push(...t){this.bytes.push(...t)}}class xt{constructor(t,n=new Map,s=new Map,a=!1,r=0,i=[]){this.pool=t,this.names=n,this.constants=s,this.formula=a,this.rawLen=r,this.absent=new Set(i)}deps=new Set;absent;compile(t){const n=new Ze;if(this.emit(he(t),n,0)!==1)throw new Error("stack depth is not 1");return n.push(Cn),Uint8Array.from(n.bytes)}pushed(t){if(t+1>ze)throw new k(`expression needs more than ${ze} stack slots`);return t+1}constant(t,n,s,a){if(n&&t>=0&&t<=255)s.push(Mn,t);else{const r=this.pool.add(t);s.push($n,r&255,r>>8)}return this.pushed(a)}emit(t,n,s){switch(t.t){case"num":return this.constant(t.value,t.isInt,n,s);case"var":return this.variable(t,n,s);case"index":return this.indexed(t,n,s);case"unary":{const a=this.emit(t.operand,n,s);return t.op!=="+"&&n.push(t.op==="-"?Ln:t.op==="~"?Un:Hn),a}case"binary":{let a=this.emit(t.left,n,s);return a=this.emit(t.right,n,a),n.push(zn[t.op]),a-1}case"compare":{let a=t.left;for(let r=0;r<t.ops.length;r++){const i=t.rights[r];let o=this.emit(a,n,s);o=this.emit(i,n,o),n.push(jn[t.ops[r]]),s=o-1,r&&(n.push(Ve),s-=1),a=i}return s}case"bool":{s=this.emit(t.values[0],n,s);for(const a of t.values.slice(1))s=this.emit(a,n,s),n.push(t.op==="and"?Ve:Vn),s-=1;if(t.values.length===1)throw new k("empty boolean");return s}case"cond":return s=this.emit(t.test,n,s),s=this.emit(t.then,n,s),s=this.emit(t.other,n,s),n.push(qn),s-2;case"call":return this.call(t,n,s)}}variable(t,n,s){const a=t.name;if(t.lag)throw new k(`[${a}-${t.lag}] needs history`);if(this.formula&&a==="x")return n.push(Rn),this.pushed(s);if(this.formula&&a==="b")throw new k("'b' is a list of bytes: write b[0], b[1] ...");const r=this.names.get(a);if(r!==void 0)return this.deps.add(a),n.push(Dn,r),this.pushed(s);const i=this.constants.get(a);if(i!==void 0)return this.constant(i,!1,n,s);throw this.absent.has(a)?new Je(`'${a}' is OBD2-only: the handheld has no value for it`):new k(`unknown name '${a}'`)}indexed(t,n,s){if(!(this.formula&&t.name==="b"))throw new k(`'${t.name}' cannot be indexed`);let a=t.index;const r=a.t==="unary"&&a.op==="-";if(r&&a.t==="unary"&&(a=a.operand),a.t!=="num")throw new k("b[...] needs a constant index");let i=r?-Math.trunc(a.value):Math.trunc(a.value);if(i<0&&(i+=this.rawLen),!(i>=0&&i<255))throw new k("b[...] index out of range");return n.push(Nn,i),this.pushed(s)}call(t,n,s){const a=t.func;let r=t.args;if(a==="time")return n.push(On),this.pushed(s);if(a==="valid")return s=this.emit(r[0],n,s),n.push(Fn),s;if(a==="coalesce"){const l=[];for(const p of r){try{this.emit(p,new Ze,s)}catch(x){if(x instanceof Je)continue;throw x}l.push(p)}if(!l.length)throw new k("coalesce(): no argument has a value on the handheld");r=l,s=this.emit(r[0],n,s);for(const p of r.slice(1))s=this.emit(p,n,s),n.push(Kn),s-=1;return s}if($s.has(a))throw new k(`${a}() needs history`);if(!(a in oe))throw new k(`${a}() is not available on the handheld`);const[i,o]=Cs[a],h=r.length;if(h<i||o!==null&&h>o||h>255)throw new k(`${a}() takes another number of arguments`);const d=s;for(const l of r)s=this.emit(l,n,s);return n.push(Wn,oe[a],h),d+1}}function Rs(e,t,n,s){return new xt(t,new Map,n,!0,s).compile(e)}function et(e,t,n,s,a=[]){const r=new xt(t,n,s,!1,0,a);return[r.compile(e),r.deps]}class m extends Error{}const tt=["fast","medium","slow"],Ns={rpm:"fast",map:"fast",tps:"fast",inj:"fast",ign:"fast",o2:"medium",stft:"medium",ltft:"medium",vss:"medium",ect:"slow",iat:"slow",batt:"slow",baro:"slow"},Ds={baud:9600,cmdRead:32,requestLen:5,replyHeader:0,replyLenExtra:3,maxReadLen:16,initSequence:Uint8Array.of(104,106,245,175,191,179,178,193,219,179,233),initDelayS:.3,replyTimeoutS:.2,interRequestDelayS:.002,adaptiveTiming:!0,minReplyTimeoutS:.02,interByteTimeoutS:.05,maxInterRequestDelayS:.05,retries:1,turnaroundS:.002,rateFastHz:20,rateMediumHz:5,rateSlowHz:1},Os={baud:"baud",cmd_read:"cmdRead",request_len:"requestLen",reply_header:"replyHeader",reply_len_extra:"replyLenExtra",max_read_len:"maxReadLen",init_sequence:"initSequence",init_delay_s:"initDelayS",reply_timeout_s:"replyTimeoutS",inter_request_delay_s:"interRequestDelayS",adaptive_timing:"adaptiveTiming",min_reply_timeout_s:"minReplyTimeoutS",inter_byte_timeout_s:"interByteTimeoutS",max_inter_request_delay_s:"maxInterRequestDelayS",retries:"retries",turnaround_s:"turnaroundS",rate_fast_hz:"rateFastHz",rate_medium_hz:"rateMediumHz",rate_slow_hz:"rateSlowHz"},Y=/^[A-Za-z_][A-Za-z0-9_]*$/,Ls=new Set(["addr","length","formula","endian","label","units","min","max","decimals","rate","status","evidence","source","notes","absent"]);function Hs(e){const t=e.replace(/,/g," ").replace(/0x/g," ").replace(/0X/g," "),n=[];for(let s of t.split(/\s+/).filter(Boolean)){if(s.length%2&&(s="0"+s),!/^[0-9a-fA-F]*$/.test(s))throw new m(`bad hex ${s}`);for(let a=0;a<s.length;a+=2)n.push(parseInt(s.slice(a,a+2),16))}return Uint8Array.from(n)}function Q(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)&&!(e instanceof Date)}function B(e,t=""){return e==null?t:String(e)}function _t(e){const t=e.name;if(typeof t!="string"||!Y.test(t))throw new m(`bad channel name ${JSON.stringify(t)}`);const n=e.addr;if(typeof n!="number"||!Number.isInteger(n)||n<0||n>255)throw new m(`${t}: addr out of range`);const s=e.length??1;if(!Number.isInteger(s)||s<1||s>4||n+s>256)throw new m(`${t}: length must be 1-4 and stay below 0x100`);const a=e.kind??"value";if(a!=="value"&&a!=="flag")throw new m(`${t}: kind must be 'value' or 'flag'`);const r=B(e.rate).trim().toLowerCase()||Ns[t]||"slow";if(!tt.includes(r))throw new m(`${t}: rate must be one of ${tt.join(", ")}`);const i=e.endian??"big";if(i!=="big"&&i!=="little")throw new m(`${t}: endian must be 'big' or 'little'`);const o=B(e.status,"unverified");if(!["unverified","verified","suspect"].includes(o.toLowerCase()))throw new m(`${t}: status must be one of unverified, verified, suspect`);const h=e.formula??"x";if(typeof h!="string")throw new m(`${t}: formula must be text`);if(e.variants!==void 0){if(!Q(e.variants))throw new m(`${t}: variants must be a table`);for(const[l,p]of Object.entries(e.variants)){if(!Q(p))throw new m(`${t}: variants.${l} must be a table`);const x=Object.keys(p).filter(y=>!Ls.has(y)).sort();if(x.length)throw new m(`${t}: variants.${l} cannot set '${x[0]}'`)}}he(h);const d={name:t,addr:n,length:s,formula:h,label:B(e.label)||t,units:B(e.units),min:Number(e.min??0),max:Number(e.max??255),decimals:Number(e.decimals??0),kind:a,status:o,rate:r,endian:i,verified:o.toLowerCase()==="verified"};return a==="flag"&&(d.min=0,d.max=1,d.decimals=0),d}function Us(e,t,n,s){if(!n||n===s)return t;const a={...(e.variants??{})[n]??{}};return a.absent?null:(delete a.absent,"status"in a||(a.status="unverified"),delete a.evidence,_t({name:t.name,addr:t.addr,length:t.length,formula:t.formula,label:t.label,units:t.units,min:t.min,max:t.max,decimals:t.decimals,kind:t.kind,status:t.status,rate:t.rate,endian:t.endian,...a}))}function nt(e,t){if(t===void 0)return e;if(!Q(t))throw new m("[protocol] must be a table");const n={...e};for(const[s,a]of Object.entries(t)){const r=Os[s];if(!r)throw new m(`[protocol] unknown protocol setting: ${s}`);r==="initSequence"?n[r]=typeof a=="string"?Hs(a):Uint8Array.from(a):n[r]=a}return n}function st(e,t){const n=new Map;if(e===void 0)return n;if(!Q(e))throw new m(`${t} must be a table of name = number`);for(const[s,a]of Object.entries(e)){if(!Y.test(s))throw new m(`${t}: bad name '${s}'`);if(typeof a!="number")throw new m(`${t}: ${s} must be a number`);n.set(s,a)}return n}function Fs(e){if(typeof e.name!="string"||!Y.test(e.name))throw new m(`bad math channel name ${JSON.stringify(e.name)}`);if(typeof e.expr!="string"||!e.expr.trim())throw new m(`${e.name}: no expression`);const t=e.kind??"value",n={name:e.name,expr:e.expr,label:B(e.label)||e.name,units:B(e.units),min:Number(e.min??0),max:Number(e.max??100),decimals:Number(e.decimals??1),kind:t,enabled:e.enabled??!0};return t==="flag"&&(n.min=0,n.max=1,n.decimals=0),n}function ae(e){return e==null?null:Number(e)}function zs(e){if(typeof e.name!="string"||!Y.test(e.name))throw new m(`bad alarm name ${JSON.stringify(e.name)}`);const t=e.severity??"warn";if(t!=="warn"&&t!=="critical")throw new m(`alarm '${e.name}': severity must be 'warn' or 'critical'`);const n={name:e.name,channel:B(e.channel),low:ae(e.low),high:ae(e.high),rateLow:ae(e.rate_low),rateHigh:ae(e.rate_high),rateWindowMs:Number(e.rate_window_ms??500),when:B(e.when),clearWhen:B(e.clear_when),gate:B(e.gate),holdS:Number(e.hold_s??0),clearHoldS:Number(e.clear_hold_s??0),hysteresis:Number(e.hysteresis??0),severity:t,priority:e.priority===void 0||e.priority===null?t==="critical"?100:50:Number(e.priority),latching:!!(e.latching??!1),actions:e.actions===void 0?["tile","banner"]:[...e.actions],message:B(e.message),label:B(e.label)||e.name.replace(/_/g," "),enabled:e.enabled??!0},s=[n.low,n.high,n.rateLow,n.rateHigh];if(s.some(a=>a!==null)&&!n.channel)throw new m(`alarm '${n.name}': low/high/rate limits need a 'channel'`);if(s.every(a=>a===null)&&!n.when.trim())throw new m(`alarm '${n.name}': needs a limit (low, high, rate_low, rate_high) or 'when'`);return n}function at(e){return e.rateLow!==null||e.rateHigh!==null}function js(e,t,n){const s=new Map;for(const l of e)if(l.enabled){if(s.has(l.name))throw new m(`duplicate math channel '${l.name}'`);if(t.has(l.name))throw new m(`math channel '${l.name}' has the same name as a measured channel`);if(n.has(l.name))throw new m(`math channel '${l.name}' has the same name as a constant`);s.set(l.name,l)}const a=new Map;for(const[l,p]of s)a.set(l,[...Ps(p.expr)].filter(x=>s.has(x)).sort());const r=[],i=new Map,o=(l,p)=>{if(i.get(l)!==2){if(i.get(l)===1){const x=[...p.slice(p.indexOf(l)),l];throw new m("math channels refer to each other in a loop: "+x.join(" -> "))}i.set(l,1);for(const x of a.get(l))o(x,[...p,l]);i.set(l,2),r.push(l)}};for(const l of s.keys())o(l,[]);const h=new Set([...t,...s.keys()]),d=new Map;for(const l of r){const p=new Set;for(const y of bt(he(s.get(l).expr)))if(y.t==="var"&&!(n.has(y.name)&&!h.has(y.name))){if(!h.has(y.name))throw new m(`math channel '${l}': unknown name '${y.name}'`);p.add(y.name)}const x=new Set;for(const y of p)for(const u of d.get(y)??new Set([y]))x.add(u);d.set(l,x)}return{order:r,base:d}}const Vs=new Set(["schema","version","ecu","ecu_variant","base_variant","variants","ecu_id","protocol","constants","channel","math","alarm","obd2"]);function qs(e,t){let n;try{n=$t(e)}catch(f){throw new m(`address map: ${f.message}`)}const s=n.schema??1;if(!Number.isInteger(s)||s<1)throw new m("address map: schema must be a whole number");if(s>2)throw new m(`address map: written for map schema ${s}, this hondalog reads up to 2.`);if(s>=2){const f=Object.keys(n).filter(A=>!Vs.has(A)).sort();if(f.length)throw new m(`address map: unknown section or key '${f[0]}'`)}const a=n.channel??[],r=a.map(_t);if(!r.length)throw new m("address map: no [[channel]] entries");const i=r.map(f=>f.name),o=[...new Set(i.filter((f,A)=>i.indexOf(f)!==A))];if(o.length)throw new m(`address map: duplicate channel names ${o.sort().join(", ")}`);const h=n.variants??{};if(!Q(h))throw new m("address map: [variants] must hold one table per ECU");const d=Object.keys(h),l=B(n.base_variant)||(d[0]??""),p=B(n.ecu_variant||l),x=new Set;for(const f of a)for(const A of Object.keys(f.variants??{}))x.add(A);if(d.length){const f=[...new Set([...x,p,l])].filter(A=>!(A in h)).sort();if(f.length)throw new m(`address map: ECU variant '${f[0]}' is not listed under [variants]`)}else if(p&&!x.has(p)&&p!==l)throw new m(`address map: no ECU variant '${p}' in this map`);const y=p!==l?{...h[p]??{}}:{},u=[];if(a.forEach((f,A)=>{const C=Us(f,r[A],p,l);C&&u.push(C)}),!u.length)throw new m(`address map: variant '${p}' has no channels`);const _=nt(nt(Ds,n.protocol),y.protocol),b=st(n.constants,"address map: [constants]");for(const[f,A]of st(y.constants,`address map: [variants.${p}.constants]`))b.set(f,A);const D=new Set(i);for(const f of b.keys())if(D.has(f))throw new m(`address map: constant '${f}' has the same name as a channel`);const M=(n.obd2??[]).map(f=>{if(typeof f.name!="string"||!Y.test(f.name))throw new m(`bad obd2 channel name ${JSON.stringify(f.name)}`);if(!Number.isInteger(f.pid)||f.pid<=0||f.pid>255)throw new m(`${f.name}: pid must be a Mode 01 PID, 0x01-0xFF`);return{name:f.name,pid:f.pid,units:B(f.units),kind:f.kind??"value"}});for(const f of M)if(D.has(f.name))throw new m(`address map: obd2 channel '${f.name}' has the same name as a channel`);const E=(n.math??[]).map(Fs),H=(n.alarm??[]).map(zs),v=n.ecu_id??{},I=js(E,new Set([...u.map(f=>f.name),...M.map(f=>f.name)]),b),T={version:B(n.version??"unversioned"),ecu:B(y.description||n.ecu||""),variant:p,baseVariant:l,variants:d,channels:u,framing:_,ecuIdAddr:v.addr===void 0||v.addr===null?null:Number(v.addr),ecuIdLen:Math.trunc(Number(v.length??10)),constants:b,math:E,mathOrder:I.order,baseInputs:I.base,alarms:H,obd2:M,versionHash:"",text:e};return T.versionHash=Gs(T),T}function Ks(e,t){const n=e.channels.find(a=>a.name===t);if(n)return n.verified;const s=e.baseInputs.get(t);if(!s)return!1;for(const a of s){const r=e.channels.find(i=>i.name===a);if(!r||!r.verified)return!1}return!0}function Ws(e){if(Number.isNaN(e))return"NaN";if(!Number.isFinite(e))return e>0?"Infinity":"-Infinity";if(e===0)return Object.is(e,-0)?"-0.0":"0.0";const[t="",n="0"]=e.toExponential().split("e"),s=parseInt(n,10),a=t.startsWith("-"),r=t.replace("-","").replace(".",""),i=s+1;let o;return i<=-4||i>16?o=`${r.length>1?`${r[0]}.${r.slice(1)}`:r}e${s<0?"-":"+"}${String(Math.abs(s)).padStart(2,"0")}`:i<=0?o=`0.${"0".repeat(-i)}${r}`:i>=r.length?o=`${r}${"0".repeat(i-r.length)}.0`:o=`${r.slice(0,i)}.${r.slice(i)}`,(a?"-":"")+o}function P(e){return JSON.stringify(e)}function Gs(e){const t=[],n=e.channels.map(r=>`[${P(r.name)},${r.addr},${r.length},${P(r.endian)},${P(r.formula)},${P(r.units)},${P(r.kind)}]`);t.push(`"channels":[${n.join(",")}]`);const s=[...e.constants.entries()].sort((r,i)=>r[0]<i[0]?-1:r[0]>i[0]?1:0).map(([r,i])=>`[${P(r)},${Ws(i)}]`);t.push(`"constants":[${s.join(",")}]`);const a=e.math.filter(r=>r.enabled).map(r=>`[${P(r.name)},${P(r.expr)},${P(r.units)}]`);if(t.push(`"math":[${a.join(",")}]`),e.obd2.length){const r=e.obd2.map(i=>`[${P(i.name)},${i.pid},${P(i.units)},${P(i.kind)}]`);t.push(`"obd2":[${r.join(",")}]`)}return t.push(`"variant":${P(e.variant)}`),ht(ot(ye(`{${t.join(",")}}`))).slice(0,12)}const _r=`# hondalog handheld settings. Edit, save, restart the handheld.
# Lines that are missing or wrong fall back to the value shown here.
backend = auto          # usb: KKL cable on the USB socket.  uart: L9637D on the UART.  auto: usb
gps_baud = 9600         # 0 = no GPS
iso_fallback = 1        # try plain OBD2 (ISO 9141-2) when Honda reads stay unanswered
iso_after_s = 12        # ... for this long (an ISO session left open lasts 5 s)
drive_gap_s = 120       # ECU silent this long ends the drive
sync_ms = 1000          # the card is synced this often: the most a power cut can take
block_ms = 250          # a log block is closed after this long
prealloc_mb = 16        # space taken for a drive file at its start (about 3 hours); 0 = none
stall_pre_s = -1        # seconds kept before a stall; -1 = what the address map says (30)
stall_post_s = -1       # seconds after; -1 = the map's (10)
capture_files = 1       # also write CAPTURES/Cnnnnnn.HHD at a stall
sleep_after_s = 300     # sleep this long after the drive ended; 0 = never (use with a switched supply)
sleep_probe_s = 20      # asleep: wake this often and ask the ECU
usb_latency_ms = 1      # FTDI latency timer
utc_offset_min = 0      # clock on the screen only; files are UTC
serial = 1              # the link to the laptop on the USB-C port; 0 = off (plain log console)
serial_baud = 921600    # its speed; try 460800 if the laptop sees damaged frames
# rotate = 180          # display: 0 or 180 (upside down); unset = the firmware's built-in default
units = us              # screen: us (F, mph, mi, inHg, gal/h) or metric (C, km/h, kPa, L/h)
`;function Qs(){return{channels:[],math:[],alarms:[],skipped:[],coreBytes:0,totalBytes:0,mapHash:""}}function q(e,t,n){return $(rn.pack(e,0,t,n.length),n)}const re=e=>e===null?NaN:e;function rt(e,t){let n=NaN,s=NaN,a=NaN,r=NaN;for(const i of e){if(i.channel!==t)continue;const o=i.severity==="critical";i.low!==null&&(o?a=Number.isNaN(a)?i.low:Math.max(a,i.low):n=Number.isNaN(n)?i.low:Math.max(n,i.low)),i.high!==null&&(o?r=Number.isNaN(r)?i.high:Math.min(r,i.high):s=Number.isNaN(s)?i.high:Math.min(s,i.high))}return[n,s,a,r]}const ie=(e,t,n)=>Math.max(t,Math.min(n,Math.trunc(e)));function Ys(e,t,n,s=Qs()){const a=t??e.text??"",r=new Ms;let i=new Uint8Array(0);const o=e.constants,h=c=>{let S=qt(i,c);if(S<0&&(S=i.length,i=$(i,c)),S+c.length>65535)throw new m("the formulas do not fit a handheld map (64 KB of programs)");return[S,c.length]},d=e.channels;if(d.length>te)throw new m(`the handheld takes ${te} channels, the map has ${d.length}`);const l=[],p=new Map,x=e.alarms.filter(c=>c.enabled);for(const c of d){let S;try{S=Rs(c.formula,r,o,c.length)}catch(z){throw z instanceof k?new m(`${c.name}: formula '${c.formula}' cannot run on the handheld: ${z.message}`):z}const[K,N]=h(S);p.set(c.name,l.length),l.push([c.name,c.label,c.units,c.min,c.max,...rt(x,c.name),ie(c.decimals,0,9),c.verified?1:0,je[c.rate],c.kind==="flag"?yn:_n,c.addr,c.length,c.endian==="little"?1:0,0,K,N]),s.channels.push(c.name)}const y=e.obd2.map(c=>c.name);for(const c of e.mathOrder){const S=e.math.find(U=>U.name===c);let K;try{if(l.length>=te)throw new k(`no room: the handheld takes ${te} channels`);[K]=et(S.expr,r,p,o,y)}catch(U){if(U instanceof k){s.skipped.push(`math ${c}: ${U.message}`);continue}throw U}const[N,z]=h(K);p.set(c,l.length);const St=e.baseInputs.get(c)??new Set;let W=-1;for(const U of d)St.has(U.name)&&(W=Math.max(W,je[U.rate]));W<0&&(W=2),l.push([c,S.label,S.units,S.min,S.max,...rt(x,c),ie(S.decimals,0,9),Ks(e,c)?1:0,W,vn,0,0,0,0,N,z]),s.math.push(c)}const u=[];let _=0;for(const c of x){const S=[];try{if(u.length>=He)throw new k(`no room: the handheld takes ${He} alarms`);if(c.channel&&!p.has(c.channel))throw new k(`its channel '${c.channel}' is not on the handheld`);if(at(c)&&_>=Fe)throw new k(`no room: the handheld takes ${Fe} rate alarms`);for(const N of[c.when,c.clearWhen,c.gate])if(N.trim()){const[z]=et(N,r,p,o,y);S.push(...h(z))}else S.push(0,0)}catch(N){if(N instanceof k){s.skipped.push(`alarm ${c.name}: ${N.message}`);continue}throw N}_+=at(c)?1:0;const K=(c.latching?kn:0)|(c.low!==null?An:0)|(c.high!==null?Sn:0)|(c.rateLow!==null?Bn:0)|(c.rateHigh!==null?In:0)|(c.actions.includes("marker")?En:0)|(c.actions.includes("capture")?Tn:0)|(c.actions.includes("tile")?Pn:0);u.push(hn.pack(V(c.name,16),V(c.label,24),c.channel?p.get(c.channel)??-1:-1,c.severity==="critical"?2:1,K,ie(c.priority||0,0,255),new Uint8Array(3),re(c.low),re(c.high),c.hysteresis,c.holdS,c.clearHoldS,re(c.rateLow),re(c.rateHigh),c.rateWindowMs,...S)),s.alarms.push(c.name)}const b=e.framing;if(b.requestLen!==5)throw new m("the handheld only sends 5-byte read requests (protocol.request_len)");if(b.initSequence.length>16)throw new m("protocol.init_sequence is longer than 16 bytes");const D=new Uint8Array(16);D.set(b.initSequence);const M=ln.pack(b.baud,b.cmdRead,b.requestLen,b.replyHeader,b.replyLenExtra,Math.min(b.maxReadLen,xn),b.adaptiveTiming?1:0,ie(b.retries,0,5),b.initSequence.length,D,new Uint8Array(3),b.initDelayS,b.replyTimeoutS,b.interRequestDelayS,b.minReplyTimeoutS,b.interByteTimeoutS,b.maxInterRequestDelayS,b.turnaroundS,b.rateFastHz,b.rateMediumHz,b.rateSlowHz),E={rpm_run:400,rpm_zero:50,link_down_s:1,pre_s:30,post_s:10,rpm_channel:"rpm"},H=un.pack(E.rpm_run,E.rpm_zero,E.link_down_s,E.pre_s,E.post_s,p.get(String(E.rpm_channel))??-1,0),v=on.pack(V(e.version,48),V(e.variant,12),e.ecuIdAddr===null?-1:e.ecuIdAddr,e.ecuIdAddr!==null?Math.min(10,e.ecuIdLen):0,0),I=$(...l.map(c=>cn.pack(V(c[0],16),V(c[1],20),V(c[2],8),...c.slice(3)))),T=new g(`<${r.values.length}d`).pack(...r.values),f=$(q(dn,1,v),q(mn,1,M),q(fn,r.values.length,T),q(pn,l.length,I),q(gn,0,i),q(wn,u.length,$(...u)),q(bn,1,H)),A=we.size+f.length;if(A>Le)throw new m(`the compiled map is ${A} bytes; the handheld reads ${Le}`);const C=ye(a),At=C.length?ot(C):new Uint8Array(32),Ie=new Uint8Array(12);Ie.set(ye(e.versionHash).subarray(0,12));const Ee=c=>we.pack(sn,an,we.size,A,c,Ie,At,C.length),ue=$(Ee(Ne($(Ee(0),f))),f);s.coreBytes=ue.length,s.mapHash=e.versionHash;const Te=C.length?$(ue,C,new g("<I").pack(Ne(C))):ue;return s.totalBytes=Te.length,Te}function yr(e,t,n,s){return Ys(qs(e),e,n,s)}const yt="hondalog.cable",ke={ecuPort:"",cydPort:"",baud:0,protocol:"auto",simWhenNoCable:!1};function Xs(){try{const e=JSON.parse(globalThis.localStorage?.getItem(yt)??"{}");return{...ke,...e}}catch{return{...ke}}}const Js=it()((e,t)=>({...Xs(),set:n=>{e(n);const{set:s,reset:a,...r}={...t(),...n};try{globalThis.localStorage?.setItem(yt,JSON.stringify(r))}catch{}},reset:()=>t().set({...ke})}));function vr(){const{set:e,reset:t,...n}=Js.getState();return n}const vt="hondalog.storage",Zs={maxTotalMb:0,maxAgeDays:0,maxDrives:0};function ea(){try{const e=JSON.parse(globalThis.localStorage?.getItem(vt)??"{}"),t=n=>typeof n=="number"&&Number.isFinite(n)&&n>0?n:0;return{maxTotalMb:t(e.maxTotalMb),maxAgeDays:t(e.maxAgeDays),maxDrives:t(e.maxDrives)}}catch{return{...Zs}}}const ta=it()((e,t)=>({...ea(),set:n=>{e(n);const{set:s,...a}={...t(),...n};try{globalThis.localStorage?.setItem(vt,JSON.stringify(a))}catch{}}}));function na(e){const t={...e.maxTotalMb>0?{maxTotalMb:e.maxTotalMb}:{},...e.maxAgeDays>0?{maxAgeDays:e.maxAgeDays}:{},...e.maxDrives>0?{maxDrives:e.maxDrives}:{}};return Object.keys(t).length?t:null}function kr(){const{set:e,...t}=ta.getState();return na(t)}let Ae={},kt=0;const Se=new Set;function Ar(e){Ae={...Ae,...e},kt++;for(const t of Se)t()}function Sr(){return Ae}function Br(e){return Se.add(e),()=>{Se.delete(e)}}function Ir(){return kt}export{Ra as $,mr as A,ba as B,pt as C,er as D,Aa as E,dr as F,dt as G,xr as H,fr as I,ts as J,Ia as K,Fa as L,Ya as M,za as N,Ea as O,Xa as P,rs as Q,Wa as R,br as S,pr as T,Ua as U,Va as V,Ka as W,qa as X,ur as Y,sr as Z,La as _,xa as a,ir as a0,Na as a1,or as a2,Da as a3,lr as a4,Oa as a5,cr as a6,Ha as a7,nr as a8,ja as a9,Sr as aA,Js as aB,oa as aC,Zn as aa,es as ab,Qn as ac,yr as ad,wa as ae,ga as af,ra as ag,vr as ah,kr as ai,Ar as aj,ca as ak,ia as al,la as am,ys as an,gr as ao,_r as ap,Kt as aq,fa as ar,wr as as,Gt as at,ge as au,pa as av,ta as aw,na as ax,Br as ay,Ir as az,Ba as b,Sa as c,hr as d,$ as e,ha as f,Ne as g,ma as h,ua as i,Za as j,Pa as k,Ca as l,rr as m,Ma as n,$a as o,ar as p,Ta as q,Ja as r,_a as s,tr as t,da as u,ya as v,Ga as w,va as x,Qa as y,ka as z};
//# sourceMappingURL=deps-BTG8Ez2F.js.map
