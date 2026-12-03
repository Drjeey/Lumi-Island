# Stage P1: bigger islands for exploration, then polish and fixes (Claude Design prompt)

Follows the Frost King stage. Fixes come from the hands-on checks logged in PHASES.md.

```
Stage P1 for Lumi-Island.html: make the islands bigger for real exploration, then polish and fix. Keep everything that works. Same soft pastel clay look. Lumi cannot fail.

PART A: BIGGER ISLANDS FOR EXPLORATION
1) Scale: make the home island about 1.8x wider and the Frozen Village about 1.6x wider (the whole world, not only the camera). Lumi stays the same size, so she has much more ground to cover. Keep the checker pattern scaled so tiles stay the same size.
2) Camera: when I zoom in or move, the camera follows Lumi smoothly (soft lag), with the island always visible. Add drag-to-pan on empty ground and keep wheel and pinch zoom (0.35x to 1.2x). A "Recentre" button in the Menu snaps back to Lumi. Never let the camera clip into the sky or off the island.
3) Movement: tap anywhere on the ground and Lumi walks there along a gentle path (no teleport), with a small footprint puff. Obstacles (houses, trees, pond edge) are walked around, never through.
4) Things to find: add about 6 new points of interest on each island, spread out so there is something new to discover in each direction: a lookout rock with a star, a mushroom ring that bounces when stepped on, a small footbridge, a hidden gift under a tree, a wind chime, a lantern path. Each gives +1 stardust once and a soft discovery toast "Found: Lookout rock (n/6)". Show a small Discoveries line in the Journal drawer.
5) Orientation: a tiny round minimap in the top right (about 64 px) showing the island outline, Lumi as a dot, and points of interest as faint dots that fill in when found. Tap it to recentre.
6) Keep creatures, quests, ornaments and the star bridge working at the new scale: spawn them across the whole island, scale spawn areas and drift distances, and make the star bridge and crossing camera still frame correctly.
7) Performance: keep 60 fps. Use instancing for repeated props (flowers, rocks, tiles, snow). Fade or skip far props. Test with the biggest island and snow on.

PART B: POLISH AND FIXES
1) Frost King framing: the village looks small in front of the King. Re-frame the boss camera so the King and the village both fill the view, with the King about 1.5x taller than now and the arena centred above the dock and any open drawer.
2) Bigger tap targets: icicles, crystals, creatures, presents, ornaments, windows and the King must each have a tap target of at least 44 px on screen (use an invisible larger collider). Crystals especially are too small to tap.
3) Lumi hidden behind houses or the tree: keep Lumi readable. When she is behind a prop, fade that prop to about 40 percent opacity, or draw a soft outline-free silhouette of Lumi on top.
4) Calm ring: make the creature and King calm ring clearly visible (thicker, brighter, and a small percentage-free fill animation) so progress reads at small sizes.
5) Frost Crown and Aurora trail: make the crown clearly visible on Lumi (slightly larger, a gentle sparkle) and the Aurora trail visible behind her as she walks.
6) Hold verb: add a visible hold ring on the target while pressing, with a clear tick when it completes. Pressing a Hold button should also work (the button toggles hold on the nearest creature or the King).
7) Clear friends and Settle all: Clear friends should also remove settled lantern friends and update the Journal counts only if I confirm; Settle all should show a toast with how many settled.
8) Layout: check 390 px wide: dock wraps neatly, the verb column (Clap, Cool, Warm, Hold) sits at the right without covering Lumi or the King, boss bar fits, drawers are capped at about 45% with a pinned Close button, minimap does not overlap chips.
9) Reduced motion: confirm no camera tilt or shake, short cinematics, fewer particles.
10) Sound: still off by default.

DELIVER: update Lumi-Island.html, then list in 6 bullets what I can try first, and say what you could not verify.
```
