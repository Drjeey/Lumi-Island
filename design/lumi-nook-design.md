# Lumi's Nook: companion space for Lumi World (design and technical plan)

Status: proposal for review. Nothing here is built. Written 2026-12-06 after auditing `design/prototype/`.

## 1. What I found (audit)

**What Lumi already is.** A soft peach blob built in `core.js` (about line 75): one body mesh, two pill eyes (with a "happy arc" shape), two blush discs, a mouth, and two mitten hands that appear for poses. The body hangs under four nested groups (`yawG > hopG > sqG > tiltG`), so she can already turn, hop, squash and lean. Faces are a small parameter set (`EXPR`: open, wide, aw, sr, blush, mouth, away, lx/ly, wk, low) with about 30 named feelings in `feelings.js` (happy, wink, giggle, sad, dizzy, proud, grumpy, nervous, sleepy, love, awe, curious...). Hand poses are functions in `HP` (wave, cheer, clap, hold, cheeks, surprise...), played with `setPose(name, seconds)`. Touch reactions exist but are shallow: `poke()` (squish and a surprised face), `pet()`, `startHold()` squish, double-click giggle, `nap()`.

**What she does not have, and a Nook needs:** no feet or legs, no tongue or chewing, no tears or sweat, no hunger or any needs, no food, no bath, no bed, no toys, no memory of what you did, no preferences, no initiative beyond wandering and idle looks.

**Reusable as-is**
- Character rig, expressions, poses, squash and hop (`core.js`, `feel.js`, `feelings.js`, `dancemoves.js`).
- Wardrobe system (`wardrobe.js`): three slots (head, neck, body tint), buy with stardust, try before buying, built from primitives attached to `tiltG` so they squash and lean with her. About 20 Christmas items already exist. `avatar.js` adds your own name, colour and accessory (cat ears, bunny, horn, halo, headphones...). The surface helper `place(obj, x, y, offset)` puts any prop on her body correctly.
- World pattern from Dragon World: a group at a far x offset, a gate on the Home island, a World Map card, `goWorld(id)`, `goFor`, `hopTo`, a world-specific tour of tap targets in the bottom bar, `payOnce`, `tag`, `card`, `spawnBurst` (hearts, sparkles, stars, snow), `sfx`/`tone` (silent until Sound is on).
- Save pattern: one validated key per feature on `SV` (`SV.wd`, `SV.av`, `SV.dw`...), read defensively from `RAW_SAVE`. Nothing leaves the device.
- Christmas content: Santa's Workshop, Advent calendar, Winter Wood, snow FX, Santa costume secrets.
- Performance: adaptive resolution (`perf.js`), pooled FX budget (`fx.js`). The Roost shows a mesh-heavy world must hide what is not near.
- Dance moves (`dancemoves.js`) and Music World (`musicworld.js`, 388 lines) for rhythm play.

**Needs building:** needs/mood/personality "mind", touch-zone detection on Lumi's body, food/care/play stations and the room, drag-and-drop, feet and a chewing mouth, outfit overlays that fit a blob (shells, not meshes that assume legs), a diary, new save key, new UI panels.

**Constraints to respect**
- Lumi's product is a calm desktop companion; the world is a feature tour. The Nook should teach real Lumi features through play: Touch (B4), Skins/Wardrobe (B5, B6), seasonal dress-up (B7), Focus (A4), Music (A5), Chat and Voice (A7, A8), nap and "hide" (A11/A13). Each station carries a one-line "In the real Lumi app" note, like the other worlds do.
- Soft rules: nothing can fail, nothing punishes, sound off by default, reduced motion respected, mobile first-class, all art drawn in code, nothing sent anywhere, deployment is yours.
- Current draw-call budget on Home is about 250 to 340 calls. The Nook must stay near 150.

## 2. Concept: "Lumi's Nook"

A small cutaway room inside the Home island's cottage: round, cloud-soft, pastel clay like the rest of the world. Entry: the cottage door on the Home island (new tap target "Go inside") and a World Map card ("Lumi's Nook", listed first). It loads as its own world group (x offset -440) so nothing about Home changes.

**Layout: a ring of six corners around a cuddle rug.** The camera sits just outside the "missing wall" like a diorama, with a gentle tilt-follow. Tapping a corner (or its bottom-bar chip) makes Lumi hop over and the camera glides in.

