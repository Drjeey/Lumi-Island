# Lumi Battle Realm: evolution prompt

How to use: start a new session in this project, attach the three reference pictures (gold light, green healing, fire), and paste everything below the line. It builds one stage at a time and stops for you to play between stages.

---

Upgrade the Lumi Battle Realm (`ui/battle/`) so its attacks look like a high-end anime action game. Then add skins, a better selection screen with signature animations, playable creatures, and spectacular power combos. Combine 3D models with 2D hand-drawn style effects.

Before coding, read `HANDOFF.md`, `design/battle-realm.md`, the Battle Realm entries in `PHASES.md`, and all of `ui/battle/js/`. Work in the stages below, in order. **After each stage, stop, show me screenshots, and wait for my go-ahead.**

## The look I want

Use the attached pictures for shape, energy and scale. Make original designs: do not trace them, and do not copy any existing game or anime.

- **Gold light picture:** huge feathered wings opening behind a small figure, a sword of light taller than the arena pillars, rings of floating swords, a thin beam ending in an enormous star flare, a comet dash, light pillars lifting broken rock, a cracked dome of light.
- **Green healing picture:** ribbons of energy spiralling up from rippling ground circles, leaves caught in the swirl, a glowing lotus, small plus signs drifting up.
- **Fire picture:** a white-hot blade wrapped in curling flame, a small sun held overhead with broken rock orbiting it, a punch pushing through rings of fire, molten ground splashing outward.

What these share, and every big attack must have:

1. **Scale contrast.** Lumi stays small and readable; the power is enormous.
2. **Three clear colour bands.** Near-white core, saturated middle, darker ragged edge. No even glow and no soft fog.
3. **Drawn shapes.** Crescents, ribbons, spikes and flame tongues with crisp edges that taper, not clouds of round dots.
4. **Contact with the world.** Ground circles, cracks, flying rock, scorch marks, and light falling on the fighters and floor.
5. **Timing.** Gather (energy pulls inward), a very short hold, release (biggest shape within 2 to 4 frames), then break-up (the shape is eaten away from its edges, never simply faded).

Lumi's own face and body stay soft, simple and cute: dark pill eyes, blush, mitten hands. The drama comes from the powers.

## How it works today (keep this structure)

- `sim.js` is a fixed 60 Hz match with no drawing. It emits events (`cast`, `release`, `hit`, `strike`, `blink`, `parry`, `slam`, `ko` and others). `fx.js`, `audio.js` and `main.js` react to them. Visual work belongs behind `fx.on` (events), `fx.update` (effects that follow the match) and `fx.flourish` (selection screen), not in the rules.
- Fighters and moves are data in `data.js`. There are six: Ember, Frost, Volt, Nova, Verdant, Shadow.
- `fx.js` has 420 pooled sprites, flat rings, flat slash arcs, line lightning and two flash lights. This is why attacks look simple. Rings, slashes and lightning create new objects on every use; pool them.
- Three.js is r128, vendored, with no post-processing. The page's security policy blocks all network requests (`connect-src 'none'`), so no CDN, `fetch`, or model files loaded by URL. Generate shapes and textures in code. Do not add Effekseer or any new library without asking me.
- `lumi-model.js`, `skins.js` and `physics.js` are also imported by Aqua, Dragon and Winter. Keep their exports working and check those worlds still open after changing them.
- The phone copy contains only `ui/battle/` and `three.min.js`, and `design/make_phone_site.py` copies only `.html`, `.js` and `.css`. Nothing in the battle may import from `ui/dragons/`. If you add image files, update that script.

## Stage 1: new effects engine, proved on one fighter

Build reusable, pooled effect pieces, split into sensible files:

- **Mesh effects with small custom shaders:** curved sword arcs with real width, ribbon trails that follow hands and weapons, energy spirals, beams, pillars, domes and shockwave shells. Use scrolling noise, the three colour bands, and an edge that dissolves.
- **2D drawn effects:** animated frame sheets painted to canvas at load time (impact stars, flame tongues, smoke puffs, speed lines, magic circles), facing the camera or flat on the ground.
- **World effects:** ground cracks, scorch marks and ripples that fade, and rock chunks that lift, orbit and fall. These are visual only and never touch physics.
- **Screen effects:** impact frames (see below), speed lines, brief background darkening behind ultimates, and optional half-resolution bloom on High and Ultra only.
- **An effect timeline:** each move's visuals described as data (what appears, when, where, how big), so a new move does not need a new block of `if` statements.

