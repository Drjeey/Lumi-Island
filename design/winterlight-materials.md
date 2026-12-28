# Winterlight Realms: materials and effects

What each thing in Evergreen Village is made of, and the technique the code really uses. Written from the code on 23 Dec 2026. If a material changes, change its row too.

Files are in `ui/winter/js/`. "Standard" is Three.js `MeshStandardMaterial` (PBR metal/roughness). All textures are baked in code at start (`bake.js`).

## Objects

| Object | Technique | What you see | Where |
|---|---|---|---|
| Roof shingles | Baked normal and roughness maps, **tile colour variation** (own hue, brightness and roughness per shingle), **snow accumulation** on upward faces | No two shingles alike, snow with ragged edges | `materials.js` `roof` |
| Bare timber | The same, tinted per plank, plus noise streaks | Weathered boards | `wood` |
| Doors, shutters, painted boards | **Peeling paint**: a noise mask per board lays paint over the wood, and also changes its roughness and bump | Bare wood where paint has gone | `painted` |
| Foundations, chimneys, fountain | Baked block texture, tinted per block | Uneven masonry | `stone` |
| Windows | **Interior mapping**: the view ray is followed into an imagined room with walls, floor, one plane of furniture and people, a lamp, curtains and frost | Rooms with depth and no real geometry | `window` |
| Lamp posts, railings | Standard, metalness 0.85 | Dark iron | `iron` |
| Bells, fountain top, ribbon, caps | Standard, metalness 0.72 (gold) and 1.0 (silver), **environment map** made from our own sky and warm windows | Metal that reflects the evening | `gold`, `silver` |
| Red and blue baubles | `MeshPhysicalMaterial` with **clearcoat** | Glossy painted glass. Not see-through | `glass` |
| Glowing ornament | Emissive with a rim term | Lit from inside | `tree.js` `heart` |
| Awnings, flags | Baked cloth texture, drawn from both sides | Woven stripes | `cloth` |
| Roof snow, drifts, snowman | Baked snow, **glint** (noise facets), a cheap **back-light term** | Snow that sparkles nearby and glows a little against the sun | `drift` |
| Icicles, frozen fountain | Standard, see-through by opacity, low roughness | Pale ice. **No refraction** | `icicle` |
| Pines, great tree, wreaths | **Alpha-cut branch cards** from one drawn sheet, matt **per-vertex (Lambert) lighting**, matching shadow material, **vertex wind** | Needled branches that sway | `tree.js` |
| Villagers, fox, sweets | Standard with vertex colours, matt | Soft clay figures | `clay` |
| Lumi | Their own materials from Battle Realm, with this world's fog and lamp glow added | Your Lumi, in any look | `main.js` |

## Ground and water

| Part | Technique | What you see |
|---|---|---|
| Ground | **Texture splatting** by painted map, slope and noise: snow, cobbles, earth, rock. Snow is sampled at two sizes to hide repeats | Swept streets, melted patches, snowy fields |
| Footprints, paw prints, snowball marks | **Trail map**: marks are drawn into a texture from above. The ground reads it to darken, smooth and tilt the snow. Falling snow fades it | Tracks that fill in. The ground's shape itself does not move |
| Pond | **Planar reflection**: the scene is drawn again from below the ice, blurred by frost, stronger at low angles. **Parallax** lookup for deeper cracks and bubbles | A real mirror of the village |
| Mountains | **Vertex displacement**, done once at build time; snow by slope over rock | Ridged peaks |

## Light, sky and air

| Effect | Technique |
|---|---|
| Sun and moon | One directional light with a soft-filtered shadow map that follows Lumi, redrawn every second frame below Ultra |
| Village lights | **Painted glow map** that lights ground, walls and flakes; 2 to 4 real point lights placed near Lumi add shape |
| Aurora | Layered curtains stepped through in the sky shader (6 to 22 steps by quality) |
| Fog | Exponential and height-based, coloured by the direction of the low sun. Not physical scattering |
| Snowfall | Points placed on the graphics card in a box that travels with the camera, lit by the glow map |
| Campfire, lamp flames | Camera-facing cards with rising noise |
| Snow puffs, sparks, smoke, steam, breath, hearts | Our own particles, one draw call. Not Effekseer |
| Picture | HDR target, **bloom** at two sizes, **filmic tone curve**, colour grade, vignette, dithering |
| Edges | 4x multisampling; **FXAA** at the lowest steps |

## In the brief, not in the village

| Technique | Status |
|---|---|
| Volumetric light shafts, screen-space reflections, SSAO, temporal anti-aliasing, motion blur, depth of field | Not built. Not included with Three.js r128, and each costs frame time this PC does not have to spare |
| Physical subsurface scattering | Not built. Snow has the back-light term above |
| Caustics, refraction | Not built. Planned with the harbour and ice caves |
| GPU tessellation | Not possible in WebGL. Mountains are shaped at build time |
| Projected decals | Not built. The trail map covers marks on snow; signs are drawn onto their boards |
| Jolt physics | **Used for the sleigh only** (`js/sleigh.js`): a height field for the ground, cylinders and boxes for trunks, posts and walls, a compound body on two capsule runners. Pull, steering and runner grip are our own forces on top. Walking and snowballs still use plain circles and boxes |
| Sleigh tracks | The same trail map: two narrow marks every 45 cm, deeper off the track. Not on ice |
| Snow spray | Particles thrown sideways from the runners, more when sliding, braking or in deep snow |
| Packed snow on the run | Ground shader: the alpha of the painted ground map marks the track (bluer, smoother) and its banks (never turn to rock) |
| Effekseer | Not used. It needs effect files made in its editor, and there are none |

## Quality levels

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Resolution scale (up to) | 0.75 | 1 | 1.5 | 2 |
| Smoothing | FXAA | 4x | 4x | 4x |
| Bloom | Off | On | On | On |
| Shadow map | 1024 | 2048 | 2048 | 4096 |
| Pond mirror | Off | 512 | 768 | 1024, every frame |
| Snowflakes, up to | 1,800 | 3,800 | 6,000 | 9,000 |

**Auto** starts at Medium and steps down when two 3-second spells in a row average under 42 fps. It does not step back up until the page is reopened.

## Regions (25 Dec 2026)

- One ground material everywhere, with per-region tints for snow, paving, earth and rock (`uTintS`, `uTintC`, `uTintE`, `uTintR`).
- Steep rock is projected from the side it faces, at two sizes, with snow caught where its normal map points up.
- The region minimap is drawn on a 2D canvas from the same height, path and water rules as the ground.
