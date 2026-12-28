# Battle Realm: the next evolution (plan, written 25 Dec, awaiting approval)

Brief: "Lumi Battle Realm: the next evolution" (places that change how you move and fight, flight and air
combat, one giant boss, sound). This replaces the old "stage 6: one giant boss".

## What the game already has

- Double jump, air dodge, launcher, air attack, slam, power combos with a training list, a ground recovery,
  lock-on, finishers without gore, ring-outs (20 damage, back to the middle).
- Shots and abilities can already be used in the air.

Missing: flight and stamina, an escape from air combos, per-arena layouts and rules, water, a boss, per-arena
music and ambience, separate volumes, surface sounds.

## Stages (each ends playable, with its sounds, and waits for you)

| # | Stage | What you get | Done when |
|---|---|---|---|
| 0 | Speed and footing | Arenas painted while loading, simpler creature bodies at a distance, a repeatable speed test | 60 fps on Medium, Lumi v Lumi and creature v creature, on mains power with other programs closed |
| 1 | Flight and the Sky arena | Flight with stamina, longer air dash, air-combo escape, camera that frames height; Frostpeak becomes moving platforms and wind; separate effects, music and ambience volumes; wind and new hit sounds | You can fly, launch a rival and juggle them |
| 2 | Water | Mossgate Ruins floods: swim, dive, surface attacks, tides; lightning spreads, fire fizzles, ice makes platforms; muffled sound underwater | Fighting there needs a different tactic |
| 3 | Changing ground | Ember Colosseum: cover that breaks, floor that falls away in two steps | The stage at the end differs from the start |
| 4 | Open air | Astral Sanctum with no floor, free flight, stamina from drifting crystals | Fights are readable in all directions |
| 5 | First boss: the Gate Warden | A close duel against a large armoured guardian; builds everything every boss needs | You can beat it and lose to it fairly |
| 6 | Second boss: the Stone Colossus | An arena-sized giant you climb, with breakable weak points | Climbing and breaking it reads clearly |
| 7 | Third boss: the Tide Serpent | A sea serpent in the water arena: dive, ride its coils, strike when it surfaces | The water rules matter to the win |
| 8 | Polish | Balance across arenas, phone layout, performance again | All "done means" items checked by playing |

## Rule changes (approval covers these unless you say otherwise)

- **Flight:** hold Jump after the double jump. Stamina lasts about 3 s, refills on the ground. A hit ends flight.
- **Air escape:** press Dodge while being juggled, after the third hit, once per time airborne; costs stamina.
- **No new phone buttons:** Jump held flies, Dodge in the air dashes and escapes.
- **Falling (Sky, Open air):** you have 3 lives and each fall takes one. Other arenas keep today's damage.
- **Arena data:** one shared layout today. Each arena gets its own floor, edges, hazards and spawn points,
  used by the physics, the rules, the rival and the camera.
- **Balance:** today's `power` numbers were tuned on one flat stage. They are retuned after each arena, and may
  need a small per-arena adjustment.
- **Boss climbing:** by ledges on the body and by flying, not free climbing.

## Boss fights (God of War as inspiration; all bosses, moves, art and music original)

Each boss has:
- Three phases, each with new attacks and a change to the arena, joined by a short cutscene that can be skipped.
- A large health bar with its name, and a stagger bar: hits and perfect blocks fill it, a full bar opens a
  short heavy finisher (no gore).
- Two kinds of warning, told apart by colour and sound: attacks you can block or parry, and attacks you
  must dodge. The marked area matches the real hit area.
- A checkpoint at each phase, unlimited retries, and its own music.

| Boss | Fight | Built from |
|---|---|---|
| Gate Warden | Parry, dodge and punish up close; it throws its shield and calls it back; the floor cracks in phase 3 | New body, the golem's stone and runes |
| Stone Colossus | Break the fists, climb the arms, strike the heart | The golem's look at giant scale |
| Tide Serpent | Water rises each phase; grab on and strike the glowing scales | New body, tentacle-style tube building |

The Warden comes first because it is the smallest and proves the shared boss rules. One boss is finished and
played before the next begins.

## Main risks

1. **Speed.** Fights are under 60 fps now. Reaching it may mean plainer creatures and arenas on Medium.
2. **The rival.** It only knows a flat round floor. Teaching it to fly, swim and use platforms is likely the
   largest hidden job.
3. **Camera.** Height and boss scale can hide a fighter; lock-on framing needs real play to get right.
4. **Balance.** Seven Lumis and three creatures across four rule sets is a lot of match-ups.
5. **Testing.** Tests and stills cannot say whether it feels good. Each stage needs you to play it.
6. **Uncommitted work.** The creature redesign and arenas are not committed, and other sessions are editing this
   folder. A commit of the Battle files before stage 0 gives a point to return to.
