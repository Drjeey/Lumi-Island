# Dragon World: design (Step 2)

**How this was written:** by hand. I ran `/ccgs:quick-design`; it is the lightweight path for changes under a week and says to redirect a whole world to `/design-system`, which expects `.claude/docs` and `design/gdd/` (neither exists in this repo). So the brainstorm, design-system, systems-designer, team-level, team-narrative, world-builder and ux-design steps below are my own writing following those skills' structure, and the design review is a self-review (section 12). Nothing here is built. Research input: `design/dragon-world-research.md` (rule numbers like R4 refer to its list).

## 1. Pitch
A sky world where Lumi rides a dragon. Pick a dragon at the **Dragon Roost**, fly a gentle ring course to learn, then fly sky routes to see every other world from above and drop into any of them. Cute, soft, cannot fail, works with one thumb.

Naming: hub = **Dragon Roost**, world card = **Dragon World**, group offset `DWX = -340`, `S.loc = 'roost'` (ground) and `'sky'` (flying). The reference images map to: volcano island with waterfalls and tower = the Roost's landmark; dragon over the valley = the flight view; floating castle island = a distant silhouette on a route.

## 2. Flight config (one object, all tuning in one place)
`DRAGON_CFG` (units are world units; Lumi's hop speed is about 2.2 u/s, an island is about 40 u wide). Each dragon multiplies the base values.

| Key | Base | Range for tuning | Notes |
|---|---|---|---|
| cruise | 14 u/s | 10 to 18 | crossing a 40 u island takes about 3 s |
| boost | 26 u/s | 20 to 32 | only while energy remains |
| accel / decel | 6 / 8 u/s² | | speed eases, never snaps |
| turnRate | 70 deg/s | 45 to 100 | yaw at full stick |
| bank | 28 deg | 15 to 35 | visual roll only, cosmetic |
| pitchMax | 35 deg up / 50 deg down | | stick up/down or buttons |
| climb (flap) | 6 u/s | 4 to 8 | costs energy |
| glideSink | 1.2 u/s | 0.6 to 2 | slow descent when nothing pressed |
| dive | 12 u/s down, +4 speed | | free, refills a little energy ("swoop") |
| ceiling / floor | 70 / 3 u | | soft: gentle push, no wall |
| energyMax | 100 | | |
| drain: flap / boost | 8 / 22 per s | | gliding and diving are free |
| regen: ground / ring / stream / friend / glide | 30 / +15 / 35 per s / 4 per s / 2 per s | | refills are generous (R2) |
| trickCooldown | 1.2 s | 0.8 to 2 | barrel roll, 0.8 s long, free |
| camDist / camHeight | 9 / 3.2 u | 7 to 12 | follow distance behind the dragon |
| camLag | 0.18 s | | smoothing; reduced motion 0.35 s |
| fov / fovBoost | 62 / 68 deg | | +6 over 0.4 s, never more (R10); reduced motion: no change |
| autoLandHeight | 5 u | | the dragon eases down and lands near the ground when asked |
| touchStick / button min | 120 px / 48 px | | see 8 |

## 3. Flight rules
**States:** `idle` (Roost, walking) → `mount` (Lumi hops on, 0.6 s) → `takeoff` (run, flap, 1.2 s, camera pulls back) → `fly` (cruise / boost / dive / hover / trick) → `landing` (assisted) → `dismount` (Lumi hops off to a safe spot) → `idle`.

- **Take-off:** tap the dragon, then the "Fly!" prompt (or Space / A). The dragon runs two steps, flaps up, and levels at 12 u. Take-off only works from the Roost's launch pads.
- **Landing:** at a landing ring (R5) the dragon slows and lands by itself. Anywhere else, "Land" (hold or double-tap the flap button, or key L) descends slowly and lands at the nearest safe flat spot: a world's landing ring if within 25 u, otherwise a floating "rest cloud" that appears under the dragon.
- **Safe dismount:** Lumi always ends on valid ground (`groundOK` in the destination world, or the Roost pad). If the spot is not valid, it moves to the nearest valid one. No edge, no fall.
- **Steering:** stick left/right yaws and banks; up/down pitches. **Climb:** flap button (costs energy). **Dive:** dive button, free, brief speed bump. **Hover:** stick released and flap held at low speed holds altitude for a short time (costs energy); with no energy it settles into a slow glide. **Barrel roll:** the small trick button rolls the dragon (not the camera, R10), cooldown 1.2 s, adds a small star burst and +2 bond.
- **Boost + energy:** boost raises speed; energy refills by flying through **rings** (+15), **wind streams** (visible spiral columns, +35/s inside, also lift), flying close to another dragon in the sky (calm friend dragons circle on routes, +4/s), gliding (+2/s) and landing (+30/s).
- **Empty energy:** boost and flap stop; the dragon glides down gently (sink 1.2 u/s) and the HUD ring pulses softly. It never falls faster than glideSink, and auto-lands near the ground. No punishment (R1).
- **Collisions:** towers, cloud puffs and island edges never hurt. The dragon is softly steered away (a 0.3 s sideways nudge, small "boing" puff, speed -20% for 0.5 s). No energy loss, no bond loss (R13). The Roost, silhouettes and routes have no solid walls except the soft ceiling and floor.
- **Comfortable camera:** third-person chase, smoothed (`camLag`), pulls back and widens a few degrees when boosting, never shakes, never rolls. "Reduce motion" (the existing RM flag) lengthens smoothing, removes the FOV change, turns off trails and wing-flap exaggeration, and slows the boost.

## 4. The Dragon Roost (hub)
A volcano-cone island with a waterfall, a small tower and warm lantern light, built from simple clay shapes like the other worlds. Walkable flat ring on top (about 36 u across), four launch pads, a nest area where the dragons rest, and a signposted ring-course start.

**Layout (top view):** centre = nest with the five dragons sleeping on mossy mounds; north = the Keeper's hut and picker board; east = ring-course start arch; south = the sky-route gate (a big ring that opens a "Sky Routes" card); west = launch pads with a view of the sea of clouds. Landing and walking use the existing hop movement (`goFor`, `hopTo`); the camera is the normal island camera.

**Ring tutorial course:** 12 big soft rings in a gentle loop around the Roost, about 90 u long, taking about one minute. Each ring teaches one thing, each on-screen hint is one line, and every step has a "skip" (R14):
1. fly through rings with just the stick (rings 1 to 3, huge and evenly spaced);
2. flap to climb (ring 4 high up);
3. dive (ring 5 low, with a wind stream after it);
4. boost (long straight with rings 6 to 8; a message "Hold Boost");
5. wind stream refill (ring 9 in a stream);
6. barrel roll (ring 10 with a sparkle ring);
7. land on the Roost's pad (finish).
No timer, no fail. Missing a ring just skips it (the next one lights). Finishing gives stardust once and +bond with the dragon.

**Sky routes (to every world):** five routes leave the Roost as glowing ribbons of rings in the sky, one per world: Frozen Village, Dockside Cove, Little Planet, Stilt Village, Pond Planet, plus Music World and Book World on a second page. Each route is about 150 to 220 u long; at its end a **landing ring** appears over the world's silhouette. Flying into it triggers the fade and `goWorld()` or the world's own gate, placing Lumi at that world's arrival spot (dismount happens there; Lumi walks as usual). A matching "Fly home" ring in every world's gate returns to the Roost (only offered if the Roost has been visited). Worlds' silhouettes are cheap proxies (a coloured blob, 1 to 3 shapes, flat shading), never the real world groups (R3).

## 5. The dragons (five)
Handling multipliers apply to `DRAGON_CFG` base values. All are round, soft clay dragons with small wings, a tail with a glowing tip (the energy meter, R2) and a nickname they respond to.

| Dragon | Colour | Personality | Handling | Voice line (tap) |
|---|---|---|---|---|
| **Bloop** | mint green | calm, a little sleepy, kind | forgiving: turn 0.8, glideSink 0.7, energy 1.2, cruise 0.9 | "Bloop... slow and steady, okay?" |
| **Sunny** | warm gold | cheerful, balanced, first pick | all 1.0 | "Sunny skies! Let's go!" |
| **Zip** | sky blue | fast, chatty, hurries | cruise 1.15, turn 1.3, energy 0.8, bank 1.3 | "Zoom zoom! Hold on tight!" |
| **Plum** | lilac | dreamy, floaty, loves clouds | glideSink 0.5, boost 0.85, climb 0.9, turn 0.9 | "Ooh, look at that cloud..." |
| **Ember** | coral | proud show-off, loves tricks | boost 1.25, trick cooldown 0.7, turn 1.0, energy 0.9 | "Watch this! Wheee!" |

**Bond (R12):** each dragon has a bond meter 0 to 3 hearts, filled by flying time with it, rings, tricks and visiting worlds together (about 3, 8 and 15 minutes of play per heart). It only grows, never drops. Hearts unlock cosmetic and gentle perks: heart 1 = the dragon greets by name and changes tail glow colour; heart 2 = trail sparkles and +10% energy regen; heart 3 = a small flourish on landing and a unique call sound. The dragon you fly with most is "your" dragon shown on the world card. Flying near a friend dragon in the sky gives a tiny extra bond.

## 6. Characters
- **Keeper Juno** (new): a small otter in a teal scarf who runs the Roost. Teaches by example: "Pick a friend and I'll show you the rings." Tap target "Say hi to Juno", opens the picker or offers the tutorial. Voice: warm, brisk.
- **Recurring neighbours (reuse `cast.js`):** Pip waits at the sky-route gate with a parcel ("Parcels go by dragon now!"), Old Bram tends lanterns on the launch pads ("Fly low at sunset"), Mira appears at the photo spot (R12: photo mode in checkpoint 6) and Rook is the friendly rival who flies the ring course alongside as a ghost-free calm dragon (no race result, just chatter). The animated cap of 3 per world still applies; none animate during flight.
- **World rules (world-builder):** the Roost is neutral ground where dragons are never owned, only befriended; they sleep when not asked. Dragons do not eat or get sick or hurt, and there is no wild danger. The sky is calm; storm and night are cosmetic.

## 7. UX
**Dragon picker:** opens when you tap Juno or the nest. A horizontal carousel of five cards (swipe or tap arrows, or keyboard left/right). Each card: a spinning mini dragon, name, personality line, three tiny handling bars (Speed, Turn, Glide) and bond hearts. Large "Ride [name]" button (min 56 px). Cards are 72% of screen width on portrait, 36% on landscape; swipe or tap on a side card to focus it; it never needs a hover.
**HUD:** top-left: energy ring (round, glow, not a number) with the dragon's name; top-right: speed pips (3 dots) and a pause button; top-centre: compass strip with the nearest route's world icon and distance as "near / far"; bottom: contextual prompts, one at a time ("Hold Boost", "Land here"). A tiny minimap (circle, 64 px) bottom-left above the stick only in landscape and when enabled. All text at least 14 px, all inside safe areas.
**Prompts match last input:** "Tap" on touch, "Click" on mouse, "Press A" on gamepad, key names on keyboard (via a `lastInput` flag).
**First-time tutorial:** the ring course doubles as it; the first hint is a one-line card with a visible Skip. Skipping marks all steps done. It also appears the first time touch is detected, showing the stick and button positions once.

## 8. Controls
**Landscape (main):** left thumb: floating stick (appears under the first touch in the left 40%, 120 px base, strong contrast). Right thumb cluster (bottom-right, inside `env(safe-area-inset-*)`): **Boost** 72 px, **Flap/ascend** 64 px up-left of it, **Dive** 56 px below-left, **Trick** 48 px small and farther (R7, R11). Camera follows automatically; dragging in the right half's empty area orbits the camera briefly and it recentres after 2 s (R8).
**Portrait:** stick bottom-left, buttons bottom-right stacked vertically (Boost lowest), HUD at the top; the sky occupies the upper two thirds.
**One-thumb auto-fly mode (toggle in the pause menu and offered on first touch in portrait):** the dragon cruises automatically; dragging anywhere steers toward the touch point; long press or double-tap boosts; releasing the finger glides straight (never accelerates, R6); a small "Land" button appears.
**Tilt steering:** off by default. Turned on in the pause menu with a one-line explanation ("Tilt your phone to steer. Your phone will ask for permission to use motion"). On iOS it calls `DeviceOrientationEvent.requestPermission()` only after the user taps the switch. Touch always works as a fallback.
**Buttons movable and resizable:** a "Move buttons" mode in the pause menu: drag each button, plus a size slider (48 to 96 px); saved in `SV.dw.ui`. Reset button.
**Keyboard / mouse / gamepad:** WASD or arrows steer, Space flap, Shift boost, C dive, F trick, L land; mouse drag looks around, click prompts; gamepad left stick steers, A flap, RT boost, B dive, X trick. Prompts match last input.
**Rules:** no hover-only controls; 48 px minimum targets with 8 px spacing; pinch/double-tap zoom blocked on the canvas (`touch-action: none`), pull-to-refresh blocked (`overscroll-behavior: none`), audio unlocks on first tap; optional haptics via `navigator.vibrate` (short 10 ms on rings, off by default, settings toggle).

## 9. Performance and comfort
- Mobile quality preset (low / medium / high) auto-chosen after a 2 s frame-time check using the existing `perf.js` steps, changeable in the pause menu. DPR cap 1.5 on touch devices (existing `COARSE`).
- Flight world uses its own group; silhouettes are flat low-poly (under 300 triangles each); rings are instanced thin tori; clouds are a few sprites. Cap trail and wing particles at 40 (low) / 120 (high).
- Only the active dragon is animated; the other four sleep as static meshes. No NPC animation during flight.
- Pause rendering when the tab is hidden; battery-saver mode drops to 30 fps and removes trails.
- Handle orientation and address-bar resize by listening to `resize` and `visualViewport`, and keep HUD in `env(safe-area-inset-*)`.

## 10. Save and integration
`SV.dw = { dragon: 'sunny', bond: {bloop:0.4,...}, course: [done flags], routes: [visited], ui: {...}, tilt: false, auto: false }`, validated from `RAW_SAVE.dw` like `SV.npc`. New files: `js/dragon-config.js`, `js/dragonworld.js` (roost + picker), `js/dragonfly.js` (flight), `js/dragonhud.js` (touch controls, HUD). Hooks via the wrapper pattern (`travel`, `fTargets`, `wmRender`, `wmOpen`). A sixth card "Dragon World" is added to `WM_DEF`.

## 11. Build checkpoints (Step 3 mapping)
1. Roost: walk, Juno, five dragons asleep.
2. Picker: carousel, bond hearts, save.
3. Take-off, flight, landing, camera, touch plus keyboard controls.
4. Boost, energy, rings, wind streams, ring course.
5. Sky routes with silhouettes and fast travel to every world.
6. Polish: wing/trail particles, wind sound, calls, streak counter, collectibles, photo mode, animations.

## 12. Design review (self-review) and fixes applied
I read the draft against the research rules and the project's standing rules. Items found and the fix already written into the sections above:

| # | Problem found | Fix |
|---|---|---|
| 1 | Energy refilled by "friend dragons" could stall if none nearby | Gliding (+2/s) and landing also refill; empty energy still glides safely (section 3) |
| 2 | Barrel roll could roll the camera, risking sickness (R10) | Roll applies to the dragon only; camera never rolls (section 3) |
| 3 | Camera drag on the right half could collide with buttons | Camera drag only in empty areas; auto-follow default; one-thumb mode ignores it (section 8) |
| 4 | One-thumb mode could accelerate forever after lift (Seikret lesson) | Release glides straight at cruise, no acceleration (section 8) |
| 5 | Take-off from anywhere could launch off a bad spot | Take-off only from launch pads (section 3) |
| 6 | Landing mid-sky could strand Lumi on invalid ground | Landing ring or rest cloud; dismount always moves to valid ground (section 3) |
| 7 | Tutorial could trap a player who cannot do a step | Every step skippable; missed rings skipped; no timers (section 4) |
| 8 | Tilt permission could appear unprompted | Only after toggling it on, with explanation; touch fallback (section 8) |
| 9 | Too many animated characters during flight | None animate in flight, cap of 3 otherwise (section 6) |
| 10 | Bond could feel like a chore | Grows from play, never drops, perks cosmetic plus small regen (section 5) |
| 11 | Minimap could crowd small screens | Landscape-only, optional (section 7) |
| 12 | Silhouettes could cost too much (about 1,950 meshes already at load) | Proxies under 300 triangles, built lazily on first entry (sections 4, 9) |

**Open points I could not settle without play:** whether cruise 14 u/s feels right, whether routes of 150 to 220 u are too long on a phone, and whether rings read at 375 px width. These are tuning values, listed with ranges in section 2, to be checked in checkpoint 3 to 5 and by `balance-check` in Step 4.
