# Lumi Island: character interaction and combat proposal (nothing implemented)

Scope: `design/prototype/Lumi-Island.html` (about 940 lines, Three.js r128, single file). Identity rules carried over from earlier decisions: **soft combat** (nothing dies, Lumi cannot fail), pastel clay look with no outlines, sound off by default, 60 fps, reduced motion respected. "Damage" in the brief becomes **calm**; "enemies" are creatures and the Frost King; "kill" becomes **settle** (they become lantern friends). Lumi is a hopping blob with small mitten hands, so "run, jump, roll" become hop, bounce, tuck-roll and glide.

## 1. Audit of what exists

| Area | Today | Gap |
|---|---|---|
| Movement | Hop-by-hop paths (`hopTo`, `route`, `blocked`): tap ground, Lumi hops along a path around circular obstacles. | One speed and one move type. No dodge, no air control, no turn lean, no landing recovery beyond a squash. |
| Poses and faces | `setPose` (reach, clap), `flash` faces (happy, oops), `kick` squash, `hopSmall`. | Few poses, no blending between them, no anticipation or follow-through, no idle variety beyond sleep. |
| Combat verbs | Pop (tap), Clap, Cool, Warm, Hold feed `addCalm(creature, n)`. Weakness doubles the gain. Cool and Warm are one-shot buffs (`BUF`). | Every verb is an instant, melee-range "add calm". No projectiles, no charge, no aiming, no combos, no resource. |
| Hit detection | Screen-space tap radius (`hitCreature`, at least 50 px) and a distance check for Clap; circle bump (`tryBump`). | No world-space projectile or sweep tests, no hit layers, no hit-stop contract beyond a manual pause. |
| Enemies | Data tables `CREATURES`, `BEHAVIOURS`, `ELEM` (rush, slide, wait). One state machine per creature. | Behaviours ignore each other and Lumi's action. No telegraph variety, no groups, no block or dodge. |
| Boss | Frost King phases 1 to 3 (`ph1`, `ph2`, `ph3`): tap icicles, warm crystals, hold. Cinematics. | Phases are tap puzzles, not an exchange. The King never attacks or reacts to Lumi's choices. |
| Effects | `spawnBurst` pool, max 3 bursts, sprite particles, `floatText`, aurora and snow. | No trails, no beams, no lights, no screen flash or slow-mo, one burst look per type. |
| Audio | One `AudioContext`, `sfx` helpers, off by default. | No per-ability sound design. |
| Architecture | Everything in one file; verbs hard-coded as functions. | Abilities are not data, so adding one means new code in three places. |

Good news: the creature table design (id, element, behaviour, weakness) already points the right way. Extend it, do not replace it.

## 2. Movement and animation (recommended)

1. **Anticipation, action, follow-through** on every verb: a 80 to 120 ms wind-up squash, the action, then a 120 ms settle. Reuse `kick`.
2. **Move set:** hop (now), **dash-hop** (double tap or swipe, two body-lengths, brief invulnerability), **tuck-roll** (dodge a telegraph), **glide** (hold at the top of a hop, slow fall over gaps and the star bridge).
3. **Lean and turn:** body tilts toward travel direction, eyes lead the head. Cheap and makes Lumi feel alive.
4. **Idle life:** look at nearby creatures, hum or sway to music, yawn after 20 s, wave at friends.
5. **Contextual interaction:** reach for presents, shiver near the Frost King, hand-warm near lanterns.
6. **Pose blending:** blend between poses over 100 ms instead of snapping.

## 3. Combat mechanics: combos and charge (soft, calm-based)

- **Light (tap) and heavy (hold, charge).** Charge level 1 to 3 shown by a growing glow in Lumi's hands. Release to fire. Overcharge never hurts, it just fizzles softly.
- **Combo chains of 3:** Pop, Pop, Clap gives a shockwave "Cheer" that calms everything nearby. Element order matters (Cool then Warm makes a steam puff that blinds Ember Wisps). Combos teach by showing the next prompt as a faint ring.
- **Dash attack:** dash-hop through a creature for a calm point and a bounce.
- **Aerial:** tap at the top of a hop for a downward "Boing" shockwave (ground slam, gentle).
- **Defence:** **Brace** (hold verb button, hands up) turns a rush into a bounce and gives a free calm point (the counter). **Dodge** is the tuck-roll.
- **Stamina as "Spark":** a soft meter that refills on its own; it only gates the biggest moves so Lumi is never stuck.

## 4. Abilities (energy, elements, ultimates)

Each has its own colour, shape, sound and job, so they are not reskins.

| Ability | Look | Gameplay job |
|---|---|---|
| **Glow Pop** (basic) | small white-gold orb from the hands | reliable single-target calm |
| **Charged Orb** | orb grows between the hands, pulses, releases slowly | big calm to one target, pushes it back |
| **Warm Beam** | wide soft amber ribbon, lasts 1.5 s | thaws crystals and Frost Wisps in a line, sweeps |
| **Frost Splash** | blue arc from the pond water | cools Ember Wisps, makes slippery ice patches |
| **Spark Chain** | zig-zag light that hops between 3 targets | tags groups, good vs Gift Mimics |
| **Boing Wave** | expanding ring from a ground slam | pushes crowds away, breaks icicles |
| **Dash Streak** | stretched Lumi with a ribbon trail | closes gaps, dodges |
| **Lantern Swarm** (summon) | friends fly out and circle a target | uses settled friends, scales with friend count |
| **Aurora Burst** (ultimate) | screen softens, sky ribbon sweeps the area | calms everything, once per fight, charged by good play |

