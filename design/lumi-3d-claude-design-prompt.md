# Lumi 3D: model sheet + Claude Design prompts

Model sheet image: `design/showcase/lumi-3d-model-sheet.png` (source `design/showcase/lumi-3d-sheet.html`).
It is a spec image: the shading is a soft-3D approximation of the real 2D art, with the new small hands. Use it as the reference for everything below.

## How to use

1. Open Claude Design and start a new design.
2. **Attach** `lumi-3d-model-sheet.png` (and `design/lumi-model-sheet.png`, the original 2D sheet, if it takes two images).
3. Paste **PROMPT A** (the interactive 3D Lumi).
4. When it works, paste the follow-ups in **PROMPT C**, one at a time.
5. If you also want a still render from an image generator, use **PROMPT B** with the same attachment.

---

## PROMPT A: Claude Design (interactive 3D Lumi)

```
Build a single-page interactive 3D character, "Lumi", that I can play with in the browser. Use the attached model sheet as the exact character reference. Use Three.js (one pinned version from cdnjs), all in one HTML file, no build step.

CHARACTER (do not change)
- One soft, slightly lopsided peach blob (#FFD9C4), wider than tall at 6:5. Soft clay-and-gel material: gentle highlight on the upper left, warm shade at the bottom right, a thin darker rim, a small soft contact shadow on the floor.
- Two tall dark pill eyes (#1C1C1E), one eye width apart, a large white glint at the top right and a tiny glint at the bottom left of each. Two small, faint pink blush ovals (#FF8FA3) under and outside the eyes. No mouth at rest (a small dark oval appears only when talking, surprised or sad).
- NO arms, legs, neck, ears, nose, eyebrows, teeth or outline. Never change the eye shape or spacing.
- Small hands: two floating mittens, each about 1/6 of Lumi's width: a rounded palm and one thumb, no fingers, no wrists, no arms. Same colour and material as the body (they tint with the mood). They fly out of the body when needed, lag a few frames behind and settle with a small overshoot, then tuck back into the body when idle.
- Style: cute, calm, minimal. Lots of empty space. Soft studio light from the top left. Background: soft off-white (#EDE9E4) with a faint floor shadow.

BODY BEHAVIOUR
- Squishy: spring-based squash and stretch on every move (volume preserved). Gentle breathing (scale 1.00 to 1.03) when idle.
- Idle life: blinks every 3 to 6 seconds, eyes follow the cursor or finger, a slow sway. After 20 seconds with no input Lumi yawns and falls asleep (closed arc eyes, floating "z"); any touch wakes it with a small surprised hop.

HAND POSES (blend between them with springs)
Wave (hello) · Clap · Thumbs up · Cover eyes (peekaboo, shy) · Hands on cheeks (blush) · Cheer (both up) · Hand on chin (thinking) · Hold (carries an object under the body).

EXPRESSIONS (same face, only these parts change)
Idle · Happy (curved eyes, deeper blush) · Shy (looks away, tilted) · Surprised (wide eyes, small "o") · Sad (droopy, muted body) · Sleepy (closed eyes) · Puzzled (head tilt, flat eyes) · Thinking (eyes up and aside) · Notice (perks up, orange "!") · Coding (round glasses).
Mood colours tint body and hands: listening blue #4C8DFF (wider eyes, a ring pulsing outward), speaking green #34C77B (small mouth moving), focus amber #F5B83D (calm half-lidded), music violet #B98CFF (happy eyes, sways to the beat).

INTERACTIONS (every one needs a visible reaction)
- Hover: eyes track the pointer; Lumi leans toward it.
- Click or tap: a poke. Squish, surprised face, one hand pops out to rub the spot. Click 5 times quickly and Lumi gets dizzy (spiral eyes for a second, then shakes it off).
- Drag Lumi: it stretches toward the pointer and wobbles back when released. Drag across it slowly: it is petting, so it goes happy, eyes curve, hands move to the cheeks and little hearts float up.
- Double-click: a hop with a spin and a clap.
- Press and hold: Lumi holds its breath (puffs up slightly) and releases with a giggle.
- Keyboard: Space = wave, A = clap, T = thumbs up, P = peekaboo, C = cheer, H = hold, Esc = reset.

ACTIVITIES (a small panel with 5 buttons; each is a mini game or scene)
1. Catch the star: stars fall from the top; click or tap them and Lumi's hand reaches up to grab each one. Score counter; every 5 stars a cheer. Missed stars make Lumi look sad for a second.
2. Peekaboo: Lumi covers its eyes. Click anywhere and it opens its hands, wide-eyed, with a giggle. Speeds up with each round.
3. Focus buddy: pick 15, 25, 45 or 60 minutes. Lumi turns amber, holds a small glowing timer, and the ring around it fills. When it ends it claps, then offers a 5-minute break (green, stretches, yawns).
4. Music mood: tap the beat (spacebar or tap) and Lumi sways and bounces in time, turns violet, and claps on the fourth beat.
5. Dress up: a wardrobe of skins that keep the same face, hands and material: cat, bunny, bear, robot, pixel, hologram, cloud, slime, sprout, pumpkin, party, Santa hat, reindeer, snowman, gingerbread, elf, star, jumper. Each new skin gets a quick hop and a reaction (the robot beeps its antenna, the cat flicks its ears, the pumpkin wobbles).

REACTIONS TABLE (show a small floating label so I can see what triggered it)
Compliment (type "good job") → shy, hands on cheeks. Task done → clap. Success → thumbs up. Waiting → slow blink and sway. Error → sad, hands drop. New message → "notice" with the "!".

POLISH
- 60 fps on a laptop and on a phone. Respect prefers-reduced-motion (fewer wobbles, no spins).
- Sounds are OFF by default; one toggle turns on soft pops, a giggle and a boing.
- A "Pose and expression" debug panel (collapsed by default) with a dropdown for each hand pose, expression, mood and skin, so I can check every state.
- No external images. Generate everything in code. Label no real brands.

DELIVER one working HTML file, then list in 5 bullets what I can try first.
```

