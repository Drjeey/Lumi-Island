# Lumi Battle Realm: audit, architecture and combat design

Phase 1 of the Battle Realm brief (22 Dec 2026). What is built is recorded in `PHASES.md`; this file is the plan.

## Audit: what exists and what is reused

| Area | Today | In the Battle Realm |
|---|---|---|
| Rendering | Three.js r128 (vendored), no post-processing | Same file, `ui/room/js/vendor/three.min.js` |
| Lumi's 3D body | Built in code in `design/prototype/js/core.js`: squashed sphere, pill eyes, blush, mouth, mitten hands. No model files, textures or skeleton | Same shapes and colours, rebuilt as a reusable builder (`ui/battle/js/lumi-model.js`); animation is procedural |
| Look you chose | Colour and accessory in the room save (`av` in `lumiIsland`) | "My Lumi" colours option for your fighter |
| Wardrobe | `wardrobe.js`, `nook-wardrobe.js`, tied to the room's globals | `design/make_battle_wardrobe.py` copies the shapes into `ui/battle/js/wardrobe-items.js` |
| Island skins (cat, bunny, robot…) | 2D SVG art in `ui/lumi-skins.js` | Each rebuilt in 3D in `ui/battle/js/skins.js` |
| Worlds navigation | Home page grid (`ui/app.html`, `ui/app-home.js`) | New "Battle Realm" card; the room is removed while the realm runs |
| Saves | `room.json` through `AppAPI` | `battle.json` the same way |
| Physics | Hand-written hops and circle obstacles | Jolt (`CharacterVirtual`, static arena, moving platform, dynamic crates) |
| Effects | Sprite pool | Own pooled sprites, rings, lightning arcs and two flash lights |

## Architecture

The realm is its own page, `ui/battle/`, with its own content-security policy (no network; WebAssembly allowed for
Jolt). It shares no script with the island world, so the soft, never-fail island is untouched.

| File | Job | Needs a browser? |
|---|---|---|
| `js/data.js` | Fighters, moves, arena, difficulty, default keys | no |
| `js/physics.js` | Jolt wrapper | no |
| `js/sim.js` | Fixed 60 Hz match: movement, attacks, hits, meters, rounds; emits events | no |
| `js/ai.js` | Turns match state into the same inputs a player gives | no |
| `js/lumi-model.js` | Lumi's body, fighter features, procedural poses | yes |
| `js/arena.js`, `js/fx.js`, `js/camera.js` | Scenery, effects, camera director | yes |
| `js/input.js`, `js/hud.js`, `js/audio.js`, `js/main.js` | Keys/mouse/pad, interface, synthesised sound, game loop | yes |

Because the first four need no browser, `tests/battle.test.mjs` plays real matches with real Jolt in Node.
Fighters and moves are data: a new fighter is a new entry, unless it needs a new kind of move.

## Combat design

- **Health** 140. A match ends at zero. Falling into the lava costs 20 and puts you back with a moment of safety.
  Nobody dies: the loser sits down dizzy.
- **Energy** (regenerates) pays for ranged, signature, special and dodge. **Ultimate** fills from dealing and taking hits.
- **Light** three-hit chain. **Heavy** hold to charge. **Air** attack. **Grab** beats block.
- **Block** removes most damage and wears the guard down; an empty guard staggers. **Perfect block** (raised just
  before the hit) staggers the attacker. **Dodge** has a short safe window.
- **Combos** scale damage down (10% per hit, floor 40%) so no chain ends a match.
- **Hit-stop, knockback by weight, telegraph rings** under area attacks.
- **Elements:** fire melts ice patches and shatters a frozen target for extra damage; ice patches cut grip.
- **Difficulty** changes reaction time, blocking, dodging and how often the rival attacks. Never health or damage.

| | Ember Lumi | Frost Lumi |
|---|---|---|
| Role | Pressure up close | Control the floor |
| Speed / weight | fast / light | steady / heavy |
| Ranged | Ember orb | Ice shard (slows) |
| Signature | Ember Dash | Frost Slide (leaves ice) |
| Special | Flame Spiral (close, many hits) | Crystal Prison (ringed spot that freezes) |
| Ultimate | Solar Burst | Frozen Horizon (wave, freezes, ices the floor) |

| | Volt Lumi | Nova Lumi | Verdant Lumi | Shadow Lumi |
|---|---|---|---|---|
| Role | Speed and combos | Wide, heavy hits | Outlast | Evade |
| Ranged | Static bolt | Comet | Seed | Dusk orb (slows) |
| Signature | Lightning Step (through) | Gravity Pulse (pulls in) | Vine Snare (roots) | Shadow Blink (behind) |
| Special | Thunder Chain (three zaps) | Starfall (three spots) | Bloom Shield (soaks, heals) | Rift Strike (launches) |
| Ultimate | Electric Overdrive (faster) | Supernova (drags in, blasts) | Ancient Grove (thorns, healing) | Eclipse (drags, slows) |

Each fighter has a `power` number in `data.js`, the balance dial.

## Libraries

- **Jolt:** `jolt-physics` 1.1.2 `wasm-compat` build (MIT), one file in `ui/battle/vendor/`, no network needed.
- **Effekseer (put off):** the user chose built-in effects for Phase 3. To add it later: effects are authored in the
  Effekseer editor, not in code, and the WebGL runtime (about 3 MB) loads files by request, so this page would need
  `connect-src 'self'`. They can play through the same `fx` calls used now.

## Phases

1. **Discovery and design** (this file).
2. **Combat prototype:** Ember Colosseum, Ember and Frost, rival AI, training, HUD, settings, entry from Worlds.
3. **Selection and effects:** animated previews and signature reactions, wardrobe and 3D skins, Volt, Nova,
   Verdant and Shadow Lumi, richer built-in effects, per-fighter ultimate camera work.
4. **One open region:** the colosseum's surroundings, NPCs, spectators, a quest, discoveries.
5. **Progression:** power-ups, a boss, mastery, unlocks, more regions.
6. **Polish:** lighting, music, accessibility, performance presets on weak hardware.

## Ideas in the brief: worth it?

| Idea | Value | Cost | Verdict |
|---|---|---|---|
| Training dojo | high | low | in the prototype |
| Rival with a personality | high | medium | Phase 4 |
| Tournament ladder | high | low once there are 4+ fighters | Phase 5 |
| Photo mode | high (shareable) | low | Phase 6, not built yet |
| Peaceful return to the Nook | high | done by the Worlds grid | in the prototype |
| Adaptive arena events | medium | medium | Phase 5 |
| Battle companions | medium | medium | after Phase 5 |
| Replays with camera angles | medium | medium (the fixed step makes it possible) | after Phase 5 |
| Elemental fusion, transformations | medium | high | after balance is proven |
| Environmental finishers | low | high | not planned |
| World bosses | high | high | one, in Phase 5 |