1. **Cuddle rug (centre):** all petting, hugging, picking up. Home position.
2. **Bed nook:** a cloud bed, blanket, night lamp, window with the real sky outside (time of day shows).
3. **Kitchen nook:** a little table, fridge-cloud, a fruit bowl, a "treat jar" that grows as you unlock.
4. **Bath nook:** a round tub, soap bubbles, a towel hook, a hairbrush and mirror.
5. **Wardrobe and mirror:** a wardrobe with doors that open, a big mirror (Lumi reacts to her reflection).
6. **Play corner:** toy chest, ball, a blanket fort, a small stage with a lamp (dance), a bookshelf.
- **Window to the worlds (the unique bit):** a round window and a shelf of souvenirs. Things you do elsewhere come home as gifts (see section 9).
- **Seasonal tree corner (December):** a small Christmas tree and a present pile, swapped in by date or by a toggle.

Navigation stays natural: tap anywhere on the floor and Lumi walks there; tapping an object plays its interaction; the six chips in the bottom bar are shortcuts.

## 3. Touch and physical interaction

The key to Talking Tom and Angela is that **the body itself is the interface**. The plan is a gesture reader over Lumi's body, not buttons.

**Touch zones.** Raycast onto the existing invisible proxy, convert the hit to Lumi-local coordinates, and classify: head, cheek (L/R), belly, back (when turned), hand (L/R), foot (L/R), and "off body". The gesture classifier reads speed and travel:

| Gesture | Zone | Lumi's reaction (pool; no repeats back to back) |
|---|---|---|
| Slow stroke (drag) | head | eyes close to the happy arc, lean into the hand, soft hum, blush rises, ear/accessory wiggle |
| Slow stroke | body | content "mmm", slow sway, small heart on a long stroke |
| Circle rub | belly | giggle, wiggle, curls; if overdone she flops over laughing, then peeks "again?" |
| Quick tap | anywhere | little squish and "boop"; 3 pokes in a row make her go cross-eyed and pretend to be a statue |
| Rapid scribble | belly | tickle: laughing squirm, tears of joy sprite, hops away then returns for more |
| Double tap | head | pat-pat: nod, happy bounce |
| Press and hold | body | hug: both hands wrap, squish, hearts, eyes shut, a long "aww"; stays as long as you hold |
| Drag up from body | body | picked up: legs (new feet) dangle, excited; drop onto the bed, tub, or rug triggers that station |
| Tap or wiggle | hand/foot | high five, hand shake, foot wiggle, "hey!" |
| Hold still, no input | none | she settles, then initiates something (section 4) |

**Variety rules.** Every reaction is a pool of 4 to 8 variants, chosen by mood, zone, closeness and the last 6 things done (no immediate repeats). Intensity scales with speed and duration. Overuse is handled kindly: after a long poke streak she gives a playful "okay, okay!" pout (frustration as comedy) and melts with a gentle stroke.

**New rig pieces needed (small):** two feet (short ellipsoids that slide out, only visible in the Nook and when picked up or dancing), a chewing mouth cycle, a tongue sprite, tears of joy and sweat-drop sprites, and a lift pose.

## 4. Personality and emotional intelligence (the "mind")

One small module (`nook-mind.js`) owns everything Lumi feels. It does not depend on art, so it can be tested alone.

**State (all 0 to 1, all in session, all slow):**
- **Moods:** joy, energy, curiosity, affection, calm. A **current mood label** is derived: happy, excited, curious, sleepy, playful, affectionate, surprised, shy, huffy (a playful pout).
- **Wants** (not "needs"): peckish, drowsy, playful, cuddly. They drift up slowly while you play and **stop at a floor**; they never drain while you are away and nothing is ever "starving". A want only makes Lumi *ask* sweetly (a tummy rumble, a yawn, holding the ball). Fulfilling one is a happy moment, ignoring it costs nothing.
- **Traits seeded per save:** one favourite food, one dislike, one favourite toy, one favourite colour, plus a "quirk" (e.g. ticklish on belly, shy of mirrors until closeness 2). Discovered by watching her reactions; a hint line appears after a few tries and the diary fills in.
- **Session memory:** last 12 events and counters (pokes, strokes, foods, outfits). Used for habituation (variants rotate, silly "you again!" responses), callbacks ("you always give me berries!"), and boredom nudges.

