# Frostbound Festival, Stage F1: Frozen Village (Claude Design prompt)

Goes into the Lumi-Island.html project. Soft combat rules apply: nothing dies, Lumi cannot fail. Combat and the Frost King come in later stages.

```
Festival Stage F1 for Lumi-Island.html: the Frozen Village. Keep everything that already works (Stages 1 and 2). Add only what is below. Same art style: soft pastel clay look, no outlines.

0) FOUNDATIONS (small, reusable)
- Add a tiny FX helper: spawnBurst(type, position, color) with pooled particles and a life cycle (grow, peak, fade). Types: snow, sparkle, star. Max 3 active bursts. Use it for everything below.
- Save data: one localStorage object "lumiIsland" with a version number and try/catch. Migrate the existing chips into it without losing them. Add festivalProgress (0 to 4) and quest flags.

1) THE FROZEN VILLAGE
- A second small floating island (about 40% of the main island) to the right on its own cloud, reachable by a button "Festival" in the dock or by clicking it: the camera glides over and Lumi hops across a soft star bridge. Button "Home" returns.
- Contents: 5 small houses with dark windows, snow on roofs, a path, a tall dark Christmas tree in the middle (no lights yet), a frozen pond, 6 snow drifts, a lamp post, a few pines. Night-blue palette with a pale aurora sky, soft snowfall (instanced points, about 400).
- The whole village starts frozen and dim, with a quiet grey-blue mood.

2) THE RESTORE MECHANIC (the heart of this stage)
- festivalProgress has four states: 0 frozen and dark, 1 lights on, 2 friends home, 3 full wonderland. Every quest completion raises a counter; thresholds advance the state with a short cinematic beat (camera glance, bell sound if sound is on, golden sparkle burst).
- State 1: house windows glow warm one by one, lamp post lights, lights string along the roofs, snow falls slower.
- State 2: three small friendly creatures (round wisps with two tall pill eyes, in cool colours) appear near the houses and wave; a chimney puffs smoke.
- State 3: the tree is fully lit with coloured bulbs and a golden star, aurora brightens, gentle golden sparks replace the snow for a moment, music-box melody if sound is on.

3) FIVE QUESTS (no timers, no failing, a small checklist drawer, collapsed by default)
1. Relight 5 windows: tap a dark window; Lumi walks there and one hand reaches up, window glows.
2. Find 8 presents: small gift boxes hidden around both islands; tap to collect; they sparkle faintly so they are findable.
3. Hang 12 ornaments: ornaments float down like the stars; catching them puts them on the tree.
4. Warm the frozen pond: Lumi stands on it for 5 seconds and the ice turns clear with a splash of sparkles.
5. Greet the 3 wisps: tap each, Lumi waves and each wisp becomes a friend that follows Lumi at a distance.
Each quest gives stardust. The checklist shows progress like 3/5 with a soft bar.

4) WHAT MUST HOLD
- Lumi's look, small hands and the no-failure rule do not change. No enemies yet.
- Respect prefers-reduced-motion (fewer snow points, no shake).
- Debug drawer: add buttons "Set festival state 0 / 1 / 2 / 3", "Complete next quest", "Reset festival".
- Keep 60 fps on a laptop; snow must be instanced.
- Sounds stay off by default; festival sounds only play when the toggle is on.

DELIVER: update Lumi-Island.html, then list in 5 bullets what I can try first.
```
