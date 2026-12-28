# Aqua Adventures: audit, architecture and plan

Phase 1 of the Aqua Adventures brief (22 Dec 2026). What is built is recorded in `PHASES.md`; this file is the plan.

## Audit: what exists and what is reused

| Area | Today | In Aqua Adventures |
|---|---|---|
| Rendering | Three.js r128 (vendored), WebGL 2 | Same file. No second engine |
| Lumi's 3D body, 19 skins, Nook outfit | `ui/battle/js/lumi-model.js`, `skins.js`, `wardrobe-items.js` | Imported as they are; the model also hands out its `parts` so swimming can pose them |
| Land animation | `animate()` in `lumi-model.js` | Used on the beach. Swimming has its own poses (`swim-pose.js`) |
| Physics | Jolt 1.1.2 (`ui/battle/vendor/`) | Same file, its own world |
| Worlds navigation | `ui/app-home.js`, `ui/app.html` | One more card; the room is removed while the world runs |
| Saves | `room.json`, `battle.json` through `AppAPI` | `aqua.json` the same way |
| Sound | Synthesised, off by default | Same approach |

## Architecture

Its own page, `ui/aqua/`, with a no-network content policy like the Battle Realm.

| File | Job | Needs a browser? |
|---|---|---|
| `js/world.js` | Sea floor height, rocks, jetty, props, shells, currents: all data | no |
| `js/waves.js` | One wave formula, for physics (JS) and drawing (GLSL) | no |
| `js/physics.js` | Jolt world, buoyancy, Lumi's body, carrying | no |
| `js/swimmer.js` | Fixed 60 Hz movement: land, surface, underwater | no |
| `js/craft.js` | How the boat and the submarine move, float, dock and stop | no |
| `js/fish.js` | School behaviour | no |
| `js/life.js` | Turtles, neighbours, jellyfish, mantas, whale | no |
| `js/story.js` | People, errands, treasure, creature entries, puzzle rules: data and pure rules | no |
| `js/city.js` | Sunken Atlantis as data: walls, columns, doors, watchers, pages, wheels, the dragon's path | no |
| `js/sea.js` | Light through water for every material, water surface, sky, light shafts | yes |
| `js/harbour.js` | Drawing the boat, submarine, scooter, lighthouse island and trench | yes |
| `js/atlantis.js` | Drawing Sunken Atlantis | yes |
| `js/caves.js` | The Crystal Caves as data: the hollow hill and its rock surface, mirrors and light, crystals, gems, snails | no |
| `js/crystals.js` | Drawing the Crystal Caves, and choosing the nearest glow lights | yes |
| `js/tropics.js` | Tropical Paradise as data: huts, stones, lanterns, dolphins, hermit crabs, and the fishing rules | no |
| `js/islands.js` | Drawing Tropical Paradise | yes |
| `js/reeflife.js` | What clownfish, rays, crabs, shrimps, eels and other small animals do | no |
| `js/surface.js`, `js/flora.js`, `js/fishes.js`, `js/creatures.js` | Surfaces, corals and plants, fish bodies, small animals | yes |
| `js/kingdom.js`, `js/people.js`, `js/journal.js` | Drawing the kingdom, its people and finds, and the journal | yes |
| `js/scenery.js`, `js/swim-pose.js`, `js/fx.js`, `js/camera.js`, `js/audio.js`, `js/input.js`, `js/main.js` | Scenery, Lumi's poses, particles, camera, sound, controls, loop | yes |

`tests/aqua.test.mjs` runs the ones that need no browser with real Jolt in Node.

## Water: how it works

- **Buoyancy:** Jolt's own `ApplyBuoyancyImpulse`, which measures how much of a shape is under a plane. We give it
  the wave's height and slope at each object, and the current's speed. It is not a fluid simulation: objects do not
  push water around, ripples are drawn only.
- **Lumi:** a `CharacterVirtual` with our own swimming velocities, because a character is not a rigid body.
- **Colour with depth:** every material works out how far its light travels through water and loses red first, then
  green. It is the same rule above and below the surface, so there is no blue filter to switch on.
- **Surface:** the scene is drawn once, copied, then bent through the surface (refraction), with sky and sun
  reflection by viewing angle, foam at the shore and rings from Lumi and objects. From below you see the round
  window to the sky. Reflections show the sky and sun, not the palms.

## Look: the visual evolution (23 Dec 2026)

- **Surfaces** are worked out per pixel from one tiling texture and the object's position, so there are no image files.
  Fine detail fades out between 12 and 27 m, where the water hides it.
- **Far away** corals, kelp and grass use lighter shapes and cast no shadow; under water, far plants are not drawn.
- **Fish** share one shader; outline, pattern and swimming style are data per species. One draw per school.
- **Small animals** think in about 0.4 ms a frame and share one shader for four kinds.
- **Limits:** about a fifth slower in the village and 4 seconds longer to open than before. See `PHASES.md`.

## Effekseer: not used yet

It could run beside Three.js, but its effects are drawn in the Effekseer editor, not written in code, and there are
no Lumi effect files. It would also add about 3 MB and need the page to load files by request. Effects are named calls
(`fx.play('splash', …)`), so an authored `.efkefc` file can replace any one of them later.

## Rules for this world

- Soft and never-fail, like the island: **no air meter, no drowning, no damage**. Depth is limited by equipment later.
- Being lost is fixed by a current that turns you back at the edge.

## Phases

1. **Discovery and plan** (this file).
2. **Movement prototype:** beach, jetty, lagoon, swimming, diving, floating objects, water rendering.
3. **Coral Kingdom** (built 23 Dec 2026): full reef, turtles and other life, caves, garden village, music and sound.
4. **Discovery systems** (built 23 Dec 2026): journal, treasure, first characters, quests, puzzles.
5. **Boats, submarine, tools** (built 23 Dec 2026): one boat, one submarine, a finder, a scooter, a lighthouse island and a trench.
6. **Other regions**, one at a time: Abyss, Skywater, Forgotten Ocean. Sunken Atlantis, the Crystal Caves and Tropical Paradise are built (23 Dec 2026).
7. **Companions, fishing, powers, sanctuary, photo mode, weather and night.**
8. **Polish and performance.**

**28 Dec 2026:** the remaining regions (Abyss, Skywater Islands, Forgotten Ocean), companions, powers, races, photos, weather and phone controls are built. Speed still needs work. See the end of `PHASES.md`.

## Ideas in the brief: worth it?

| Idea | Value | Cost | Verdict |
|---|---|---|---|
| Whale encounters, giant creatures | high | medium | Distant whale built in phase 3; ride in 7 |
| Coral restoration | high, suits Lumi | low to medium | Basic version built in phase 3; quest line in 4, both done |
| Treasure maps | high | low | Built in phase 4 |
| Sanctuary, aquarium, diving base | high | medium | One place, not three, in Phase 7 |
| Creature friendship | high | medium | Phase 7, same system as companions |
| Racing | medium | low once currents exist | Phase 7 |
| Magical weather | medium | medium | Phase 7, with night |
| Festivals, long expeditions | medium | high (content) | After Phase 8 |
