# Lumi's room: interaction audit and plan (23 Dec 2026)

From the user's "Living Room Experience" brief. Based on reading `design/prototype/js/nook*.js` and walking the room in the browser. `ui/room/` is a copy made by `python design/make_room.py`.

## How the room works today

- One round room: a curved back wall, a floor, a rug. No second room and no door to use (the app hides Leave).
- Six "stations" on a circle: bed, mirror and wardrobe, kitchen, bath, play, window seat. Tapping one, or its button, walks Lumi there and opens a tray.
- Lumi walks by tapping the floor or with the arrow keys, and steers round circular obstacles.
- Touch (stroke, tap, tickle, hug, lift), moods and unprompted whims already exist (`nook-touch.js`, `nook-mind.js`).
- Eight lights, painted window view, floor lamp, plant and bookshelf that grow with focus rounds (`nook-light.js`, `nook-home.js`).
- Saving: `SV` object, kept in `room.json` by the app.

## Inventory

Classes: **F** fully interactive, **P** partly, **D** decoration that could do more, **I** needs a fix, **N** missing.

| Object | Before this work | Class |
|---|---|---|
| Kitchen table, fruit, jar, fridge | Food tray with tastes and favourites. Fridge and table do nothing by themselves | F / D |
| Bath tub, shower, duck | Hop in, scrub, rinse, towel | F |
| Play chest, ball, blocks, duck, music box | Play tray: ball, falling stars, toys | F |
| Christmas tree, presents (December) | Ornaments, lights, one present a day | F |
| Diary, keepsake shelves | Diary tray; souvenirs from other worlds | F |
| Bed | Only "tuck in" and "wake". Cannot sit, jump or hide | P |
| Pillow, blanket, headboard, stocking | Nothing | D |
| Wardrobe | Doors never open; dressing is done through the mirror | P / D |
| Standing mirror | Opens the dress-up tray. Shows no reflection, and is turned almost edge-on to the view | P / I |
| Round window | Tap changes the light. No curtains | P |
| Window seat, its plant | Plain outside December | D |
| Floor lamp | On and off | F |
| Habit plant, bookshelf | A line of text | P |
| Rug, fairy lights | Nothing | D |
| Desk, computer, headphones, notebook, speaker | Not in the room | N |
| Aquarium | Not in the room | N |
| Loose objects with physics, furniture arranging | Not in the room | N |

## Gaps that cut across objects

- Each tray has its own tap rules; there is no shared way to add an object with actions.
- Nothing shows what can be tapped, beyond one tooltip on four objects.
- Actions cannot be interrupted in a common way.
- No keyboard way to use an object.
- Whims do not use the furniture.

## Plan

Framework first: `nook-act.js` holds a list of objects (name, parts to tap, where Lumi stands, actions), a small action menu, walking there, a timed "act" that any new input cancels, highlighting, keyboard use, saving and unprompted use. Adding an object is one `nkaAdd(...)` call.

| Phase | Scope | State |
|---|---|---|
| 1 | This audit | Done |
| 2 | Interaction framework | Built, see PHASES.md |
| 3 | Bed, wardrobe, mirror with a real reflection, desk and computer, window and curtains | Built, see PHASES.md |
| 4 | Toys you can pick up and throw, moving pillows and books, drawers (Jolt where real physics helps) | Built, with own small physics. See PHASES.md |
| 5 | Richer unprompted behaviour and emotions | Built: visible moods and contextual behaviour. See PHASES.md |
| 6 | Room themes, placing and moving decorations, weather and seasons | Built: themes, placeable things, layouts, weather. Furniture stays put. See PHASES.md |
| 7 | Secrets and object combinations | Built: nine secrets with clues. See PHASES.md |
| 8 | Sound mix with separate levels, more materials and camera polish | Built: separate sound levels, room sounds, light and view polish. See PHASES.md |
| 9 | Persistence and QA of the whole | Done in code and in test; not yet played by hand. See PHASES.md |

## Ideas from the brief, judged

- **Worth doing next:** toy physics, collection shelf from Aqua and Dragon worlds, photo wall, separate sound levels.
- **Later:** furniture arranging (needs collision rules and a layout save), visitors.
- **Not planned:** hunger or chores; the room stays soft and never-fail. A full mirror of the whole scene at full size (the reflection is small and drawn only near the mirror).

## Limits to keep in mind

- Lumi has no arms or legs, only two feet and small pop-out hands, so "climb", "type" and "hug" are shown with hops, squash, hands and faces.
- The room must stay offline (`connect-src 'none'`) and run on integrated graphics.
