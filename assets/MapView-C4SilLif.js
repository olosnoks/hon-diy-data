import{v as j,ao as Ye,F as Ie,y as Z,s as h,T as O,z as Ge,H as Qe,E as et}from"./index-DztEZuEk.js";const tt=j.createContext(Ye),N=()=>j.useContext(tt),I={fontFamily:Ie.mono};function H(e){const t=N(),n=Z(),{kind:a="normal",disabled:s,active:r}=e,i=!!r&&a==="normal",o=a==="danger"?t.onAlarm:a==="primary"?t.onAccent:i?t.bg:t.fg;return h.jsxs("button",{type:e.type??"button",onClick:e.onClick,disabled:s,title:e.title,"aria-label":e["aria-label"],"aria-pressed":r,"data-testid":e.testId,style:{...et(t,{hit:n.hit,primary:a==="primary",danger:a==="danger",disabled:s}),...i?{background:t.fg,color:t.bg,borderColor:t.fg}:{},borderRadius:0,...e.style},children:[e.hotkey&&!n.touch&&h.jsx("span",{style:{...I,fontSize:O.tiny,fontWeight:700,border:`1px solid ${o}`,padding:"0 4px"},children:e.hotkey}),e.children]})}function oe(e){const t=N(),n=Z();return h.jsxs("section",{style:{...Qe(t,{cut:!1}),background:Ge(t),display:"flex",flexDirection:"column",...e.style},children:[(e.title||e.right)&&h.jsxs("header",{style:{display:"flex",alignItems:"center",gap:8,padding:"6px 12px",flexShrink:0,borderBottom:`1px solid ${t.line}`},children:[h.jsx("h3",{style:{margin:0,fontSize:O.label,fontWeight:800,flex:1,minWidth:0,overflowWrap:"anywhere",letterSpacing:e.plainTitle?void 0:"0.07em",textTransform:e.plainTitle?"none":"uppercase"},children:e.title}),e.right]}),h.jsx("div",{style:{padding:n.pad+2,minHeight:0,flex:1,overflow:"auto",...e.bodyStyle},children:e.children})]})}function ge(e,t={}){return{background:e.bg,color:e.fg,border:`2px solid ${e.rule}`,borderRadius:0,padding:"6px 8px",fontSize:14,fontFamily:Ie.sans,fontWeight:600,minHeight:36,boxSizing:"border-box",...t}}function Be(e){return{minHeight:e.hit,...e.touch?{fontSize:16}:{}}}function R(e){const t=N(),n=Z();return h.jsx("input",{type:e.type??"text",value:e.value,disabled:e.disabled,"aria-label":e["aria-label"],placeholder:e.placeholder,onChange:a=>e.onChange(a.target.value),onKeyDown:a=>{a.key==="Enter"&&e.onEnter?.(),a.stopPropagation()},style:ge(t,{...Be(n),...e.monospace?{...I,fontWeight:700}:{},...e.disabled?{opacity:.45}:{},...e.style})})}function nt(e){const t=N(),n=Z();return h.jsx("select",{value:e.value,disabled:e.disabled,"aria-label":e["aria-label"],onChange:a=>e.onChange(a.target.value),style:ge(t,{...Be(n),background:t.sunk,fontWeight:700,cursor:e.disabled?"default":"pointer",...e.disabled?{opacity:.45}:{},...e.style}),children:e.options.map(([a,s])=>h.jsx("option",{value:a,style:{background:t.bg,color:t.fg},children:s},a))})}function at(e){const t=N();return h.jsx("textarea",{value:e.value,readOnly:e.readOnly,rows:e.rows??8,"aria-label":e["aria-label"],placeholder:e.placeholder,spellCheck:!1,onChange:n=>e.onChange?.(n.target.value),onKeyDown:n=>n.stopPropagation(),style:ge(t,{...I,fontSize:O.label,fontWeight:500,width:"100%",resize:"vertical",lineHeight:1.4,...e.readOnly?{border:`1px solid ${t.line}`,borderLeft:`4px solid ${t.rule}`}:{},...e.style})})}function on(e){const t=N(),n=Z(),a=n.touch?26:18;return h.jsxs("label",{style:{display:"inline-flex",alignItems:"center",gap:n.touch?12:8,minHeight:n.hit,fontSize:n.touch?O.body:void 0,cursor:e.disabled?"default":"pointer",fontWeight:600,opacity:e.disabled?.45:1,touchAction:"manipulation"},children:[h.jsx("input",{type:"checkbox",checked:e.checked,disabled:e.disabled,onChange:s=>e.onChange(s.target.checked),style:{width:a,height:a,margin:0,flexShrink:0,accentColor:t.accent}}),e.children]})}function ln(e){const t=N(),n=e.kind==="ok"?t.ok:e.kind==="err"?t.alarm:t.accent;return h.jsxs("div",{role:"status",style:{display:"flex",flexDirection:"column",gap:5,marginTop:8,padding:"6px 10px 8px",background:t.sunk,borderLeft:`4px solid ${n}`},children:[h.jsxs("div",{style:{display:"flex",alignItems:"baseline",gap:12},children:[h.jsx("span",{style:{...I,fontSize:O.value,fontWeight:800,lineHeight:1.05,letterSpacing:"-0.03em"},children:e.pct===null?"":`${Math.round(e.pct)}%`}),h.jsx("span",{style:{fontSize:O.body,fontWeight:700},children:e.stage})]}),h.jsx("div",{role:"progressbar","aria-valuemin":0,"aria-valuemax":100,"aria-valuenow":e.pct??void 0,style:{height:8,background:t.line,position:"relative"},children:h.jsx("div",{style:{position:"absolute",inset:0,width:e.pct===null?"30%":`${Math.max(0,Math.min(100,e.pct))}%`,background:n}})}),e.detail&&h.jsx("span",{style:{color:t.fg2,fontSize:O.label,fontWeight:600},children:e.detail})]})}function ze(e){const t=N(),n=e.status,a={...I,fontSize:O.tiny,fontWeight:800,padding:"2px 7px",display:"inline-block",whiteSpace:"nowrap",boxSizing:"border-box",border:"2px solid transparent"};return n==="verified"?h.jsx("span",{style:{...a,background:t.ok,borderColor:t.ok,color:t.bg},children:"✓ verified"}):n==="suspect"?h.jsx("span",{style:{...a,background:t.alarm,borderColor:t.alarm,color:t.onAlarm},children:"✗ suspect"}):h.jsx("span",{style:{...a,border:`2px dashed ${t.unverified}`,color:t.unverified},children:"? unverified"})}function q(e){const t=N();return h.jsx("p",{style:{color:t.fg2,fontSize:O.label,margin:"6px 0",lineHeight:1.45,...e.style},children:e.children})}function st(e,t,n="application/octet-stream"){const a=new Blob([typeof t=="string"?t:new Uint8Array(t)],{type:n}),s=URL.createObjectURL(a),r=document.createElement("a");r.href=s,r.download=e,r.click(),setTimeout(()=>URL.revokeObjectURL(s),1e3)}function dn(e){return typeof e.arrayBuffer=="function"?e.arrayBuffer().then(t=>new Uint8Array(t)):new Promise((t,n)=>{const a=new FileReader;a.onload=()=>t(new Uint8Array(a.result)),a.onerror=()=>n(a.error),a.readAsArrayBuffer(e)})}const rt=`# hondalog address map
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
version = "p2p-guess-2 (kerpz P2T map)"
ecu = "P2P (confirmed on a 2000 Civic EX, 2026-11-25)"
ecu_variant = "P2P"                     # which of the [variants] below to load

# The plain channel entries describe the first variant listed here.
[variants.P2P]
description = "2000 Civic EX, D16Y8, OBD2B. Confirmed 2026-11-25: Honda reads answer at 10400 baud, only after the wake frame (baud = 10400 under [protocol])."

[variants.P2T]
description = "kerpz's OBD2 test ECU. The addresses in this file are his."
protocol = { baud = 9600 }              # kerpz reads his ECU at 9600

[variants.P28]
description = "Chipped OBD1 P28. Needs the OBD1 datalog link, not this K-line protocol."

# Where the ECU ID bytes are thought to live (kerpz: 20 05 76 0A 5B).
[ecu_id]
addr = 0x76
length = 10

# Framing overrides. Defaults are in hondalog/protocol.py (class Framing).
# Uncomment to change. init_sequence = "" sends no wake-up bytes.
[protocol]
# The stock P2P answers Honda reads at 10400 baud, and only after the wake
# frame below (init_sequence, sent by default). It does not answer at 9600.
baud = 10400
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
summary = "Honda read vs OBD2 PID at warm idle on the 2000 Civic EX P2P (tools/crosscheck_car.py)"
reference = "PID 0C"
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
summary = "Honda read vs OBD2 PID at warm idle on the 2000 Civic EX P2P (tools/crosscheck_car.py)"
reference = "PID 0D"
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
summary = "Honda read vs OBD2 PID at warm idle on the 2000 Civic EX P2P (tools/crosscheck_car.py)"
reference = "PID 05"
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
summary = "Honda read vs OBD2 PID at warm idle on the 2000 Civic EX P2P (tools/crosscheck_car.py)"
reference = "PID 0F"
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
summary = "Honda read vs OBD2 PID at warm idle on the 2000 Civic EX P2P (tools/crosscheck_car.py)"
reference = "PID 0B"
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
status = "unverified"
rate = "slow"
source = "kerpz hobd_uni2 (P2T)"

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
source = "the raw byte is the OBD2 PID 11 byte on the P2P"

[channel.evidence]
date = "2026-11-25T19:45"
method = "crosscheck:iso"
result = "pass"
summary = "raw byte equals the PID 11 byte: 7.8 % at idle both ways"
reference = "PID 11"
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
status = "unverified"
rate = "medium"
source = "kerpz hobd_uni2 (P2T)"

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
summary = "Honda read vs OBD2 PID at warm idle on the 2000 Civic EX P2P (tools/crosscheck_car.py)"
reference = "PID 06"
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
summary = "Honda read vs OBD2 PID at warm idle on the 2000 Civic EX P2P (tools/crosscheck_car.py)"
reference = "PID 07"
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

[[channel]]
name = "ign"
label = "Ignition"
addr = 0x26
length = 1
formula = "(x - 24) / 4"
units = "° BTDC"
min = -10
max = 50
decimals = 1
gauge = true
status = "unverified"
rate = "fast"
source = "kerpz hobd_uni2 (P2T)"

[[channel]]
name = "ign_limit"
label = "Ignition limit"
addr = 0x27
length = 1
formula = "(x - 24) / 4"
units = "°"
min = -10
max = 50
decimals = 1
status = "unverified"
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

[[channel]]
name = "knock"
label = "Knock"
addr = 0x3C
length = 1
formula = "x / 51"
units = "V"
min = 0
max = 5
decimals = 2
status = "unverified"
rate = "slow"
source = "kerpz hobd_uni2 (P2T)"

# ---- status flags -----------------------------------------------------------

[[channel]]
name = "ac_sw"
label = "A/C"
addr = 0x08
length = 1
formula = "bit(x, 1)"
kind = "flag"
status = "verified"
rate = "slow"
source = "P30 (fedorenkoalex) + S2000 (mr-sneezy) bit numbering; confirmed on the 2000 Civic EX P2P; kerpz used bit 2 (the PSP switch)"

[channel.evidence]
date = "2026-11-25T19:45"
method = "manual"
result = "pass"
summary = "bit 1 of 0x08 followed the A/C button twice"
reference = "A/C button"
[[channel]]
name = "vtec"
label = "VTEC"
addr = 0x0A
length = 1
formula = "bit(x, 2)"
kind = "flag"
status = "unverified"
rate = "slow"
source = "VTEC solenoid output: P30 (fedorenkoalex) + S2000 (mr-sneezy); kerpz used bit 3. Not yet seen switching on the P2P"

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

[channel.evidence]
date = "2026-11-25T19:45"
method = "manual"
result = "pass"
summary = "bit 0 of 0x0F off when revved to 1600-2400 rpm, on again at idle"
reference = "rev test"

[[channel]]
name = "fuel_pump"
label = "Fuel pump"
addr = 0x0B
length = 1
formula = "bit(x, 0)"
kind = "flag"
status = "verified"
rate = "slow"
source = "PGM-FI main relay output: P30 (fedorenkoalex) + S2000 (mr-sneezy)"

[channel.evidence]
date = "2026-11-25T19:45"
method = "manual"
result = "pass"
summary = "bit 0 of 0x0B on at key on (pump prime) and while running"
reference = "key-on prime"

[[channel]]
name = "fan"
label = "Fan cmd (ECM)"
addr = 0x0C
length = 1
formula = "bit(x, 1)"
kind = "flag"
status = "unverified"
rate = "slow"
source = "P30 (fedorenkoalex) only; the ECU's own fan command, not the 83 C thermoswitch path"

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

[[channel]]
name = "brake"
label = "Brake"
addr = 0x08
length = 1
formula = "bit(x, 3)"
kind = "flag"
status = "unverified"
rate = "slow"
source = "brake pedal switch: P30 (fedorenkoalex) + S2000 (mr-sneezy)"

[[channel]]
name = "starter"
label = "Starter"
addr = 0x08
length = 1
formula = "bit(x, 0)"
kind = "flag"
status = "verified"
rate = "slow"
source = "starter signal: P30 (fedorenkoalex) + S2000 (mr-sneezy)"

[channel.evidence]
date = "2026-11-25T19:45"
method = "manual"
result = "pass"
summary = "bit 0 of 0x08 set only while cranking"
reference = "key cycle"

# ---- OBD2-only channels -----------------------------------------------------
# Standard Mode 01 PIDs that have no Honda RAM address here. They are read only
# in OBD2-only live mode (the ECU ignores Honda reads but answers ISO 9141-2)
# and stay empty in Honda mode. Fields: name, pid, label, units, min, max,
# decimals, kind, gauge (own tile), plot, rate, source, notes. Decoding is
# SAE J1979's (hondalog/obd2.py), not a formula.

[[obd2]]
name = "o2_post"
pid = 0x15
label = "O2 post"
units = "V"
min = 0
max = 1.2
decimals = 2
gauge = true
plot = true
rate = "medium"
notes = "Downstream (post-catalyst) O2 sensor, bank 1 sensor 2: A / 200 volts"

[[obd2]]
name = "calc_load"
pid = 0x04
label = "Calc load"
units = "%"
min = 0
max = 100
decimals = 0
rate = "medium"
notes = "PID 04 calculated load value. Feeds the load math channel; no tile of its own"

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
expr = "coalesce([calc_load], [map] / [baro] * 100)"
units = "%"
min = 0
max = 100
decimals = 0
description = "OBD2 PID 04 calculated load when the ECU sends it, otherwise manifold pressure as a share of barometric pressure."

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
`,it=Array.from({length:256},(e,t)=>t.toString(16).toUpperCase().padStart(2,"0"));function be(e){return e>=0&&e<=255?it[e]:"--"}function cn(e){const t=e.replace(/,/g," ").replace(/0x/g," ").replace(/0X/g," "),n=[];for(let a of t.split(/\s+/).filter(Boolean)){if(a.length%2&&(a="0"+a),!/^[0-9a-fA-F]+$/.test(a))throw new Error(`not hex: ${a}`);for(let s=0;s<a.length;s+=2)n.push(parseInt(a.slice(s,s+2),16))}return Uint8Array.from(n)}function ke(e){return Array.from(e,t=>be(t)).join(" ")}function Ne(e){let t=0;for(let n=0;n<e.length;n++)t+=e[n];return-t&255}function ot(e){return Uint8Array.from([...Array.from(e),Ne(e)])}function lt(e){let t=0;for(let n=0;n<e.length;n++)t+=e[n];return e.length>0&&(t&255)===0}function dt(e,t=0,n=3){for(let a=0;a<e.length-2;a++){if(t>=0&&e[a]!==t)continue;const s=e[a+1]-n+3;if(s>=3&&a+s<=e.length){const r=Array.from(e).slice(a,a+s);if(lt(r))return Uint8Array.from(r)}}return null}function he(e,t=32){if(e.length!==5&&e.length!==4||e[0]!==t||e[1]!==5)return!1;const n=e[3];return n>=1&&n<=16}function ct(e,t){return t>=e.t0&&t<=(e.t1??1/0)}class ye{mem=[];times=[];marks=[];meta={};get length(){return this.mem.length}append(t,n){this.mem.push(Int16Array.from(t)),this.times.push(typeof n=="number"?new Float64Array(256).fill(n):Float64Array.from(n))}get t(){return this.times.map(t=>t.reduce((n,a)=>Math.max(n,a),-1/0))}readAddresses(){const t=[];for(let n=0;n<256;n++)this.mem.some(a=>a[n]>=0)&&t.push(n);return t}memAt(t){const n=this.mem[t],a=new Map;for(let s=0;s<256;s++)n[s]>=0&&a.set(s,n[s]);return a}window(t,n){const a=new ye;return this.t.forEach((r,i)=>{r>=t&&r<=n&&(a.mem.push(this.mem[i]),a.times.push(this.times[i]))}),a.marks=[...this.marks],a.meta={...this.meta},a}markMask(t){return this.times.map(n=>Array.from(n,a=>this.marks.some(s=>s.label===t&&ct(s,a))))}}const Ce="OBD2 only: this ECU answers standard OBD2 (ISO 9141-2), not Honda reads, so the sweep and the console are off. Live values, codes and readiness still work.",Ae=Array.from({length:16},(e,t)=>[t*16,16]);class Le{constructor(t,n=()=>performance.now()/1e3){this.link=t,this.clock=n}static HIST=120;cur=new Int16Array(256).fill(-1);fresh=new Uint8Array(256);changes=new Int32Array(256);minv=new Int16Array(256).fill(255);maxv=new Int16Array(256);sweeps=0;sweepS=0;sweeping=!1;revision=0;expert=!1;expertLog=[];hist=[];histT=[];consoleText="";blocks=Ae;loop=null;listeners=new Set;sweepListeners=new Set;available(){return!!this.link&&this.link.available()&&!this.obd2Only()}obd2Only(){return!!this.link?.obd2Only?.()}subscribe(t){return this.listeners.add(t),()=>this.listeners.delete(t)}onSweep(t){return this.sweepListeners.add(t),()=>this.sweepListeners.delete(t)}bump(){this.revision++;for(const t of this.listeners)t()}setBlocks(t){this.blocks=t??Ae}setSweeping(t){this.sweeping=t&&this.available(),t&&this.obd2Only()&&(this.consoleText=Ce),this.bump(),this.sweeping&&!this.loop&&(this.loop=this.run().finally(()=>{this.loop=null}))}async stopped(){await this.loop}async run(){for(;this.sweeping&&this.available();)await this.sweepOnce(),await new Promise(t=>setTimeout(t,0));this.sweeping&&(this.sweeping=!1,this.bump())}async sweepOnce(){const t=this.link;if(!t)return;const n=this.clock(),a=new Float64Array(256).fill(NaN),s=new Int16Array(256).fill(-1);this.fresh.fill(0);let r=0,i="";for(const[d,c]of this.blocks){if(!this.available())break;let b;try{b=await t.readMem(d,c)}catch(y){r++,i=y.message;continue}const m=this.clock();for(let y=0;y<b.length&&d+y<256;y++){const x=d+y,C=b[y],A=this.cur[x];A>=0&&A!==C&&(this.fresh[x]=1,this.changes[x]++),this.minv[x]=Math.min(this.minv[x],C),this.maxv[x]=Math.max(this.maxv[x],C),this.cur[x]=C,s[x]=C,a[x]=m}}if(r===this.blocks.length){this.sweeping=!1,this.consoleText=`sweep stopped: ${i||"no reply"}`,this.bump();return}const o=this.clock();this.sweeps++,this.sweepS=o-n,this.hist.push(Int16Array.from(this.cur)),this.histT.push(o),this.hist.length>Le.HIST&&(this.hist.shift(),this.histT.shift());for(const d of this.sweepListeners)d(s,a,o);this.bump()}clearChanges(){this.changes.fill(0),this.fresh.fill(0);for(let t=0;t<256;t++){const n=this.cur[t];this.minv[t]=n>=0?n:255,this.maxv[t]=n>=0?n:0}this.hist=[],this.histT=[],this.sweeps=0,this.bump()}history(t){return this.hist.map(n=>n[t]).filter(n=>n>=0)}recording(){const t=new ye;return this.hist.forEach((n,a)=>{n.some(s=>s>=0)&&t.append(n,this.histT[a])}),t}console(){return this.consoleText}setConsole(t){this.consoleText=t,this.bump()}setExpert(t){this.expert=t,this.bump()}async send(t,n){const a=this.link;if(!a||!this.available()||!t.length||!a.raw)return this.setConsole(this.obd2Only()?Ce:"not connected"),this.consoleText;const s=n?ot(t):t;if(!this.expert&&!he(s))return this.setConsole("!! refused: only read requests (20 05 addr len) go out; switch Expert on to send anything else"),this.consoleText;this.expert&&!he(s)&&this.expertLog.push(`${new Date().toISOString()} ${ke(s)}`);const r=this.clock();try{const{echo:i,rest:o}=await a.raw(s),d=(this.clock()-r)*1e3;let c;o.length?dt(o)?c="checksum OK":c="no valid frame":c="no reply"+(i.length?"":", no echo: check cable and 12 V"),this.setConsole(`${ke(o)||"(nothing)"}  ·  ${c} · ${d.toFixed(0)} ms`)}catch(i){this.setConsole(`!! ${i.message}`)}return this.consoleText}exportText(t=new Date){const n=r=>String(r).padStart(2,"0"),s=[`# hondalog memory sweep, ${`${t.getFullYear()}-${n(t.getMonth()+1)}-${n(t.getDate())} ${n(t.getHours())}:${n(t.getMinutes())}:${n(t.getSeconds())}`}, ${this.sweeps} sweeps`,"# addr value min max changes"];for(let r=0;r<256;r++){const i=this.cur[r];i>=0&&s.push(`0x${r.toString(16).toUpperCase().padStart(2,"0")} ${i.toString(16).toUpperCase().padStart(2,"0")} ${this.minv[r]} ${this.maxv[r]} ${this.changes[r]}`)}return s.join(`
`)+`
`}}function ht(e){const t=[0,e.length+3&255,...Array.from(e)];return Uint8Array.from([...t,Ne(t)])}class ut{constructor(t=()=>performance.now()/1e3,n=0){this.clock=t,this.delayMs=n,this.t0=t()}state={rpm:780,ac:!1,brake:!1,load:!1,key:!0,running:!0,rev:0,ect:82};t0;available(){return!0}act(t){const n=this.state;switch(t){case"ac_on":n.ac=!0;break;case"ac_off":n.ac=!1;break;case"brake_on":n.brake=!0;break;case"brake_off":n.brake=!1;break;case"load_on":n.load=!0;break;case"load_off":n.load=!1;break;case"rev":n.rev=this.clock();break;case"rev_hold":n.rpm=3e3;break;case"rev_release":n.rpm=780;break;case"key_off":n.key=!1,n.running=!1;break;case"key_on":n.key=!0;break;case"stall":n.running=!1;break;case"start":n.key=!0,n.running=!0,n.rpm=780;break}}ram(){const t=this.state,n=this.clock()-this.t0,a=new Int16Array(256).fill(0);let s=t.running?t.rpm+15*Math.sin(n*1.3)+(t.ac?40:0):0;t.running&&t.rev&&this.clock()-t.rev<2&&(s=2e3);const r=Math.round(s*4);return a[0]=r>>8&255,a[1]=r&255,a[8]=132|(t.ac?2:0)|(t.brake?8:0),a[10]=16|(t.running?128:0),a[11]=(t.running?65:0)|(t.key&&!t.running?32:0)|(t.ac&&t.running?2:0),a[12]=t.load?0:1,a[15]=t.running?1:0,a[16]=Math.round(200-t.ect*1.5),a[18]=t.running?Math.round((35+Math.sin(n))/.716):147,a[19]=147,a[20]=s>1500?40:0,a[21]=t.running?Math.round(51.3*(.45+.4*Math.sin(n*3))):0,a[23]=Math.round((t.running?14.1-(t.load?.3:0):12.4)*10.45),a[25]=Math.round((t.load?40:20)*2.5371),a[28]=a[25],a[32]=128+Math.round(10*Math.sin(n*2)),a[39]=s<845?0:Math.min(4,Math.floor((s-845)/50)+1),a[40]=t.running?10+(t.ac?20:0)+(t.load?8:0):0,a[41]=t.running?40+(t.ac?25:0)+(t.load?10:0):0,a[47]=Math.floor(n/33)&255,a[51]=55,a[53]=45,a[54]=7,a[56]=25,a[57]=25,a[58]=25,a[50]=45-(Math.floor(n*7)%17===0?1:0),a[55]=45,a[118]=12,a[119]=168,a[154]=t.running?2:1,a[156]=t.running?60:0,a[160]=t.running?48:0,a[164]=t.running?1:0,a}async readMem(t,n){if(this.delayMs&&await new Promise(s=>setTimeout(s,this.delayMs)),!this.state.key)throw new Error("no reply");const a=this.ram();return Uint8Array.from({length:Math.min(n,256-t)},(s,r)=>a[t+r])}async raw(t){if(he(t)){const n=await this.readMem(t[2],t[3]);return{echo:t,rest:ht(n)}}return{echo:t,rest:new Uint8Array}}}const hn=["high","medium","low","none"],G="README.md",T="drive-bytes.md",_e="2026-11-27/index-bytes.md",K="2026-11-27/output-bytes.md",z="2026-11-27/analog-bytes.md",ft="2026-11-27/idle-810.md";function w(e,t,n,a,s,r,i){return{key:`0x${e.toString(16).toUpperCase().padStart(2,"0")}${t===null?"":"."+t}`,addr:e,bit:t,name:n,what:a,evidence:s,confidence:r,notes:"",source:i}}const mt=[w(3,null,"dead_03_07","0x03-0x07: 0 in every read, driving included","3,198 slow reads incl. WOT, interstate, decel cut","high",T),w(8,0,"starter","starter input","set in the first cranking read only","high",T),w(8,2,"psp","P/S pressure switch, 0 = steering loaded (formula 1 - bit(x, 2))","18 zeros, all junction turns or parking; never with yaw < 10°/s","high",T),w(8,3,"brake","brake switch","set in 97 % of reads decelerating harder than 4 km/h/s","high",T),w(8,7,"not clutch/gear","always 1: all gears, neutral, every clutch take-up; probably the A/T P/N input fixed on the M/T","constant; manual: no clutch or gear input on this ECM","high",T),w(9,null,"scs?","all bits 0; literature b3 = SCS (service check)","never jumped while driving","low",T),w(10,2,"vtec","VTEC solenoid on","1 in one read at 5,376 rpm WOT (23:03:11.70), 0 at 4,786","medium",T),w(10,7,"ecu_ready?","always 1 with the key on","flag-bits.md","low",T),w(11,6,"o2_heater","O2-sensor heater control output: off with the engine stopped, on from the first running read, off above ~3,500 rpm at MAP ≥ ~84 kPa (even in closed loop at 100 km/h); not ALTC (no voltage step); primary or secondary heater unknown","43 zero reads: key-on, crank and 8 high-load episodes; ALT FR +1.3 % (~1-3 A) with it on, battery unchanged","medium",K),w(12,0,"altc?","ALTC, alternator control (1 = normal charging): drops to 0 for a moment at a sudden electrical load step at idle","in those reads ALT FR rises half as much and the battery dips 2.5× deeper; three published tables name the bit Alt-C; ECM pin C2 ALTC exists","medium",K),w(12,3,"vtec_psw","VTEC pressure switch (oil pressure feedback)","set in the same single read as 0x0A b2","low",T),w(13,null,"dead_0d","dead on this car: 0 in all 22,658 reads (key-on, crank, A/C, brake, PSP, VTEC, WOT, decel cut); flags for hardware it does not have. The P2T 'bit 3 = engine-mount solenoid' cannot apply: the 1999-2000 P2P pinout has no such output","output-bytes.md; manual pinout p.361-364 (2026-11-27/ecu-io-checklist.md)","high",K),w(14,null,"dead_0e","dead on this car: 0 in all 22,658 reads; drop from the map after a cold-start log","output-bytes.md","high",K),w(15,0,"closed_loop","0 for ~14 s after start, in decel fuel cut and in WOT enrichment","10.5 % of reads 0, matching 0x9A = 4","high",T),w(22,null,"dead_16","dead: 0 in 8,682 reads (crank, WOT, 5,400 rpm, 107 km/h, decel cut, hours of idle); most likely an unused analog slot on this variant (a heater state would be a bit)","confirm on a cold-start log, then drop","high",K),w(26,null,"dead_1a_1f","0x1A, 0x1B, 0x1D-0x1F: 0 in every read","idle and driving","high",T),w(28,null,"eld copy","copy of ELD (0x19)","equal in 3,198 of 3,198 reads, both passes","high",G),w(33,null,"dead_21_23","0x21, 0x23 (neighbours of LTFT): 0","idle and driving","high",T),w(39,null,"ign_corr_27","ignition correction / limit in 1/4° counts (~0.23° advance per count at fixed rpm and MAP). Below 41 kPa an exact rpm quantiser 0-4 (steps of 58.7 rpm from 781, saturating at 1,016); 41-50 kPa a MAP ramp; above ~50 kPa a remembered state that drops on fast rpm rises and WOT and climbs back 0.2-0.7 counts/s: knock-control timing recovery. Not a table index","24,500 reads over 34 drives","medium",_e),w(40,null,"iacv","IAC valve, relative: opens with the throttle off idle to ~200, dashpot decay 20 → 6 over ~15 s after a stop","Spearman 0.92 with TPS off idle","medium",T),w(41,null,"iac_cmd","idle air control command before the output curve; 0x28 is a fixed, lagged function of it","r 0.95 with 0x28, same curve in both drives, moves first; hondamotor.ru lists IAC at 0x29","high",G),w(42,null,"iac_learn","learned idle air (IAC learn) in backup RAM: at fully warm idle a lagged copy of the IAC command, otherwise frozen or moving very slowly; survives key-off","output-bytes.md (medium-high)","medium",K),w(43,null,"dead_2b_31","0x2B-0x2E, 0x30, 0x31, 0x34: 0","idle and driving","high",T),w(47,null,"purge_duty?","EVAP purge enable timer / ramp (not the duty itself): runs only with ECT above ~66-69 °C, ramps with airflow, cut in decel and on throttle moves, STFT falls as it rises; the ~810 rpm purge idle follows 5-12 s after it tops out; reset by a start, rpm > 1,000 or ECT < ~68 °C","idle-810: a 450-480 s rule gets 96.5-97 % of 6,893 idle seconds right; manual p.491: 810 ± 50 rpm = purging","medium",ft),w(50,null,"analog_32","live 8-bit sample of a fixed, ratiometric ~0.88 V input: an unused ECM input pin with a bias (or an internal reference); 45, single-read dips to 44 (4.2 %), independent of 0x37; not the EVAP tank pressure","meter check: key on, ECM C6 and A29 against C18 (~0.88 V at C6, ~2.5 V at A29)","medium",z),w(51,null,"purge_ect_thr","constant 55 = 67.5 °C on the ECT scale: most likely the EVAP purge enable threshold (manual: 68 °C)","a cold-start log with 0x2F: purge must not start while ECT raw > 55","low",z),w(53,null,"ect_thr_35","constant 45 = 75.6 °C on the ECT scale (warm-up or thermostat-open level?); never flickers","a cold-start log: a bit that changes as ECT raw falls through 45","low",z),w(54,null,"const_36","constant 7: a calibration count or index (or a 0.14 V ECT short limit)","needs the ROM","none",z),w(55,null,"analog_37","the same kind as 0x32 (a second biased input, or the same pin sampled crank-synchronously): 45, dips to 44 in 6.6 % of reads, fewer with rpm and load","analog-bytes.md","medium",z),w(56,null,"const_38","0x38 = 0x39 = 25 = 99.5 °C on the ECT scale: a stored constant (ECM fan or A/C-cut level?)","a long hot idle until the fan runs: does FANC switch at ECT raw ≈ 25?","low",z),w(58,0,"post_start?","0x3A = 25, bit 0 cleared for the first ~8 s after a start and back as the front O2 leaves its bias rail: a post-start / O2-active flag","a cold start from key-on: does the 24 period last as long as the O2 sits at 200?","low",z),w(59,null,"dead_3b","0 in every read","idle and driving","high",T),w(60,null,"knock_level","knock-sensor background-noise level: noisy (each read independent), rises about with rpm^2.9, ignores load, the same in fuel cut; not a column index. The x/51 V formula is unverified","23,300 reads; any step model leaves 19 % misclassified","medium",_e),w(118,null,"idle_target","idle target x/4 rpm (0x76-0x77); ECT-driven, −60 rpm while rolling at low ECT","rpm follows 2-3 s later, r 0.95","medium",G),w(120,null,"ecu_id","ECU id / constants start here (not 0x76)","sweep-40-ff.md","medium",G),w(128,null,"monitor_80_8c","0x80-0x8C: per-monitor status / condition bit fields, high nibble unused; lead: bit 2 = incomplete (three bytes have it, three monitors are incomplete)","one read of 0x80-0x9F plus PID 01 at the next key-on","low",z),w(134,null,"o2_monitor?","monitor status bits; lead: the O2 monitor (one of 0x86/0x88/0x8B should lose bit 2 when PID 01 clears a monitor). Earlier read as a small signed table following STFT","sweep-40-ff.md; analog-bytes.md section 3","low",z),w(143,null,"ltft_cell_2?","142 = +10.9 %: a second long-term fuel-trim cell (LTFT 0x22 was 138-145 all evening)","read 0x80-0x9F after 20 min of steady cruising: a trim cell moves slowly and differently from 0x22","low",z),w(148,null,"monitor_94_99","0x94/0x95/0x96/0x99 = 2/15/4/5: 0x95 = supported non-continuous monitors (0x0F), 0x94 = complete mask (heater), 0x96 and 0x99 monitor bookkeeping or counters","PID 01 at the next key-on after highway driving","low",z),w(154,null,"fuel_status","OBD2 PID 03 encoding: 1 = open loop not ready, 2 = closed loop, 4 = open loop driving","1 after start, 2 closed, 4 fuel cut and WOT","high",T),w(155,null,"dead_9b_9f","0x9B, 0x9D-0x9F: 0","idle and driving","high",T),w(156,null,"load_ecu","calculated load (PID 04), 12.5-98 %","98 % at WOT","medium",G),w(160,null,"o2_2","rear O2 (x / 51.3 V): 0.74 V median at cruise, independent of the front, 0.02 V in cut; 201 = start-up default","r 0.11 with the front at any lag on the highway","medium",T),w(164,0,"xa4_b0","an idle-control status bit: on ~2 s after the radiator-fan load dropped off (rpm overshot), off ~46 s later with no visible trigger","one event, in the only full sweep","low",K)],Se="hondalog.bytes.unknown",pt={load(){try{return JSON.parse(globalThis.localStorage?.getItem(Se)??"{}")}catch{return{}}},save(e){try{globalThis.localStorage?.setItem(Se,JSON.stringify(e))}catch{}}};function un(e,t=mt){const n=e.load();return t.map(a=>({...a,...n[a.key]??{}}))}function fn(e,t,n){const a=e.load();a[t]={...a[t]??{},...n},e.save(a)}const gt=rt;function mn(){return{link:new ut,demo:!0,live:null,mapText:gt,saveMap:null,notes:pt,clock:()=>performance.now()/1e3}}let ue={};function pn(e){ue={...ue,...e}}function gn(){return ue}const bn=j.createContext(null);/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */function bt(e,t){let n=e.slice(0,t).split(/\r?\n/);return[n.length,n.pop().length+1]}function yt(e,t,n){let a=e.split(/\r?\n/),s="",r=(Math.log10(t+1)|0)+1;for(let i=t-1;i<=t+1;i++){let o=a[i-1];o&&(s+=i.toString().padEnd(r," "),s+=":  ",s+=o,s+=`
`,i===t&&(s+=" ".repeat(r+n+2),s+=`^
`))}return s}class v extends Error{line;column;codeblock;constructor(t,n){const[a,s]=bt(n.toml,n.ptr),r=yt(n.toml,a,s);super(`Invalid TOML document: ${t}

${r}`,n),this.line=a,this.column=s,this.codeblock=r}static x(t,n,a){throw new v(t,{toml:n.s,ptr:a??n.p})}}/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */function Fe(e){let t=e.p,n=e.s.charCodeAt(e.p++),a=n,s=n===39,r=n===e.s.charCodeAt(e.p)&&n===e.s.charCodeAt(e.p+1);r&&((n=e.s.charCodeAt(e.p+=2))===10?e.p++:n===13&&e.s.charCodeAt(e.p+1)===10&&(e.p+=2));let i="",o=e.p,d=0;for(;e.p<e.s.length;e.p++)if(n=e.s.charCodeAt(e.p),r&&(n===10||n===13&&e.s.charCodeAt(e.p+1)===10))d=d&&3;else if(n<32&&n!==9||n===127)v.x("control characters are not allowed in strings",e);else if((!d||d===3)&&n===a&&(!r||e.s.charCodeAt(e.p+1)===a&&e.s.charCodeAt(e.p+2)===a)){if(r&&(e.s.charCodeAt(e.p+3)===a&&e.p++,e.s.charCodeAt(e.p+3)===a&&e.p++),!d){let c=e.s.slice(o,e.p);i=i?i+c:c}return e.p+=r?3:1,i}else if(!d)!s&&n===92&&(i+=e.s.slice(o,o=e.p),d=1);else if(d===1)if(n===120||n===117||n===85){let c=e.p++-1,b=0,m=n===120?2:n===117?4:8;for(let y=0;y<m;y++,e.p++){let x=e.s.charCodeAt(e.p),C=x>=48&&x<=57?x-48:x>=65&&x<=70?x-65+10:x>=97&&x<=102?x-97+10:-1;C<0&&v.x("invalid non-hex character in unicode escape",e),b=b<<4|C}(b<0||b>1114111||b>=55296&&b<=57343)&&v.x("invalid unicode escape",e,c),i+=String.fromCodePoint(b),o=e.p--,d=0}else r&&(n===32||n===9)?d=2:(n===98?i+="\b":n===116?i+="	":n===110?i+=`
`:n===102?i+="\f":n===114?i+="\r":n===101?i+="\x1B":n===34?i+='"':n===92?i+="\\":v.x("unrecognised escape sequence",e),o=e.p+1,d=0);else n!==32&&n!==9&&(d===2&&v.x("invalid escape: only line-ending whitespace may be escaped",e,o),d=!s&&n===92?1:0,o=e.p);v.x("unfinished string",e,t)}/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */let xt=/^(\d{4}-\d{2}-\d{2})?[Tt ]?(?:(\d{2}):\d{2}(?::\d{2}(?:\.\d+)?)?)?(Z|z|[-+]\d{2}:\d{2})?$/i;class Y extends Date{#t=!1;#n=!1;#e=null;constructor(t,n,a){let s=!0,r=!0,i="Z",o;if(typeof t=="string")if(n)e:{if(n<3){if(+t.slice(11,13)>23){t="";break e}n===2?(i=null,t+="Z"):(o=t.charCodeAt(t.length-1))!==90&&o!==122&&(i=t.slice(t.length-6)),a&&(t=t.slice(0,10)+"T"+t.slice(11))}else n===4&&(t=+t.slice(0,2)>23?"":`0000-01-01T${t}Z`);s=n!==4,r=n!==3}else{let d=t.match(xt);d?(d[1]||(s=!1,t=`0000-01-01T${t}`),r=!!d[2],r&&t[10]===" "&&(t=t.replace(" ","T")),d[2]&&+d[2]>23?t="":(i=d[3]||null,!i&&r&&(t+="Z"))):t=""}super(t),isNaN(this.getTime())||(this.#t=s,this.#n=r,this.#e=i)}isDateTime(){return this.#t&&this.#n}isLocal(){return!this.#t||!this.#n||!this.#e}isDate(){return this.#t&&!this.#n}isTime(){return this.#n&&!this.#t}isValid(){return this.#t||this.#n}toISOString(){let t=super.toISOString();if(this.isDate())return t.slice(0,10);if(this.isTime())return t.slice(11,23);if(this.#e===null)return t.slice(0,-1);if(this.#e==="Z"||this.#e==="z")return t;let n=+this.#e.slice(1,3)*60+ +this.#e.slice(4,6);return n=this.#e[0]==="-"?n:-n,new Date(this.getTime()-n*6e4).toISOString().slice(0,-1)+this.#e}static wrapAsOffsetDateTime(t,n="Z"){let a=new Y(t);return a.#e=n,a}static wrapAsLocalDateTime(t){let n=new Y(t);return n.#e=null,n}static wrapAsLocalDate(t){let n=new Y(t);return n.#n=!1,n.#e=null,n}static wrapAsLocalTime(t){let n=new Y(t);return n.#t=!1,n.#e=null,n}}/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */function D(e,t=10){return t===16?e>47&&e<58||e>64&&e<71||e>96&&e<103:e>47&&e<48+t}function fe(e,t){return e===32||e===9||e===10||e===13||t&&(e===t||e===44)||e===35}function xe(e,t){let n=e.p,a=e.s.charCodeAt(e.p);if(a===91||a===123){e.d--||v.x("document contains excessively nested structures. aborting.",e);let s=a===91?At(e):Ct(e);return e.d++,s}return a===34||a===39?Fe(e):a===116?((e.s.charCodeAt(++e.p)!==114||e.s.charCodeAt(++e.p)!==117||e.s.charCodeAt(++e.p)!==101)&&v.x("invalid value",e,n),e.p++,!0):a===102?((e.s.charCodeAt(++e.p)!==97||e.s.charCodeAt(++e.p)!==108||e.s.charCodeAt(++e.p)!==115||e.s.charCodeAt(++e.p)!==101)&&v.x("invalid value",e,n),e.p++,!1):a===43||a===45?se(e,e.p,e.s.charCodeAt(++e.p),44-a,t):e.s.charCodeAt(e.p+4)===45&&e.s.charCodeAt(e.p+7)===45?wt(e,a,t):e.s.charCodeAt(e.p+2)===58?vt(e,a,t):se(e,e.p,a,0,t)}function se(e,t,n,a,s){let r=n,i=0,o=!1;if(r===105)return(e.s.charCodeAt(++e.p)!==110||e.s.charCodeAt(++e.p)!==102)&&v.x("invalid value",e,t),e.p++,(a||1)/0;if(r===110)return(e.s.charCodeAt(++e.p)!==97||e.s.charCodeAt(++e.p)!==110)&&v.x("invalid value",e,t),e.p++,NaN;if(r===48){if(++e.p>=e.s.length||fe(r=e.s.charCodeAt(e.p),s))return e.bi===!0?0n:0;if(!a){if(r===120)return le(e,t,16,s);if(r===98)return le(e,t,2,s);if(r===111)return le(e,t,8,s)}r===46?i=2:r===101||r===69?i=4:v.x("illegal leading zero",e,t)}else D(r)||v.x("invalid value",e,t);for(;++e.p<e.s.length&&(r=e.s.charCodeAt(e.p),!fe(r,s));)i||(i=1),r===95?(i&1||v.x("illegal underscore",e),i+=11,o=!0):i===1&&r===46?i=2:(i===1||i===3)&&(r===101||r===69)?i=4:i===4&&(r===43||r===45)?i=6:D(r)?i>9?i-=11:i&1||i++:v.x("illegal character in numeric literal",e);if(!i){let c=(n-48)*(a||1);return e.bi===!0?BigInt(c):c}i&1||v.x("unfinished numeric value",e,t);let d=e.s.slice(t,e.p);return o&&(d=d.replaceAll("_","")),i>1?parseFloat(d):Ue(e,d,10,t)}function le(e,t,n,a){let s,r=1;for(;++e.p<e.s.length&&(s=e.s.charCodeAt(e.p),!fe(s,a));)s===95?(r&1&&v.x("illegal underscore",e),r=3):D(s,n)?r&1&&r--:v.x("illegal character in numeric literal",e);r&1&&v.x("unfinished numeric value",e);let i=e.s.slice(t+2,e.p);return r&&(i=i.replaceAll("_","")),Ue(e,i,n,t)}function Ue(e,t,n,a){if(e.bi!==!0)e:{let s=parseInt(t,n);if(!Number.isSafeInteger(s)){if(e.bi)break e;v.x("integer value cannot be represented losslessly",e,a)}return s}return BigInt(n===10?t:(n===2?"0b":n===8?"0o":"0x")+t)}function wt(e,t,n){let a=e.p++,s;if(!D(t)||!D(e.s.charCodeAt(e.p++))||!D(e.s.charCodeAt(e.p++))||!D(e.s.charCodeAt(e.p++)))return se(e,e.p=a,t,0,n);if(e.p+=5,D(e.s.charCodeAt(e.p++))||v.x("invalid date-time: date part is malformed",e,a),e.p>=e.s.length||((t=e.s.charCodeAt(e.p))!==32||(s=!0,!D(e.s.charCodeAt(e.p+1))))&&t!==84&&t!==116){let i=e.s.slice(a,e.p);return Q(e,i,3,!1,a)}if(e.s.charCodeAt(e.p+=3)!==58&&v.x("invalid date-time: time part is malformed",e,a),e.s.charCodeAt(e.p+=3)===58&&(e.p+=3),e.s.charCodeAt(e.p)===46)for(;D(e.s.charCodeAt(++e.p)););if(t=e.s.charCodeAt(e.p)){if(t===90||t===122){let i=e.s.slice(a,++e.p);return Q(e,i,1,s,a,"[+00:00]")}if(t===43||t===45){let i=e.s.slice(a,e.p+=6);return Q(e,i,1,s,a,!e.ld&&"["+e.s.slice(e.p-6,e.p)+"]")}}let r=e.s.slice(a,e.p);return Q(e,r,2,s,a)}function vt(e,t,n){let a=e.p;if(!D(t)||!D(e.s.charCodeAt(++e.p)))return se(e,--e.p,t,0,n);if(e.s.charCodeAt(e.p+=4)===58&&(e.p+=3),e.s.charCodeAt(e.p)===46)for(;D(e.s.charCodeAt(++e.p)););let s=e.s.slice(a,e.p);return Q(e,s,4,!1,a)}function Q(e,t,n,a,s,r){if(e.ld){let i=new Y(t,n,a);return i.isValid()||v.x("invalid date",e,s),i}try{switch(r&&(t+=r),n){case 1:return Temporal.ZonedDateTime.from(t);case 2:return Temporal.PlainDateTime.from(t);case 3:return Temporal.PlainDate.from(t);case 4:return Temporal.PlainTime.from(t)}}catch(i){v.x(i instanceof Error?i.message:""+i,e,s)}}/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */function kt(e){for(;e.p<e.s.length;e.p++){let t=e.s.charCodeAt(e.p);if(t===10)break;if(t===13&&e.s.charCodeAt(e.p+1)===10){e.p++;break}(t<32&&t!==9||t===127)&&v.x("control characters are not allowed in comments",e)}}function W(e,t,n){let a;for(;e.p<e.s.length;){for(;e.p<e.s.length&&((a=e.s.charCodeAt(e.p))===32||a===9||!t&&(a===10||a===13&&e.s.charCodeAt(e.p+1)===10));)e.p++;if(n||a!==35)break;kt(e)}}/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */function me(e,t=61){let n,a=0,s=[],r,i=e.s.charCodeAt(n=e.p);do{if(i===t)return a||v.x("unexpected end of key",e),a===1&&s.push(e.s.slice(r,e.p)),e.p++,s;i===46?(a||v.x("illegal empty bare key",e),a===1&&s.push(e.s.slice(r,e.p)),a=0):!a&&(i===34||i===39)?(i===e.s.charCodeAt(e.p+1)&&i===e.s.charCodeAt(e.p+2)&&v.x("illegal quoted key: multiline strings are not allowed",e),s.push(Fe(e)),a=2,e.p--):i===32||i===9?a===1&&(s.push(e.s.slice(r,e.p)),a=2):a===2||i<48&&i!==45||i>57&&i<65||i>90&&i<97&&i!==95||i>122?v.x("illegal character in key",e):a||(a=1,r=e.p)}while(i=e.s.charCodeAt(++e.p));v.x("incomplete key-value: cannot find end of key",e,n)}function Ct(e){let t=e.p++,n=Object.create(null),a=new Set,s;for(;e.p<e.s.length;){if(W(e),(s=e.s.charCodeAt(e.p))===125)return e.p++,n;let r,i=n,o=!1,d=e.p,c=me(e);for(let m=0;m<c.length;m++){m&&(i=o?i[r]:i[r]=Object.create(null)),r=c[m],(o=Object.hasOwn(i,r))&&(typeof i[r]!="object"||a.has(i[r]))&&v.x("trying to redefine an already defined value",e,d);let y=r==="__proto__";if(e.uk&&(y||r==="constructor")){i=e.uk!==1&&v.x("document contains an unsafe property",e,d);break}!o&&y&&Object.defineProperty(i,r,{enumerable:!0,configurable:!0,writable:!0})}o&&v.x("trying to redefine an already defined value",e,d),W(e,!0,!0);let b=xe(e,125);if(i&&typeof(i[r]=b)=="object"&&a.add(b),W(e),(s=e.s.charCodeAt(e.p++))===125)return n;s!==44&&v.x("expected comma or end of structure",e,e.p-1)}v.x("unfinished table",e,t)}function At(e){let t=e.p++,n=[],a;for(;e.p<e.s.length;){if(W(e),(a=e.s.charCodeAt(e.p))===93)return e.p++,n;if(n.push(xe(e,93)),W(e),(a=e.s.charCodeAt(e.p++))===93)return n;a!==44&&v.x("expected comma or end of structure",e,e.p-1)}v.x("unfinished array",e,t)}/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */function Te(e,t,n,a,s){let r=n,i=a,o,d=!1,c;for(let b=0;b<t.length;b++){if(b){if(r=d?r[o]:r[o]=Object.create(null),i=(c=i[o]).c,s===0&&(c.t===1||c.t===2))return null;if(c.t===2){let m=r.length-1;r=r[m],i=i[m].c}}if(o=t[b],(d=Object.hasOwn(r,o))&&i[o]?.t===0&&i[o]?.d)return null;if(!d){let m=o==="__proto__";if(e.uk&&(m||o==="constructor"))return!1;m&&(Object.defineProperty(r,o,{enumerable:!0,configurable:!0,writable:!0}),Object.defineProperty(i,o,{enumerable:!0,configurable:!0,writable:!0})),i[o]={t:b<t.length-1&&s===2?3:s,d:!1,i:0,c:Object.create(null)}}}if(c=i[o],c.t!==s&&!(s===1&&c.t===3)||(s===2&&(c.d||(c.d=!0,r[o]=[]),r[o].push(r=Object.create(null)),c.c[c.i++]=c={t:1,d:!1,i:0,c:Object.create(null)}),c.d))return null;if(c.d=!0,s===1)r=d?r[o]:r[o]=Object.create(null);else if(s===0&&d)return null;return[o,r,c.c]}function je(e,t,n){(t===null||e.uk===2)&&v.x(t===null?"trying to redefine an already defined table or value":"document contains an unsafe property",e,n)}function He(e,t={}){let n={s:e,p:0,d:t.maxDepth??1e3,bi:t.integersAsBigInt??!1,ld:t.useLegacyDate??!0,uk:t.unsafeKeyBehaviour==="throw"?2:t.unsafeKeyBehaviour==="drop"?1:0},a=Object.create(null),s=Object.create(null),r,i=!1,o=a,d=s;for(e.charCodeAt(0)===65279&&n.p++,W(n);n.p<e.length;){if(e.charCodeAt(n.p)===91){let c=e.charCodeAt(++n.p)===91;r=n.p+=+c,i=!1;let b=me(n,93);c&&(e.charCodeAt(n.p)!==93&&v.x("expected end of table array declaration",n),n.p++);let m=Te(n,b,a,s,c?2:1);m?(d=m[2],o=m[1]):(je(n,m,r),i=!0)}else{r=n.p;let c=me(n),b=Te(n,c,o,d,0);!b&&!i&&je(n,b,r),W(n,!0,!0);let m=xe(n,void 0);b&&!i&&(b[1][b[0]]=m)}W(n,!0),n.p<e.length&&(r=e.charCodeAt(n.p))!==10&&(r!==13||e.charCodeAt(n.p+1)!==10)&&v.x("each key-value declaration must be followed by an end-of-line",n),W(n)}return a}/*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) */function _t(e){return e instanceof Uint8Array||ArrayBuffer.isView(e)&&e.constructor.name==="Uint8Array"}function ie(e,...t){if(!_t(e))throw new Error("Uint8Array expected");if(t.length>0&&!t.includes(e.length))throw new Error("Uint8Array expected of length "+t+", got length="+e.length)}function $e(e,t=!0){if(e.destroyed)throw new Error("Hash instance has been destroyed");if(t&&e.finished)throw new Error("Hash#digest() has already been called")}function St(e,t){ie(e);const n=t.outputLen;if(e.length<n)throw new Error("digestInto() expects output buffer of length at least "+n)}function pe(...e){for(let t=0;t<e.length;t++)e[t].fill(0)}function de(e){return new DataView(e.buffer,e.byteOffset,e.byteLength)}function L(e,t){return e<<32-t|e>>>t}function yn(e,t){return e<<t|e>>>32-t>>>0}const Tt=typeof Uint8Array.from([]).toHex=="function"&&typeof Uint8Array.fromHex=="function",jt=Array.from({length:256},(e,t)=>t.toString(16).padStart(2,"0"));function $t(e){if(ie(e),Tt)return e.toHex();let t="";for(let n=0;n<e.length;n++)t+=jt[e[n]];return t}function Ot(e){if(typeof e!="string")throw new Error("string expected");return new Uint8Array(new TextEncoder().encode(e))}function We(e){return typeof e=="string"&&(e=Ot(e)),ie(e),e}class Et{}function Pt(e){const t=a=>e().update(We(a)).digest(),n=e();return t.outputLen=n.outputLen,t.blockLen=n.blockLen,t.create=()=>e(),t}function Mt(e,t,n,a){if(typeof e.setBigUint64=="function")return e.setBigUint64(t,n,a);const s=BigInt(32),r=BigInt(4294967295),i=Number(n>>s&r),o=Number(n&r),d=a?4:0,c=a?0:4;e.setUint32(t+d,i,a),e.setUint32(t+c,o,a)}function Dt(e,t,n){return e&t^~e&n}function It(e,t,n){return e&t^e&n^t&n}class Bt extends Et{constructor(t,n,a,s){super(),this.finished=!1,this.length=0,this.pos=0,this.destroyed=!1,this.blockLen=t,this.outputLen=n,this.padOffset=a,this.isLE=s,this.buffer=new Uint8Array(t),this.view=de(this.buffer)}update(t){$e(this),t=We(t),ie(t);const{view:n,buffer:a,blockLen:s}=this,r=t.length;for(let i=0;i<r;){const o=Math.min(s-this.pos,r-i);if(o===s){const d=de(t);for(;s<=r-i;i+=s)this.process(d,i);continue}a.set(t.subarray(i,i+o),this.pos),this.pos+=o,i+=o,this.pos===s&&(this.process(n,0),this.pos=0)}return this.length+=t.length,this.roundClean(),this}digestInto(t){$e(this),St(t,this),this.finished=!0;const{buffer:n,view:a,blockLen:s,isLE:r}=this;let{pos:i}=this;n[i++]=128,pe(this.buffer.subarray(i)),this.padOffset>s-i&&(this.process(a,0),i=0);for(let m=i;m<s;m++)n[m]=0;Mt(a,s-8,BigInt(this.length*8),r),this.process(a,0);const o=de(t),d=this.outputLen;if(d%4)throw new Error("_sha2: outputLen should be aligned to 32bit");const c=d/4,b=this.get();if(c>b.length)throw new Error("_sha2: outputLen bigger than state");for(let m=0;m<c;m++)o.setUint32(4*m,b[m],r)}digest(){const{buffer:t,outputLen:n}=this;this.digestInto(t);const a=t.slice(0,n);return this.destroy(),a}_cloneInto(t){t||(t=new this.constructor),t.set(...this.get());const{blockLen:n,buffer:a,length:s,finished:r,destroyed:i,pos:o}=this;return t.destroyed=i,t.finished=r,t.length=s,t.pos=o,s%n&&t.buffer.set(a),t}clone(){return this._cloneInto()}}const V=Uint32Array.from([1779033703,3144134277,1013904242,2773480762,1359893119,2600822924,528734635,1541459225]),zt=Uint32Array.from([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]),J=new Uint32Array(64);class Nt extends Bt{constructor(t=32){super(64,t,8,!1),this.A=V[0]|0,this.B=V[1]|0,this.C=V[2]|0,this.D=V[3]|0,this.E=V[4]|0,this.F=V[5]|0,this.G=V[6]|0,this.H=V[7]|0}get(){const{A:t,B:n,C:a,D:s,E:r,F:i,G:o,H:d}=this;return[t,n,a,s,r,i,o,d]}set(t,n,a,s,r,i,o,d){this.A=t|0,this.B=n|0,this.C=a|0,this.D=s|0,this.E=r|0,this.F=i|0,this.G=o|0,this.H=d|0}process(t,n){for(let m=0;m<16;m++,n+=4)J[m]=t.getUint32(n,!1);for(let m=16;m<64;m++){const y=J[m-15],x=J[m-2],C=L(y,7)^L(y,18)^y>>>3,A=L(x,17)^L(x,19)^x>>>10;J[m]=A+J[m-7]+C+J[m-16]|0}let{A:a,B:s,C:r,D:i,E:o,F:d,G:c,H:b}=this;for(let m=0;m<64;m++){const y=L(o,6)^L(o,11)^L(o,25),x=b+y+Dt(o,d,c)+zt[m]+J[m]|0,A=(L(a,2)^L(a,13)^L(a,22))+It(a,s,r)|0;b=c,c=d,d=o,o=i+x|0,i=r,r=s,s=a,a=x+A|0}a=a+this.A|0,s=s+this.B|0,r=r+this.C|0,i=i+this.D|0,o=o+this.E|0,d=d+this.F|0,c=c+this.G|0,b=b+this.H|0,this.set(a,s,r,i,o,d,c,b)}roundClean(){pe(J)}destroy(){this.set(0,0,0,0,0,0,0,0),pe(this.buffer)}}const Lt=Pt(()=>new Nt),Ft=Lt,Ut=["**","//","<<",">>","<=",">=","==","!=","+","-","*","/","%","(",")","[","]",",","&","|","^","<",">","~"];function Ht(e){const t=[];let n=0;for(;n<e.length;){const a=e[n];if(/\s/.test(a)){n++;continue}const s=/^0[xX][0-9a-fA-F]+/.exec(e.slice(n));if(s){t.push({k:"num",v:parseInt(s[0],16)}),n+=s[0].length;continue}const r=/^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(e.slice(n));if(r){t.push({k:"num",v:parseFloat(r[0])}),n+=r[0].length;continue}const i=/^[A-Za-z_][A-Za-z0-9_]*/.exec(e.slice(n));if(i){t.push({k:"id",v:i[0]}),n+=i[0].length;continue}const o=Ut.find(d=>e.startsWith(d,n));if(!o)throw new Error(`bad formula ${JSON.stringify(e)}: unexpected ${JSON.stringify(a)}`);t.push({k:"op",v:o}),n+=o.length}return t}const Wt={bit:(e,t)=>Math.trunc(e)>>Math.trunc(t)&1,signed:(e,t=8)=>{const n=2**t,a=(Math.trunc(e)%n+n)%n;return a>=n/2?a-n:a},poly:(e,...t)=>t.reduce((n,a,s)=>n+a*e**s,0),abs:Math.abs,min:Math.min,max:Math.max,round:(e,t=0)=>{const n=10**t,a=e*n,s=Math.round(a);return(Math.abs(a%1)===.5?s%2===0?s:s-1:s)/n},int:Math.trunc,float:e=>e};function we(e,t={}){const n=Ht(e);let a=0;const s=()=>n[a],r=f=>{const p=s();return p?.k==="op"&&p.v===f},i=f=>{const p=s();return p?.k==="id"&&p.v===f},o=f=>{if(!r(f))throw new Error(`bad formula ${JSON.stringify(e)}: expected ${f}`);a++};function d(){const f=s();if(!f)throw new Error(`bad formula ${JSON.stringify(e)}: ends too soon`);if(f.k==="num"){a++;const p=f.v;return()=>p}if(f.k==="op"&&f.v==="("){a++;const p=$();return o(")"),p}if(f.k==="id"){a++;const p=f.v;if(r("(")){a++;const l=[];if(!r(")"))for(l.push($());r(",");)a++,l.push($());o(")");const u=Wt[p];if(!u)throw new Error(`bad formula ${JSON.stringify(e)}: unknown function ${p}`);return g=>u(...l.map(_=>_(g)))}if(p==="x")return l=>l.x;if(p==="b"){o("[");const l=$();return o("]"),u=>{const g=Math.trunc(l(u)),_=u.b[g];if(_===void 0)throw new Error(`b[${g}] out of range`);return _}}if(p==="True")return()=>1;if(p==="False")return()=>0;if(p in t){const l=t[p];return()=>l}throw new Error(`bad formula ${JSON.stringify(e)}: unknown name ${p}`)}throw new Error(`bad formula ${JSON.stringify(e)}: unexpected ${f.v}`)}function c(){if(r("-")){a++;const f=c();return p=>-f(p)}if(r("+"))return a++,c();if(r("~")){a++;const f=c();return p=>~Math.trunc(f(p))}return b()}function b(){const f=d();if(r("**")){a++;const p=c();return l=>f(l)**p(l)}return f}function m(){let f=c();for(;;){const p=s();if(p?.k!=="op"||!["*","/","//","%"].includes(p.v))return f;a++;const l=c(),u=f;p.v==="*"?f=g=>u(g)*l(g):p.v==="/"?f=g=>{const _=l(g);if(_===0)throw new Error("division by zero");return u(g)/_}:p.v==="//"?f=g=>{const _=l(g);if(_===0)throw new Error("division by zero");return Math.floor(u(g)/_)}:f=g=>{const _=l(g);if(_===0)throw new Error("division by zero");const B=u(g);return B-_*Math.floor(B/_)}}}function y(){let f=m();for(;r("+")||r("-");){const p=s().v;a++;const l=m(),u=f;f=p==="+"?g=>u(g)+l(g):g=>u(g)-l(g)}return f}function x(){let f=y();for(;r("<<")||r(">>");){const p=s().v;a++;const l=y(),u=f;f=p==="<<"?g=>Math.trunc(u(g))<<Math.trunc(l(g)):g=>Math.trunc(u(g))>>Math.trunc(l(g))}return f}function C(){let f=x();for(;r("&");){a++;const p=x(),l=f;f=u=>Math.trunc(l(u))&Math.trunc(p(u))}return f}function A(){let f=C();for(;r("^");){a++;const p=C(),l=f;f=u=>Math.trunc(l(u))^Math.trunc(p(u))}return f}function S(){let f=A();for(;r("|");){a++;const p=A(),l=f;f=u=>Math.trunc(l(u))|Math.trunc(p(u))}return f}function P(){let f=S();for(;;){const p=s();if(p?.k!=="op"||!["<",">","<=",">=","==","!="].includes(p.v))return f;a++;const l=S(),u=f,g=p.v;f=_=>{const B=u(_),X=l(_);return(g==="<"?B<X:g===">"?B>X:g==="<="?B<=X:g===">="?B>=X:g==="=="?B===X:B!==X)?1:0}}}function E(){if(i("not")){a++;const f=E();return p=>f(p)?0:1}return P()}function U(){let f=E();for(;i("and");){a++;const p=E(),l=f;f=u=>{const g=l(u);return g&&p(u)}}return f}function $(){let f=U();for(;i("or");){a++;const p=U(),l=f;f=u=>{const g=l(u);return g||p(u)}}return f}const M=$();if(a!==n.length)throw new Error(`bad formula ${JSON.stringify(e)}: unexpected ${n[a].v}`);return(f,p)=>M({x:f,b:p})}const Oe=["unverified","verified","suspect"],ce=["fast","medium","slow"],ae=/^[A-Za-z_][A-Za-z0-9_]*$/,Vt=new Set(["schema","version","ecu","ecu_variant","base_variant","variants","ecu_id","protocol","constants","channel","math","alarm","obd2"]),Jt=new Set(["addr","length","formula","endian","label","units","min","max","decimals","rate","status","evidence","source","notes","absent"]),Rt={rpm:"fast",map:"fast",tps:"fast",inj:"fast",ign:"fast",o2:"medium",stft:"medium",ltft:"medium",vss:"medium"};class k extends Error{}const F=e=>typeof e=="object"&&e!==null&&!Array.isArray(e)&&!(e instanceof Date),re=e=>typeof e=="number"&&Number.isInteger(e);function ee(e,t){return typeof e=="number"?e:typeof e=="bigint"?Number(e):t}function Ee(e){const t=e.name;if(typeof t!="string"||!ae.test(t))throw new k(`bad channel name ${JSON.stringify(t)}`);const n=new Set(["name","addr","length","formula","label","units","min","max","decimals","kind","gauge","plot","status","rate","endian","source","notes","evidence","variants","group"]),a=Object.keys(e).filter(x=>!n.has(x)).sort();if(a.length)throw new k(`${t}: unexpected field ${JSON.stringify(a[0])}`);const s=e.addr;if(!re(s)||s<0||s>255)throw new k(`${t}: addr out of range`);const r=e.length??1;if(!re(r)||r<1||r>4||s+r>256)throw new k(`${t}: length must be 1-4 and stay below 0x100`);const i=e.kind??"value";if(i!=="value"&&i!=="flag")throw new k(`${t}: kind must be 'value' or 'flag'`);let o=typeof e.rate=="string"?e.rate.trim().toLowerCase():e.rate===void 0?"":null;if(o===null)throw new k(`${t}: rate must be one of ${ce.join(", ")}`);if(o=o||Rt[t]||"slow",!ce.includes(o))throw new k(`${t}: rate must be one of ${ce.join(", ")}`);const d=e.endian??"big";if(d!=="big"&&d!=="little")throw new k(`${t}: endian must be 'big' or 'little'`);const c=typeof e.status=="string"?e.status.toLowerCase():e.status===void 0?"unverified":"";if(!Oe.includes(c))throw new k(`${t}: status must be one of ${Oe.join(", ")}`);const b=e.formula??"x";if(typeof b!="string")throw new k(`${t}: formula must be text`);try{we(b)}catch(x){const C=x.message;if(!/unknown name/.test(C))throw new k(`${t}: ${C}`)}let m=null;if(e.evidence!==void 0){if(!F(e.evidence))throw new k(`${t}: evidence must be a table`);m=Object.fromEntries(Object.entries(e.evidence).map(([x,C])=>[x,String(C)]))}if(e.variants!==void 0){if(!F(e.variants))throw new k(`${t}: variants must be a table`);for(const[x,C]of Object.entries(e.variants)){if(!F(C))throw new k(`${t}: variants.${x} must be a table`);const A=Object.keys(C).filter(S=>!Jt.has(S)).sort();if(A.length)throw new k(`${t}: variants.${x} cannot set ${JSON.stringify(A[0])}`)}}const y=i==="flag";return{name:t,label:e.label||t,addr:s,length:r,formula:b,units:typeof e.units=="string"?e.units:"",min:y?0:ee(e.min,0),max:y?1:ee(e.max,255),decimals:y?0:ee(e.decimals,0),kind:i,status:c,rate:o,endian:d,source:e.source??"",notes:e.notes??"",evidence:m}}function Ve(e,t){let n;try{n=He(e)}catch(l){throw new k(`not valid TOML: ${l.message.split(`
`)[0]}`)}const a=n.schema??1;if(!re(a)||a<1)throw new k("schema must be a whole number");if(a>2)throw new k(`written for map schema ${a}, this hondalog reads up to 2`);if(a>=2){const l=Object.keys(n).filter(u=>!Vt.has(u)).sort();if(l.length)throw new k(`unknown section or key ${JSON.stringify(l[0])}`)}const s=n.channel??[];if(!Array.isArray(s))throw new k("[[channel]] entries expected");const r=s.map(l=>{if(!F(l))throw new k("[[channel]] entries expected");return l}),i=r.map(Ee);if(!i.length)throw new k("no [[channel]] entries");const o=i.map(l=>l.name),d=[...new Set(o.filter((l,u)=>o.indexOf(l)!==u))].sort();if(d.length)throw new k(`duplicate channel names ${d.join(", ")}`);const c=n.variants??{};if(!F(c)||!Object.values(c).every(F))throw new k("[variants] must hold one table per ECU");const b=Object.keys(c),m=String(n.base_variant||b[0]||""),y=String(n.ecu_variant||m),x=new Set;if(r.forEach(l=>{F(l.variants)&&Object.keys(l.variants).forEach(u=>x.add(u))}),b.length){const l=[...new Set([...x,y,m])].filter(u=>u&&!b.includes(u)).sort();if(l.length)throw new k(`ECU variant ${JSON.stringify(l[0])} is not listed under [variants]`)}else if(y&&!x.has(y)&&y!==m)throw new k(`no ECU variant ${JSON.stringify(y)} in this map`);const C=[];if(i.forEach((l,u)=>{if(!y||y===m){C.push(l);return}const g={...r[u].variants?.[y]??{}};if(g.absent)return;const _={...r[u],status:"unverified",...g};delete _.variants,delete _.absent,"evidence"in g||delete _.evidence;const B=Ee(_);C.push(B)}),!C.length)throw new k(`variant ${JSON.stringify(y)} has no channels`);const A=y!==m&&F(c[y])?c[y]:{},S={};for(const[l,u]of[["[constants]",n.constants],[`[variants.${y}.constants]`,A.constants]])if(u!==void 0){if(!F(u))throw new k(`${l} must be a table`);for(const[g,_]of Object.entries(u)){if(!ae.test(g))throw new k(`${l}: bad name ${JSON.stringify(g)}`);if(typeof _!="number"&&typeof _!="bigint")throw new k(`${l}: ${g} must be a number`);S[g]=Number(_)}}const P=Object.keys(S).filter(l=>o.includes(l)).sort();if(P.length)throw new k(`constant ${JSON.stringify(P[0])} has the same name as a channel`);for(const l of C)try{we(l.formula,S)}catch(u){throw new k(`${l.name}: ${u.message}`)}const E=(n.obd2??[]).map(l=>({name:String(l.name),pid:ee(l.pid,0),units:l.units??"",kind:l.kind??"value"})),U=E.map(l=>l.name).filter(l=>o.includes(l));if(U.length)throw new k(`obd2 channel ${JSON.stringify(U[0])} has the same name as a channel`);const $=(n.math??[]).map(l=>{if(typeof l.name!="string"||!ae.test(l.name))throw new k(`bad math channel name ${JSON.stringify(l.name)}`);if(typeof l.expr!="string")throw new k(`math ${l.name}: expr must be text`);return{name:l.name,expr:l.expr,units:l.units??"",label:l.label||l.name,enabled:l.enabled!==!1}}),M=(n.alarm??[]).map(l=>{if(typeof l.name!="string"||!ae.test(l.name))throw new k(`bad alarm name ${JSON.stringify(l.name)}`);const u=l.severity??"warn";if(u!=="warn"&&u!=="critical")throw new k(`alarm ${JSON.stringify(l.name)}: severity must be 'warn' or 'critical'`);return{...l,name:l.name}}),f=F(n.ecu_id)?n.ecu_id:{},p={version:String(n.version??"unversioned"),ecu:String(A.description||n.ecu||""),variant:y,baseVariant:m,variants:b,channels:C,math:$,alarms:M,obd2:E,constants:S,ecuId:{addr:re(f.addr)?f.addr:null,length:ee(f.length,10)},text:e};return{...p,hash:Zt(p)}}function Kt(e,t){try{const n=Ve(e,t),a=[],s=new Map;for(const r of n.channels)for(let i=r.addr;i<r.addr+r.length;i++){const o=s.get(i);o&&r.kind!=="flag"&&a.push(`note: 0x${i.toString(16).toUpperCase().padStart(2,"0")} is read by ${o} and ${r.name}`),o||s.set(i,r.name)}return a.filter(r=>!r.startsWith("note:")).concat(a.filter(r=>r.startsWith("note:")))}catch(n){return[n.message]}}function Je(e){if(!Number.isFinite(e))return e>0?"Infinity":e<0?"-Infinity":"NaN";if(Number.isInteger(e)&&Math.abs(e)<1e16)return`${e}.0`;let t=String(e);const n=/^(-?[\d.]+)e([+-])(\d+)$/.exec(t);if(n)t=`${n[1]}e${n[2]}${n[3].padStart(2,"0")}`;else if(Math.abs(e)<1e-4&&e!==0){const a=e.toExponential(),s=/^(-?[\d.]+)e([+-])(\d+)$/.exec(a);t=`${s[1]}e${s[2]}${s[3].padStart(2,"0")}`}return t}function te(e,t){if(e==null)return"null";if(typeof e=="string")return JSON.stringify(e);if(typeof e=="number")return t?Je(e):String(e);if(typeof e=="boolean")return e?"true":"false";if(Array.isArray(e))return`[${e.map(a=>te(a,t)).join(",")}]`;const n=e;return`{${Object.keys(n).sort().map(a=>`${JSON.stringify(a)}:${te(n[a],t)}`).join(",")}}`}function qt(e){const t=[],n=e.channels.map(r=>te([r.name,r.addr,r.length,r.endian,r.formula,r.units,r.kind],!1)),a=Object.keys(e.constants).sort().map(r=>`[${JSON.stringify(r)},${Je(e.constants[r])}]`),s=e.math.filter(r=>r.enabled).map(r=>te([r.name,r.expr,r.units],!1));return t.push(`"channels":[${n.join(",")}]`),t.push(`"constants":[${a.join(",")}]`),t.push(`"math":[${s.join(",")}]`),e.obd2.length&&t.push(`"obd2":[${e.obd2.map(r=>te([r.name,r.pid,r.units,r.kind],!1)).join(",")}]`),t.push(`"variant":${JSON.stringify(e.variant)}`),`{${t.join(",")}}`}function Zt(e){return $t(Ft(new TextEncoder().encode(qt(e)))).slice(0,12)}function Xt(e){const t=e.indexOf("("),n=t<0?e:e.slice(0,t),a=t<0?"":e.slice(t),s=[...n.matchAll(/\d+/g)],r=s[s.length-1];if(r&&r.index!==void 0){const i=n.slice(r.index+r[0].length).replace(/^[ \-_.]+|[ \-_.]+$/g,"");if(!(i.length>0&&/^[A-Za-z]+$/.test(i)))return`${n.slice(0,r.index)}${Number(r[0])+1}${n.slice(r.index+r[0].length)}${a}`}return e?`${e} r2`:"r2"}function Re(e){if(typeof e=="string")return JSON.stringify(e);if(typeof e=="boolean")return e?"true":"false";if(typeof e=="number")return Number.isInteger(e),String(e);throw new Error(`cannot write ${typeof e}`)}function Pe(e,t){return e==="addr"&&typeof t=="number"?`${e} = 0x${t.toString(16).toUpperCase().padStart(2,"0")}`:`${e} = ${Re(t)}`}const ne=/^\s*\[\[?\s*([A-Za-z0-9_.]+)\s*\]\]?/;function Ke(e,t,n){for(let a=0;a<e.length;a++){if(!new RegExp(`^\\s*\\[\\[\\s*${t}\\s*\\]\\]`).test(e[a]))continue;let s=a+1;for(;s<e.length;){const r=ne.exec(e[s]);if(r&&!r[1].startsWith(`${t}.`)||r&&/^\s*\[\[/.test(e[s])&&r[1]===t)break;s++}for(let r=a+1;r<s&&!ne.test(e[r]);r++){const i=/^\s*name\s*=\s*"([^"]*)"/.exec(e[r]);if(i){if(i[1]===n)return{start:a,end:s};break}}a=s-1}return null}function Yt(e){let t=!1;for(let n=0;n<e.length;n++){const a=e[n];if(a==='"'&&e[n-1]!=="\\"&&(t=!t),a==="#"&&!t)return[e.slice(0,n).trimEnd(),e.slice(n)]}return[e.trimEnd(),""]}function qe(e,t,n,a){let s=t;const r=new Map(Object.entries(a));for(let o=t;o<n&&!ne.test(e[o]);o++){const d=/^(\s*)([A-Za-z0-9_]+)(\s*=\s*)(.*)$/.exec(e[o]);if(!d)continue;s=o+1;const c=d[2];if(!r.has(c))continue;const b=r.get(c);r.delete(c);const[,m]=Yt(d[4]);if(b==null){e.splice(o,1),o--,n--,s--;continue}const y=m?"   ":"";e[o]=`${d[1]}${Pe(c,b)}${y}${m}`}const i=[...r.entries()].filter(([,o])=>o!=null).map(([o,d])=>Pe(o,d));return e.splice(s,0,...i),n+i.length}function ve(e,t,n){const a=e.split(/\r?\n/),s=Ke(a,"channel",t);if(!s)throw new k(`no channel named ${JSON.stringify(t)}`);return qe(a,s.start+1,s.end,n),a.join(`
`)}function Ze(e,t,n){const a=e.split(/\r?\n/),s=Ke(a,"channel",t);if(!s)throw new k(`no channel named ${JSON.stringify(t)}`);for(let r=s.start+1;r<s.end;r++)if(/^\s*\[\s*channel\.evidence\s*\]/.test(a[r])){let i=r+1;for(;i<s.end&&!ne.test(a[i]);)i++;for(;i>r+1&&a[i-1].trim()==="";)i--;a.splice(r,i-r),s.end-=i-r;break}if(n){const r=Object.entries(n).filter(([,o])=>o).map(([o,d])=>`${o} = ${Re(String(d))}`);let i=s.end;for(;i>s.start+1&&a[i-1].trim()==="";)i--;a.splice(i,0,"[channel.evidence]",...r)}return a.join(`
`)}function Gt(e,t,n,a){let s=ve(e,t,{status:n});return a&&(s=Ze(s,t,a)),s}function xn(e,t,n,a=1,s="big"){let r=ve(e,t,{addr:n,length:a,endian:s==="big"?null:s,status:"unverified"});return r=Ze(r,t,null),Xe(r)}function Qt(e,t,n){const a=e.split(/\r?\n/);let s=a.findIndex(r=>ne.test(r));return s<0&&(s=a.length),qe(a,0,s,{[t]:n}),a.join(`
`)}function Xe(e){let t="unversioned";try{const n=He(e);t=String(n.version??"unversioned")}catch{}return Qt(e,"version",Xt(t))}function en(e,t){const n=[];for(const s of["version","ecu","variant"])e[s]!==t[s]&&n.push({section:"map",name:"",field:s,old:e[s],new:t[s]});for(const s of[...new Set([...Object.keys(e.constants),...Object.keys(t.constants)])].sort())e.constants[s]!==t.constants[s]&&n.push({section:"constant",name:s,field:"value",old:e.constants[s],new:t.constants[s]});const a=(s,r,i)=>{const o=new Map(r.map(c=>[c.name,c])),d=new Map(i.map(c=>[c.name,c]));for(const c of[...new Set([...o.keys(),...d.keys()])].sort()){const b=o.get(c),m=d.get(c);if(!b){n.push({section:s,name:c,field:"",old:void 0,new:"added"});continue}if(!m){n.push({section:s,name:c,field:"",old:"removed",new:void 0});continue}for(const y of[...new Set([...Object.keys(b),...Object.keys(m)])].sort()){const x=b[y],C=m[y];JSON.stringify(x)!==JSON.stringify(C)&&n.push({section:s,name:c,field:y,old:x,new:C})}}};return a("channel",e.channels,t.channels),a("math",e.math,t.math),a("alarm",e.alarms,t.alarms),{changes:n,decodeChanged:e.hash!==t.hash}}function tn(e){const t=n=>n===void 0?"—":typeof n=="number"?String(n):JSON.stringify(n);return e.field?`${e.section}${e.name?" "+e.name:""}.${e.field}: ${t(e.old)} → ${t(e.new)}`:`${e.section} ${e.name}: ${e.new==="added"?"added":"removed"}`}function wn(e,t){const n=s=>t instanceof Map?t.get(s):t[s],a={};for(const s of e.channels){const r=[];for(let d=s.addr;d<s.addr+s.length;d++){const c=n(d);if(c===void 0||c<0)break;r.push(c)}if(r.length!==s.length){a[s.name]=null;continue}const o=(s.endian==="big"?r:[...r].reverse()).reduce((d,c)=>d*256+c,0);try{const d=nn(s.formula,e.constants)(o,r);a[s.name]=Number.isFinite(d)?d:null}catch{a[s.name]=null}}return a}const Me=new Map;function nn(e,t){const n=e+"\0"+JSON.stringify(t);let a=Me.get(n);return a||(a=we(e,t),Me.set(n,a)),a}function De(e){try{return{map:Ve(e),error:""}}catch(t){return{map:null,error:t.message}}}function an(e){const{ch:t}=e,n=N(),{hit:a}=Z(),[s,r]=j.useState(`0x${be(t.addr)}`),[i,o]=j.useState(String(t.length)),[d,c]=j.useState(t.endian),[b,m]=j.useState(t.formula),[y,x]=j.useState(t.units),[C,A]=j.useState(t.label),[S,P]=j.useState(t.notes),[E,U]=j.useState(""),[$,M]=j.useState(""),f=()=>{const l=Number(s.trim().toLowerCase().startsWith("0x")?parseInt(s.trim().slice(2),16):Number(s)),u=Number(i);if(!Number.isInteger(l)||l<0||l>255){M("addr must be 0x00-0xFF");return}if(!Number.isInteger(u)||u<1||u>4){M("length must be 1-4");return}M("");const g={};l!==t.addr&&(g.addr=l),u!==t.length&&(g.length=u),d!==t.endian&&(g.endian=d),b!==t.formula&&(g.formula=b),y!==t.units&&(g.units=y),C!==t.label&&(g.label=C),S!==t.notes&&(g.notes=S||null),("addr"in g||"length"in g||"endian"in g||"formula"in g)&&(g.status="unverified"),e.onApply(g)},p={display:"grid",gridTemplateColumns:"90px minmax(0, 1fr)",gap:8,alignItems:"center",minHeight:a,marginBottom:6,...I,fontSize:O.label,fontWeight:700,color:n.fg2};return h.jsxs("div",{children:[h.jsxs("div",{style:{display:"flex",gap:10,alignItems:"center",marginBottom:10,paddingBottom:8,borderBottom:`1px solid ${n.line}`},children:[h.jsx("strong",{style:{...I,fontSize:22,fontWeight:800,letterSpacing:"-0.02em",lineHeight:1.1},children:t.name}),h.jsx(ze,{status:t.status})]}),h.jsxs("label",{style:p,children:["addr",h.jsx(R,{"aria-label":"addr",value:s,onChange:r,monospace:!0})]}),h.jsxs("label",{style:p,children:["length",h.jsx(R,{"aria-label":"length",value:i,onChange:o,monospace:!0})]}),h.jsxs("label",{style:p,children:["endian",h.jsx(nt,{"aria-label":"endian",value:d,onChange:c,options:[["big","big"],["little","little"]]})]}),h.jsxs("label",{style:p,children:["formula",h.jsx(R,{"aria-label":"formula",value:b,onChange:m,monospace:!0})]}),h.jsxs("label",{style:p,children:["units",h.jsx(R,{"aria-label":"units",value:y,onChange:x})]}),h.jsxs("label",{style:p,children:["label",h.jsx(R,{"aria-label":"label",value:C,onChange:A})]}),h.jsxs("label",{style:p,children:["notes",h.jsx(R,{"aria-label":"notes",value:S,onChange:P})]}),$&&h.jsx(q,{style:{color:n.alarm,fontWeight:700},children:$}),h.jsx(H,{onClick:f,children:"Apply to the text"}),h.jsx(q,{children:"A new address, length, byte order or formula resets the channel to unverified."}),t.evidence&&h.jsxs(q,{children:[h.jsx("strong",{children:"Evidence:"})," ",t.evidence.method," ",t.evidence.result," ",t.evidence.date," · ",t.evidence.summary]}),h.jsxs("div",{style:{marginTop:10,paddingTop:10,borderTop:`1px solid ${n.line}`},children:[h.jsx(R,{"aria-label":"why",value:E,onChange:U,placeholder:"why (goes into the evidence)",style:{width:"100%",marginBottom:6}}),h.jsxs("div",{style:{display:"flex",gap:6,flexWrap:"wrap"},children:[h.jsx(H,{onClick:()=>e.onMark("verified",E),children:"Mark verified"}),h.jsx(H,{onClick:()=>e.onMark("suspect",E),children:"Mark suspect"}),h.jsx(H,{onClick:()=>e.onMark("unverified",E),children:"Mark unverified"})]})]})]})}function vn(e){const t=N(),{hit:n,gap:a}=Z(),{text:s,setText:r}=e,i=j.useMemo(()=>De(s),[s]),o=j.useMemo(()=>De(e.savedText),[e.savedText]),d=j.useMemo(()=>Kt(s),[s]),[c,b]=j.useState(null),[m,y]=j.useState(""),[x,C]=j.useState("form"),A=i.map,S=A?.channels.find(l=>l.name===c)??null,P=A&&o.map?en(o.map,A):null,E=l=>{try{r(l(s)),y("")}catch(u){y(u.message)}},U=async()=>{if(!A){y(`not saved: ${i.error}`);return}if(e.saveMap)try{await e.saveMap(s),e.onSaved?.(s),y(`saved: ${A.version} #${A.hash}`)}catch(l){y(`not saved: ${l.message}`)}else st("addressmap.toml",s,"text/plain"),e.onSaved?.(s),y("downloaded addressmap.toml (no map store in this build)")},$={padding:"6px 8px",fontSize:O.tiny,fontWeight:800,letterSpacing:"0.07em",color:t.fg2,borderBottom:`1px solid ${t.rule}`,whiteSpace:"nowrap"},M={padding:"4px 8px",height:n,boxSizing:"border-box"},f={...M,...I,fontWeight:700},p=d.some(l=>!l.startsWith("note:"));return h.jsxs("div",{style:{display:"grid",gridTemplateColumns:"minmax(0, 1fr) minmax(0, 1fr)",gap:a,height:"100%",minHeight:0},children:[h.jsx(oe,{plainTitle:!!A,title:A?`${A.version} · #${A.hash}`:"Address map (does not load)",right:h.jsxs("div",{style:{display:"flex",gap:6},children:[h.jsx(H,{active:x==="form",onClick:()=>C("form"),children:"Channels"}),h.jsx(H,{active:x==="text",onClick:()=>C("text"),children:"TOML"})]}),children:x==="text"?h.jsx(at,{"aria-label":"address map TOML",value:s,onChange:r,rows:30,style:{height:"100%",minHeight:420}}):A?h.jsxs("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:O.label},children:[h.jsx("thead",{children:h.jsxs("tr",{style:{...I,textAlign:"left"},children:[h.jsx("th",{style:{...$,borderLeft:"4px solid transparent"},children:"NAME"}),h.jsx("th",{style:$,children:"ADDR"}),h.jsx("th",{style:$,children:"LEN"}),h.jsx("th",{style:$,children:"FORMULA"}),h.jsx("th",{style:$,children:"UNITS"}),h.jsx("th",{style:$,children:"STATUS"})]})}),h.jsx("tbody",{children:A.channels.map(l=>{const u=l.name===c;return h.jsxs("tr",{onClick:()=>b(l.name),"aria-selected":u,style:{cursor:"pointer",background:u?t.bg:"transparent",borderBottom:`1px solid ${t.line}`,outline:u?`2px solid ${t.accent}`:"none",outlineOffset:-2,touchAction:"manipulation"},children:[h.jsx("td",{style:{...M,...I,fontSize:O.body,fontWeight:800,borderLeft:`4px solid ${u?t.accent:"transparent"}`},children:l.name}),h.jsxs("td",{style:f,children:["0x",be(l.addr)]}),h.jsx("td",{style:f,children:l.length}),h.jsx("td",{style:{...M,...I,fontSize:O.tiny,color:t.fg2,wordBreak:"break-word"},children:l.formula}),h.jsx("td",{style:{...M,fontWeight:600},children:l.units}),h.jsx("td",{style:{...M,whiteSpace:"nowrap"},children:h.jsx(ze,{status:l.status})})]},l.name)})})]}):h.jsx(q,{style:{color:t.alarm},children:i.error})}),h.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:a,minHeight:0},children:[h.jsx(oe,{title:"Edit",style:{flex:"1 1 auto"},children:S?h.jsx(an,{ch:S,onApply:l=>E(u=>Object.keys(l).length?ve(u,S.name,l):u),onMark:(l,u)=>E(g=>Gt(g,S.name,l,{date:new Date().toISOString().slice(0,19),method:"manual",result:l==="verified"?"pass":l==="suspect"?"fail":"",summary:u,map_version:A.version,map_hash:A.hash}))},`${S.name}:${s.length}`):h.jsx(q,{children:"Pick a channel, or edit the TOML directly. Marks keep the file's comments; the hash only moves when decoding changes."})}),h.jsxs(oe,{title:"Check, version and save",style:{flex:"0 0 auto",maxHeight:300},children:[h.jsx("div",{"data-testid":"map-validation","data-ok":!p,style:{...I,fontSize:O.label,fontWeight:700,lineHeight:1.45,whiteSpace:"pre-wrap",marginBottom:8,padding:"6px 10px",background:t.bg,color:d.length===0?t.ok:t.fg,borderLeft:`4px solid ${p?t.alarm:t.ok}`},children:d.length===0?"OK  the map loads":d.map((l,u)=>h.jsxs("div",{style:{color:l.startsWith("note:")?t.fg2:t.alarm},children:[l.startsWith("note:")?"":"NO  ",l]},u))}),h.jsxs("div",{style:{display:"flex",gap:6,flexWrap:"wrap"},children:[h.jsx(H,{onClick:()=>E(Xe),children:"Bump version"}),h.jsx(H,{onClick:()=>r(e.savedText),disabled:s===e.savedText,children:"Revert"}),h.jsx(H,{kind:"primary",onClick:()=>void U(),disabled:!A||s===e.savedText,children:"Save map"})]}),m&&h.jsx(q,{children:m}),P&&P.changes.length>0&&h.jsxs("div",{style:{marginTop:8,padding:"6px 10px",background:t.bg,borderLeft:`4px solid ${P.decodeChanged?t.warn:t.accent}`,fontSize:O.label},children:[h.jsxs("strong",{children:["Changes against the saved map",P.decodeChanged?` (decoding changed: #${o.map.hash} → #${A.hash})`:" (decoding unchanged)",":"]}),h.jsx("ul",{style:{...I,fontSize:O.tiny,lineHeight:1.5,margin:"4px 0",paddingLeft:18},children:P.changes.slice(0,40).map((l,u)=>h.jsx("li",{children:tn(l)},u))}),P.decodeChanged&&A.version===o.map.version&&h.jsx(q,{style:{color:t.warn,fontWeight:700},children:"Decoding changed but the version did not: bump it, the version goes into every log."})]})]})]})]})}export{tt as A,H as B,oe as C,rt as D,bn as E,Ae as F,vn as G,dn as H,gt as I,Kt as J,Pt as K,Bt as L,k as M,q as N,yn as O,ln as P,pe as Q,Dt as R,nt as S,R as T,at as a,$t as b,ut as c,st as d,we as e,wn as f,on as g,be as h,cn as i,xn as j,un as k,hn as l,I as m,fn as n,ye as o,He as p,Gt as q,pn as r,Ft as s,ve as t,N as u,ze as v,gn as w,mn as x,Le as y,De as z};
//# sourceMappingURL=MapView-C4SilLif.js.map
