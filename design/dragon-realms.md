# Dragon Realms: plan (Phase 1)

Brief: the user's "Lumi World: Dragon Realms" master prompt (23 Dec 2026). This is the technical plan. What has actually been built is recorded in `PHASES.md`.

## What already exists

| Piece | Where | Use for Dragon Realms |
|---|---|---|
| Dragon World (Roost, five dragons, flight, rings, routes) | `design/prototype/js/dragon*.js`, copied to `ui/room/` | Left as it is. Its flight numbers (`dragon-config.js`) are a starting point for Phase 4. |
| 3D Lumi, procedural poses, skins, own Nook look | `ui/battle/js/lumi-model.js`, `skins.js` | Reused directly: Dragon Realms shows your Lumi. |
| Three.js r128 (global build) | `ui/room/js/vendor/three.min.js` | Same renderer. No second engine. |
| Jolt Physics (WASM) | `ui/battle/vendor/` | For flight collision in Phase 4. |
| Standalone world pattern (page, save file, Worlds card, offline CSP) | `ui/aqua/` | Followed for `ui/dragons/`. |

There are no authored meshes, textures or recorded sounds: everything is built in code, including dragons.

## Decisions

- **A new world, `ui/dragons/`**, separate from Dragon World. Whether the old five dragons move across later is the user's call; their save is not touched.
- **Soft and never-fail** in Phases 2 to 5. Optional combat (brief section 11) is Phase 6, inside its own encounters only.
- **Effekseer is not used yet.** Its effects have to be authored in the Effekseer editor, and the skill says not to hand-write effect files. Effects are small built-in particle systems, as in the Battle Realm. If authored `.efkefc` files are wanted later, `fx.js` is the one place to swap.
- **Jolt is not used for walking.** A height function and round obstacles are enough on the ground, and can be tested without a browser. Jolt comes in with flight (shape casts against terrain and rock); the aerodynamics stay a custom controller, as the brief says.

## Modules

| File | Job | Needs a browser |
|---|---|---|
| `js/species.js` | Dragon data: body, colours, temperament, habits, (later) flight | no |
| `js/world.js` | Ground height, obstacles, places | no |
| `js/sim.js` | Lumi's and the dragon's movement, behaviour, trust, berries, the seed | no |
| `js/save.js` | What is remembered, with validation | no |
| `js/dragon.js` | Skinned dragon rig and its animation | yes |
| `js/scenery.js` | The glade | yes |
| `js/fx.js`, `js/audio.js` | Particles, synthesised sound | yes |
| `js/main.js` | Input, camera, HUD, menus, saving, loop | yes |

A new species is a new entry in `species.js`. The rig builds from its numbers (lengths, radii, horns, wings, colours); species with a different anatomy (wyvern, serpent) will need their own builder behind the same `animate()` call.

## Species plan

| Species | Silhouette that sets it apart | Movement | Habitat | Built |
|---|---|---|---|---|
| Emberwing | compact, two swept horns, broad scalloped wings, leaf-shaped tail | bouncy, quick | Emberfall, visiting the glade | yes |
| Frostscale | long neck, crystal crown, narrow clear wings | slow, deliberate | Frostfang | no |
| Voltstorm | wyvern, forked tail | darting | Stormreach | no |
| Verdant | heavy shoulders, leaf frills, antlers | gentle sway | Wildlands | no |
| Shadowfang | low, long, split wings | slinking | Shadowveil | no |
| Crystalwing | faceted back, wide wings | poised | Crystalheart | no |
| Aquadragon | serpent, fins | gliding | lakes | no |
| Celestia | four wings, long tail ribbons | floating | Celestial | no |
| Stoneback | huge head and horns, short wings | heavy | mountains | no |
| Moonwhisper | large eyes, trailing whiskers | drifting | Celestial, nights | no |

## Animation plan

One continuous skinned body (tail to neck) on a bone chain; head, jaw, lids and ears on their own joints; wings rebuilt from joint points each frame; legs solved to the ground. Behaviour chooses a pose and a mood; the rig eases between them, so nothing snaps.

## Flight plan (Phase 4, not built)

Custom controller: thrust from wing beats (each beat gives a push), drag, lift from speed, bank-to-turn, dive for speed; assisted take-off and landing; Jolt for collision. Per-species numbers live in `species.js`. Riding needs a saddle point on the rig and a larger, grown dragon.

## Roadmap

1. Discovery and plan: this file.
2. One living dragon on the ground: glade, meeting, following, petting, feeding, play.
3. Eggs, hatching, fuller bonding.
4. Riding and flight.
5. First kingdom.
6. Abilities, puzzles, optional encounters.
7. Sanctuary and customisation.
8. More kingdoms and species.
9. Cinematics, quality, performance.
