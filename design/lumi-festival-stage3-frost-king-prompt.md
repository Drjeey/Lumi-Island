# Stage C2: the Frost King (Claude Design prompt)

Follows the creatures stage. Soft combat: the Frost King is never killed. He is a lonely, grumpy ice guardian who is warmed up. Lumi cannot fail.

```
Stage C2 for Lumi-Island.html: the Frost King, a three-phase boss. Keep everything that already works (village, quests, creatures, Journal, drawers). Same soft pastel clay look, no outlines. Nothing dies and Lumi cannot fail.

1) UNLOCK AND ENTRANCE
- In the Frozen Village, a "Frost King" button appears in the dock (or as a glowing doorway on the village edge) once the village is at state 2 or higher. It is visible but locked with a small snowflake before then; tapping it says "Light the village first".
- Entering plays a short cinematic (skippable with a tap, about 4 s): the camera tilts up, a bell tolls (visual toll if sound is off), the sky darkens, an ice archway rises on the far side of the village and a title card fades in: "The Frost King". The camera then settles on a framed arena: the village island with an ice throne at the back.
- The King: a big round ice body (about 3x Lumi), a crystal crown, a pale-blue cloak of icicles, two tall pale-blue pill eyes that look grumpy, soft frost breath. He is made from simple meshes, no outlines.
- A soft boss bar at the top shows "Frost King" and a calm meter (a warm-coloured fill, never red), not a health bar.

2) THREE PHASES (a small state machine driven by a data table)
- Phase 1, Throne: icicles drop in a rhythm, one every 1.5 s, each shown first as a pale ring on the snow for 1 s. Tap an icicle to pop it into snowflakes before it lands (Lumi reaches up with one hand); each pop adds calm. If one lands it bounces off Lumi harmlessly: she does the tiny "oops" hop and nothing is lost. After 10 pops the King slumps and phase 2 starts.
- Phase 2, Blizzard: the King raises a snow shield and three crystals appear around the arena. Use the Warm verb (Warm button, or tap the crystal while warmed) to thaw each crystal; thawed crystals glow and turn into a small lantern. Snow gusts push Lumi gently sideways (visual wobble only, no damage). When all 3 are thawed the shield melts and phase 3 starts.
- Phase 3, Heart: the King shrinks to about 1.5x Lumi, loses the cold glare and looks sad and small. Press and hold on him (or on a Hold button) to warm him: a calm ring fills over about 5 s while snowflakes turn into sparkles. If you let go it eases back slowly, it never resets to zero.
- Use the existing FX helper; max 3 active bursts. Keep 60 fps; reuse geometry.

3) DEFEAT: HE IS WARMED, NOT KILLED
- When calm is full: the crown softens and floats off, his eyes turn warm, he smiles, and he becomes the Winter Guardian: a friendly smaller version that stays at the village edge and waves. A short cinematic (about 5 s): the tree lights in sequence from the bottom, a golden star burst (the only gold burst in the game, use it here), snow turns to gold sparks for a moment, a title card "The Frost King is warm".
- Rewards: +25 stardust (once), the "Frost Crown" accessory for Lumi (a small crystal crown on her head, toggled in the Menu or a Dress up button), an "Aurora trail" sparkle trail option, and a Journal entry "Frost King, ice, warmed 1 time, A little warmth goes a long way."
- The fight can be replayed from the same button; replays give +3 stardust only.

4) NO-FAIL AND ACCESSIBILITY
- No health, no game over. If many icicles land in a row, the icicle rate slows for 10 s and a toast says "The King takes a breath".
- Reduced motion: no camera tilt or shake, shorter cinematics, fewer particles.
- Sound stays off by default; a low bell and a soft music-box note only play when the sound toggle is on.
- Touch targets at least 44 px, works on a 390 px wide screen, drawers still capped at about 45% with a pinned Close button.

5) DEBUG AND SAVE
- Debug drawer: add "Start Frost King", "Skip to phase 2", "Skip to phase 3", "Warm the King", "Reset King".
- Save flags in the versioned save with try/catch: kingWarmed, crownUnlocked, auroraTrailUnlocked, kingReplays. Do not break existing saves. Quest and stardust bonuses are awarded once.

DELIVER: update Lumi-Island.html, then list in 5 bullets what I can try first.
```
