# Lumi World: community of characters (Part 4 design, no code yet)

Written by hand (the ccgs team-narrative and team-level skills were not run). Nothing here is built.

## What already exists (reuse, do not rebuild)
- `mwChar({col, acc})` in `musicworld.js`: round body, eyes, hands and one accessory (bear, frog, cat, alien, flower, moon, bunny, crown, dino, mushroom, penguin, phones, unicorn). Used by Book World readers, Music World performers and shared-room visitors.
- Book World readers (`books2.js`, `BR_DEF`): name, colour, accessory, greeting, three lines each, a face for Lumi, and speech bubbles (`BRD.bub`). This is the template for every new cast member.
- `fTargets()` wrappers give every character a tap and "Use here" prompt; `goFor` walks Lumi up to them; `tag()` shows a line.
- Saves: `SV.*` with `RAW_SAVE` validation (see `SV.brd`). `wmSeen` already records which worlds Lumi has visited.

## Rules (keep it light)
- At most **3 animated characters on screen per world**, and **none animate during a boss fight or a Focus session**. Idle motion is a hop or a short wander inside a small radius, driven by one timer each.
- Reduced motion: characters stand still, bubbles still show.
- Every character has a tap target and a prompt ("Say hi to Pip"). Nothing can fail or be missed; lines rotate so there is always a new one.
- Characters are never required for progress. They only teach, greet and remember.

## Recurring characters (the neighbours)
| Who | Look | Personality | Where they appear |
|---|---|---|---|
| **Pip**, the courier | frog, orange | in a hurry, kind, always has a parcel | Home (Sky Boat), Stilt Village, Dockside Cove, Pond Planet |
| **Mira**, the traveller | cat, lilac, small backpack | curious, collects postcards | Home, Little Planet, Book World, Frozen Village |
| **Rook**, the friendly rival | penguin, navy | competitive, secretly a softie | Dockside Cove, Music World, Frozen Village |
| **Old Bram**, the keeper | bear, brown | slow, wise, tends lanterns | Frozen Village, Stilt Village, Pond Planet |

Each recurring character shows in **at most two worlds per day** (picked from the worlds Lumi has visited), so they feel like they travel without needing to be everywhere.

## Memory (simple)
`SV.npc = { met: [ids], seen: { worldId: count }, last: worldId }`. Lines are chosen by:
1. First meeting: introduce themselves.
2. Lumi has visited their last world: "Oh, you were at <world>! How was it?"
3. Lumi has not visited a world they mention: a gentle nudge ("The cove is lovely at sunset").
4. Otherwise a rotating idle line.
A "Neighbours" row in the World Map card lists who Lumi has met.

## Cast and lines (2 to 3 lines each)
Legend: **(T)** = teaches the world's Lumi feature.

### Home island
- **Pip** (courier, by the Sky Boat): "Parcels for every world! Tap the boat to see where." (T: World Map) / "Nobody ever loses a parcel on my watch." / "Tell Mira I have her postcards."
- Existing: owl, mushroom ring, cows keep their roles.

### Frozen Village (adds Old Bram, Rook, Mira)
- **Old Bram** (by the lanterns): "A dark window is just a window waiting for you." (T: relight) / "The King is not angry. He is cold." / "Ice is for sliding. Try the pond."
- **Rook**: "I can relight faster than you. ...Okay, maybe not." / "Race you to the workshop?"
- **Mira**: "I have a postcard from the cove. It smells like fish."

### Book World
- Five readers and the librarian stay. **Mira** visits the quiet alcove: "I trade postcards for stories." (T: stories) / "Ollie says dragons are shy."

### Music World
- **Rook** on the side stage: "I can dance. Watch." (T: music on the island) / "Tap a song and the whole crowd moves." / "Cove folks are quiet. I get loud."

### Dockside Cove
- **Pip** (on the dock with a parcel): "Fishing makes time slow down on purpose." (T: Focus) / "Fifteen, twenty-five, forty-five, sixty. Pick one."
- **Rook** fishing at the far pier: "Shh. You scare the fish. Also my concentration." (T: Focus keeps Lumi quiet)

### Little Planet
- **Mira** (by the barn): "Rain on the left, snow on the right, sun everywhere else." (T: weather) / "The barn has hats. Try the red one."
- Existing: cows, bus.

### Stilt Village
- **Pip** (post office): "Five houses, five jobs. Start with Post." (T: the five features) / "Reminders live here."
- **Old Bram** (up a tall house): "Houses are friendlier than they look."

### Pond Planet
- **Old Bram** (by the pond): "Sit. Do nothing. That counts." (T: bonding) / "Playing together makes you closer. Being away costs nothing."
- **Pip**: delivers the pond's daily "gift": "A gift for Lumi!" (small stardust, once a day)

## Where it fits in code
- New `js/cast.js` after `worlds.js`: one table (`CAST`), one `mwChar` per placed character, bubbles reused from Book World's style, the memory object, and an `fTargets` wrapper.
- Placement uses each world's existing ground rule (`groundOK`) so no one stands off the island.
- The animated cap is enforced by sorting characters by distance to Lumi and animating only the nearest 3.

## Effort and impact (for the scope check)
| Item | Impact | Effort |
|---|---|---|
| Pip in Home, Cove, Stilt, Pond with teaching lines | high | low |
| Memory (`SV.npc`) and recurring lines | high | low to medium |
| Old Bram and Rook in Frozen Village | medium | low |
| Mira in Planet, Book World, Village | medium | low |
| "Neighbours" row in the World Map | medium | low |
| Daily Pond gift | low | low |
| Rook on Music World side stage | low | medium (stage placement) |
