# Stage C1: creatures and soft combat (Claude Design prompt)

Follows `lumi-festival-stage1-prompt.md`. Soft combat: nothing dies, Lumi cannot fail. Matches `lumi-island-creative-direction.md` sections C1 to C4.

```
Stage C1 for Lumi-Island.html: creatures and soft combat. Keep everything that already works. Same soft pastel clay look, no outlines. Lumi never gets hurt and nothing dies: creatures are calmed and become friends.

0) SMALL FIX FIRST
- Debug "Set festival state" must never re-award quest bonuses or stardust that were already earned. Award each quest bonus once, tracked in the save.

1) CREATURE DATA TABLE (data, not hardcoded)
Add a CREATURES table and a BEHAVIOURS table. A creature is a row: id, name, body, element, behaviour, size, calm (how many calm points to settle, 3 to 6), weakness, rarity, colours, drop.
Three creatures to start:
- Ember Wisp: round dark-red body, two tall glowing pill eyes, loose orange flame rim (small flame tuft on top). Behaviour "rush": hops in short straight dashes toward Lumi, leaves a warm sparkle trail, then pauses. Weak to the Cool verb.
- Frost Wisp: round pale-blue body with tiny ice crystals, half-moon sleepy eyes. Behaviour "slide": glides in slow curves and leaves a fading frosty patch. Weak to the Warm verb.
- Gift Mimic: a small present with a bow that waits still; when Lumi comes near its lid pops open with two pill eyes. Behaviour "wait": pops up, hides again. Weak to the Clap verb.
Each element has a rim effect and eye glow drawn from one shared helper so new elements are one table row.

2) SOFT COMBAT VERBS (Lumi's hands do the work)
- Pop: tap a creature. Lumi reaches with one hand, small squash, a pop of sparkles. Gives 1 calm point.
- Clap: tap the Clap button or press C. Lumi claps; creatures within a short radius get 1 calm point, and Gift Mimics get 2.
- Cool: Lumi scoops a splash from the pond (stand near the pond, tap Cool): next Pop on an Ember Wisp gives 2 calm points.
- Warm: Lumi rubs both hands together (tap Warm): next Pop on a Frost Wisp gives 2 calm points.
- Hold: press and hold a creature for 1.5 s, a gentle bubble forms and it gets 1 calm point per second.
- Right verb on the weakness gives a bigger spark and a star; wrong verb is harmless and gives a small bounce. Nothing ever damages Lumi.
- Show a small calm ring around the creature that fills as calm points arrive. No health bars.

3) SETTLING AND FRIENDS
- At full calm, the creature "settles": its flame or crystals soften, it shrinks to a small glowing lantern and floats to Lumi, then lives on the island as a friend (follows at a distance, up to 6 on screen), +3 stardust, and a toast "Settled: Ember Wisp".
- A field journal (small collapsed drawer, "Journal") lists the three creatures with a silhouette until first met, then a mini portrait, name, element, "settled n times" and the weakness hint.
- If Lumi gets bumped by a rush, she does a tiny hop back and a soft "oops" face, and nothing is lost. After 3 bumps in a row, creatures calm down for 10 seconds.

4) WHERE AND WHEN
- Creatures appear in the Frozen Village (and later other worlds). Spawn 1 or 2 at a time every 8 to 12 s while fewer than 2 are active, not during a Focus session, not while a drawer is open.
- Ember Wisps appear near the pond and houses, Frost Wisps near the pines, Gift Mimics near the presents.
- Debug drawer: add "Spawn Ember", "Spawn Frost", "Spawn Mimic", "Settle all", "Clear friends".

5) FEEDBACK AND PERFORMANCE
- Every hit: a 60 ms hit-stop on the creature, a squash on Lumi, element-coloured sparkles, a floating "+1 calm" (subtle). Use the existing FX helper; max 3 active bursts.
- Reduced motion: no screen shake, no hit-stop, fewer particles.
- Keep 60 fps; creatures are simple meshes and share geometry.
- Sound stays off by default.

6) WHAT MUST HOLD
- Lumi's look, hands and the no-failure rule do not change. Existing quests, drawers and the village still work.
- Save: add creature friends and journal entries to the versioned save with try/catch; do not break existing saves.

DELIVER: update Lumi-Island.html, then list in 5 bullets what I can try first.
```
