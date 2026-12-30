# UI refresh (0.4.0): every screen gets the Map view's look

Owner's ask (2026-12-29): "improve the rest of the SkonData UI like you did for the drive screen".
The Map view (`web/src/ui/drive/Hud.tsx`) is the reference: dark glass panels with an accent rail and a
cut corner, big mono figures with a thin bar under them, a value that fills with its alarm colour, a
screen edge that glows with the worst alarm, large touch targets. Read it before you start.

Main target: the car's Android radio, 1280 x 720 touch, read at a glance while driving, in sunlight.
The same app runs on the laptop (ThinkPad T430, mouse and keys): it must stay as dense and as usable
there as it is today.

## Shared pieces: `web/src/ui/kit/index.tsx` (read it; do not edit it)

`useChrome()` (touch, topH, stripH, hit, gap, pad), `TYPE`, `Panel`, `panelStyle`, `panelFill`,
`levelColours`, `notch`, `Meter`, `Stat`, `Btn`, `btnStyle`, `Seg`, `Toggle`, `rowStyle`, `GLASS`, `INK`.
If you need something the kit lacks, build it inside your own file and say so in your report.

## Rules for every file

1. Sizes that a finger needs come from `useChrome()`: every button, tab, row, select and input is at
   least `hit` high (52 on touch, 36 with a mouse). Do not make the laptop layout bigger than it is now
   beyond that.
2. Nothing a driver reads is smaller than `TYPE.label` (13.5); dev-only detail may use `TYPE.tiny` (12).
3. Boxes become panels: `Panel` / `panelStyle` (fill + hairline + 4 px accent rail). No 2 px ruled boxes.
   Over a map use `glass: true`.
4. A value with a warning or alarm fills with its colour (`levelColours`), as now. Keep shape cues
   (triangle, octagon, hatch for stale): colour is never the only signal.
5. Numbers: `FONTS.mono`, weight 700-800, tight tracking. Where a channel has a range, put a `Meter`
   under the figure.
6. Theme tokens only (`useTheme()`), both Dracula and Darker must work. Inline styles, as the project
   does. No new packages, no CSS files, no `backdrop-filter`, no animated blur, no work per ECU frame
   beyond what the file does today (`memo` and narrow `useSession` selectors stay).
7. Keep: every `data-testid`, `data-*`, `role`, `aria-*`, `title`, every visible word, every exported
   name and its props, every key handler and every behaviour. The tests find things by test id, role
   and text. If you must change one, list it in your report.
8. You own exactly the file(s) named in your task. Do not edit, create, move or delete any other file.
   Other agents are editing the other files in this same checkout right now.
9. Do NOT run `tsc`, `vitest`, `npm`, `vite`, a browser, or any git command that writes. The machine
   has 2 cores shared by everyone; the lead runs every check. Reading files and `grep` are fine.
   Write code that type-checks under `strict` + `noUncheckedIndexedAccess` by reading the types.
10. Comments: keep the file's header comment true to what the file now does. Plain words.

## Per screen

- **Top bar** (`shell/TopBar.tsx`): height `useChrome().topH`. Tabs: on touch no F-key label, name at
  16 px, the chosen tab accent-filled; with a mouse keep key + name. Status items as small sunk pills.
  MARK stays the accent button on the right, wider on touch. Keep the fit logic. `TOPBAR_H` stays
  exported as 40 (the mouse height).
- **Frame** (`shell/Frame.tsx`): strip height `useChrome().stripH` (compact stays 26); the stall banner
  sits at `useChrome().topH`. Alarm and warn fills as now.
- **F1 Live** (`live/`): `index.tsx` adds a header band above the groups: RPM (Meter coloured with
  `tachColour` from `drive/tachcolour.ts`), speed, gear (`gearText` from `drive/Hud.tsx`), coolant,
  volts, as `Stat`s at `TYPE.big`. Groups become `Panel`s. "OTHER ECU DATA" starts closed behind a
  button with its count and opens in place. `Tile.tsx`: a `Meter` under the value from the channel's
  spec min / max; label never under 12.
- **F2 Drive, gauges layout** (`drive/index.tsx` Gauges, `BigTile`, `Bars`, `CodesCard`, `MarkPad`,
  `StallCard`): same panels and meters as the Map view's chips. `Hud.tsx` is not touched.
- **F3 Events** (`events/`): list rows with `rowStyle` and a stripe in the event kind's colour, filter
  chips and day buttons at `hit`, the chosen event as one large panel with its timeline.
- **F4 Replay** (`replay/`): keep the regions; lists, transport and channel pickers as panels at `hit`;
  the lanes get the room.
- **F5 Power** (`power/`): peak hp and torque as `Stat`s at `TYPE.big`; the curve gets the width; the
  inputs sit in a panel that can be closed (open by default with a mouse, closed on touch).
- **F6 GPS** (`gps/`): the map fills the screen's area; the drive list, stats and controls float over
  it as glass panels the way `Hud.tsx` does, and can be closed to see the whole map.
- **F7 Bytes** (`bytes/`): a laptop tool. Panels, buttons and inputs from the kit; no layout change.
- **F8 Setup** (`setup/`): tabs as `Seg`, cards as `Panel`, checkboxes as `Toggle`, buttons at `hit`,
  selects and inputs `hit` high.

## Report (your final message, at most 8 lines)

What you changed; any test id, role, text or export you changed and why; anything another file must
do for yours to look right; anything you were unsure of.