### Impact frames

At the moment a big hit lands, the picture briefly becomes a bold, hand-inked anime drawing, then snaps back.

- **Look:** the scene drops to two or three flat colours. Fighters become strong silhouettes with rough ink edges, and jagged streaks and speed lines burst from the exact point of contact. It must look drawn, not like a plain white flash or a simple colour invert.
- **Sequence:** 2 to 4 different drawings, each held for about 2 to 3 ticks (60 a second), during the existing hit-stop. For example: dark silhouettes on a pale ground, then pale silhouettes on the element's darkest colour with a crack through the contact point, then a full-colour burst. Lengthen the hit-stop slightly if needed, and update the tests.
- **Each element has its own:** Ember brush-stroke flame, Frost splintered glass, Volt forked cuts, Nova a star flare with bent lines, Verdant sweeping leaf strokes, Shadow spilled ink. Lumen and each creature get their own when they are added.
- **Three strengths:** none on light hits; one small drawing around the contact point for launcher, smash, slam, perfect block and guard break; the full-screen sequence only for ultimates, power combo finishers and the knock out. If they appear too often they stop feeling special.
- **How:** one full-screen shader pass plus a mask of the two fighters, used only while an impact frame is showing, so it costs nothing the rest of the time. Prepare it during loading. On Low and phone, use the drawn overlay without the extra pass.
- **Comfort:** add an "Impact frames" setting: Full, Soft, Off. Soft uses gentle contrast and one drawing. Reduced motion starts on Soft, and the flash setting scales the contrast. Avoid jumping between near-black and near-white, and count every drawing towards the flash limit under "Safe and comfortable".
- **Check:** save each drawing as a still picture and show me. Each should look good as a poster by itself.

Prove it all by rebuilding **all of Ember's moves**, with impact frames. Solar Burst becomes: Lumi raises a small sun overhead, cracked rock lifts and orbits, the sun shrinks to a white point, then a blazing sword of flame crashes down and splashes molten light to the exact edge of the hit area.

Stop here. I need to approve the look before you repeat it.

## Stage 2: every fighter

Give each element its own shape language, so a silhouette alone tells you who attacked:

| Fighter | Shapes | Ultimate |
|---|---|---|
| Ember | curling flame tongues, molten splashes | Solar Burst, as above |
| Frost | sharp facets, growing crystal, cold mist | Frozen Horizon: a glacier wave races out and a crystal cathedral bursts from the floor |
| Volt | hard angular forks, after-images | Electric Overdrive: a thunder pillar strikes Lumi and leaves a crackling mantle |
| Nova | orbits, lensing rings, star flares | Supernova: a collapsing star drags in light and rock, then detonates |
| Verdant | ribbons, leaves, ripples, plus signs | Ancient Grove: a giant lotus opens and spiralling ribbons raise a ring of trees |
| Shadow | ink strokes, torn edges, negative space | Eclipse: the arena goes dark, a black sun opens, and slashes appear one by one |

Light and heavy attacks, launcher, smash, slam, parry, block, guard break and knock out need the same quality. Basic hits stay short and small so ultimates still feel special.

Add a seventh fighter, **Lumen Lumi** (new `light` element, gold): sword of light, ring of floating swords, comet dash, dome of light, and a winged ultimate. Add its palette, stance, reaction, sounds, balance and tests.

## Stage 3: power combos

- Keep today's routes: Light x3, launcher, smash, slam, air hits, and cancelling a landed hit into a skill.
- Give each fighter **two named power combos** that chain moves they already have, for example launcher, two air hits, signature, slam. Finishing one triggers a unique finisher with its own camera angle, full impact frame sequence and name on screen.
- **Overdrive finisher:** landing the ultimate at the end of a power combo plays a longer, more extreme version of it.
- **Element reactions:** keep shatter (fire on frozen) and conduct (volt on ice), and add two or three more that are easy to understand, each with its own effect.
- Show the routes in the pause menu and add a combo practice option to Training that lights up each input.
- Damage scaling stays, every combo must end, and the rival must be able to use power combos on Hard.

