# Lumi's world: brainstorm, mechanics and a Claude Design prompt

Working name: **Lumi Island** (the Dynamic Island pill, grown into a tiny floating world).
Attach `design/showcase/lumi-3d-model-sheet.png` to the prompt so Lumi, her hands and her skins stay exactly as designed.

## 1. The idea in one line

A calm, pastel, floating diorama where Lumi lives. It grows when you focus, dances when you play music, builds things when your agents work, and changes with the seasons. Nothing is urgent, nothing punishes you, and every click gets a small reaction.

## 2. Why it fits the real app

Each zone is a real Lumi feature in disguise, so the world teaches the product without text:

| Zone | Real feature | What happens there |
|---|---|---|
| **Focus Meadow** | Focus sessions (15/25/45/60, breaks) | Lumi sits with a glowing timer; a sprout grows into a tree while the timer runs; a finished session adds a flower |
| **Music Grove** | Music mood (violet) | Flowers and mushrooms sway and light up on the beat; tap the beat to play |
| **Workshop** | Agents (Claude Code, Codex) | Tiny helpers carry parts along a path, one per step: reading, thinking, editing, running, done. Lumi wears her reading glasses |
| **Wardrobe Cottage** | Skins (18) | Step in, pick a skin, come out changed with a quick reaction |
| **Dream Cloud** | Sleepy / quiet mode | Lumi naps on a cloud; "z"s float; the world dims |
| **Star Pond** | Catch the star | Stars fall and ripple; Lumi's hand reaches up to catch them |
| **Seasons** | Seasonal dress-up | October: pumpkins and bats; December: snow, presents, lights; New Year: confetti |

## 3. The world

