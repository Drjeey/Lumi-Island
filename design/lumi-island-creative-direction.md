# Lumi Island: creative direction, Christmas expansion and revised roadmap

Status: PROPOSAL for review. Nothing here has been built. Stage 3 is on hold until you approve.
Written 3 December 2026. Claude Design closes 14 December 2026, so the schedule in section E matters.

---

## 0. The one decision that shapes everything

The brief talks about enemies, bosses, health bars, weaknesses and defeat sequences. Lumi Island so far is a calm, no-failure pet world (we even removed the "Missed" counter in Stage 2 because it broke that rule). Lumi is also a soft blob with no limbs, and the real product is a productivity companion.

Two ways to honour the brief without breaking Lumi:

| | Option 1: "Soft combat" (recommended) | Option 2: "Full combat" |
|---|---|---|
| Idea | Creatures are mischievous **embers, frost sprites and gift mimics**. Lumi calms, pops or befriends them with its hands and wish-magic. Bosses are "grumpy guardians" you cheer up or thaw. No death, no HP loss for Lumi; a gentle "tuck in and try again" instead. | Real hit points, damage, deaths, game over. |
| Fits the brand | Yes. Same world, same rules, same audience. | No. It becomes a different game. |
| Keeps all the requested spectacle | Yes: elements, weaknesses, phases, boss intros, VFX, loot. | Yes. |
| Cost | Same as Option 2. | Same, plus balance and fail states. |

My recommendation is Option 1. Everything below is written so the **systems are identical in both**; only the verbs change (pop / thaw / befriend vs hit / kill). If you pick Option 2, only the copy and the fail state change.

---

## A. Current game audit (Lumi Island, Stages 1 and 2)

What exists (all in one Three.js HTML file in Claude Design, not in this repo):
- Floating diorama, Lumi with spring squash, blink, sleep, hop-to-click, small mitten hands, mood colours.
- Day/night clock, fireflies, leaves, clouds, pond with lily pads, bench, rocks, flowers.
- Star Pond: falling stars, tap to catch, stardust and flower chips in localStorage.
- Focus Meadow: 15/25/45/60 timer (demo-safe), sprout, flower on finish, 60x speed.
- Debug pills with poses, collapsed by default.

Working well: the character, the calm tone, the no-failure rule, the collapsed drawers.

Gaps and weaknesses:
1. **No reason to come back tomorrow.** Stardust has no sink yet (Stage 3 and 4 fix this).
2. **Nothing reacts to Lumi in a surprising way.** No creatures, no other characters, no discoveries.
3. **Single environment.** One mood, one palette.
4. **No effects library.** Effects are written one by one in code, so every new one costs a lot.
5. **Everything is hardcoded in one file.** Fine for a prototype, risky for 10 worlds and 30 creatures.
6. **Unverified so far:** 5-catch shower, break offer, tree growth, zoom stability, 390 px layout, real-size window.
7. **Time risk:** Claude Design shuts on 14 December; the file must move.

---

## B. Reference analysis

**1. Red fireball blob (dark red sphere, flame ring, two glowing pill eyes plus a small glint).**
- Appeal: a simple readable silhouette (a ball with two pill eyes) wrapped in loose, painterly flame. Strong contrast: dark core, bright eyes and rim.
- It is almost Lumi's face in a different element. That is the key insight: **an "element skin" for a creature is body colour + rim effect + eye glow**, nothing else.
- Adapt: the Ember Wisp family. Same body shape language as Lumi so the world feels like one family.
- Variation: dark core with a fire rim (Ember), white core with frost crystals (Frost), black core with violet static (Storm).

**2. Line-art flame blob (outline only, half-moon amber eyes, flame tuft on top, glow fading in below).**
- Appeal: a gentle, friendly version of the same idea; the half-moon eyes read sleepy.
- Adapt: the **baby / shy** stage of an Ember. Hand-drawn flame outline is cheap to do as an SVG or a few curved shapes.
- Variation: the flame size shows mood (small and low = sleepy, tall and sharp = grumpy).