## Stage 4: selection screen, skins and signature animations

- **Selection:** a stage for the chosen fighter with their element alive around them (floor circle, drifting particles, tinted light). Group the roster into Lumis and Creatures. Keep keyboard, controller, touch and screen-reader use working.
- **Signature animation:** each fighter gets a 2 to 3 second performance when picked: a small character moment, a surge of power, a final pose. Follow it with a living idle. Changing fighter interrupts it at once.
- **Loading into battle:** a "versus" screen with both fighters in signature poses, split by their colours. Use this time for real work: start physics, build models, paint frame sheets and compile shaders, so the first ultimate never stutters. Show true progress, continue when ready, and let any key skip the animation once loading is done.
- **Skins:** keep the current skins and add **three battle skins per Lumi fighter**: one everyday, one armoured, one legendary. They must change the silhouette (horns, cape, crown, wings, floating pieces), not only the colour. Legendary skins also recolour that fighter's effects.
- Replace the Look dropdown with a visual picker. Skins never change strength. Everything is unlocked: no currency and no purchases.

## Stage 5: creatures

Add three playable creatures, who can also be rivals:

| Creature | Feel | Example powers |
|---|---|---|
| **Gargoyle** | heavy, patient, stone cracked with inner light | turns to stone to absorb hits, wing gust, dive slam, ultimate: a cathedral of stone spires |
| **Dragon** | proud, sweeping, wide | tail sweep, short winged leap, sustained breath, ultimate: rises off screen and burns a line across the arena |
| **Abyss beast** | a strange, many-eyed monster of shadow | grabbing tendrils, burrow and burst, devouring orb, ultimate: a giant maw opens under the arena |

- They should look powerful and mythical, never gory. As with Lumi, the loser ends up dizzy, not dead.
- Each needs its own body, idle, walk, attacks, hit reaction, dizzy pose, victory and signature animation. A creature must not be a Lumi with parts added.
- Give every body one shared interface, so `main.js` does not care whether it is drawing a Lumi or a creature.
- **Size is a rules change.** `RULES.radius`, the 0.9 m hit height and the physics capsule are currently the same for everyone. Move body size into the fighter data and use it everywhere: melee, shots, traps, grabs, pushing apart, blinks, camera and health markers. Default values must leave the current fighters unchanged.
- For the dragon, you may reuse ideas or code from `ui/dragons/js/` (`dragon.js`, `sculpt.js`, `hide.js`). Copy what is needed into `ui/battle/` with a small script, as `design/make_battle_wardrobe.py` does.

## Stage 6: one giant boss

A separate mode against one arena-sized monster with three phases, attacks that are clearly signalled, breakable weak points and a transformation between phases. The match code assumes exactly two fighters of similar size, so **write a short plan and get my approval first.**

## Rules for every stage

- **Readable:** effects never hide the player, the rival, or the warning ring under an area attack. The visible edge of an attack matches its real hit area.
- **Fast:** measure the frame rate and the worst frame during ultimates before you start, and compare after each stage in the real Lumi window. Aim for 60 fps on Medium on this PC, with no hitch the first time a move is used. Low and phone get simpler versions of the same shapes. Nothing may keep growing in memory over 20 matches.
- **Safe and comfortable:** no more than three full-screen flashes in any second, impact frames included. Respect the existing flash, camera shake, reduced motion, cutscene and high contrast settings in every new effect.
- **Fair:** adjust `power` so that no fighter dominates in rival-against-rival tests. Use enough matches for the numbers to mean something.
- **Sound:** every new move, finisher and signature animation gets matching synthesised sound.
- **Tested:** `node --test tests/battle.test.mjs` passes, with new tests for new rules. Then watch every new move in the running game, at normal speed and frame by frame, and fix what looks weak. Passing tests do not prove that an effect looks good.
- **Honest:** record each stage in `PHASES.md` and update `HANDOFF.md`, including what was not checked. Ask before committing, pushing or redeploying the phone site.

Start with Stage 1: read the code, tell me your plan in a few lines, then build it.