- **Shape:** one round floating island, about 12 tiles wide, seen from a gently tilted top-down camera. Soft clouds drift below. Calm, minimal, lots of empty space.
- **Look:** soft clay-and-gel 3D, pastel palette from the model sheet (peach #FFD9C4, cloud #F2F2F7, mint #C9F0DA, sky #CFE2FF, lilac #E2D6FF, butter #FFF0B8). Light from the top left. Accent colours only for moods: listening #4C8DFF, speaking #34C77B, focus #F5B83D, music #B98CFF.
- **Lumi:** unchanged. One peach blob, tall pill eyes, faint blush, small floating mitten hands (no arms). The world is the new thing, not Lumi.
- **Time:** a slow day/night cycle (about 6 real minutes per day, or follows the visitor's clock). Dawn peach, noon cream, dusk lilac, night deep blue-grey with fireflies.
- **Weather:** clear, soft rain (puddles ripple, Lumi hops in them), snow (December), petals (spring), fireflies (night).

## 4. Actions (what Lumi and the player can do)

The player taps or clicks; Lumi does the rest. Hands appear for every action.

| Action | Trigger | Lumi's body and hands | Effect |
|---|---|---|---|
| **Hop to** | Click ground | Squash, hop, land with dust puff | Little footprints that fade |
| **Wave** | Click a friend | Right hand waves, happy eyes | Friend waves back |
| **Pet** | Drag over Lumi | Eyes curve, hands on cheeks | Hearts float up, "purr" wobble |
| **Pick up** | Click a small object | Both hands lift it | Object bobs above her |
| **Carry and place** | Click a spot | Hold pose, walk, set down | Soft thud, ripples in grass |
| **Water** | Click a sprout | Hands pour from a tiny can | Sprout springs up with sparkles |
| **Push** | Run into a rock or ball | One hand pushes | Rolls, bounces off cliffs, clicks |
| **Throw** | Drag from a held object | Cheer pose | Arc trail, splash in the pond |
| **Clap** | Double-click | Clap, hop | Ring of sparkles |
| **High-five** | Click a friend twice | Both hands up | Chime and a star pops out |
| **Peekaboo** | Click a bush | Hands over eyes, then open | Hides behind it; friend finds her |
| **Sit and think** | Idle 10 s near a bench | Hand on chin, eyes up | Thought dots, a wish appears |
| **Nap** | Idle 30 s or click Dream Cloud | Closed eyes, "z"s | World dims; waking pops a surprise hop |
| **Dress up** | Enter the cottage | Spin, new skin | Skin-specific reaction (cat flicks ears, robot beeps, pumpkin wobbles) |

## 5. Mechanics

- **Stardust (soft currency):** earned from catching stars, petting, helping friends and finished focus sessions. Spend it on decorations and skin unlocks. Never lost, never decays.
- **Island growth (5 stages):** seed island, meadow, grove, village, festival. Each stage unlocks a new zone, driven by finished focus sessions and activities, not by time spent.
- **Friends:** tiny creatures wearing Lumi's other skins (cat, bunny, bear, robot, slime, sprout, cloud). Each has a gentle personality and a **wish** ("find 3 red berries", "show me the music grove"). Granting a wish gives stardust and a story line. No failure states.
- **Mood system:** Lumi's body and hand colour follow what the app is doing: blue while listening, green while speaking, amber while focusing, violet with music. The world reacts: the Focus Meadow glows amber, the grove lights up violet.
- **Rhythm mini-game (Music Grove):** tap on the beat; on-beat taps make flowers bloom and add a streak. A miss only softens the glow.
- **Star catch (Star Pond):** click falling stars before they ripple away. Each 5 stars triggers a cheer and a star shower.
- **Builder game (Workshop):** each agent step (reading, thinking, editing, running, done) is a helper carrying a part; the finished chain lights a lantern. Demo data in the prototype, with a clearly labelled "demo" tag.
- **Calm rule:** no timers that punish, no streak loss, no scoreboards that shame. Missing a star makes Lumi shrug (hands out), never sad for long.
- **Save:** `localStorage` inside `try/catch`; the world renders correctly without it.

## 6. Effects (visual and sound)

- **Body:** squash and stretch on every move, volume preserved; gentle breathing when idle; a small overshoot when hands pop out and tuck back in.
- **Particles:** dust puffs on landing, sparkles on success, hearts when petted, fireflies at night, petals in spring, snow in December, confetti at New Year, ripples on water and grass.
- **Light:** soft shadows, a warm key from the top left, rim light on Lumi, a faint bloom on stars and lanterns, colour grade shifts by time of day.
- **Camera:** slow orbit within limits, a gentle follow when Lumi walks, a small zoom-in on pets and high-fives, depth of field on the far clouds.
- **Sound (off by default, one toggle):** soft pops, a quiet giggle, a boing on hops, a chime on stars, wind and crickets at night, a calm music loop.
- **Accessibility:** `prefers-reduced-motion` turns off spins, shakes and heavy particles; sound off by default; all actions work with keyboard (arrow keys move, Space = wave, E = interact, Esc = menu).

## 7. Claude Design prompt (paste this)

Attach the 3D model sheet first.

```
Build an interactive 3D world for the character "Lumi", using the attached model sheet as the exact character reference. Use Three.js (one pinned version from cdnjs), a single HTML file, no build step, no external images (generate everything in code).

THE WORLD: "Lumi Island"
A calm, round floating island (about 12 tiles wide) with soft clouds drifting underneath, seen from a gently tilted top-down camera that can orbit a little (limited angles) and zoom. Style: soft clay-and-gel 3D, pastel palette (peach #FFD9C4, cloud #F2F2F7, mint #C9F0DA, sky #CFE2FF, lilac #E2D6FF, butter #FFF0B8), light from the top left, lots of empty space, minimal, cute, calm. Mood accents only: listening #4C8DFF, speaking #34C77B, focus #F5B83D, music #B98CFF.

LUMI (do not change): one soft lopsided peach blob (#FFD9C4), 6:5, two tall dark pill eyes with a large glint top right and a tiny one bottom left, two faint pink blush ovals, no mouth at rest, NO arms, legs, ears, nose, eyebrows, teeth or outline. Two small floating mitten hands (rounded palm plus one thumb, about 1/6 of her width) that pop out when she acts and tuck back into her body when idle. Squishy squash and stretch on every move, breathing when idle, blinks every 3 to 6 s, eyes look at the pointer.

ZONES (each is a visible area on the island, with its own mini-scene)
1. Focus Meadow: a glowing sprout that grows into a tree while a focus timer (15/25/45/60 min) runs; Lumi sits turning amber; finishing adds a flower and she claps.
2. Music Grove: flowers and mushrooms that sway and glow violet to a tap-the-beat mini-game (spacebar or tap); Lumi sways and claps on the fourth beat.
3. Workshop: small helper creatures carry parts along a path, one per step (Reading, Thinking, Editing, Running, Done); Lumi wears round reading glasses; a finished chain lights a lantern. Label it "demo".
4. Wardrobe Cottage: step inside to choose a skin (cat, bunny, bear, robot, pixel, hologram, cloud, slime, sprout, pumpkin, party, Santa hat, reindeer, snowman, gingerbread, elf, star, jumper); same face and hands every time; each skin gets a reaction (cat flicks ears, robot beeps, pumpkin wobbles).
5. Dream Cloud: Lumi naps on a cloud (closed eyes, floating "z"); the world dims; waking gives a surprised hop.
6. Star Pond: stars fall and ripple; click them and Lumi's hand reaches up and catches each one.

ACTIONS (click or tap; Lumi does the rest, always with hands visible)
Hop to a clicked spot (squash, hop, dust puff, fading footprints) · Wave at a friend · Pet (drag across her: happy eyes, hands on cheeks, hearts) · Pick up and carry small objects (two-hand hold pose) and place them · Water a sprout (it springs up with sparkles) · Push rocks and balls · Throw (arc trail, splash) · Clap (double-click, sparkle ring) · High-five a friend (chime, a star pops out) · Peekaboo behind a bush · Sit and think (hand on chin, thought dots, a wish appears) · Nap · Dress up.
Keyboard: arrows move, Space = wave, E = interact, Esc = menu.

MECHANICS
- Stardust: soft currency from stars, petting, helping friends and finished focus sessions; spend it on decorations and skin unlocks; never lost or decaying.
- Island growth in 5 stages (seed, meadow, grove, village, festival), unlocked by finished activities, not by time spent.
- Friends: tiny creatures wearing Lumi's other skins, each with a gentle personality and one wish ("find 3 berries", "show me the music grove"); granting a wish gives stardust and a short story line. No failure states, no punishing timers.
- A star you miss makes Lumi shrug (hands out), never sad for long.
- Day and night cycle (about 6 minutes per day): dawn peach, noon cream, dusk lilac, night deep blue-grey with fireflies. Weather: clear, soft rain (puddles ripple), snow, petals.
- Seasons: October pumpkins and bats, December snow and presents, New Year confetti, with the matching Lumi skins.
- Save to localStorage inside try/catch; the world must render correctly without it.

EFFECTS
Squash and stretch, overshoot when hands pop out, dust puffs, sparkles, hearts, ripples, fireflies, petals, snow, confetti, soft shadows, rim light on Lumi, faint bloom on stars and lanterns, colour grade by time of day, a gentle camera follow and a small zoom-in on pets and high-fives. Sound is OFF by default with one toggle (soft pops, a giggle, a boing, a star chime, wind and crickets at night).

POLISH
60 fps on a laptop and a phone (instancing, capped particles, no heavy shadows on mobile). Respect prefers-reduced-motion. Touch targets at least 44 px, no horizontal scroll at 390 px wide. A collapsed debug panel to jump to any zone, time of day, weather, season and skin, and to trigger any action. No real brand names or logos.

BUILD IT IN STAGES, and make sure each one runs before moving on:
Stage 1: the island, Lumi, hop-to, hands, wave, pet, nap, day and night.
Stage 2: Star Pond and Focus Meadow.
Stage 3: Music Grove, Wardrobe Cottage and skins.
Stage 4: friends, wishes, stardust and island growth.
Stage 5: Workshop (demo), weather, seasons and sound.
Deliver Stage 1 first, tell me in 5 bullets what to try, and wait for my go-ahead before the next stage.
```

## 8. Follow-up prompts (one at a time)

1. `Stage 2 please. Keep Lumi and her hands identical to the model sheet.`
2. `Make the hands bigger on screen when Lumi acts, and add a clear pop-out and tuck-in motion.`
3. `Add a "wishes" panel listing each friend's wish and a progress dot. Never show failure.`
4. `Add a photo mode: hide the UI, free camera, and save a transparent PNG of Lumi.`
5. `Add a "Christmas" season toggle with snow, lights, presents and the seven Christmas skins as friends.`
6. `Check it on a 390 px phone: touch targets, performance, and no horizontal scroll.`

## 9. Image prompt (concept art of the world)

```
Concept art of "Lumi Island": a small round floating island with a meadow, a music grove of glowing flowers, a tiny workshop, a cottage and a star pond, soft clouds underneath. Soft clay-and-gel 3D, pastel palette, warm light from the top left, minimal and calm, lots of empty space. In the centre, Lumi: one soft peach blob with two tall dark pill eyes, faint blush, no arms or legs, with two tiny floating mitten hands, waving. Tiny friend creatures in cat, bunny and robot skins nearby. No text, no outlines, no logos.
```

## 10. Notes and limits

- This is a big build. Claude Design can make a stylised prototype in stages, but it will not be a production game; the stage plan keeps each step working.
- The app's real data (focus sessions, agent steps) is not wired in. Everything in the prototype is demo data and should be labelled that way.
- Claude Design is moving on 14 December: finish and move projects to Claude before then.