**Initiative (whims).** Every 20 to 45 s of calm, a scheduler picks one whim weighted by mood, wants, zone, time of day and recency: stretch and yawn, peek behind the curtain, chase her own shadow, ask for a belly rub (walks to you, bumps), bring a toy to the rug, stare at snow, read a page, hum, tidy a cushion, wave at the window, sneeze, fall asleep sitting up. At closeness 3+ she also brings **gifts** (a pebble, a flower).

**Reactions to the environment.** She looks at what you add, sniffs food, steps back from the bath until she is used to it, waves to dragons or boats passing the window, and dances when the radio plays.

**Bonding ("Closeness").** Hearts 0 to 5, never decays, never punishes absence. Earned by **new shared moments** (first time she tries a food, a new toy, an outfit she loves, her first hug, a game won *or lost*), not by tapping count or time online; soft cap per day so it cannot be ground. Each level unlocks: new reactions (hug-back, kiss-on-cheek), new whims (gifts), a new toy, a decoration, a diary page. Returning after a long absence is warm ("You're back!"), never guilty.

## 5. Feeding

- **Station:** kitchen nook. Drag a food from the fruit bowl and treat jar to her mouth (or tap, she walks over). Foods are data (`NK_FOODS`): id, name, kind (meal, snack, treat, drink, festive), taste tags, unlocked-by.
- **Reactions:** sniff, eyes widen, 3 chews with a new chewing mouth, then a per-food reaction: favourite = starry eyes and a twirl; dislike = funny face (lemon: whole body squishes in), then she forgives you; unusual (chilli, mint) = a short comic reaction; finishing = satisfied pat of the tummy.
- **Appetite:** the "peckish" want. Full is *polite*: "I'm full! Maybe later... or a game?". No waste, no penalty. Healthy, silly and sweet foods all give joy, variety gives bonus closeness ("new taste!").
- **Discovery:** foods unlock from closeness, from things you did in other worlds (a fish from Dockside Cove, a pumpkin from the Winter Wood, honey from a Book World page, star-fruit from the Dragon World sky stars), and December festive treats (gingerbread, candy cane, hot cocoa).
- **Focus snack (feature tour):** finishing a focus session in the Cove or Home earns a treat to share. Teaches the real Focus feature.

## 6. Wardrobe and customisation

