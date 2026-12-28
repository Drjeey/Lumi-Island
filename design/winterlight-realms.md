# Winterlight Realms: audit and plan

A separate Christmas world for Lumi, opened from **Worlds**. This file is Phase 1 of the user's brief (technical audit) plus the plan for the rest. What is built, tested and missing is in `PHASES.md`.

**Tone:** soft and never-fail. No health, no damage, nothing can be lost.

## 1. What the project already has

| Area | Found | Used here |
|---|---|---|
| Renderer | Three.js r128 (`ui/room/js/vendor/three.min.js`), WebGL2, no build step, no post-processing files | Yes, unchanged |
| Lumi | `ui/battle/js/lumi-model.js`, `skins.js`, `wardrobe-items.js`: 20 looks plus your own Lumi | Yes, unchanged |
| Worlds | One page and one save per world, opened in a frame by `ui/app-home.js`, saved by `lumi/app_api.py` | Same pattern |
| Physics | Jolt (WASM, 3.2 MB) in `ui/battle/vendor`, wrapped for Battle Realm and Aqua | From the sleigh onward |
| Sound | Every sound is synthesised in code, off until switched on | Same approach, new sounds |
| Security | Pages may not go online (`connect-src 'none'`) | Same rule |
| Assets | No textures or model files: everything is made in code | Same: textures are baked on the graphics card at start |

The world only runs while its page is open, so it costs the other worlds nothing.

### Decisions on the two installed skills

- **Jolt:** the village only needs a round body against boxes and circles, and snowballs that fly in an arc. Loading 3.2 MB for that is not worth it. Jolt comes in with the sleigh (Phase 4), where it earns its place: `HeightFieldShape` for the slopes, `CharacterVirtual` for Lumi, fixed 60 Hz steps.
- **Effekseer:** effects are drawn by a designer in the Effekseer editor and must not be written by hand. The project has no effect files, and the user chose built-in effects for Battle Realm. Particles here are our own. If effect files arrive, `js/fx.js` is where they plug in.

## 2. Rendering capability report

| Technique | r128 support | Approach |
|---|---|---|
| PBR metal/roughness | Direct | `MeshStandardMaterial`, linear light, reflections from an environment map made from our own sky |
| Soft shadows | Direct | One shadow light that follows Lumi, soft filter |
| Procedural textures | Custom shader | Baked once at start into tiling textures (colour, height, normal, roughness) |
| Tile colour variation | Custom shader | Hash per shingle, plank or stone, so repeats do not show |
| Peeling paint | Custom shader | Paint mask over the wood texture |
| Interior mapping | Custom shader | Ray against a virtual room behind each pane |
| Texture splatting | Custom shader | Snow, cobble, earth and rock by mask, slope and noise |
| Displacement | At build time | Mountain vertices are moved by a height function. No GPU tessellation in WebGL |
| Foliage cards | Direct | Alpha-tested branch cards, with matching shadow material |
| Decals | Approximation | Snow marks are drawn into a trail map the ground reads; signs are drawn onto their boards. No general projected decals |
| Footprints | Custom shader | Trail map: darkens and dents the snow, fades as snow falls |
| Planar reflections | Custom | The scene drawn again from below the ice, at reduced size, only when the pond is in view |
| Atmosphere | Approximation | Fog whose colour depends on the direction of the low sun. Not a physical scattering model |
| Bloom, grading | Custom | Own small chain: bright pass, two blurs, tone curve, colour grade |
| Aurora | Custom shader | Layered curtains drawn in the sky dome |
| Many lamps | Approximation | A glow map painted from above lights ground, walls and snowflakes; a few real point lights add shape nearby |
| Contact shadows | Approximation | Painted under buildings, soft discs under characters. No screen-space version |
| Volumetric light, caustics, SSR, SSAO, TAA, motion blur, depth of field, subsurface scattering | Would all be custom | Not in the village. Considered again per region, see section 6 |

## 3. World plan

Evergreen Village is the hub. Paths leave it in the directions below, so regions join by walking rather than by menu.

| Region | From the village | Its own idea | Phase |
|---|---|---|---|
| A. Evergreen Village | start | The tree, its keeper, lamps, market | 2 (built first) |
| B. Frostpine Forest | north-east gate | Follow tracks, missing guardian | 5 |
| D. Snowfall Harbor | west, past the pond | Lighthouse, lost gifts, night water | 5 |
| E. Gingerbread Hollow | south-east | Baking and recipes | 5 |
| F. Northstar Mountains | north road, sleigh | Slopes, observatory | 5 |
| C. Crystal Frost Kingdom | through the mountain | Reflection puzzles, ice temple | 5 |
| G. Aurora Skylands | flying sleigh | Floating islands | 6 |
| H. Forgotten Kingdom | after the others | Ruins, the reason the light faded | 7 |

Only one region is loaded at a time.

## 4. Code

`ui/winter/js/`

| File | Holds | Draws? |
|---|---|---|
| `world.js` | Where everything stands, ground height, collisions | No |
| `story.js` | Quests, dialogue, finds, what each step needs | No |
| `save.js` | What is remembered, and cleaning it | No |
| `sim.js` | Lumi, villagers, fox, snowballs, interactions | No |
| `bake.js`, `materials.js` | Baked textures, shader patches | Yes |
| `village.js`, `tree.js`, `people.js` | Buildings, trees, characters | Yes |
| `sky.js`, `ice.js`, `post.js`, `fx.js` | Sky, snowfall, pond mirror, bloom, particles | Yes |
| `audio.js`, `main.js` | Sound; input, camera, screens, loop | |

The files that do not draw are tested with Node.

## 5. Performance budget

Target: 60 fps where possible, at least 45 in the Lumi window on Intel Iris Xe (the other worlds run at about 50 to 55 there).

- Few draw calls: buildings are merged by material, trees and bulbs are instanced. The first plan said under 150; the village measures about 235 to 265 with shadows and the mirror, and code takes about 4 ms a frame in the square.
- Measured speeds are in `PHASES.md`. Materials and effects as built: `design/winterlight-materials.md`.
- One shadow light. Few real point lights, never added or removed while playing.
- Quality levels change resolution, shadow size, reflection, bloom and snow count. **Auto** steps down by itself when slow.

## 6. Later phases

As of 25 Dec 2026 the regions, story and finale are built (see `PHASES.md`). Of the list below, still open: storms, light shafts, a full snowman builder, refraction in the ice, caustics and depth of field.

- **3, rest of winter rendering:** storms, light shafts between trees, snow building up over time.
- **4, core play:** sleigh (Jolt; built 23 Dec 2026, with one run and a lantern course), snowball games with villagers, full snowman builder.
- **5 to 7:** regions, activities, story and finale, as in the brief.
- Per region: refraction and light shafts in the ice caves, caustics in the harbour shallows, depth of field for film shots.