**3. Fantasy plant sheet (large and small plants, some marked "glow island").**
- Appeal: one silhouette per plant, strong colour per biome, glowing accents for the night variants.
- Adapt: the **prop kit** per world: 8 large trees, 5 small plants. Build them from primitives (stacked caps, cones, spheres) so no image assets are needed.
- Variation: plants that react (mushrooms bounce when Lumi lands near, glow plants brighten at night, the Christmas tree grows lights as quests complete).

**4. VFX sprite sheet (ice swords, blue slashes, purple domes, fire pillars, with build, peak and fade frames).**
- Appeal: every effect is shown as a **3 to 6 frame life cycle**: anticipation, peak, dissipate. That is what makes effects feel crisp.
- Adapt: one reusable effect system: `spawn, grow, peak, fade`, driven by data. Slashes become Lumi's hand sweeps; domes become the calm bubble and the ward when a creature is thawed; fire pillars become the Ember burst and the Christmas candle pillars.
- Variation: tint by element; scale by impact.

**5. Golden holy sheet (wings, halos, star bursts, rings, light pillars).**
- Appeal: radial symmetry, gold on white, a clear hero shape per effect.
- Adapt: **ultimate moves and the Christmas star finale**: a golden star burst, light pillar, rotating ring, wing-shaped sparkle fan behind Lumi's hands.
- Variation: keep it rare. Gold is the "this is special" colour; if it appears every ten seconds it stops meaning anything.

Extra visual references worth generating (image prompts in section G).

---

## C. Creative expansion proposal

### C1. Creatures and element skins (data-driven)

A creature is a **row of data**, not a new model. Base bodies (3 to 4) times element skin times rarity tint.

Base bodies: **Wisp** (round, like the red reference), **Drift** (tall teardrop, floats), **Crawler** (low and wide, two stubby feet), **Mimic** (box that opens).

Element skins (rim effect + eye glow + trail particles):
| Element | Look | Behaviour | Weak to | Calmed by |
|---|---|---|---|---|
| Ember | dark red core, orange flame rim | rushes in a straight line, leaves warm trail | Frost, Pond water | a cool splash or cuddle |
| Lava | black rock core with glowing cracks | slow, heavy, bursts into sparks | Frost | thawing with snow pop |
| Frost | pale blue core, crystals | slides and freezes ground patches | Ember (warmth) | warm hands |
| Storm | dark violet, white arcs | teleports in short hops | Earth/Grove | grounding |
| Shadow | transparent dark, two bright eyes | hides in shade, peeks | Light/star | star light |
| Poison | green slime, bubbles | leaves puddles | Flame | cleaning pop |
| Cosmic | deep blue with star dots | orbits Lumi | none, needs a rhythm tap | music |

Variants by role: **Common** (1 behaviour), **Elite** (2 behaviours, larger, gold rim), **Mini-boss** (3 phases), **Legendary** (rare world event, one per world, unique shape).

Personality matters more than colour. Give each family a **verb**: Embers rush, Frost slides, Storm blinks, Shadows peek, Mimics wait. A player should know a creature by its movement before seeing its colour.

### C2. Worlds

Same island engine, new "biome packs" (palette + props + weather + creature table + one mechanic):

| World | Look | Unique mechanic | Boss / guardian |
|---|---|---|---|
| Meadow (exists) | pastel green, ponds | calm base, focus tree | none (home) |
| Ember Caldera | volcanic rock, lava rivers | ground cools and hardens where Lumi walks, stepping stones | the Magma Heart (a grumpy giant ember) |
| Frostbound Peaks | blue ice, aurora | slippery ground; breath fog | the Frost King (Christmas boss, see D) |
| Whisper Wood | corrupted dark forest, glow mushrooms | light radius shrinks; lanterns restore it | the Hollow Stag |
| Sunken Garden | underwater, caustics, bubbles | float and sink, currents carry Lumi | the Tide Mother |
| Starfall Isles | celestial, floating tiles | low gravity, star bridges | the Constellation |
| Shadow Hollow | black and violet | only stars light the way | the Eclipse |

World reveal: from the island, a **portal ring** opens in the sky; Lumi hops in with a camera push-through and a colour wipe. Unlock by stardust + a milestone, never by grinding.

### C3. Combat that fits Lumi (soft combat)

