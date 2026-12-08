# Four new worlds for Lumi Island: plan (not built yet)

Status: plan only. The four reference pictures are other studios' game art, so these are **original designs in Lumi's soft pastel clay style**, borrowing only the idea of each picture (a dock island, a stilt village, two little planets). No names, logos or layouts are copied.

Every world follows the rules already in the project: soft play (Lumi cannot fail), sound off by default, reduced motion respected, about 60 fps, a feature of the real Lumi app to discover in each, logged in PHASES.md, and **Others** (shared rooms) works in each with its own room.

## 1. How you travel between worlds (built first)

Today each world has its own glowing gate on the home island. Four more gates would crowd it, so:

- **The Sky Boat** on the home island is one landmark. Tap it and a **World Map** sheet slides up with a card per world (Music, Book and the four new ones), each with a picture, one line, a "visited" tick and a lock-free **Go** button. It uses the same bottom-sheet pattern, corner x, and Escape/backdrop close as the other panels.
- The old gates stay (people know them) and also appear on the map.
- Inside every world the panel has **Leave** (back to the island) and a new **Worlds** button (straight to another world without walking home).
- A short boat or balloon ride (about 2 seconds, skippable, none with reduced motion) covers loading.
- The Explore checklist gets one line per world, and the guided tour mentions the map.

## 2. The four worlds

### Dockside Cove (from the dock island picture) — feature: Focus
A round sand islet with a campfire ring, a striped fish-and-cocktails style stall, a hammock, an umbrella, a flamingo float, lanterns, a noticeboard with a tally of "fish caught", and three wooden piers reaching over teal water to small boat moorings.
- **To do:** sit at the pier end and **fish** (a calm timer: pick 5, 15 or 25 minutes; this is Lumi's Focus feature, with a plain note that the real app has it); the campfire shows your focus streak; the noticeboard tally mirrors your day.
- **Soft details:** fish are gentle collectables, a bite never fails, boats bob, fireflies at dusk.

### Stilt Village (from the water village picture) — feature: Command bar, reminders, music, agents
Red-roofed stilt houses on a web of plank walkways and rope bridges over bright water, with boats tied under the houses and a crane on the central dock.
- **Each house is one Lumi feature:** Post Office (reminders: "remind 20m stretch"), Harbour Office (the command bar, with the real shortcut), Music Cafe (the player, with the concert), Workshop (Agents, the thinking-reading-editing nodes shown as little lights), Lighthouse (the island glance).
- **To do:** deliver three small parcels between houses, light every lantern at dusk, hop on a boat to the far houses.

### Little Planet (from the green globe picture) — feature: Around you (weather, seasons, outfits)
A cartoon globe with a winding road, meadows of flowers, a tiny town, windmills, cows, a red barn and a toy bus. The sky and weather change as you go around (rain makes an umbrella appear, snow on one hemisphere), matching Lumi's "Around you" features.
- **To do:** walk the whole way round, find 10 flowers of each colour, wave at the bus, pick an outfit at the barn.

### Pond Planet (from the low-poly planet picture) — feature: Friendship and play
A smaller, quieter planet: a wooden cabin on top, a lily-pad pond, a fenced sheep pen, pine trees hanging below, stepping stones and floating rocks. 
- **To do:** pet, squish and play (the real "Play with Lumi" gestures), feed the sheep, and sit by the pond to watch the bond meter fill; nothing ever goes down.

## 3. Navigation mechanics (one per kind of world)

All worlds keep the controls players already know: **tap to go, the walk pad, arrow keys, Hide, Leave**, plus the new **Worlds** button. Only the rules for "where can I walk" change.

| World | Where Lumi can walk | Tap to go | Extras |
|---|---|---|---|
| Dockside Cove | Sand and planks only | Lumi follows the planks to the spot (a small path search over a hand-made map of waypoints) | Tap a boat: a short row to the next mooring. Stepping off a plank: a splash, a hop and a giggle, back on the plank (no penalty). |
| Stilt Village | Planks, bridges, house floors | Same plank path search across the whole village, with doors that fade you inside | Boats link far houses; a **Map** chip shows house icons; tap an icon and Lumi walks there by herself. |
| Little Planet | The whole sphere surface | Walks the shortest way round the globe (a great-circle path) | The camera rides behind and above Lumi, with "up" always away from the planet's centre, so the world turns under her. **Globe view** button zooms out so you can drag to spin the planet and tap a far place; a small compass arrow points to the next find. |
| Pond Planet | Surface, but not the pond (stepping stones cross it) | Same sphere walking | Hop gently onto floating rocks near the edge (a short arc, no falling); a toggle for a slower, calmer camera. |

Shared rules for all four:
- **No dead ends:** a **Take me there** button on every Explore line walks Lumi to it.
- **Mobile first:** the pad sits at the right above the panel, the panel can be hidden, chips stay clear of the pad (the same layout rules as Music World).
- **Camera:** a gentle follow with one-finger drag to look around, and two-finger or buttons to zoom; reduced motion turns the swaying off.
- **Collisions:** simple circles and boxes, as in the other worlds; no physics engine.
- **Shared rooms:** each world has its own room; positions are sent as local coordinates (on planets as two angles), so friends see each other walk the planks or round the globe. The party activities that make sense (conga along the pier, star showers over the planets) can follow.

## 4. Size and speed

- All four are built from simple shapes with merged geometry and a few reused materials, no image files, so the download barely grows.
- Only the world you are in is drawn; leaving hides it.
- Water is a flat shader-free surface with a soft animated tint (no heavy reflections), so phones stay near 60 fps. Planets use one sphere mesh with detail added as instanced props.

## 5. Build order and what you will see after each step

| Step | Result | Main risk |
|---|---|---|
| W0 | Sky Boat and World Map; Worlds button in the existing worlds | Small |
| W1 | Dockside Cove with plank walking, fishing focus, boats | Plank path search |
| W2 | Little Planet with sphere walking, globe view, weather | The new spherical camera and controls |
| W3 | Stilt Village (reuses the plank walking, adds houses and the map chip) | Many details |
| W4 | Pond Planet (reuses the sphere engine, adds hops and the pond) | Small once W2 is done |
| W5 | Shared rooms and party activities in each world, performance check with 8 robots | Frame rate on phones |

I would test each step at phone size, in landscape, with reduced motion, and with robot visitors, and log it in PHASES.md. Real-phone testing is still yours.

## 6. Questions for the owner

1. Order: start with the **World Map and Dockside Cove** (recommended), or the **Little Planet** first (the most distinctive, with the riskiest new navigation)?
2. Look: keep Lumi's soft **pastel clay** style for every world (recommended, so it all feels like one product), or go **richer and more saturated** like the pictures?
3. Should each world carry the Lumi **feature** theme above (recommended, since the island is a tour of the app), or be purely playful?
