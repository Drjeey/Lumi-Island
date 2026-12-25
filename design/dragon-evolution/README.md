# Dragon Realms: visual evolution (2026-12-23)

Same camera, same spot, old on the left: ![before and after](before-after.jpg)

## What the audit found
- Ground, rock, bark and leaves were each one flat colour.
- Horizons were bare and skies plain; lava and lamps lit nothing around them.
- Nothing showed that dragons had lived in any of the lands.
- Wings were flat sheets on a plain sine beat.
- Bug: the flame and the carried seed came from the middle of the map, not from the mouth.

## What changed
| Area | Change |
|---|---|
| Surfaces (`js/surface.js`) | One world-space noise material: grain, patches, strata, moss, snow, cracks, bump, glowing fissures, ice on the lake |
| Plants (`js/flora.js`) | Grass and fern tufts, leaf cards round the crowns, hanging moss, wind |
| Depth and light (`js/atmosphere.js`) | Mountain ridges in haze, cloud banks, stars over Frostfang, pools of light, light shafts, distant dragons |
| Light | A moving warm light for flame and lava; a rim light on dragon skin coloured by the land |
| Dragons | Keeled scutes along the back, iridescent edge, iris and species pupils that widen and glance, light through wing skin |
| Motion | Fast downstroke and folded upstroke, billowing membrane, body heave, banking, weight on landing |
| Traces (`js/history.js`) | Claw marks, scorch, stumps, tracks to the dens, shed scales, three skeletons, a fallen statue head, falling leaves |
| Breath | Smoke from Kindle, frost from Rime, pollen from Fern |

## Speed
Measured in the real window, old against new, twice each at 1600x960: no consistent difference (about 43 to 60
frames a second in the glade for both). Readings on this PC swing by that much between runs.

## Not done
- No new caves, castles or lands, and no time of day or rain: the world had none to build on.
- No real volumetric light, screen-space reflections or ambient occlusion passes; light shafts and pools stand in.
- Dragons do not interact with each other. Scale size is the same over the flanks and legs.
- Not played by hand or seen on a phone; sound unchanged.
