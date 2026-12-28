# Live views on the island

How the island shows something that's going on. Written 26 Dec 2026 from the user's Dynamic Island references and the sources below.

## The look

Rebuilt the same day after the user called the first version boring and cheap. Each card copies one of the references:

| View | Copied from |
|---|---|
| Focus running, break | Espresso timer: a lit ruler that burns down |
| Focus setup | UV chart (colour belongs to the height) and the washing machine's bar |
| Dashboard | Plain clock and what's next (was a sky strip until 28 Dec 2026) |
| Music | Book card: the cover, blurred, lights the whole card |
| Controls | Streak and headset gauges |
| Stopwatch | Race lap list |
| Pills | Glyph left, one figure right, one colour |

- Card `#050506`, flat. No bevels, grey boxes, coloured outlines or solid yellow buttons.
- One picture fills the card and is the only thing that glows, with a gradient inside the activity's own colours (tokens at the end of `ui/island.css`).
- Large figures are slim (weight 400), 38 to 40 px, in the activity's colour. Units are small beside them.
- Buttons are a dark tint of the colour with a bright solid glyph.

## Rules

1. **One activity, one accent.** Orange: focus. Mint: break, power. Sky blue: reminders, stopwatch, listening. The cover's colours: music. Coral: trouble only. The island stays black; no coloured outlines.
2. **The picture carries the value, the number confirms it.** Bars and rings beat text for progress on small displays, and comparing donuts or bars takes under 0.3 s (Blascheck et al.). Use a radial bar for one value only, never to compare several.
3. **Compact: picture on the left, number on the right.** Words only when the picture can't say it (a title, "Paused", "Break"). Never colour alone.
4. **Only real data.** No sample values, no invented places or times. When the source stops reporting, the view goes away.
5. **Two at most.** The most important activity has the island; a second one gets a small bubble on the right. Short confirmations come alone.
6. **Urgency moves things up.** A reminder outranks music only in its last 15 minutes. Plugging in shows for about 3 s, a low battery for 6 s, at 20% and 10% only.
7. **Motion says what changed.** Shapes change on the one spring (0.42 s open, 0.28 s close, inside the usual 100-500 ms). Values step once a second, not on every frame: each frame redraws the whole see-through window.
8. **Reachable.** Targets at least 24 px, text 4.5:1, shapes 3:1, every picture has words for a screen reader.

## Lumi in the pill, against Apple's Live Activities guidance

Assessed 28 Dec 2026. Apple's page was read in part (through its Dynamic Island sections).

| Principle | Lumi in the pill |
|---|---|
| As narrow as possible | Met: 46 px quiet, 161 px while an agent works |
| Nothing pokes into the rounded edge | Met after a fix: tall skins are drawn smaller, big moves end at the edge |
| Nothing overlaps during a change | Met after a fix: Lumi returns once a closing panel's content has gone |
| Expanded reads as a larger compact | Partly: answers, cards, chat, agents and permission keep Lumi; other panels hide it |
| Only essential, changing information | Met: a steady "Claude working"; the steps are one click away |
| Few controls | Partly: one mic while something is on, two buttons when quiet |
| Every part of the pill opens the same thing | Not met, on purpose: Lumi opens chat, the rest opens what's showing |
| Stays clear of content | Not met: a phone has a camera there, a PC has windows. Tucking away when quiet would help |

`python tests/verify_pill_native.py` (with `tests/run_character.py` running) looks for anything Lumi covers, in every state.

## Where each view gets its data

| View | Source |
|---|---|
| Song place, seeking | Windows media session (`media.py`, `track_time`) |
| Cover colour | The cover itself, read in the page (`coverColour`) |
| What's next | Reminders, then deadlines (`comingUp`) |
| Seven days, streak | Focus log |
| Countdown | `reminders.py`, `upcoming` |
| Power | Windows power status (`BatteryWatch`) |

Not built because there's no honest source on a PC: heart rate, flights, deliveries, ride maps, scores.

## Sources

- Apple, Human Interface Guidelines: Live Activities. https://developer.apple.com/design/human-interface-guidelines/live-activities
- Blascheck et al., Glanceable Visualization (InfoVis 2018). https://www.microsoft.com/en-us/research/?p=500399
- Blascheck et al., Part-to-Whole Glanceable Visualizations on Smartwatch Faces (PacificVis 2023). https://hal-universite-paris-saclay.archives-ouvertes.fr/LISN/hal-04018448
- Nielsen Norman Group, animation duration. https://nngroup.com/articles/animation-duration
- W3C, WCAG 2.2 target size. https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