- **Extend `wardrobe.js` slots:** head, face (glasses), neck, body outfit (shell), back (wings, backpack), feet (shoes, needs the new feet), held item, and the existing colour from `avatar.js`.
- **Outfits as shells:** a slightly larger copy of the body surface with its own pattern, so a dress or hoodie wraps a blob, squashes with her and never clips. Accessories use `place()`.
- **Preview:** the mirror shows the outfit worn before you confirm; swipe through a collection, "Try" then "Wear" (existing buy-and-try flow, with stardust already in the game; no real money, no timers).
- **Collections:** Cosy basics, Animals (maps to the real app's animal skins), Tech, Nature, Winter/Christmas (existing items plus new), Rare "found in other worlds" pieces.
- **Reactions:** she notices what she wears ("fancy!"), has preferences (the favourite colour), gets a "look at me" pose in the mirror, and reacts to being dressed (shy at first, proud later).
- **Feature tour link:** "In the real Lumi app: skins".

## 7. Bathing and care

Playful, short, a toy not a chore (about 30 to 40 seconds):
1. Drag her (or tap) into the tub: she dips a toe, shivers, then relaxes.
2. **Soap:** rub with the sponge; bubbles pile on her with a squeaky giggle; she wears a bubble beard and a bubble hat.
3. **Rinse:** tap the shower; she sings in the water.
4. **Dry:** drag the towel; she spins dizzy; fur-fluff puff.
5. **Style:** brush, a bow or a parting; the mirror shows the result and she preens.
The "ready for the day" sequence is optional and gives a small bonus. Bubbles are pooled sprites on the FX budget.

## 8. Sleep, rest and daily life

- **Bed:** drag or tap; blanket pulls up, lamp dims, the window shows the real time-of-day sky, soft lullaby notes (if Sound is on), floating ZZZ. Wake by touching her (stretch, yawn, sleepy face) or leaving the Nook. Naps are free any time; there is no "must sleep".
- **Daily rhythm (light):** the Nook follows the real clock. Morning: stretch and sunlight, asks for breakfast. Afternoon: more playful. Evening: cosy, reads or listens to the radio. Night: drowsy, falls asleep on the rug if left alone. These only change idle choices and the window light.
- **Independent play:** she plays with the ball alone, reads a page, hums, dances to the radio, builds a pillow tower.
- **Real-app link:** Hide for an hour, Quiet mode, focus: a **Focus Buddy** mode where she studies quietly beside you during a countdown.

## 9. Play, toys and mini-games

Everything is soft: win, lose or wander off, she is delighted; losing is funny.
1. **Ball:** drag-and-flick; she bounces it with head and hands, catches, drops, chases. (reuses `projectiles`)
2. **Catch the Falling Stars:** she moves, you tilt or drag the basket; sparkly stars and silly socks fall.
3. **Hide and Seek:** she hides behind curtain, wardrobe, tub, blanket fort; you tap to find her; the closer you tap the more her blush shows; she squeals "found me!". A 6-spot hunt around the whole room.
4. **Memory pairs ("Lumi's socks"):** 6 to 8 cards with her faces; she cheers or facepalms.
5. **Dance challenge:** reuses `dancemoves.js` and the radio; copy her moves in 4 beats.
6. **Drawing wall:** draw with a crayon on a small wall; she reacts to the drawing (stars and hearts "love it"); shown on the wall afterward.
7. **Toy chest collection:** rubber duck, music box, kite, blocks, a plush dragon, a telescope. Each toy has a unique one-minute behaviour and unlocks through closeness and other worlds.
Games earn small collectibles (stickers for the diary), never pressure.

## 10. Voice, sounds and speech (privacy first)

- **Always on:** Lumi makes **babble sounds**: synthesised chirps mapped to mood, event and food (`tone()` based, no audio files, off until Sound is on). Short on-screen phrases in bubbles ("Mmm!", "Again!", "Boop?").
- **"Say something to Lumi":** a text box. Lumi **babbles back** a playful melody generated from the letters you typed and shows a funny phrase ("Bo-bo-ba?"). The text is used only in the moment: **never stored, never sent, never listened to**.
- **Optional mic mode (opt-in, off by default, clearly labelled):** uses the microphone **only for loudness** (an audio level meter): she perks her head when you talk and hums along when you sing. **No speech recognition, no recording, nothing leaves the device**, and the mic indicator stays visible. I recommend not doing speech-to-text in the prototype because the browser's speech API can send audio to a cloud service. The real Lumi app's Standard and Live voice modes are explained in the tour but not faked here.
- Phrases are a data-driven table (mood x event), so they are easy to review and translate.

## 11. Christmas in the Nook

Since it is December: a small **tree corner** with 12 ornament slots (drag ornaments from a box, she adds one herself), lights that twinkle to the radio, a present pile (daily gift from the Advent calendar reused: she shakes it, guesses, opens with huge excitement), festive foods (gingerbread, candy cane, cocoa), festive toys (snow globe, jingle bells), snowfall outside the window, a stocking by the bed, and her Christmas outfits from the existing Wardrobe plus new ones (jumper, reindeer feet, scarf set). If Santa's Workshop is visited, a Santa gift appears. Seasonal items are stored so they stay unlocked next year. Date-based, with a toggle (matches the existing "Dress up for the season" setting).

## 12. Progression, collectibles and the diary

- **Lumi's Diary:** a book on the shelf. Pages unlock from first times and discoveries (favourite food, quirks, funny moments, photo stickers). A photo-snap button captures Lumi in her outfit with a one-line caption she "wrote".
- **Souvenir shelf:** items from other worlds (a fish, a shell, a star-fruit, a tiny dragon scale, a song note), each placeable in the room.
- **Decor:** wallpaper, rugs, lamps, plants, posters, unlocked by closeness and discoveries.
- **Milestones:** about 24 achievements phrased as warm notes ("First hug", "Found all hiding spots", "Tried 10 foods", "Won and lost the same game"). No streaks, no daily login rewards, no timers, no real-money anything.
- **Rewards are cosmetic or new interactions:** outfits, foods, toys, decor, animations, whims.

## 13. Extra ideas (original, fits Lumi)

1. **The window to the worlds.** What you do elsewhere becomes gifts and stories at home: fish from the Cove, a scale from a dragon flight, a note from Music World. Lumi tells you about "our trip" in her own way.
2. **Reflection comedy.** Mirror: she waves at herself, then thinks it is another Lumi, then gets shy.
3. **Focus Buddy.** Quiet company while you work (ties to the real Focus feature).
4. **Little weather window.** Real-time-of-day sky and a snow day in December.
5. **Gentle goodbye and hello.** When you leave she waves; when you return she is asleep by the door or reading, and wakes up happy.
6. **Lumi's "dream bubble"** when asleep: a tiny floating picture of what she did today.
7. **Echo puddle / shadow play:** she plays with her shadow and a lamp, making shadow puppets.
8. **"Lumi says" turn-taking game:** she shows a face, you copy it on a small mirror card.

## 14. Technical architecture

Modular, data-driven, loaded after `cast.js`/`dragonroutes.js`, each file small:

| File | Role |
|---|---|
| `nook-data.js` | `NK_FOODS`, `NK_OUTFITS`, `NK_TOYS`, `NK_DECOR`, `NK_PHRASES`, `NK_WHIMS`, achievements (pure data) |
| `nook-mind.js` | moods, wants, traits, memory, whim scheduler, closeness; no rendering, unit-testable in the console |
| `nook-save.js` | `SV.nk` validation and saving (versioned, defensive, small ints and id lists only) |
| `nook-world.js` | the room group, stations, camera, entry/exit via the gate and World Map |
| `nook-touch.js` | body-zone raycast, gesture classifier, reaction pools |
| `nook-body.js` | feet, chewing, tears, bubbles, outfit shells (extends the rig, hidden elsewhere) |
| `nook-care.js` | feed, bath, sleep stations |
| `nook-play.js` | toys and mini-games |
| `nook-wardrobe.js` | extends `wardrobe.js` slots, mirror preview |
| `nook-ui.js` | station chips, drag-and-drop layer, panels, diary |
| `nook-voice.js` | babble synthesis, optional level-only mic |

**Integration rules:** wrap existing functions (`travel`, `fTargets`, `santaStep`, `blocked`) the way the Dragon files do; keep globals prefixed `nk`/`NK`; one new save key `SV.nk`; the existing wardrobe/avatar save keys stay compatible (no migration, only additive fields); do not edit `lumi/*.py` or settings.

**Performance:** the Nook is a single small group; static furniture merged where it does not animate; target at most 150 draw calls and 25 animated nodes; pooled sprite FX under the existing budget; hide the rest of Home while inside; pause the mind's whim scheduler when the tab is hidden.

**Accessibility:** reduced motion softens squash, shakes and spins; every drag action has a tap alternative; 44 px targets; captions on all phrases; no flashing; sound off by default; colour is never the only cue.

**Risks:** (1) feet and outfit shells on a blob may look odd, so spike this first; (2) drag-and-drop on touch needs scroll/gesture care; (3) mini-game scope can balloon, so ship two first; (4) mood tuning needs hands-on playtesting; (5) too many choices on small screens, so keep six chips and one panel at a time.

## 15. Roadmap (each step: build, test at 375x812, 812x375, tablet, desktop, log in `PHASES.md`, stop for your go)

- **N0 Spike (small):** Nook room shell, gate and World Map card, Lumi placed with idle life, camera, chips. Prove feet and one outfit shell on the blob.
- **N1 Touch and mind (the heart):** body zones, gesture reader, reaction pools, moods and whims, babble sounds and bubbles. This alone should already make her feel alive.
- **N2 Feeding:** kitchen nook, 8 starting foods, favourite and dislike reactions, peckish want, discovery.
- **N3 Wardrobe and mirror:** new slots, shells, preview, collections, mirror comedy.
- **N4 Bath and sleep:** the two care loops and the day rhythm.
- **N5 Toys and games:** ball, hide and seek first, then catch-the-stars, memory, dance, drawing.
- **N6 Christmas nook:** tree, presents, festive food and toys, snow window.
- **N7 Voice and "say something":** babble reply and the optional level-only mic.
- **N8 Progression:** closeness unlocks, diary, souvenirs from other worlds, achievements.
- **N9 QA and polish:** performance, accessibility, bugs, PHASES.md.

**Build first (highest impact for the cost):** N0 then N1, plus a minimal kitchen from N2 (three foods) so there is something to share. If the feeling of "she's alive" is not there after N1, nothing else will fix it, so I will stop there for a playtest.

## 16. Decisions for you

1. Name: **Lumi's Nook** (my suggestion). OK, or another?
2. Entry: cottage door plus a World Map card (recommended), or World Map only?
3. Feet: add small feet in the Nook only (recommended), or keep her footless and let her float and hop?
4. Mic: include the level-only listening mode in N7, or skip it and keep the text-and-babble only?
5. Seasonal: automatic by date with a toggle (recommended), or always on during development?
