const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/lib-L6dyFXCf.js","assets/index-DztEZuEk.js","assets/index-BfGNun7I.css"])))=>i.map(i=>d[i]);
import{y as Pt,v as ee,u as Ce,s as b,ah as Me,T as U,a9 as $t,J as ut}from"./index-DztEZuEk.js";import{u as Ct,z as Re,C as ge,N as we,m as te,B as Mt,K as Rt,L as Nt,O as Dt,Q as Ne,R as De,p as Ot,s as dt}from"./MapView-C4SilLif.js";const ha=`# hondalog address map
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
`;function ua(e,t){const n=[],s=new Set;let a=0;const r=()=>{a++,s.forEach(i=>i())};return e.subscribe(i=>{n.unshift({t:i.t,kind:i.kind,name:i.name,severity:i.severity,message:i.message}),n.length=Math.min(n.length,50),r()}),{rows:()=>e.statuses().map(i=>({name:i.name,label:i.rule.label||i.name,severity:i.severity,state:i.state,acknowledged:i.acknowledged,message:i.message,value:i.value,raisedAt:i.raisedAt,count:i.count,unverified:i.unverified,channel:i.rule.channel})),log:()=>n,acknowledge:(i=null)=>{e.acknowledge(i??null,t()),r()},subscribe:i=>(s.add(i),()=>s.delete(i)),revision:()=>a,now:t}}function Lt(e){const t=[],n=e.channel||"";e.low!==void 0&&e.low!==null&&t.push(`${n} < ${e.low}`),e.high!==void 0&&e.high!==null&&t.push(`${n} > ${e.high}`),e.rate_low!==void 0&&e.rate_low!==null&&t.push(`${n} falls faster than ${e.rate_low}/s`),e.rate_high!==void 0&&e.rate_high!==null&&t.push(`${n} rises faster than ${e.rate_high}/s`),e.when&&t.push(String(e.when));let s=t.join(" or ")||"(no condition)";return e.hold_s&&(s+=` for ${e.hold_s} s`),e.gate&&(s+=` while ${e.gate}`),s}const Ht=[["■","filled square: link up, data flowing","ok"],["□","hollow square: off or not connected","plain"],["◐","half circle: working on it","plain"],["○","ring: stall catcher armed","plain"],["▲","triangle + yellow band: warning limit","warn"],["⯃","octagon + filled tile: alarm limit","alarm"],["┆","dashed box: address is a guess","guess"]],Oe=e=>e==="critical"?2:1,Le=e=>e===2?"⯃":"▲";function da(e){const t=Ct(),n=Pt(),s=e.source;ee.useSyncExternalStore(u=>s?s.subscribe(u):()=>{},()=>s?s.revision():0);const a=Ce(u=>u.alarms),r=Ce(u=>u.acknowledgeAlarms),i=ee.useMemo(()=>Re(e.mapText).map?.alarms??[],[e.mapText]),[,c]=ee.useState(0);ee.useEffect(()=>{const u=setInterval(()=>c(w=>w+1),1e3);return()=>clearInterval(u)},[]);const h=s?s.rows():a.map(u=>({name:u.name,label:u.name,severity:u.level==="alarm"?"critical":"warn",state:"active",acknowledged:u.acked,message:u.message,value:null,raisedAt:null,count:1,unverified:!1,channel:u.channel??""})),m=h.filter(u=>u.state==="active"||u.state==="latched").sort((u,w)=>+(w.severity==="critical")-+(u.severity==="critical")||(w.raisedAt??0)-(u.raisedAt??0)),o=s?.log()??[],p=s?.now()??0,y=()=>{s&&s.acknowledge(null),r()},v=m.some(u=>!u.acknowledged),S=u=>u<90?`${u.toFixed(0)} s ago`:`${(u/60).toFixed(0)} min ago`,$={display:"flex",gap:12,alignItems:"center",minHeight:n.hit,boxSizing:"border-box",padding:"4px 12px",fontSize:U.body},x={...te,fontWeight:700,letterSpacing:"-0.02em",whiteSpace:"nowrap"},C={height:n.touch?n.hit:30,padding:"4px 8px",boxSizing:"border-box"},T={padding:"4px 8px 6px",fontSize:U.label,fontWeight:800,letterSpacing:"0.07em",color:t.fg2,borderBottom:`1px solid ${t.rule}`},B={display:"inline-flex",alignItems:"center",gap:6,padding:"2px 9px",fontSize:U.label,fontWeight:800,whiteSpace:"nowrap"},D=u=>u.kind==="cleared"?t.ok:u.kind==="acknowledged"?t.comment:u.severity==="critical"?t.alarm:t.warn,_=n.touch?34:26;return b.jsxs("div",{style:{display:"grid",gridTemplateColumns:"minmax(0, 1fr) 380px",gap:n.gap,alignItems:"start"},children:[b.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:n.gap,minWidth:0},children:[b.jsxs(ge,{title:"Alarm list · live, newest first",right:b.jsx(Mt,{kind:v?"primary":"normal",disabled:!v,onClick:y,children:"Acknowledge (Esc)"}),children:[m.length===0&&o.length===0&&b.jsx(we,{children:"Nothing yet. Warnings and alarms appear here as they happen."}),m.map(u=>{const w=Oe(u.severity),d=Me(t,w);return b.jsxs("div",{"data-testid":"alarm-active","data-level":w,style:{...$,marginBottom:2,background:d.bg,color:d.ink,borderLeft:`5px solid ${d.rail}`,fontWeight:700},children:[b.jsx("span",{style:{fontSize:n.touch?26:20,lineHeight:1,width:28,textAlign:"center"},children:Le(w)}),b.jsx("span",{style:{fontWeight:800,letterSpacing:"0.06em",width:70},children:w===2?"ALARM":"WARN"}),b.jsxs("span",{style:{flex:1,minWidth:0},children:[u.message||u.label,u.unverified?" (unverified input)":""]}),b.jsxs("span",{style:x,children:[u.state==="latched"?"latched":"active",u.acknowledged?" · ack":""]})]},`a-${u.name}`)}),o.map((u,w)=>b.jsxs("div",{style:{...$,borderLeft:`5px solid ${D(u)}`,borderBottom:`1px solid ${t.line}`,fontWeight:600},children:[b.jsx("span",{style:{fontSize:U.label,fontWeight:800,letterSpacing:"0.06em",width:132},children:u.kind.toUpperCase()}),b.jsxs("span",{style:{flex:1,minWidth:0},children:[u.name,": ",u.message]}),b.jsx("span",{style:{...x,color:t.fg2},children:S(Math.max(0,p-u.t))})]},`l-${w}`))]}),b.jsxs(ge,{title:`Rules · from the address map (${i.length})`,children:[i.length===0?b.jsxs(we,{children:["The map has no [[alarm]] rules",Re(e.mapText).map?"":" (it does not load)","."]}):b.jsxs("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:U.label},children:[b.jsx("thead",{children:b.jsxs("tr",{style:{textAlign:"left"},children:[b.jsx("th",{style:T,children:"RULE"}),b.jsx("th",{style:T,children:"CONDITION"}),b.jsx("th",{style:T,children:"LEVEL"}),b.jsx("th",{style:T,children:"LATCH"}),b.jsx("th",{style:T,children:"STATE"})]})}),b.jsx("tbody",{children:i.map(u=>{const w=h.find(Z=>Z.name===u.name),d=Oe(u.severity),k=Me(t,d),I=u.enabled===!1,j=!I&&!!w&&(w.state==="active"||w.state==="latched"),G=!I&&w?.state==="pending";return b.jsxs("tr",{"data-level":j?d:void 0,style:{borderBottom:`1px solid ${t.line}`,opacity:I?.5:1},children:[b.jsx("td",{style:{...C,...te,fontSize:U.body,fontWeight:800,borderLeft:`5px solid ${j?k.bg:"transparent"}`},children:u.name}),b.jsx("td",{style:{...C,...te,fontWeight:600},children:Lt(u)}),b.jsx("td",{style:C,children:b.jsxs("span",{style:{...B,padding:"0 7px",border:`2px solid ${k.bg}`,...j?{background:k.bg,color:k.ink}:{color:t.fg}},children:[b.jsx("span",{"aria-hidden":!0,style:{fontSize:U.body,lineHeight:1},children:Le(d)}),d===2?"alarm":"warn"]})}),b.jsx("td",{style:{...C,fontWeight:700},children:u.latching?"yes":""}),b.jsx("td",{style:C,children:b.jsx("span",{style:{...B,...x,padding:j||G?"2px 9px":"2px 0",...j?{background:k.bg,color:k.ink}:G?{border:`2px dashed ${k.bg}`}:{color:w&&!I?t.fg:t.fg2}},children:I?"off":w?`${w.state}${w.count?` · ${w.count}×`:""}`:"—"})})]},u.name)})})]}),b.jsx(we,{children:"Rules live in the address map ([[alarm]]): edit them on F7 Bytes > Address map. A rule that reads an unverified address says so."})]})]}),b.jsx(ge,{title:"Shape key",children:Ht.map(([u,w,d])=>b.jsxs("div",{style:{display:"flex",gap:12,alignItems:"center",minHeight:Math.max(_+6,n.touch?44:32),fontSize:U.label,fontWeight:700},children:[b.jsx("span",{style:{...te,width:_,height:_,flexShrink:0,boxSizing:"border-box",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:n.touch?20:16,fontWeight:800,lineHeight:1,...d==="alarm"?{background:t.alarm,color:t.onAlarm}:d==="warn"?{background:t.warn,color:t.onWarn}:d==="guess"?{border:`2px dashed ${t.unverified}`,color:t.unverified}:{background:t.sunk,color:d==="ok"?t.ok:t.fg}},children:u}),w]},w))})]})}const mt=()=>typeof window>"u"?void 0:window,zt=["downloading","checking","confirm","installing"];function Ut(e,t){let n;try{n=JSON.parse(t)}catch{return null}return e==="state"&&typeof n.state=="string"&&zt.includes(n.state)?{kind:e,state:n.state}:e==="progress"&&typeof n.done=="number"?{kind:e,done:n.done,total:typeof n.total=="number"?n.total:-1}:e==="error"?{kind:e,message:String(n.message??"the update failed")}:null}function ma(e=mt()){const t=e?.HondalogAndroid;return!e||!t||typeof t.updateStart!="function"?null:{start(n,s,a){e.__hondalogUpdate=(r,i)=>{const c=Ut(r,i);c&&a(c)},t.updateStart(n,s)}}}function fa(e=mt()){try{const t=e?.HondalogAndroid?.storageInfo?.(),n=t?JSON.parse(t).free:null;return typeof n=="number"&&Number.isFinite(n)?n:null}catch{return null}}const Ft=Uint32Array.from([1732584193,4023233417,2562383102,271733878,3285377520]),jt=Math.pow(2,32),Vt=Array.from({length:64},(e,t)=>Math.floor(jt*Math.abs(Math.sin(t+1)))),ne=Ft.slice(0,4),be=new Uint32Array(16);class qt extends Nt{constructor(){super(64,16,8,!0),this.A=ne[0]|0,this.B=ne[1]|0,this.C=ne[2]|0,this.D=ne[3]|0}get(){const{A:t,B:n,C:s,D:a}=this;return[t,n,s,a]}set(t,n,s,a){this.A=t|0,this.B=n|0,this.C=s|0,this.D=a|0}process(t,n){for(let c=0;c<16;c++,n+=4)be[c]=t.getUint32(n,!0);let{A:s,B:a,C:r,D:i}=this;for(let c=0;c<64;c++){let h,m,o;c<16?(h=De(a,r,i),m=c,o=[7,12,17,22]):c<32?(h=De(i,a,r),m=(5*c+1)%16,o=[5,9,14,20]):c<48?(h=a^r^i,m=(3*c+5)%16,o=[4,11,16,23]):(h=r^(a|~i),m=7*c%16,o=[6,10,15,21]),h=h+s+Vt[c]+be[m],s=i,i=r,r=a,a=a+Dt(h,o[c%4])}s=s+this.A|0,a=a+this.B|0,r=r+this.C|0,i=i+this.D|0,this.set(s,a,r,i)}roundClean(){Ne(be)}destroy(){this.set(0,0,0,0),Ne(this.buffer)}}const Wt=Rt(()=>new qt),He={x:1,B:1,b:1,H:2,h:2,I:4,i:4,Q:8,q:8,f:4,d:8,s:1};class g{constructor(t){this.format=t;const n=t.replace(/^[<=]/,""),s=/(\d*)([xBbHhIiQqfds])/g;let a,r=0,i=0;for(;(a=s.exec(n))!==null;){i+=a[0].length;const c=a[1]?parseInt(a[1],10):1,h=a[2];if(h==="s"||h==="x")this.items.push({code:h,count:c,size:c}),r+=c;else{for(let m=0;m<c;m++)this.items.push({code:h,count:1,size:He[h]});r+=He[h]*c}}if(i!==n.length)throw new Error(`bad struct format ${t}`);this.size=r}size;items=[];pack(...t){const n=new Uint8Array(this.size);return this.packInto(n,0,...t),n}packInto(t,n,...s){const a=new DataView(t.buffer,t.byteOffset,t.byteLength);let r=n,i=0;for(const c of this.items){if(c.code==="x"){r+=c.size;continue}const h=s[i++];if(h===void 0)throw new Error(`struct ${this.format}: too few values`);switch(c.code){case"s":{const m=h;t.set(m.subarray(0,c.count),r);break}case"B":a.setUint8(r,Number(h)&255);break;case"b":a.setInt8(r,Number(h));break;case"H":a.setUint16(r,Number(h)&65535,!0);break;case"h":a.setInt16(r,Number(h),!0);break;case"I":a.setUint32(r,Number(BigInt.asUintN(32,se(h))),!0);break;case"i":a.setInt32(r,Number(BigInt.asIntN(32,se(h))),!0);break;case"Q":a.setBigUint64(r,BigInt.asUintN(64,se(h)),!0);break;case"q":a.setBigInt64(r,BigInt.asIntN(64,se(h)),!0);break;case"f":a.setFloat32(r,Number(h),!0);break;case"d":a.setFloat64(r,Number(h),!0);break}r+=c.size}if(i!==s.length)throw new Error(`struct ${this.format}: ${s.length} values for ${i} fields`)}unpack(t,n=0){if(t.length-n<this.size)throw new Error(`struct ${this.format}: needs ${this.size} bytes`);const s=new DataView(t.buffer,t.byteOffset,t.byteLength),a=[];let r=n;for(const i of this.items){switch(i.code){case"x":break;case"s":a.push(t.slice(r,r+i.count));break;case"B":a.push(s.getUint8(r));break;case"b":a.push(s.getInt8(r));break;case"H":a.push(s.getUint16(r,!0));break;case"h":a.push(s.getInt16(r,!0));break;case"I":a.push(s.getUint32(r,!0));break;case"i":a.push(s.getInt32(r,!0));break;case"Q":a.push(Number(s.getBigUint64(r,!0)));break;case"q":a.push(Number(s.getBigInt64(r,!0)));break;case"f":a.push(s.getFloat32(r,!0));break;case"d":a.push(s.getFloat64(r,!0));break}r+=i.size}return a}*iter(t){for(let n=0;n+this.size<=t.length;n+=this.size)yield this.unpack(t,n)}}function se(e){if(typeof e=="bigint")return e;const t=Number(e);return BigInt(Number.isFinite(t)?Math.trunc(t):0)}const Kt=(()=>{const e=new Uint32Array(256);for(let t=0;t<256;t++){let n=t;for(let s=0;s<8;s++)n=n&1?3988292384^n>>>1:n>>>1;e[t]=n>>>0}return e})();function ze(e,t=0){let n=(t^4294967295)>>>0;for(let s=0;s<e.length;s++)n=Kt[(n^e[s])&255]^n>>>8;return(n^4294967295)>>>0}const Gt=(()=>{const e=new Uint16Array(256);for(let t=0;t<256;t++){let n=t<<8;for(let s=0;s<8;s++)n=n&32768?(n<<1^4129)&65535:n<<1&65535;e[t]=n}return e})();function Pe(e,t=65535){let n=t&65535;for(let s=0;s<e.length;s++)n=n<<8&65535^Gt[(n>>8^e[s])&255];return n}const Ae=new TextEncoder,ft=new TextDecoder("utf-8");function Se(e){return Ae.encode(e)}function Qt(e){return ft.decode(e)}function pa(e){const t=new Uint8Array(e.length);for(let n=0;n<e.length;n++){const s=e.charCodeAt(n);t[n]=s<128?s:63}return t}function xe(e){const t=e.indexOf(0);return ft.decode(t<0?e:e.subarray(0,t))}function q(e,t){let n=Array.from(e),s=Ae.encode(e);for(;s.length>t-1;)n=n.slice(0,-1),s=Ae.encode(n.join(""));const a=new Uint8Array(t);return a.set(s),a}function R(...e){let t=0;for(const a of e)t+=a.length;const n=new Uint8Array(t);let s=0;for(const a of e)n.set(a,s),s+=a.length;return n}function Yt(e,t,n=0){if(t.length===0)return n<=e.length?n:-1;const s=t[0],a=e.length-t.length;e:for(let r=Math.max(0,n);r<=a;r++)if(e[r]===s){for(let i=1;i<t.length;i++)if(e[r+i]!==t[i])continue e;return r}return-1}function pt(e){let t="";for(const n of e)t+=n.toString(16).padStart(2,"0");return t}class de{buf=new Uint8Array(256);start=0;end=0;get length(){return this.end-this.start}push(t){if(this.end+t.length>this.buf.length){const n=this.end-this.start,s=Math.max(this.buf.length,(n+t.length)*2),a=new Uint8Array(s);a.set(this.buf.subarray(this.start,this.end)),this.buf=a,this.start=0,this.end=n}this.buf.set(t,this.end),this.end+=t.length}pushByte(t){this.push(Uint8Array.of(t))}take(){const t=this.buf.slice(this.start,this.end);return this.start=this.end=0,t}shift(t){const n=Math.min(t,this.length),s=this.buf.slice(this.start,this.start+n);return this.start+=n,this.start===this.end&&(this.start=this.end=0),s}view(){return this.buf.subarray(this.start,this.end)}clear(){this.start=this.end=0}}const F="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",ae=(()=>{const e=new Int16Array(256).fill(-1);for(let t=0;t<64;t++)e[F.charCodeAt(t)]=t;return e})();function ga(e){let t="",n=0;for(;n+2<e.length;n+=3){const s=e[n]<<16|e[n+1]<<8|e[n+2];t+=F[s>>18]+F[s>>12&63]+F[s>>6&63]+F[s&63]}if(n<e.length){const s=e[n]<<16|(e[n+1]??0)<<8;t+=F[s>>18]+F[s>>12&63]+(n+1<e.length?F[s>>6&63]:"=")+"="}return t}function wa(e){if(e.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(e))return null;const t=e.endsWith("==")?2:e.endsWith("=")?1:0,n=e.length/4*3-t,s=new Uint8Array(n);let a=0;for(let r=0;r<e.length;r+=4){const i=ae[e.charCodeAt(r)],c=ae[e.charCodeAt(r+1)],h=e[r+2]==="="?0:ae[e.charCodeAt(r+2)],m=e[r+3]==="="?0:ae[e.charCodeAt(r+3)];if(i<0||c<0||h<0||m<0||e[r+2]==="="&&e[r+3]!=="="||(e[r+2]==="="||e[r+3]==="=")&&r+4!==e.length)return null;const o=i<<18|c<<12|h<<6|m;a<n&&(s[a++]=o>>16),a<n&&(s[a++]=o>>8&255),a<n&&(s[a++]=o&255)}return s}function ba(e){return(e>>>0).toString(16).toUpperCase().padStart(8,"0")}const ye="ESP32-S3",Xt=460800,Ue=115200,Jt=115200,xa=[115200,230400,460800,921600];class H extends Error{}function ya(e){return e.pct===null||e.pct<=0||e.pct>=100||e.elapsed<2?null:e.elapsed*(100-e.pct)/e.pct}const N=(e,t=null,n=0,s=0,a="",r=0)=>({stage:e,pct:t,written:n,total:s,text:a,elapsed:r});function Zt(e,t="image"){if(e.length<36864||e[0]!==233)throw new H(`${t} is not an ESP32 firmware image`);if(e[32768]!==170||e[32769]!==80)throw new H(`${t} has no partition table at 0x8000: it is an app-only image. Use the merged image (scripts/build-firmware.sh handheld, or idf.py merge_bin), which is written at 0x0.`);if(e.length>16*1024*1024)throw new H(`${t} is ${Math.floor(e.length/1048576)} MB: more than the board's flash`);return e}const gt=/Writing at 0x([0-9a-fA-F]+)/,en=/(\d+(?:\.\d+)?)\s*%/,tn=/(\d+(?:\.\d+)?)\s*(kB|KB|MB|GB|B)?\s*\/\s*(\d+(?:\.\d+)?)\s*(kB|KB|MB|GB|B|bytes)?/,Fe={B:1,bytes:1,kB:1024,KB:1024,MB:1048576,GB:1073741824},nn=[[/Connecting/,"Connecting to the board"],[/Chip is|Chip type|Detecting chip/,"Chip found"],[/Uploading stub|Running stub|Stub running/,"Starting the flasher"],[/Changing baud ?rate|Changed\b/,"Changing speed"],[/Configuring flash size|Flash will be erased|Flash params set/,"Preparing the flash"],[/Compressed \d+ bytes/,"Erasing and writing"],[/Hash of data verified/,"Verified"],[/Hard resetting|Staying in the bootloader|Leaving/,"Resetting the board"]],sn=/(A fatal error occurred: .*)/;function an(e,t){if(e=e.trim(),!e)return null;if(gt.test(e)){const a=en.exec(e);if(a){const r=Math.min(100,parseFloat(a[1]));let i=t.total??0,c=Math.trunc(i*r/100);if(!i){const h=tn.exec(e.slice(a.index+a[0].length));if(h){const m=Fe[h[4]||h[2]||"B"]??1,o=Fe[h[2]||h[4]||"B"]??1;c=Math.trunc(parseFloat(h[1])*o),i=Math.trunc(parseFloat(h[3])*m),t.total=i}}return N("Writing firmware",r,c,i,e)}return N("Writing firmware",null,0,t.total??0,e)}const n=sn.exec(e);if(n)return t.fatal=n[1],N("Failed",null,0,0,n[1]);const s=/Chip is ([A-Za-z0-9-]+)/.exec(e)??/Chip type:\s+([A-Za-z0-9-]+)/.exec(e);s&&(t.chip=s[1]);for(const[a,r]of nn)if(a.test(e))return N(r,null,0,t.total??0,e);return null}function _a(e){return async(t,n)=>{const s=await $t(()=>import("./lib-L6dyFXCf.js"),__vite__mapDeps([0,1,2])),a=new s.Transport(e,!1);return{loader:new s.ESPLoader({transport:a,baudrate:t,romBaudrate:Jt,terminal:n}),disconnect:async()=>{try{await a.disconnect()}catch{}}}}}function rn(e){let t="";for(let n=0;n<e.length;n+=32768)t+=String.fromCharCode(...e.subarray(n,n+32768));return t}function on(e){const t=new Uint8Array(e.length);for(let n=0;n<e.length;n++)t[n]=e.charCodeAt(n)&255;return t}async function va(e,t,n={}){const s=Zt(e),a=n.now??(()=>Date.now()/1e3),r=n.onProgress??(()=>{}),i=n.address??0,c=n.baud??Xt,h=n.fallback===!1||c===Ue?[c]:[c,Ue],m=a(),o=[];r(N("Starting esptool",null,0,s.length));let p=null;for(let y=0;y<h.length;y++){const v=h[y],S={total:s.length};let $="";const x=_=>{o.push(_),n.onLine&&!gt.test(_)&&n.onLine(_.trimEnd());const u=an(_,S);u!==null&&(u.elapsed=a()-m,r(u))},C={clean:()=>{},write:_=>{$+=_;const u=$.split(/\r\n|\r|\n/);$=u.pop()??"";for(const w of u)w&&x(w)},writeLine:_=>{const u=$+_;$="";for(const w of u.split(/\r\n|\r|\n/))w&&x(w)}},T=()=>{if(n.cancelled?.())throw new H("cancelled: the board may have a half-written image. Flash it again.")};let B=null,D=!1;try{T(),B=await t(v,C);const _=B.loader;r(N("Connecting to the board",null,0,s.length,`${v} baud`,a()-m)),await _.main("default_reset");const u=_.chip?.CHIP_NAME??S.chip??"";if(u!==ye)throw new H(`This chip is ${u||"unknown"}, not ${ye}. This firmware is for the CYD's ${ye}: nothing was written.`);return T(),D=!0,await _.writeFlash({fileArray:[{data:rn(s),address:i}],flashSize:"keep",flashMode:"keep",flashFreq:"keep",eraseAll:!1,compress:!0,reportProgress:(w,d,k)=>{T();const I=k?Math.min(100,100*d/k):0;r(N("Writing firmware",I,Math.trunc(s.length*I/100),s.length,"",a()-m))},calculateMD5Hash:w=>pt(Wt(on(w)))}),r(N("Verified",100,s.length,s.length,"",a()-m)),r(N("Resetting the board",null,s.length,s.length,"",a()-m)),await _.hardReset(),r(N("Done",100,s.length,s.length,"The board is running the new firmware.",a()-m)),o}catch(_){if(p=_,_ instanceof H)throw _;y+1<h.length&&r(N("Changing speed",null,0,s.length,`${v} baud failed${D?" while writing":""}: trying ${h[y+1]}`,a()-m))}finally{await B?.disconnect()}}throw ln(p,o)}function ln(e,t){const n=String(e?.message??e??""),s=t.join(" ")+" "+n;return/Failed to connect|No serial data received|Wrong boot mode|Couldn't sync|not in download mode/i.test(s)?new H("the board did not enter its bootloader. Hold BOOT, tap RESET, release BOOT, and try again."+(n?` (${n})`:"")):/Could not open|Permission denied|Resource busy|busy|already open|NetworkError/i.test(s)?new H("the serial port is in use or not allowed: close other programs that have it open. "+n):new H(n||"esptool failed")}const cn=1347242056,hn=1,je=32768,_e=new g("<IHHII12s32sI"),un=new g("<BBHI"),dn=new g("<48s12shBB"),mn=new g("<IBBhBBBBB16s3s10d"),fn=new g("<16s20s8s6fBBBBBBBBHH"),pn=new g("<16s24shBBB3s8f6H"),gn=new g("<5fhH"),wn=1,bn=2,xn=3,yn=4,_n=5,vn=6,kn=7,re=64,Ve=24,qe=256,We=4,An=64,Ke=32,Sn=0,Bn=1,In=2,Ge={fast:0,medium:1,slow:2},En=1,Tn=2,Pn=4,$n=8,Cn=16,Mn=32,Rn=64,Nn=128,Dn=0,On=1,Ln=2,Hn=3,zn=4,Un=5,Fn=6,jn=16,Vn=17,qn=18,Wn=19,Kn={"+":32,"-":33,"*":34,"/":35,"//":36,"%":37,"**":38,"&":39,"|":40,"^":41,"<<":42,">>":43},Gn={"<":48,"<=":49,">":50,">=":51,"==":52,"!=":53},Qe=56,Qn=57,Yn=58,Xn=59,Jn=64,Zn=["abs","min","max","round","int","float","floor","ceil","sqrt","exp","ln","log10","pow","sin","cos","sign","clamp","between","bit","signed","poly","table","thermistor"],ue=Object.fromEntries(Zn.map((e,t)=>[e,t]));ue.log=ue.ln;new g("<IHHIIBBBBIQq12s8s12s12s10sBBIB3sQI8sI");new g("<IBBHIIQ");new g("<IBBH");new g("<IBBBB");const Ye=new g("<QiiIHHBBH"),Xe=new g("<QBBHi");new g("<QQQBBHI");new g("<QqB7s");new g("<IIIIQ");const es=1,ts=4,ns=5,ss=6,wt=7,as=11,rs=14,is={1:"marker",2:"link_up",3:"link_down",4:"alarm_raised",5:"alarm_cleared",6:"alarm_ack",7:"stall",8:"port_lost",9:"port_back",10:"iso_session",11:"dtc",12:"log_dropped",13:"drive_start",14:"dtc_none"},os=new Set([ts,ns,ss,wt]),ls={1:"rpm dropped to 0",2:"link lost (no reply from ECU)",3:"alarm"};function cs(e){return"PCBU"[e>>14&3]+String(e>>12&3)+(e&4095).toString(16).toUpperCase().padStart(3,"0")}const bt=1,hs=1,xt=512,ie=Uint8Array.of(72,72,83,76),ka=[921600,460800,115200],Aa=64,Sa=65,Ba=66,Ia=67,Ea=68,Ta=69,Pa=70,$a=71,Ca=72,Ma=73,Ra=97,Na=99,Da=100,Oa=101,La=107,Ha=80,za=81,Ua=82,Fa=83,us=0,ds={0:"default",1:"gps-p1"},yt=1,ja=64,Va=0,qa=1,Wa=2,Ka=3,Ga=4,Qa={0:"no reply from the ECU",1:"connecting",2:"ok",3:"OBD2 only",4:"K-line cable not found",5:"via laptop"},ms=1,fs=2,ps=3,Ya=1,Xa=2,Je=new g("<4sBBH12s12s12s8s10sBBBBBBIIQqHH"),Ja=new g("<QBBH"),Za=new g("<QHHI"),er=new g("<QBBBB"),tr=new g("<QBBBB"),oe=new g("<Qq6IHBB7I6I"),Ze=new g("<B3xI"),nr=new g("<qQQ");new g("<BBhI");new g("<BBHII");new g("<BBHIII");new g("<B3xI");new g("<BxHII");new g("<B3xII");new g("<BBxxII");new g("<II");new g("<B3x");new g("<BxxxIII16s");const gs=new g("<QBBH"),ws=new g("<QBBBB"),bs=new g("<QHHI"),xs=new g("<QBBBB"),sr=new g("<q");new g("<I");function ys(e){const t=new de,n=[];for(const s of e)s===0?(t.pushByte(n.length+1),t.push(Uint8Array.from(n)),n.length=0):(n.push(s),n.length===254&&(t.pushByte(255),t.push(Uint8Array.from(n)),n.length=0));return t.pushByte(n.length+1),t.push(Uint8Array.from(n)),t.take()}function _t(e){const t=new de;let n=0;const s=e.length;for(;n<s;){const a=e[n];if(a===0||n+a>s)return null;t.push(e.subarray(n+1,n+a)),n+=a,a!==255&&n<s&&t.pushByte(0)}return t.take()}function ar(e,t=new Uint8Array(0),n=0){if(t.length>xt)throw new Error("payload too long");const s=new Uint8Array(3+t.length+2);s[0]=bt,s[1]=e&255,s[2]=n&255,s.set(t,3);const a=Pe(s.subarray(0,s.length-2));return s[s.length-2]=a&255,s[s.length-1]=a>>8,R(ys(s),Uint8Array.of(0))}function _s(e){return e===null||e.length<5||e[0]!==bt||(e[e.length-2]|e[e.length-1]<<8)!==Pe(e.subarray(0,e.length-2))?null:[e[1],e[2],e.slice(3,e.length-2)]}class rr{buf=new de;bad=0;feed(t){const n=[];for(this.buf.push(t);;){const a=this.buf.view().indexOf(0);if(a<0)return this.buf.length>2*xt&&(this.buf.clear(),this.bad+=1),n;const r=this.buf.shift(a+1).subarray(0,a);if(!r.length)continue;const i=_s(_t(r));if(i===null){this.bad+=1;continue}n.push(i)}}}const ir=e=>!!(e.caps&yt),or=e=>ds[e.variant]??`variant ${e.variant}`,lr=e=>!!(e.flags&32);function cr(e){if(e.length<Je.size||e[0]!==ie[0]||e[1]!==ie[1]||e[2]!==ie[2]||e[3]!==ie[3])return null;const[,t,n,s,a,r,i,c,h,m,o,p,y,v,S,$,x,C,T,B,D]=Je.unpack(e);return{rev:t,variant:n,caps:s,fw:xe(a),device:xe(r),mapHash:xe(i),mapSha:c,ecuId:h.slice(0,Math.min(m,10)),linkState:o,backend:p,linkMode:y,nCh:v,flags:S,bootNo:$,baud:x,tUs:C,unixUs:T,helloMs:B,maxPayload:D}}function hr(e={}){return{rev:hs,variant:us,caps:yt,fw:"?",device:"?",mapHash:"",mapSha:new Uint8Array(0),ecuId:new Uint8Array(0),linkState:0,backend:0,linkMode:0,nCh:0,flags:0,bootNo:0,baud:0,tUs:0,unixUs:0,helloMs:0,maxPayload:0,...e}}function Be(e){return Math.max(0,Math.min(65535,Math.round(e)))}function me(e){const t=typeof e=="bigint"?e:BigInt(Math.trunc(Math.max(0,Number.isFinite(e)?e:0)));return BigInt.asUintN(64,t<0n?0n:t)}function ur(e,t,n,s){return R(gs.pack(me(e),t&255,n.length,Be(s)),n)}function dr(e,t,n,s=65,a=0){return R(ws.pack(me(e),s&255,t&255,n.length,a&255),n)}function mr(e,t,n,s){return bs.pack(me(e),Be(t),Be(n*100),BigInt.asUintN(32,BigInt(Math.trunc(s))))}function fr(e,t,n,s,a=new Uint8Array(0)){const r=a.subarray(0,10);return R(xs.pack(me(e),t&255,n?1:0,s?1:0,r.length),r)}const vs=["t_us","unix_us","reads","errors","timeouts","checksum_failures","retries","reconnects","hz_c","link_state","flags","drive_no","log_bytes","free_mb","markers","stall_count","nmea_good","nmea_bad","tx_frames","tx_dropped","tx_bytes","rx_frames","rx_bad","ring_peak"];function pr(e){if(e.length<oe.size)return null;const t=oe.unpack(e),n={};vs.forEach((a,r)=>{n[a]=t[r]});const s=e.length>=oe.size+Ze.size?Ze.unpack(e,oe.size):[0,0];return n.time_source=s[0],n.time_err_us=s[1],n}function gr(e,t){return e===fs?t>=1e3?`PPS ±${ks(t/1e3)}ms`:`PPS ±${t}µs`:e===ms?"GPS ±1s":e===ps?"PC":"none"}function ks(e){if(e===0)return"0";const t=Number(e.toPrecision(6)),n=Math.floor(Math.log10(Math.abs(t)));if(n<-4||n>=6){const[s="",a="0"]=t.toExponential(5).split("e"),r=s.replace(/\.?0+$/,""),i=parseInt(a,10);return`${r}e${i<0?"-":"+"}${String(Math.abs(i)).padStart(2,"0")}`}return String(t)}function wr(e){if(e.length<Xe.size)return null;const[t,n,s,a,r]=Xe.unpack(e),i=os.has(n)?new DataView(e.buffer,e.byteOffset+12,4).getFloat32(0,!0):r;return{tUs:t,code:n,src:s,aux:a,value:i}}function br(e){if(e.length<Ye.size)return null;const[t,n,s,a,r,i,c,h,m]=Ye.unpack(e),o=!!c;return{t_us:t,gps_lat:o?n/1e7:null,gps_lon:o?s/1e7:null,gps_speed:o?r*.036:null,gps_heading:o?i/100:null,gps_sats:h,gps_fix:o?1:0,gps_hdop:m?m/100:null,gps_utc:a||null}}function xr(e){return e.code===wt?`stall: ${ls[e.src]??"trigger"}`:e.code===es?`MARK ${e.value} (handheld button)`:e.code===as?`trouble code ${cs(Math.trunc(e.value))}`:e.code===rs?"no stored trouble codes":(is[e.code]??`event_${e.code}`).replace(/_/g," ")}const yr=30,As=8192,Ss=/^[A-Za-z0-9_.-]{1,12}$/,Bs=["HANDHELD.CFG","HANDHELD.MAP"];function _r(e){if(!e.startsWith("/")||e.length>64||e.includes("\\"))return null;const t=e.split("/").slice(1);if(t.length===1&&t[0]==="")return[];t.length&&t[t.length-1]===""&&t.pop();for(const n of t)if(n==="."||n===".."||!Ss.test(n)||n.replace(/^\.+|\.+$/g,"")==="")return null;return t.map(n=>n.toUpperCase())}function Is(e){return e.length===1?Bs.includes(e[0]):e.length===2&&e[0]==="MAP"}function vr(e){return Is(e)||e.length===2&&e[0]==="DRIVES"}class kr{buf=new de;skip=!1;bad=0;feed(t){const n=[];for(const s of t){if(s===0){this.buf.length&&!this.skip&&this.frame(n),this.buf.clear(),this.skip=!1;continue}if(this.skip)continue;const a=this.buf.view();if(s===10&&a.length&&(a.length===1||a[1]!==1)){const r=Qt(this.buf.take()).replace(/^[\r\n]+/,"").replace(/\r+$/,"");r&&n.push({kind:"line",text:r});continue}if(a.length>=As){this.skip=!0,this.buf.clear(),this.bad+=1;continue}this.buf.pushByte(s)}return n}frame(t){const n=this.buf.view();if(n.length===1&&(n[0]===10||n[0]===13))return;const s=n.length>=2&&n[1]!==1?null:_t(n.slice());if(s===null||s.length<5||s[0]!==1||(s[s.length-2]|s[s.length-1]<<8)!==Pe(s.subarray(0,s.length-2))){this.bad+=1;return}t.push({kind:"frame",frame:[s[1],s[2],s.slice(3,s.length-2)]})}}class Ar extends Error{constructor(t){super(t),this.reason=t}}class L extends Error{constructor(t,n="",s=null){super(n?s===null?`${t} in ${Y(n)}`:`${t} at column ${s+1} of ${Y(n)}`:t),this.msg=t,this.text=n,this.pos=s}}function Y(e){const t=e.includes("'")&&!e.includes('"')?'"':"'";let n=t;for(const s of e)s==="\\"?n+="\\\\":s===t?n+="\\"+t:s===`
`?n+="\\n":s==="\r"?n+="\\r":s==="	"?n+="\\t":s<" "||s===""?n+="\\x"+s.charCodeAt(0).toString(16).padStart(2,"0"):n+=s;return n+t}const et=2e3,Es=32,Ts=200,ve=/(\s+)|(0[xX][0-9a-fA-F]+|0[bB][01]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|(\*\*|\/\/|<<|>>|<=|>=|==|!=|&&|\|\||[-+*/%&|^~<>!?:(),[\]])/y,ke=new Set(["and","or","not","if","else"]),tt={true:1,True:1,false:0,False:0};function Ps(e){if(e.length>et)throw new L(`expression is longer than ${et} characters`,e.slice(0,40)+"...");const t=[];let n=0;for(;n<e.length;){ve.lastIndex=n;const s=ve.exec(e);if(s===null){const a=e[n];let r="";throw a==="'"||a==='"'?r=" (text is not allowed, only numbers and names)":a==="."?r=" (attribute access is not allowed)":a==="="&&(r=" (use == to compare)"),new L(`unexpected character ${Y(a??"")}${r}`,e,n)}s[2]!==void 0?t.push({kind:"num",text:s[2],pos:n}):s[3]!==void 0?t.push({kind:"name",text:s[3],pos:n}):s[4]!==void 0&&t.push({kind:"op",text:s[4],pos:n}),n=ve.lastIndex}return t.push({kind:"end",text:"",pos:e.length}),t}function $s(e){const t=e.text;return t.startsWith("0x")||t.startsWith("0X")?{t:"num",value:parseInt(t.slice(2),16),isInt:!0,pos:e.pos}:t.startsWith("0b")||t.startsWith("0B")?{t:"num",value:parseInt(t.slice(2),2),isInt:!0,pos:e.pos}:/^\d+$/.test(t)?{t:"num",value:parseInt(t,10),isInt:!0,pos:e.pos}:{t:"num",value:parseFloat(t),isInt:!1,pos:e.pos}}const nt=[["|"],["^"],["&"],["<<",">>"],["+","-"],["*","/","//","%"]];class Cs{constructor(t){this.text=t,this.toks=Ps(t)}toks;i=0;depth=0;get tok(){return this.toks[this.i]}is(...t){const n=this.tok;return n.kind==="op"&&t.includes(n.text)||n.kind==="name"&&t.includes(n.text)&&ke.has(n.text)}take(){return this.toks[this.i++]}expect(t){if(!this.is(t))throw this.error(`expected ${Y(t)}`);return this.take()}error(t){const n=this.tok,s=n.kind==="end"?"the end":Y(n.text);return new L(`${t}, got ${s}`,this.text,n.pos)}enter(){if(this.depth+=1,this.depth>Es)throw new L("expression is nested too deeply",this.text,this.tok.pos)}atEnd(){return this.tok.kind==="end"}parse(){if(this.tok.kind==="end")throw new L("empty expression",this.text,0);const t=this.expr();if(!this.atEnd())throw this.error("expected an operator or the end");return t}expr(){this.enter();let t=this.ifelse();if(this.is("?")){const n=this.take().pos,s=this.expr();this.expect(":");const a=this.expr();t={t:"cond",test:t,then:s,other:a,pos:n}}return this.depth-=1,t}ifelse(){let t=this.or();if(this.is("if")){const n=this.take().pos,s=this.or();this.expect("else");const a=this.ifelse();t={t:"cond",test:s,then:t,other:a,pos:n}}return t}or(){const t=this.and();if(!this.is("||","or"))return t;const n=this.tok.pos,s=[t];for(;this.is("||","or");)this.take(),s.push(this.and());return{t:"bool",op:"or",values:s,pos:n}}and(){const t=this.not();if(!this.is("&&","and"))return t;const n=this.tok.pos,s=[t];for(;this.is("&&","and");)this.take(),s.push(this.not());return{t:"bool",op:"and",values:s,pos:n}}not(){if(this.is("not")){this.enter();const t=this.take().pos,n={t:"unary",op:"not",operand:this.not(),pos:t};return this.depth-=1,n}return this.compare()}compare(){const t=this.binary(0),n=["<","<=",">",">=","==","!="];if(!this.is(...n))return t;const s=this.tok.pos,a=[],r=[];for(;this.is(...n);)a.push(this.take().text),r.push(this.binary(0));return{t:"compare",left:t,ops:a,rights:r,pos:s}}binary(t){if(t===nt.length)return this.unary();const n=nt[t];let s=this.binary(t+1);for(;this.tok.kind==="op"&&n.includes(this.tok.text);){const a=this.take();s={t:"binary",op:a.text,left:s,right:this.binary(t+1),pos:a.pos}}return s}unary(){if(this.tok.kind==="op"&&["-","+","~","!"].includes(this.tok.text)){this.enter();const t=this.take(),n={t:"unary",op:t.text==="!"?"not":t.text,operand:this.unary(),pos:t.pos};return this.depth-=1,n}return this.power()}power(){let t=this.atom();if(this.is("**")){this.enter();const n=this.take().pos;t={t:"binary",op:"**",left:t,right:this.unary(),pos:n},this.depth-=1}return t}atom(){const t=this.tok;if(t.kind==="num")return this.take(),$s(t);if(t.kind==="name"){if(ke.has(t.text))throw this.error("expected a value");if(this.take(),t.text in tt)return{t:"num",value:tt[t.text],isInt:!0,pos:t.pos};if(this.is("("))return this.call(t);if(this.is("[")){this.take();const n=this.expr();return this.expect("]"),{t:"index",name:t.text,index:n,pos:t.pos}}return{t:"var",name:t.text,lag:0,pos:t.pos}}if(this.is("(")){this.take();const n=this.expr();return this.expect(")"),n}if(this.is("["))return this.channelRef();throw this.error("expected a value")}call(t){this.expect("(");const n=[];if(!this.is(")"))for(n.push(this.expr());this.is(",");)this.take(),n.push(this.expr());return this.expect(")"),{t:"call",func:t.text,args:n,pos:t.pos}}channelRef(){const t=this.expect("[").pos,n=this.tok;if(n.kind!=="name"||ke.has(n.text))throw this.error("expected a channel name after '['");this.take();let s=0;if(this.is("-")){this.take();const a=this.tok;if(a.kind!=="num"||!/^\d+$/.test(a.text))throw this.error("expected a whole number of samples after '-'");if(this.take(),s=parseInt(a.text,10),s>1e4)throw new L("cannot look back more than 10000 samples",this.text,a.pos)}return this.expect("]"),{t:"var",name:n.text,lag:s,pos:t}}}function vt(e){switch(e.t){case"num":case"var":return[];case"index":return[e.index];case"unary":return[e.operand];case"binary":return[e.left,e.right];case"compare":return[e.left,...e.rights];case"bool":return e.values;case"cond":return[e.test,e.then,e.other];case"call":return e.args}}function*kt(e){const t=[e];for(;t.length;){const n=t.pop();yield n;const s=vt(n);for(let a=s.length-1;a>=0;a--)t.push(s[a])}}function Ms(e){let t=0;const n=[[e,1]];for(;n.length;){const[s,a]=n.pop();t=Math.max(t,a);for(const r of vt(s))n.push([r,a+1])}return t}function Rs(e){return e.replace(/^[\s\x1c-\x1f\x85]+|[\s\x1c-\x1f\x85]+$/g,"")}function fe(e){if(typeof e!="string")throw new L(`expression must be text, not ${typeof e}`);const t=Rs(e);let n;try{n=new Cs(t).parse()}catch(s){throw s instanceof RangeError?new L("expression is nested too deeply",t):s}if(Ms(n)>Ts)throw new L("expression is too long a chain of operators",t);return n}function Ns(e){const t=new Set;for(const n of kt(fe(e)))(n.t==="var"||n.t==="index")&&t.add(n.name);return t}class A extends Error{}class st extends A{}const Ds={abs:[1,1],min:[2,null],max:[2,null],round:[1,2],int:[1,1],float:[1,1],floor:[1,1],ceil:[1,1],sqrt:[1,1],exp:[1,1],ln:[1,1],log:[1,1],log10:[1,1],pow:[2,2],sin:[1,1],cos:[1,1],sign:[1,1],clamp:[3,3],between:[3,3],bit:[2,2],signed:[1,2],poly:[2,null],table:[5,null],thermistor:[4,5]},Os=new Set(["avg","slope","minw","maxw","stdev","smooth","median","ema","prev","delta","rate","integ","held"]);class Ls{values=[];index=new Map;scratch=new DataView(new ArrayBuffer(8));add(t){this.scratch.setFloat64(0,t,!0);const n=this.scratch.getBigUint64(0,!0).toString(16);let s=this.index.get(n);if(s===void 0){if(this.values.length>=qe)throw new A(`more than ${qe} different constants`);s=this.values.length,this.index.set(n,s),this.values.push(t)}return s}}class at{bytes=[];push(...t){this.bytes.push(...t)}}class At{constructor(t,n=new Map,s=new Map,a=!1,r=0,i=[]){this.pool=t,this.names=n,this.constants=s,this.formula=a,this.rawLen=r,this.absent=new Set(i)}deps=new Set;absent;compile(t){const n=new at;if(this.emit(fe(t),n,0)!==1)throw new Error("stack depth is not 1");return n.push(Dn),Uint8Array.from(n.bytes)}pushed(t){if(t+1>Ke)throw new A(`expression needs more than ${Ke} stack slots`);return t+1}constant(t,n,s,a){if(n&&t>=0&&t<=255)s.push(Ln,t);else{const r=this.pool.add(t);s.push(On,r&255,r>>8)}return this.pushed(a)}emit(t,n,s){switch(t.t){case"num":return this.constant(t.value,t.isInt,n,s);case"var":return this.variable(t,n,s);case"index":return this.indexed(t,n,s);case"unary":{const a=this.emit(t.operand,n,s);return t.op!=="+"&&n.push(t.op==="-"?jn:t.op==="~"?qn:Vn),a}case"binary":{let a=this.emit(t.left,n,s);return a=this.emit(t.right,n,a),n.push(Kn[t.op]),a-1}case"compare":{let a=t.left;for(let r=0;r<t.ops.length;r++){const i=t.rights[r];let c=this.emit(a,n,s);c=this.emit(i,n,c),n.push(Gn[t.ops[r]]),s=c-1,r&&(n.push(Qe),s-=1),a=i}return s}case"bool":{s=this.emit(t.values[0],n,s);for(const a of t.values.slice(1))s=this.emit(a,n,s),n.push(t.op==="and"?Qe:Qn),s-=1;if(t.values.length===1)throw new A("empty boolean");return s}case"cond":return s=this.emit(t.test,n,s),s=this.emit(t.then,n,s),s=this.emit(t.other,n,s),n.push(Yn),s-2;case"call":return this.call(t,n,s)}}variable(t,n,s){const a=t.name;if(t.lag)throw new A(`[${a}-${t.lag}] needs history`);if(this.formula&&a==="x")return n.push(Hn),this.pushed(s);if(this.formula&&a==="b")throw new A("'b' is a list of bytes: write b[0], b[1] ...");const r=this.names.get(a);if(r!==void 0)return this.deps.add(a),n.push(Un,r),this.pushed(s);const i=this.constants.get(a);if(i!==void 0)return this.constant(i,!1,n,s);throw this.absent.has(a)?new st(`'${a}' is OBD2-only: the handheld has no value for it`):new A(`unknown name '${a}'`)}indexed(t,n,s){if(!(this.formula&&t.name==="b"))throw new A(`'${t.name}' cannot be indexed`);let a=t.index;const r=a.t==="unary"&&a.op==="-";if(r&&a.t==="unary"&&(a=a.operand),a.t!=="num")throw new A("b[...] needs a constant index");let i=r?-Math.trunc(a.value):Math.trunc(a.value);if(i<0&&(i+=this.rawLen),!(i>=0&&i<255))throw new A("b[...] index out of range");return n.push(zn,i),this.pushed(s)}call(t,n,s){const a=t.func;let r=t.args;if(a==="time")return n.push(Fn),this.pushed(s);if(a==="valid")return s=this.emit(r[0],n,s),n.push(Wn),s;if(a==="coalesce"){const o=[];for(const p of r){try{this.emit(p,new at,s)}catch(y){if(y instanceof st)continue;throw y}o.push(p)}if(!o.length)throw new A("coalesce(): no argument has a value on the handheld");r=o,s=this.emit(r[0],n,s);for(const p of r.slice(1))s=this.emit(p,n,s),n.push(Xn),s-=1;return s}if(Os.has(a))throw new A(`${a}() needs history`);if(!(a in ue))throw new A(`${a}() is not available on the handheld`);const[i,c]=Ds[a],h=r.length;if(h<i||c!==null&&h>c||h>255)throw new A(`${a}() takes another number of arguments`);const m=s;for(const o of r)s=this.emit(o,n,s);return n.push(Jn,ue[a],h),m+1}}function Hs(e,t,n,s){return new At(t,new Map,n,!0,s).compile(e)}function rt(e,t,n,s,a=[]){const r=new At(t,n,s,!1,0,a);return[r.compile(e),r.deps]}class f extends Error{}const it=["fast","medium","slow"],zs={rpm:"fast",map:"fast",tps:"fast",inj:"fast",ign:"fast",o2:"medium",stft:"medium",ltft:"medium",vss:"medium",ect:"slow",iat:"slow",batt:"slow",baro:"slow"},Us={baud:9600,cmdRead:32,requestLen:5,replyHeader:0,replyLenExtra:3,maxReadLen:16,initSequence:Uint8Array.of(104,106,245,175,191,179,178,193,219,179,233),initDelayS:.3,replyTimeoutS:.2,interRequestDelayS:.002,adaptiveTiming:!0,minReplyTimeoutS:.02,interByteTimeoutS:.05,maxInterRequestDelayS:.05,retries:1,turnaroundS:.002,rateFastHz:20,rateMediumHz:5,rateSlowHz:1},Fs={baud:"baud",cmd_read:"cmdRead",request_len:"requestLen",reply_header:"replyHeader",reply_len_extra:"replyLenExtra",max_read_len:"maxReadLen",init_sequence:"initSequence",init_delay_s:"initDelayS",reply_timeout_s:"replyTimeoutS",inter_request_delay_s:"interRequestDelayS",adaptive_timing:"adaptiveTiming",min_reply_timeout_s:"minReplyTimeoutS",inter_byte_timeout_s:"interByteTimeoutS",max_inter_request_delay_s:"maxInterRequestDelayS",retries:"retries",turnaround_s:"turnaroundS",rate_fast_hz:"rateFastHz",rate_medium_hz:"rateMediumHz",rate_slow_hz:"rateSlowHz"},J=/^[A-Za-z_][A-Za-z0-9_]*$/,js=new Set(["addr","length","formula","endian","label","units","min","max","decimals","rate","status","evidence","source","notes","absent"]);function Vs(e){const t=e.replace(/,/g," ").replace(/0x/g," ").replace(/0X/g," "),n=[];for(let s of t.split(/\s+/).filter(Boolean)){if(s.length%2&&(s="0"+s),!/^[0-9a-fA-F]*$/.test(s))throw new f(`bad hex ${s}`);for(let a=0;a<s.length;a+=2)n.push(parseInt(s.slice(a,a+2),16))}return Uint8Array.from(n)}function X(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)&&!(e instanceof Date)}function P(e,t=""){return e==null?t:String(e)}function St(e){const t=e.name;if(typeof t!="string"||!J.test(t))throw new f(`bad channel name ${JSON.stringify(t)}`);const n=e.addr;if(typeof n!="number"||!Number.isInteger(n)||n<0||n>255)throw new f(`${t}: addr out of range`);const s=e.length??1;if(!Number.isInteger(s)||s<1||s>4||n+s>256)throw new f(`${t}: length must be 1-4 and stay below 0x100`);const a=e.kind??"value";if(a!=="value"&&a!=="flag")throw new f(`${t}: kind must be 'value' or 'flag'`);const r=P(e.rate).trim().toLowerCase()||zs[t]||"slow";if(!it.includes(r))throw new f(`${t}: rate must be one of ${it.join(", ")}`);const i=e.endian??"big";if(i!=="big"&&i!=="little")throw new f(`${t}: endian must be 'big' or 'little'`);const c=P(e.status,"unverified");if(!["unverified","verified","suspect"].includes(c.toLowerCase()))throw new f(`${t}: status must be one of unverified, verified, suspect`);const h=e.formula??"x";if(typeof h!="string")throw new f(`${t}: formula must be text`);if(e.variants!==void 0){if(!X(e.variants))throw new f(`${t}: variants must be a table`);for(const[o,p]of Object.entries(e.variants)){if(!X(p))throw new f(`${t}: variants.${o} must be a table`);const y=Object.keys(p).filter(v=>!js.has(v)).sort();if(y.length)throw new f(`${t}: variants.${o} cannot set '${y[0]}'`)}}fe(h);const m={name:t,addr:n,length:s,formula:h,label:P(e.label)||t,units:P(e.units),min:Number(e.min??0),max:Number(e.max??255),decimals:Number(e.decimals??0),kind:a,status:c,rate:r,endian:i,verified:c.toLowerCase()==="verified"};return a==="flag"&&(m.min=0,m.max=1,m.decimals=0),m}function qs(e,t,n,s){if(!n||n===s)return t;const a={...(e.variants??{})[n]??{}};return a.absent?null:(delete a.absent,"status"in a||(a.status="unverified"),delete a.evidence,St({name:t.name,addr:t.addr,length:t.length,formula:t.formula,label:t.label,units:t.units,min:t.min,max:t.max,decimals:t.decimals,kind:t.kind,status:t.status,rate:t.rate,endian:t.endian,...a}))}function ot(e,t){if(t===void 0)return e;if(!X(t))throw new f("[protocol] must be a table");const n={...e};for(const[s,a]of Object.entries(t)){const r=Fs[s];if(!r)throw new f(`[protocol] unknown protocol setting: ${s}`);r==="initSequence"?n[r]=typeof a=="string"?Vs(a):Uint8Array.from(a):n[r]=a}return n}function lt(e,t){const n=new Map;if(e===void 0)return n;if(!X(e))throw new f(`${t} must be a table of name = number`);for(const[s,a]of Object.entries(e)){if(!J.test(s))throw new f(`${t}: bad name '${s}'`);if(typeof a!="number")throw new f(`${t}: ${s} must be a number`);n.set(s,a)}return n}function Ws(e){if(typeof e.name!="string"||!J.test(e.name))throw new f(`bad math channel name ${JSON.stringify(e.name)}`);if(typeof e.expr!="string"||!e.expr.trim())throw new f(`${e.name}: no expression`);const t=e.kind??"value",n={name:e.name,expr:e.expr,label:P(e.label)||e.name,units:P(e.units),min:Number(e.min??0),max:Number(e.max??100),decimals:Number(e.decimals??1),kind:t,enabled:e.enabled??!0};return t==="flag"&&(n.min=0,n.max=1,n.decimals=0),n}function le(e){return e==null?null:Number(e)}function Ks(e){if(typeof e.name!="string"||!J.test(e.name))throw new f(`bad alarm name ${JSON.stringify(e.name)}`);const t=e.severity??"warn";if(t!=="warn"&&t!=="critical")throw new f(`alarm '${e.name}': severity must be 'warn' or 'critical'`);const n={name:e.name,channel:P(e.channel),low:le(e.low),high:le(e.high),rateLow:le(e.rate_low),rateHigh:le(e.rate_high),rateWindowMs:Number(e.rate_window_ms??500),when:P(e.when),clearWhen:P(e.clear_when),gate:P(e.gate),holdS:Number(e.hold_s??0),clearHoldS:Number(e.clear_hold_s??0),hysteresis:Number(e.hysteresis??0),severity:t,priority:e.priority===void 0||e.priority===null?t==="critical"?100:50:Number(e.priority),latching:!!(e.latching??!1),actions:e.actions===void 0?["tile","banner"]:[...e.actions],message:P(e.message),label:P(e.label)||e.name.replace(/_/g," "),enabled:e.enabled??!0},s=[n.low,n.high,n.rateLow,n.rateHigh];if(s.some(a=>a!==null)&&!n.channel)throw new f(`alarm '${n.name}': low/high/rate limits need a 'channel'`);if(s.every(a=>a===null)&&!n.when.trim())throw new f(`alarm '${n.name}': needs a limit (low, high, rate_low, rate_high) or 'when'`);return n}function ct(e){return e.rateLow!==null||e.rateHigh!==null}function Gs(e,t,n){const s=new Map;for(const o of e)if(o.enabled){if(s.has(o.name))throw new f(`duplicate math channel '${o.name}'`);if(t.has(o.name))throw new f(`math channel '${o.name}' has the same name as a measured channel`);if(n.has(o.name))throw new f(`math channel '${o.name}' has the same name as a constant`);s.set(o.name,o)}const a=new Map;for(const[o,p]of s)a.set(o,[...Ns(p.expr)].filter(y=>s.has(y)).sort());const r=[],i=new Map,c=(o,p)=>{if(i.get(o)!==2){if(i.get(o)===1){const y=[...p.slice(p.indexOf(o)),o];throw new f("math channels refer to each other in a loop: "+y.join(" -> "))}i.set(o,1);for(const y of a.get(o))c(y,[...p,o]);i.set(o,2),r.push(o)}};for(const o of s.keys())c(o,[]);const h=new Set([...t,...s.keys()]),m=new Map;for(const o of r){const p=new Set;for(const v of kt(fe(s.get(o).expr)))if(v.t==="var"&&!(n.has(v.name)&&!h.has(v.name))){if(!h.has(v.name))throw new f(`math channel '${o}': unknown name '${v.name}'`);p.add(v.name)}const y=new Set;for(const v of p)for(const S of m.get(v)??new Set([v]))y.add(S);m.set(o,y)}return{order:r,base:m}}const Qs=new Set(["schema","version","ecu","ecu_variant","base_variant","variants","ecu_id","protocol","constants","channel","math","alarm","obd2"]);function Ys(e,t){let n;try{n=Ot(e)}catch(d){throw new f(`address map: ${d.message}`)}const s=n.schema??1;if(!Number.isInteger(s)||s<1)throw new f("address map: schema must be a whole number");if(s>2)throw new f(`address map: written for map schema ${s}, this hondalog reads up to 2.`);if(s>=2){const d=Object.keys(n).filter(k=>!Qs.has(k)).sort();if(d.length)throw new f(`address map: unknown section or key '${d[0]}'`)}const a=n.channel??[],r=a.map(St);if(!r.length)throw new f("address map: no [[channel]] entries");const i=r.map(d=>d.name),c=[...new Set(i.filter((d,k)=>i.indexOf(d)!==k))];if(c.length)throw new f(`address map: duplicate channel names ${c.sort().join(", ")}`);const h=n.variants??{};if(!X(h))throw new f("address map: [variants] must hold one table per ECU");const m=Object.keys(h),o=P(n.base_variant)||(m[0]??""),p=P(n.ecu_variant||o),y=new Set;for(const d of a)for(const k of Object.keys(d.variants??{}))y.add(k);if(m.length){const d=[...new Set([...y,p,o])].filter(k=>!(k in h)).sort();if(d.length)throw new f(`address map: ECU variant '${d[0]}' is not listed under [variants]`)}else if(p&&!y.has(p)&&p!==o)throw new f(`address map: no ECU variant '${p}' in this map`);const v=p!==o?{...h[p]??{}}:{},S=[];if(a.forEach((d,k)=>{const I=qs(d,r[k],p,o);I&&S.push(I)}),!S.length)throw new f(`address map: variant '${p}' has no channels`);const $=ot(ot(Us,n.protocol),v.protocol),x=lt(n.constants,"address map: [constants]");for(const[d,k]of lt(v.constants,`address map: [variants.${p}.constants]`))x.set(d,k);const C=new Set(i);for(const d of x.keys())if(C.has(d))throw new f(`address map: constant '${d}' has the same name as a channel`);const T=(n.obd2??[]).map(d=>{if(typeof d.name!="string"||!J.test(d.name))throw new f(`bad obd2 channel name ${JSON.stringify(d.name)}`);if(!Number.isInteger(d.pid)||d.pid<=0||d.pid>255)throw new f(`${d.name}: pid must be a Mode 01 PID, 0x01-0xFF`);return{name:d.name,pid:d.pid,units:P(d.units),kind:d.kind??"value"}});for(const d of T)if(C.has(d.name))throw new f(`address map: obd2 channel '${d.name}' has the same name as a channel`);const B=(n.math??[]).map(Ws),D=(n.alarm??[]).map(Ks),_=n.ecu_id??{},u=Gs(B,new Set([...S.map(d=>d.name),...T.map(d=>d.name)]),x),w={version:P(n.version??"unversioned"),ecu:P(v.description||n.ecu||""),variant:p,baseVariant:o,variants:m,channels:S,framing:$,ecuIdAddr:_.addr===void 0||_.addr===null?null:Number(_.addr),ecuIdLen:Math.trunc(Number(_.length??10)),constants:x,math:B,mathOrder:u.order,baseInputs:u.base,alarms:D,obd2:T,versionHash:"",text:e};return w.versionHash=Zs(w),w}function Xs(e,t){const n=e.channels.find(a=>a.name===t);if(n)return n.verified;const s=e.baseInputs.get(t);if(!s)return!1;for(const a of s){const r=e.channels.find(i=>i.name===a);if(!r||!r.verified)return!1}return!0}function Js(e){if(Number.isNaN(e))return"NaN";if(!Number.isFinite(e))return e>0?"Infinity":"-Infinity";if(e===0)return Object.is(e,-0)?"-0.0":"0.0";const[t="",n="0"]=e.toExponential().split("e"),s=parseInt(n,10),a=t.startsWith("-"),r=t.replace("-","").replace(".",""),i=s+1;let c;return i<=-4||i>16?c=`${r.length>1?`${r[0]}.${r.slice(1)}`:r}e${s<0?"-":"+"}${String(Math.abs(s)).padStart(2,"0")}`:i<=0?c=`0.${"0".repeat(-i)}${r}`:i>=r.length?c=`${r}${"0".repeat(i-r.length)}.0`:c=`${r.slice(0,i)}.${r.slice(i)}`,(a?"-":"")+c}function M(e){return JSON.stringify(e)}function Zs(e){const t=[],n=e.channels.map(r=>`[${M(r.name)},${r.addr},${r.length},${M(r.endian)},${M(r.formula)},${M(r.units)},${M(r.kind)}]`);t.push(`"channels":[${n.join(",")}]`);const s=[...e.constants.entries()].sort((r,i)=>r[0]<i[0]?-1:r[0]>i[0]?1:0).map(([r,i])=>`[${M(r)},${Js(i)}]`);t.push(`"constants":[${s.join(",")}]`);const a=e.math.filter(r=>r.enabled).map(r=>`[${M(r.name)},${M(r.expr)},${M(r.units)}]`);if(t.push(`"math":[${a.join(",")}]`),e.obd2.length){const r=e.obd2.map(i=>`[${M(i.name)},${i.pid},${M(i.units)},${M(i.kind)}]`);t.push(`"obd2":[${r.join(",")}]`)}return t.push(`"variant":${M(e.variant)}`),pt(dt(Se(`{${t.join(",")}}`))).slice(0,12)}const Sr=`# hondalog handheld settings. Edit, save, restart the handheld.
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
`;function ea(){return{channels:[],math:[],alarms:[],skipped:[],coreBytes:0,totalBytes:0,mapHash:""}}function W(e,t,n){return R(un.pack(e,0,t,n.length),n)}const ce=e=>e===null?NaN:e;function ht(e,t){let n=NaN,s=NaN,a=NaN,r=NaN;for(const i of e){if(i.channel!==t)continue;const c=i.severity==="critical";i.low!==null&&(c?a=Number.isNaN(a)?i.low:Math.max(a,i.low):n=Number.isNaN(n)?i.low:Math.max(n,i.low)),i.high!==null&&(c?r=Number.isNaN(r)?i.high:Math.min(r,i.high):s=Number.isNaN(s)?i.high:Math.min(s,i.high))}return[n,s,a,r]}const he=(e,t,n)=>Math.max(t,Math.min(n,Math.trunc(e)));function ta(e,t,n,s=ea()){const a=t??e.text??"",r=new Ls;let i=new Uint8Array(0);const c=e.constants,h=l=>{let E=Yt(i,l);if(E<0&&(E=i.length,i=R(i,l)),E+l.length>65535)throw new f("the formulas do not fit a handheld map (64 KB of programs)");return[E,l.length]},m=e.channels;if(m.length>re)throw new f(`the handheld takes ${re} channels, the map has ${m.length}`);const o=[],p=new Map,y=e.alarms.filter(l=>l.enabled);for(const l of m){let E;try{E=Hs(l.formula,r,c,l.length)}catch(V){throw V instanceof A?new f(`${l.name}: formula '${l.formula}' cannot run on the handheld: ${V.message}`):V}const[K,O]=h(E);p.set(l.name,o.length),o.push([l.name,l.label,l.units,l.min,l.max,...ht(y,l.name),he(l.decimals,0,9),l.verified?1:0,Ge[l.rate],l.kind==="flag"?Bn:Sn,l.addr,l.length,l.endian==="little"?1:0,0,K,O]),s.channels.push(l.name)}const v=e.obd2.map(l=>l.name);for(const l of e.mathOrder){const E=e.math.find(z=>z.name===l);let K;try{if(o.length>=re)throw new A(`no room: the handheld takes ${re} channels`);[K]=rt(E.expr,r,p,c,v)}catch(z){if(z instanceof A){s.skipped.push(`math ${l}: ${z.message}`);continue}throw z}const[O,V]=h(K);p.set(l,o.length);const Tt=e.baseInputs.get(l)??new Set;let Q=-1;for(const z of m)Tt.has(z.name)&&(Q=Math.max(Q,Ge[z.rate]));Q<0&&(Q=2),o.push([l,E.label,E.units,E.min,E.max,...ht(y,l),he(E.decimals,0,9),Xs(e,l)?1:0,Q,In,0,0,0,0,O,V]),s.math.push(l)}const S=[];let $=0;for(const l of y){const E=[];try{if(S.length>=Ve)throw new A(`no room: the handheld takes ${Ve} alarms`);if(l.channel&&!p.has(l.channel))throw new A(`its channel '${l.channel}' is not on the handheld`);if(ct(l)&&$>=We)throw new A(`no room: the handheld takes ${We} rate alarms`);for(const O of[l.when,l.clearWhen,l.gate])if(O.trim()){const[V]=rt(O,r,p,c,v);E.push(...h(V))}else E.push(0,0)}catch(O){if(O instanceof A){s.skipped.push(`alarm ${l.name}: ${O.message}`);continue}throw O}$+=ct(l)?1:0;const K=(l.latching?En:0)|(l.low!==null?Tn:0)|(l.high!==null?Pn:0)|(l.rateLow!==null?$n:0)|(l.rateHigh!==null?Cn:0)|(l.actions.includes("marker")?Mn:0)|(l.actions.includes("capture")?Rn:0)|(l.actions.includes("tile")?Nn:0);S.push(pn.pack(q(l.name,16),q(l.label,24),l.channel?p.get(l.channel)??-1:-1,l.severity==="critical"?2:1,K,he(l.priority||0,0,255),new Uint8Array(3),ce(l.low),ce(l.high),l.hysteresis,l.holdS,l.clearHoldS,ce(l.rateLow),ce(l.rateHigh),l.rateWindowMs,...E)),s.alarms.push(l.name)}const x=e.framing;if(x.requestLen!==5)throw new f("the handheld only sends 5-byte read requests (protocol.request_len)");if(x.initSequence.length>16)throw new f("protocol.init_sequence is longer than 16 bytes");const C=new Uint8Array(16);C.set(x.initSequence);const T=mn.pack(x.baud,x.cmdRead,x.requestLen,x.replyHeader,x.replyLenExtra,Math.min(x.maxReadLen,An),x.adaptiveTiming?1:0,he(x.retries,0,5),x.initSequence.length,C,new Uint8Array(3),x.initDelayS,x.replyTimeoutS,x.interRequestDelayS,x.minReplyTimeoutS,x.interByteTimeoutS,x.maxInterRequestDelayS,x.turnaroundS,x.rateFastHz,x.rateMediumHz,x.rateSlowHz),B={rpm_run:400,rpm_zero:50,link_down_s:1,pre_s:30,post_s:10,rpm_channel:"rpm"},D=gn.pack(B.rpm_run,B.rpm_zero,B.link_down_s,B.pre_s,B.post_s,p.get(String(B.rpm_channel))??-1,0),_=dn.pack(q(e.version,48),q(e.variant,12),e.ecuIdAddr===null?-1:e.ecuIdAddr,e.ecuIdAddr!==null?Math.min(10,e.ecuIdLen):0,0),u=R(...o.map(l=>fn.pack(q(l[0],16),q(l[1],20),q(l[2],8),...l.slice(3)))),w=new g(`<${r.values.length}d`).pack(...r.values),d=R(W(wn,1,_),W(bn,1,T),W(xn,r.values.length,w),W(yn,o.length,u),W(_n,0,i),W(vn,S.length,R(...S)),W(kn,1,D)),k=_e.size+d.length;if(k>je)throw new f(`the compiled map is ${k} bytes; the handheld reads ${je}`);const I=Se(a),j=I.length?dt(I):new Uint8Array(32),G=new Uint8Array(12);G.set(Se(e.versionHash).subarray(0,12));const Z=l=>_e.pack(cn,hn,_e.size,k,l,G,j,I.length),pe=R(Z(ze(R(Z(0),d))),d);s.coreBytes=pe.length,s.mapHash=e.versionHash;const $e=I.length?R(pe,I,new g("<I").pack(ze(I))):pe;return s.totalBytes=$e.length,$e}function Br(e,t,n,s){return ta(Ys(e),e,n,s)}const Bt="hondalog.cable",Ie={ecuPort:"",cydPort:"",baud:0,protocol:"auto",simWhenNoCable:!1};function na(){try{const e=JSON.parse(globalThis.localStorage?.getItem(Bt)??"{}");return{...Ie,...e}}catch{return{...Ie}}}const sa=ut()((e,t)=>({...na(),set:n=>{e(n);const{set:s,reset:a,...r}={...t(),...n};try{globalThis.localStorage?.setItem(Bt,JSON.stringify(r))}catch{}},reset:()=>t().set({...Ie})}));function Ir(){const{set:e,reset:t,...n}=sa.getState();return n}const It="hondalog.storage",aa={maxTotalMb:0,maxAgeDays:0,maxDrives:0};function ra(){try{const e=JSON.parse(globalThis.localStorage?.getItem(It)??"{}"),t=n=>typeof n=="number"&&Number.isFinite(n)&&n>0?n:0;return{maxTotalMb:t(e.maxTotalMb),maxAgeDays:t(e.maxAgeDays),maxDrives:t(e.maxDrives)}}catch{return{...aa}}}const ia=ut()((e,t)=>({...ra(),set:n=>{e(n);const{set:s,...a}={...t(),...n};try{globalThis.localStorage?.setItem(It,JSON.stringify(a))}catch{}}}));function oa(e){const t={...e.maxTotalMb>0?{maxTotalMb:e.maxTotalMb}:{},...e.maxAgeDays>0?{maxAgeDays:e.maxAgeDays}:{},...e.maxDrives>0?{maxDrives:e.maxDrives}:{}};return Object.keys(t).length?t:null}function Er(){const{set:e,...t}=ia.getState();return oa(t)}let Ee={},Et=0;const Te=new Set;function Tr(e){Ee={...Ee,...e},Et++;for(const t of Te)t()}function Pr(){return Ee}function $r(e){return Te.add(e),()=>{Te.delete(e)}}function Cr(){return Et}export{Ha as $,br as A,ka as B,yt as C,rr as D,Ta as E,wr as F,wt as G,Ar as H,xr as I,is as J,Ca as K,Wa as L,tr as M,Ka as N,Ma as O,nr as P,hs as Q,Ja as R,kr as S,yr as T,qa as U,Qa as V,Xa as W,Ya as X,gr as Y,lr as Z,ja as _,Aa as a,ur as a0,za as a1,dr as a2,Ua as a3,mr as a4,Fa as a5,fr as a6,Va as a7,or as a8,Ga as a9,Pr as aA,sa as aB,da as aC,as as aa,rs as ab,es as ac,Br as ad,va as ae,_a as af,ha as ag,Ir as ah,Er as ai,Tr as aj,fa as ak,ua as al,ma as am,Bs as an,_r as ao,Sr as ap,Xt as aq,xa as ar,vr as as,Zt as at,ye as au,ya as av,ia as aw,oa as ax,$r as ay,Cr as az,$a as b,Pa as c,pr as d,R as e,pa as f,ze as g,ba as h,ga as i,ar as j,Na as k,Da as l,hr as m,La as n,Oa as o,cr as p,Ra as q,sr as r,Sa as s,ir as t,wa as u,Ba as v,Za as w,Ia as x,er as y,Ea as z};
//# sourceMappingURL=deps-v0MwlOn6.js.map