---

## PROMPT B: image generator (still 3D render of the model sheet)

Attach `lumi-3d-model-sheet.png` and ask:

```
A 3D character model sheet for "Lumi", using the attached image as the exact reference. Soft clay-and-gel render, studio light from the top left, matte pastel finish, warm shade at the bottom right, thin darker rim, small soft contact shadow, off-white background (#EDE9E4).
Character: one soft, slightly lopsided peach blob (#FFD9C4), 6:5, two tall dark pill eyes with a large glint at the top right and a tiny one at the bottom left, two faint pink blush ovals. No arms, legs, ears, nose, eyebrows, teeth or outline. Two small floating mitten hands (rounded palm plus one thumb, no fingers, no arms), same colour and material as the body.
Layout: one large main pose (happy, waving with the right hand) on the left; on the right a 4 by 2 grid of hand poses, each labelled: wave, clap, thumbs up, cover eyes, hands on cheeks, cheer, hand on chin, hold. Below: the same Lumi in 6 skins (cat, bunny, bear, robot, slime, Santa hat) with the same face and hands.
Avoid: outlines, fingers, arms, changed eye shape or spacing, dark colours, gibberish text, extra characters.
```

---

## PROMPT C: follow-ups for Claude Design (one at a time)

1. `Make the hands feel more alive: they should lag the body, overshoot, and tuck back into the body at rest. Add a tiny squash when a hand pops out.`
2. `Add a "talk to Lumi" text box. Lumi replies with a short canned line and its speaking mood (green, small mouth moving, hands gesturing as it talks). No real AI call.`
3. `Add a day-night toggle: at night the background goes deep blue-grey, Lumi yawns and curls into a sleepy pose with the "z"s.`
4. `Add a "Christmas" scene: snowfall, Lumi in the Santa hat holds a present, claps when you open it. Use the star, Santa hat, reindeer, snowman, gingerbread, elf and jumper skins.`
5. `Add an export button that saves the current pose as a transparent PNG.`
6. `Check it on a 390 px wide phone: touch targets at least 44 px, no horizontal scroll, drag and pet still work.`

## What to expect

- Claude Design can build the interactive version, but a true sculpted 3D model (clean topology, rigged hands) is better done in Blender or a character tool. The Three.js version is a stylised soft-body approximation of the sheet.
- If Lumi's face drifts in the first result, re-attach the sheet and say: "match the eyes exactly: tall dark pills, one eye width apart, large top-right glint".