- **Hands do the work:** Lumi's mitten hands slap, sweep, clap or hold. No weapons needed; weapons become **"charms"** (a candy cane staff, a star wand) that change effect and colour.
- **Verbs:** Pop (tap), Sweep (drag), Clap (area), Hold (channel to calm), Wish (ultimate, charge from hits).
- **Weakness loop:** element wheel above. Right element = big satisfying pop and bonus stardust; wrong element = harmless bounce, no penalty.
- **Feedback stack per hit:** hit-stop 60 to 90 ms, squash on Lumi, flash on creature, particles by element, screen shake (off when reduced motion), floating number, sound. Keep to 3 particle systems on screen at once.
- **Defence:** tap to bubble (a short calm dome like reference 4's purple domes). Timing it perfectly gives a "wish" charge.
- **Defeat:** creatures do not die; they **settle**: flame shrinks to a tiny glow, drifts into a lantern, joins the island as a friend. This keeps the no-failure tone and gives a collection mechanic.
- **Lumi "fails":** gets sleepy and tucks in for 3 seconds, no loss.

### C4. Systems I would add (my ideas)

1. **Wisp friends (collection).** Settled creatures become pets that live on the island and give small passive effects. Complexity medium, high engagement, now.
2. **Wish Jar.** One wish per day from stardust (decorate, call a creature, change weather). Calm daily hook with no streak shaming. Low complexity, now.
3. **Living island.** Quests visibly change the world (lights, plants, friends arriving). Same engine as the Christmas restore mechanic. Medium, now.
4. **Photo mode.** Hide UI, pick pose, save PNG with a frame. Great for sharing the product. Low, now.
5. **Field journal.** Auto-fills with each creature and plant discovered; hidden entries hint at secrets. Low, later.
6. **Secrets.** A rock that cracks when clapped near it, a pond reflection that shows a constellation, a bench that gives a quiet moment. Low each, trickle in.
7. **Boss as puzzle.** Each guardian is about **reading a pattern** (rhythm, element order, timing) rather than raw damage. Medium to high, later.
8. **Real productivity link (the real app).** Finishing a real focus session in the Windows app could grow the island. Only with your opt-in; the demo uses fake data. Idea, experimental.

Avoid: streak penalties, timers that expire rewards, loot boxes, daily login gates. Weekly goals only, with no loss on miss.

---

## D. The Frostbound Festival (Christmas expansion)

Today is 3 December; the season window is short, so this is designed as **one tight, shippable pack** reusing the world engine.

**Concept:** the island's lights have gone out. A frozen village sits on a cloud next to it. Lumi restores it, light by light, and the whole island becomes a Christmas wonderland by 25 December.

### D1. Places (4 zones, one scene each)
1. **Frozen Village** (hub): small houses, dark windows, snow, a tall dark tree.
2. **Enchanted Winter Wood:** blue pines, snow drifts, frost wolves, aurora sky.
3. **Santa's Workshop:** wind-up toys gone wrong, gift mimics, conveyor belts.
4. **Frost King's Hall** (boss): ice castle, chandelier of icicles.
Optional secrets: a Christmas market stall, a hidden ice cave, a snowman who gives hints.

### D2. Creatures (all built from the data table)
Snowmen (grumpy, throw snowballs), Gingerbread soldiers (march in lines, crumble to crumbs), Frost wolves (fast, slide), Elves (cast small spells, can be befriended), Gift mimics (look like presents, surprise-pop), Reindeer elites (charge, antlers glow), Frozen knights (armoured, need Ember), Tree sprites (tiny lantern trees).

### D3. Boss: The Frost King (3 phases)
1. **Throne:** icicle drops in a pattern; learn the rhythm.
2. **Blizzard:** snow shield; thaw the three crystals with warm hands.
3. **Heart:** he shrinks, grumpy and lonely; hold to warm him. He is not killed; he becomes the friendly Winter Guardian and lights the tree.
Intro: camera tilt up, bell tolls, title card. Ending: tree lights up in sequence, snow turns to golden sparks (gold burst from reference 5, used once).
A second secret boss later: the Corrupted Santa (a Krampus-flavoured toy-maker), kept friendly in tone.

### D4. Effects
Snowflake bursts (instanced points), ice shatter, candy-cane spiral sweeps, red/green twin-colour trails, gold star burst, frozen settle animation (shrinks into an ornament), snowstorm ultimate (screen-wide, 2 seconds, reduced when reduced-motion).

### D5. Quests (no fail state)
Relight 5 windows. Recover 8 presents. Collect 12 ornaments (hung on the tree). Clear the Winter Wood. Beat the Frost King. Daily: 3 small tasks. Weekly: one big goal. All gentle and optional.

### D6. Rewards
Skins already in the app: Santa hat, reindeer, snowman, gingerbread, elf, star, jumper (now with a **Festival glow** variant). New: Frost crown (boss), candy-cane charm, aurora trail, golden star topper (legendary, for finishing all quests). Ornaments are collectibles that appear on the island tree permanently.

### D7. Presentation
Original soft music (music-box + bells, synthesised with WebAudio), snow ambience, bells on events, light bloom from decoration strings, a festive title card, "Frostbound Festival is here" banner, tree-lighting cinematic. Sound off by default.

### D8. The island transforms
Four restore states: dark and frozen, lights on, friends home, full wonderland. This is feasible: it is a set of toggles on props (window emissive, lights, tree bulbs, snow density, friends spawned) controlled by one `festivalProgress` number. **Recommended: yes.**

### D9. Event structure
**Recommendation: combination.** The Festival runs 1 to 31 December with the limited rewards (Golden star topper, aurora trail); the Frozen Village, creatures and the tree become a **permanent, unlockable "Winter" world** afterwards, with the seasonal-only cosmetics marked "Festival 2026". That gives replay value, no hard FOMO, and keeps the work.

---

## E. Technical plan and roadmap

### E1. Architecture (extend, do not rewrite)
Keep the single-file prototype working, but add **data tables and shared systems** inside it so they can be split later:

1. `WORLDS` table: palette, props, weather, creature table, mechanic hooks.
2. `CREATURES` table: body, element, behaviour id, stats, rarity, drops.
3. `BEHAVIOURS`: small functions (`rush`, `slide`, `blink`, `peek`, `orbit`, `wait`).
4. `FX` system: pooled particles and effect life-cycles (`grow, peak, fade`) driven by data; max active budget.
5. `Save` module: one localStorage object with versioning and try/catch (already partly in).
6. `Quests` and `Progress`: counters and flags, `festivalProgress`.
7. `Audio`: WebAudio synth (no assets), off by default.
8. Input layer: pointer + keyboard + touch, one place.
Rules: no gameplay logic in render code; no hardcoded creature in the update loop; one pooled instance per particle type; cap draw calls (instancing for snow, flames, sparks).

### E2. Performance
Instanced snow (about 600 points), 3 live particle systems max, no real-time shadows on small props, bake the glow with sprites, LOD for props, target 60 fps on a laptop and 30+ on phone, auto-lower quality if frame time rises. Reduced motion: no screen shake, fewer particles.

### E3. Roadmap (revised)

**Essential (before or in Stage 3)**
| Item | Why | Complexity | Depends on |
|---|---|---|---|
| E-1 FX system + data tables | everything else uses it | Medium | none |
| E-2 Save versioning | progress must not break | Low | none |
| E-3 Move project out of Claude Design | closes 14 Dec | Low (you click it) | none |
| E-4 Stage 3 itself: Music Grove, Wardrobe Cottage, skins, now with the FX system | already planned | Medium | E-1 |

**High impact (next, aimed at Christmas)**
| Item | Complexity | Depends on |
|---|---|---|
| H-1 Creature system (Wisp body, 3 elements, settle, friends) | Medium | E-1 |
| H-2 Soft combat verbs + hit feedback | Medium | H-1 |
| H-3 Frostbound Festival: Frozen Village + tree restore + 5 quests | Medium | H-1, E-1 |
| H-4 Frost King boss (3 phases) | Medium-High | H-2, H-3 |
| H-5 Wish Jar + Field journal + photo mode | Low-Medium | E-2 |

**Future expansion:** Ember Caldera, Whisper Wood, Sunken Garden, Starfall, Shadow Hollow; legendary creatures; weekly goals; charm customisation.

**Experimental (prototype first):** real focus-session link to the Windows app; boss puzzles with rhythm; underwater physics; procedural secrets.

### E4. Schedule (honest)
- 3 to 5 Dec: you approve; I add E-1 and E-2 and run Stage 3 (Music Grove, Wardrobe, skins).
- 6 to 10 Dec: Creature system, soft combat, Frozen Village and restore mechanic.
- 11 to 14 Dec: move out of Claude Design before it closes (do this earlier, see risk 1).
- 15 to 22 Dec: Frost King, quests, polish, sound.
- 23 to 25 Dec: tree-lighting finale, bug fixes. Ship before Christmas.
If we slip, cut in this order: secret boss, Winter Wood, Santa's Workshop, daily quests. Keep Frozen Village + tree + Frost King.

### E5. Risks
1. **Claude Design shutdown (14 Dec):** the biggest schedule risk. Move the project first, then keep building where it lands.
2. **Scope:** the brief is a year of content. Doing even H-1 to H-4 in three weeks is tight.
3. **Single-file size:** Claude Design may struggle as the file grows; keep tables compact and consider splitting into modules after the move.
4. **Tone drift:** combat can push away the calm. Option 1 protects it.
5. **Performance on phones:** particles, bloom and instancing need budgets.
6. **Balance:** weaknesses and rewards without real data; keep numbers in the tables so they are easy to tune.
7. **Unverified base:** Stage 2 items are not yet checked at full size.

---

## F. Creative director's recommendations

Top five:
1. **The living island.** The world visibly heals as you play (Christmas restore is the first use). The strongest "I made this" feeling for the least code.
2. **Befriend, do not kill.** Settled creatures become island friends. It turns combat into collection and keeps the Lumi tone; it is also the most shareable thing in the game.
3. **One effects system, used everywhere.** The reference sheets all show life cycles; do it once and every skin, creature and world gets better.
4. **Guardians as puzzles with a personality.** The Frost King who ends up warm and lonely is more memorable than one who just falls over.
5. **Wish Jar and photo mode.** A tiny daily ritual and a way to share Lumi, matching the product's calm identity.

What players will likely love most: hopping through a portal into a new coloured world, the tree lighting up, a creature that turns into a friend, and Lumi's hands reacting in a way that feels alive.

Stand-out angle: **a cosy, no-failure action game**. Gorgeous effects and boss moments without stress.

---

## G. Image-generator prompts (consistent art direction)

Use the same style line on every prompt: "soft 3D clay-and-gel look, pastel with one glowing accent colour, rounded shapes, no outlines, calm cute tone, transparent or flat soft background, no text".

1. **Ember Wisp family sheet:** "Character sheet of 6 small round fire spirits with two tall pill eyes, dark red core with loose painterly flame rim (ember), pale blue with ice crystals (frost), violet with white arcs (storm), translucent dark with bright eyes (shadow), green slime with bubbles (poison), deep blue with stars (cosmic). Same body shape and eye spacing for all; labelled; [style line]."
2. **Frozen Village scene:** "A tiny floating snowy village on a cloud, five dark houses with unlit windows, a tall unlit Christmas tree, aurora in a deep blue sky, soft light; [style line]."
3. **Restored village:** "Same scene, every window glowing warm yellow, the tree covered in coloured lights and a gold star, friendly small creatures around it, snow sparkling; [style line]."
4. **Frost King:** "A big round ice guardian with a crystal crown, two tall pale-blue pill eyes, a sad gentle face, wearing a cloak of icicles; shown in three phases: cold, shielded, warm and smiling; [style line]."
5. **Gift mimic and gingerbread soldier:** "Two small festive enemies: a gift box with a toothy lid and two pill eyes, a gingerbread soldier with icing eyes; [style line]."
6. **Effects sheet:** "Effect frame sequences: snowflake burst, ice shatter, candy-cane spiral sweep, golden star burst, calm bubble dome, each shown as 5 frames from start to fade; [style line]."
7. **Biome prop sheets:** "Eight large trees and five small plants for the [Ember Caldera / Whisper Wood / Sunken Garden] biome, each with a strong silhouette and one glowing accent; [style line]."

---

## H. What I need from you

1. **Soft combat (befriend/calm) or full combat?** (Section 0.)
2. **Christmas as event + permanent Winter world?** (D9.)
3. **Are the Essential items (E-1 to E-4) approved to start?** Stage 3 would then be built on the new effects system.
4. **Do you want me to generate/write the image prompts into a file for your image generator, or use them directly?**

Nothing is started until you answer.