Rarity: Common, Rare (variants such as a beam that bends), Legendary (the Frost King's Heart Spark after he is warmed).

## 5. Enemies and boss

- **Telegraphs:** every attack shows a ring or glow 0.6 to 1 s before it lands, with a distinct shape per creature.
- **Reactions by ability:** Ember Wisps flare then dim to a cool glow when hit by Frost Splash, Frost Wisps wobble and glow under Warm Beam, Gift Mimics snap shut against Boing Wave. Wrong element gives a bounce, not a punishment.
- **Behaviour variants:** blockers (hide under a lid or snow shield, break with Boing), dodgers (slide aside once, then fall for a combo), chargers (visible wind-up, can be braced), **pack coordination** (two wisps rush from opposite sides, a Mimic shuts a door behind you).
- **Frost King as an exchange:** phase 1 he throws icicle volleys in patterns you dodge or pop; phase 2 he summons Frost Wisp helpers, which you calm to feed the crystals; phase 3 he charges a big breath you can **meet with a Warm Beam**, a clash of beam against breath that you win by timing (hold, release at the glow), then the heart moment. A "second wind" at 50% calm changes his pattern.
- **No fail:** if Lumi is bumped, he or the creatures ease off for 10 s (existing rule), the clash always resolves in Lumi's favour after a few tries with a friendlier timing window.

## 6. Progression and loadout

- Stardust buys **unlocks** (new ability) and **upgrades** (more charge levels, wider beam, shorter cooldown) at a Wardrobe-style "Spark Stand".
- **Two-ability loadout** on the verb column plus one ultimate; swapping is free outside fights.
- **Synergies** that matter: Cool then Warm steam, Spark Chain plus Boing for crowd calm, Lantern Swarm stronger with more friends.
- Cooldowns, not mana, for most things; Spark only for ultimates.

## 7. Visual and audio effects

- **Hit feedback stack:** 60 ms hit-stop on the target, squash on Lumi, element sparks, a floating "+calm" in element colour, a tiny camera nudge (off in reduced motion).
- **New FX layers:** ribbon trails (a pooled strip mesh), additive glow sprites for cores, soft shockwave rings, a brief full-screen tint flash and slow-mo (about 0.35x for 400 ms) only on ultimates and the King's finale. Local point lights: at most two at once.
- **Restraint:** cap simultaneous effects (extend `spawnBurst` max from 3 to 6 with a budget by cost), nothing on the screen continuously except the held charge glow.
- **Audio** (WebAudio, still off by default): short synthesised cues per ability (rising sweep for charge, soft bell for release, low thump for Boing, glassy chime for settle); duck music during ultimates.

## 8. Technical architecture

1. **`ABILITIES` data table** (like `CREATURES`): id, input (tap, hold, combo), cost, cooldown, charge levels, element, shape (`orb`, `beam`, `ring`, `chain`, `dash`, `summon`), speed, radius, calm per level, fx recipe, sound recipe.
2. **Ability runner:** a small state machine per cast (windup, charge, release, recover) so animations never block critical input (cancel windows).
3. **Projectile and area system:** a pooled `PROJ` list with world-space sweep tests (circle vs circle in XZ, fine for this game) and area queries; replaces ad-hoc distance checks; one `applyCalm(target, amount, element, source)` entry point used by every ability.
4. **Hit layers and events:** `hit`, `weak`, `resist`, `settled` events feed hit-stop, floating text, journal and sound in one place.
5. **FX upgrades:** trail pool, glow sprite pool, ring pool, shared geometry and materials; budget counter.
6. **Behaviour layer:** extend `BEHAVIOURS` with `telegraph`, `block`, `dodge`, `pack` hooks; enemies read the recent ability log for reactions.
7. **Save:** extend the versioned `lumiIsland` save with unlocked abilities, upgrades, loadout; try/catch as now.
8. **Performance:** instancing for projectiles and rings, no per-frame allocation, FX budget; test on the biggest island with snow on.
9. **Splitting the file:** this is the moment to split the 940-line file into modules (core, fx, creatures, boss, abilities) so the combat code stays maintainable. Do it before adding abilities.

## 9. Top five improvements by player impact

1. **Charge and release with real projectiles** (Glow Pop and Charged Orb): the single biggest change to feel.
2. **Anticipation and follow-through plus hit feedback stack:** makes every existing verb feel weighty at tiny cost.
3. **Dash-hop and tuck-roll with brace-counter:** gives Lumi agency in the fight, not just taps.
4. **Frost King beam clash:** a memorable moment and the first ability collision.
5. **Ability and loadout system with Spark Stand:** gives reasons to experiment and replay.

## 10. Roadmap

| Phase | Content | Depends on |
|---|---|---|
| A1 | Split file into modules, `ABILITIES` table, `applyCalm` single entry, FX budget | nothing |
| A2 | Anticipation, follow-through, hit feedback, lean and idle life | A1 |
| A3 | Charge and release, Glow Pop, Charged Orb, projectile system | A1 |
| A4 | Dash-hop, tuck-roll, brace and counter, telegraph rings | A2 |
| A5 | Warm Beam, Frost Splash, Boing Wave, enemy reactions and variants | A3 |
| A6 | Frost King exchange and beam clash, helpers in phase 2 | A5 |
| A7 | Spark Chain, Lantern Swarm, Aurora Burst, slow-mo and flash | A5 |
| A8 | Unlocks, upgrades, loadout, Spark Stand, save | A3 |
| A9 | Audio pass, performance and reduced-motion pass, tuning | all |

Open decisions for you: confirm "soft combat" still holds (calm, never damage or death), whether to build locally in the repo (recommended, no Claude Design quota), and whether to split the file first (recommended).
