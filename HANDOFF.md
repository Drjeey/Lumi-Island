# Handoff: Claude Code ⇄ Codex

Two agents take turns on this project. This file is how they talk. The user switches between them when one hits its usage limit.

## Rules for both agents

1. **Start:** read this file, then run `git status` and `git log --oneline -10`. The log below may lag behind the code, so trust the code.
2. **While working:** after each finished piece, update **Current state** and add a **Log** entry (newest first). Do it as you go, because a usage limit can cut you off mid-task.
3. **Be honest:** say what was tested, what was not, and what is half done.
4. **Also keep `PHASES.md`:** record each feature's changes and testing there (the user asked for this).
5. **Ask the user first** before committing, pushing, merging, publishing a release, deploying the site, or changing anything outside this folder (including `~/.claude` or `~/.codex` settings).

## Project in short

- **Lumi Island:** a Windows "Dynamic Island" overlay with Lumi, a small AI pet. Python + pywebview, UI in HTML/CSS/JS. Repo: `Drjeey/Lumi-Island`.
- **Run:** `pip install -r requirements.txt`, then `python island7.py`. An installed copy of Lumi may already be running on this PC.
- **Code map:** see "Code layout" in `README.md`. Agent following is in `lumi/agents.py`.
- **Version:** 1.4.0 is released as `v1.4.0` (28 Dec 2026, with the Android app 0.2.0; confirm with `gh release view v1.4.0`). 1.3.2 is released as `v1.3.2` (12 Dec 2026); 1.3.1 on 11 Dec; 1.3.0 was released on GitHub as `v1.3.0` on 11 Dec 2026 (1.2.0 was released 10 Dec 2026) at the user's request (confirm with `gh release view v1.2.0`). Not yet installed on this PC. Installer spec: `installer/LumiIsland.spec`.
- **Web prototype (the island world):** `design/prototype/`, served with `python -m http.server 8765 --directory design/prototype`. It is meant as a tour of Lumi's features, with a soft, never-fail tone. Public deployment is postponed until the user says so.
- **Licence:** code is MIT (© Jeremy Kasule). The Lumi name, character and artwork are not.

## Current state (11 Dec 2026)

- **Launch prep for 1.3.0 (11 Dec, Claude Code):** user plans a public launch of 1.3.0 at midnight 11 Dec. Version set to 1.3.0 in `lumi/config.py` and `installer/LumiIsland.iss`. Added PRIVACY.md, TERMS.md (Uganda law, Jeremy Kasule, contact via GitHub issues only, user's choice), SECURITY.md, SUPPORT.md, CONTRIBUTING.md, `design/FUNDING-PLAN.md` (blanks for the user's figures) and the audit `design/LAUNCH-AUDIT.md`. About page: corrected 'Your data' note, buttons for the policies (`open_doc`, fixed GitHub addresses only). Nothing committed yet; the policy links only work once these files are on `main`. Built `installer/Output/LumiIsland-Setup-1.3.0.exe` (64,253,108 bytes, SHA-256 `41775bf5088473be51c8b28cf7a30e6ec21a88beb6319b62126f24744367124d`); packaged checks pass, starts with a throwaway profile. **Published 11 Dec 2026 at the user's request:** commit 33f2547, PR #9 merged into `main` (51f0f7b), release `v1.3.0` is Latest with the installer; GitHub's digest matches the SHA-256 above. Private vulnerability reporting turned on (11 Dec, user's request). Support stays mobile money only for now (user's decision, 11 Dec): no GitHub Sponsors or Ko-fi. Still to do by the user: fill in design/FUNDING-PLAN.md.

- **Branch:** `release-1.1.1` holds 1.2.0 and is merged into `main`.
- **Uncommitted, not in 1.2.0:** fewer first-run pop-ups, deadline countdown, quiz me, recall cards, the single Lumi window that replaces the Tools and Settings windows, snacks plus a daily check-in, and an island redesign with focus pause (11 Dec, see PHASES.md). The window's home is now Lumi's room, offline (`ui/room/`, built by `design/make_room.py`).
- **Active topic:** completed local 1.2.0 Windows installer: `installer/Output/LumiIsland-Setup-1.2.0.exe` (63,812,039 bytes, SHA-256 `2f497ed38a7b0554c15ac9a5e1105408a95f94424457bf7b306e198483551b5f`), rebuilt by Claude Code with everything in the commit; checksum and release notes alongside it. Packaged checks passed and the built app starts with a throwaway profile. Everyday use of the new features is still untested. Current source includes character, permissions, usage and practical Tools changes; live-device limitations remain recorded below.

## Phone room and gamepads (31 Dec 2026, Claude Code, not committed)

- Android app 0.4.0 (`dist/Lumi-Android-0.4.0.apk`) has everything in 0.3.0, plus the PC's own Lumi's Nook offline and the gamepad. **Only the Nook belongs on the phone, not the other worlds** (user's decision). Details in `PHASES.md`.
- PC side: `lumi/pads.py`, `ui/app-pads.js`, `ui/pad/`, `ui/party/`. The released 1.4.0 lacks these: run from source to play. Before a Windows release, put `websockets` in `.runtime`.
- Next: the user tries it on the A54.

## Phone island (31 Dec 2026, Claude Code)

- 1 Jan 2027: goals and crypto cards added (see PHASES.md), installed on the A54; the user says they work.
- 1 Jan 2027: skins in the pill, built into `dist/Lumi-Android-0.4.0.apk`, installed on the A54; the user says they work.
- Committed 1 Jan 2027 on `release-1.1.1` as 9aade6e, with the 0.4.0 Nook and gamepad work; not pushed. Older "not committed" notes about these are out of date.

- 1 Jan 2027: more emotions installed on the A54 (0.4.0); the user says they work.
- 1 Jan 2027: Lumi reacts to the phone (`Face.java`); 0.4.0 with this is on the user's A54.
- Later the same day: live cards (calls, timers, directions, downloads, messages, charging) and quick controls, installed on the A54. See `PHASES.md`.
- Android app 0.3.0 now has a Dynamic Island around the camera with Lumi in it and a music player. APK: `dist/Lumi-Android-0.3.0.apk`. Installed on the user's Samsung A54 over USB and the island appears and the user says music works. Play Protect blocks installing it from a download: settle this before putting the APK on a release. Details in `PHASES.md`.

## Feature film (28 Dec 2026, Claude Code, not committed)

- A 64-second looping film of every feature, in `design/feature-film/`, following `design/lumi-every-feature-video-prompt.md`. Built one section at a time, each shown to the user. **All 7 sections (bars 1 to 32) are built**. The full-quality film (`lumi-every-feature.mp4`) and a cut per section (`cuts/`) are made. A version 15% slower is beside it (`lumi-every-feature-slower.mp4`, `cuts-slower/`), made with `SLOW=1.15`. Next: a README and the coverage list. The 3D footage is not in the project: make it with `node worlds.mjs film <folder>` and set `FOOTAGE` to that folder for `render.mjs`. Keep the footage outside the project. Names declared at the top of a section file are shared by all of them, so don't reuse one. The user asked to stop after each section. Details in `PHASES.md`.
- Keep `design/loop-video/` as it is: it is the earlier film.

## Release 1.4.0 (28 Dec 2026, Claude Code)

- Everything since 1.3.2, plus the Android app 0.2.0 on the same release page (user's choice). Installer `installer/Output/LumiIsland-Setup-1.4.0-Windows.exe`, notes `installer/Output/RELEASE-NOTES-v1.4.0.md`. SHA-256 values are in the notes.
- The Phone page sends people to the releases page for the newest `.apk`, so keep an APK easy to find there.
- `.runtime` had no `segno`: the packaged app could not have shown QR codes. Added, and `tests/verify_packaged_release.py` now checks for it. When `requirements.txt` changes, update `.runtime` too (Python 3.13).
- `lumi/phone_link.py`: reading and writing the encrypted socket at once dropped the phone now and then. `_Phone` now makes them take turns.
- `gh` can look signed out from the Claude app's own shell (it sees a private copy of AppData). Run it in the Terminal panel.
- Details and what's untested: end of `PHASES.md`.

## Lumi in the pill (28 Dec 2026, Claude Code, in 1.4.0)

- New layout choice in Settings, "Where Lumi sits" (`lumi_layout`: `under` is the default, or `pill`). Code: `ui/island-pill.js`, `ui/island-pill.css`; `inPill()` in `ui/island.js`. Tests: `tests/island-pill.test.mjs`, `tests/test_layout.py`.
- The command bar has a mic too (Stop while Lumi is busy).
- The dashboard's day bar was replaced by a clock and what's next (`comingUp()`).
- Dark blocks during transitions fixed: anything that shrinks must wait for its click area (`holdShrink()`). See PHASES.md for one rare flash still open.
- Overlaps fixed and checked against Dynamic Island principles (`design/island-live-views.md`). Open question to the user: should the quiet pill tuck away at the screen edge?
- Next, if the user wants: creating pictures. Details and what's untested: end of `PHASES.md`.

## Lumi on mobile, connected to the PC (28 Dec 2026, Claude Code, in 1.4.0)

- Brainstorm page with a clickable mock-up and four AI-made pictures: `design/mobile/index.html`.
- Proposal: one Lumi that hops between PC and phone; pairing by QR; a relay that carries end-to-end encrypted messages; web page first, then agent approvals, Android, iPhone.
- Second round: `design/mobile/concepts.html` (three visual directions, seven ideas, research with sources). Suggested first version: a paired web page with **Lumi's window** (phone on a stand shows Lumi's room beside the PC) and **Quiet builder** (Lumi builds something during focus; nothing breaks if you stop). Claude and Codex phone apps already answer agents, so Lumi should only alert and link to them.
- **Look chosen (28 Dec 2026): All Lumi**, the whole screen is Lumi's face. Working prototype: `design/mobile/all-lumi.html` (touch, focus with Quiet builder, shelf, colours, bedtime, sample PC moments, upright and on its side). It is not connected to the PC yet. Next: the user tries it on a real phone, then pairing.
- **Android app 0.1.0 (28 Dec 2026):** the user has an Android phone. `mobile/android/` wraps the All Lumi page; build steps, tools and the signing key are in its README. File: `dist/Lumi-Android-0.1.0.apk`. The user installed it on their phone and says it works. Not on GitHub Releases or any store.
- **Connected (28 Dec 2026), Android 0.2.0:** one Lumi that hops, one focus timer, real music and agent moments. PC side: `lumi/phone_link.py`, the Phone page (`ui/app-phone.js`), `hop` in `ui/island.js`. Phone side: `Link.java`, `Scan.java`, `follow()` in `all-lumi.html`. File: `dist/Lumi-Android-0.2.0.apk`. Needs the desktop source from this tree; the released 1.3.2 has no link. Home network only; no relay (user's choice).
- The PC owns the timer while connected. The phone only sees that an agent waits, never what it asks, and can't answer it.
- **Real phone:** the user paired theirs with the PC over their own network (28 Dec 2026). Next: decide on releasing the desktop side (new installer, `cryptography` added to requirements).

## Island live views (26 Dec 2026, Claude Code, committed, not released)

- New compact and expanded island views: `ui/island-live.js`, plus edits in `ui/island.html/.css/.js`, `ui/island-tools.js`, `lumi/media.py`, `focus.py`, `reminders.py`, `system.py`, `window.py`, `api.py`. Tests: `tests/test_live_views.py`, `tests/island-live.test.mjs`.
- Follow `design/island-live-views.md` when adding a view: one accent, real data only, once-a-second steps. `#island-mini` must stay after `#island` in the HTML, and compact widths live in `COMPACT_WIDTH`, not the CSS.
- Details and what's untested: end of `PHASES.md`.

## Core app overhaul (25 Dec 2026, Claude Code, committed in 7a701de)
- **Done:** toolbox, controls, recent copies, reminders, stopwatch, notification history and previews, tray icon, talk shortcut, microphone choice, live mute, idle CPU savings. Details, figures and limits are in PHASES.md. Worlds untouched.
- New files: `lumi/{notifications,clipboard,microphone,tray}.py`, `ui/island-tools.js`, `tests/test_core_tools.py`.
- `gaze` pushes are now an eye offset in CSS px (worked out in `_watch_gaze`), not a cursor position; the page asks for them with `watch_gaze`.
- **Never `ctypes.cast` a COM pointer** (use QueryInterface): it crashed the whole app until fixed. A test guards it.
- A panel's name must not equal a push name (`clips` did; the push is now `clips_changed`).
- **Not tested:** a real spoken conversation, the talk shortcut by hand, a second monitor, sleep and wake, the installer build.
- **Already failing before this work:** `test_battle_app...test_realm_cannot_go_online_and_is_offered_on_home`.

## Battle Realm VFX stage 1 (24 Dec 2026, Claude Code, committed 25 Dec, not released)
- **Changed later that day:** impact frames were removed at the user's request (`impact.js`, `impact-rules.js`, setting, sound and two tests are gone; 13 battle tests pass). Effekseer 1.80.8 is now in (`vendor/effekseer.*`, `effects/`, `js/efx.js`; CSP `connect-src 'self'`). All Ember moves use it now (the user approved the Solar Burst trial); `paint.js` is deleted. Other fighters are unchanged. Waiting on the user to play it. Phone site not rebuilt. Effekseer effects that are not set to follow their parent keep the place and size they had when spawned. Stills: `design/effekseer/`. Notes below about impact frames are out of date.
- **Frost done too (24 Dec):** `js/frost.js` (3D crystals and shards) plus `effects/{water,splash,snow}`; all Ember and Frost moves are now out of the glow-dot system. Speed about level with the last commit but noisy, and one run had 133 ms frames in Frozen Horizon. Low, phone and hand play not checked. Stills: `design/effekseer/frost-*.jpg`.
- **Volt done too (24 Dec):** `js/volt.js` (angular 3D forks, after-images) plus `effects/thunder`. Speed level with the last commit. Low, phone and hand play not checked. Stills: `design/effekseer/volt-*.jpg`.
- **Nova done too (24 Dec):** `js/nova.js` (3D stars, rings, rocks) plus `effects/nova`. Supernova runs about 1.5 fps under the last commit on average. Low, phone and hand play not checked. Stills: `design/effekseer/nova-*.jpg`.
- **Verdant done too (24 Dec):** `js/verdant.js` (ribbons, leaves, lotus, trees) plus `effects/grove`. Speed level with the last commit. Low, phone and hand play not checked. Stills: `design/effekseer/verdant-*.jpg`.
- **Shadow done too (24 Dec):** `js/shadow.js` (ink strokes, tears, dark arena and black sun). Also fixed Eclipse leaving the arena iced for the rest of the match (`sim.js`, new test). All six fighters now have their own effects. Low, phone and hand play not checked. Stills: `design/effekseer/shadow-*.jpg`.
- **Lumen Lumi added (24 Dec):** seventh fighter (`light`), `js/lumen.js`, power 1.1. Stage 2 is complete. Sounds not heard by ear; Low, phone and hand play not checked. Next in the brief: stage 3 (power combos). Stills: `design/effekseer/lumen-*.jpg`.
- **Stage 3, power combos (24 Dec):** done, see PHASES.md. Routes are `ROUTES` in `js/data.js`; `routePress` in `js/ai.js` plays them (rival and tests). Watch for a black screen (seen once in a capture run, not reproduced). Timing by hand, sounds, Low and a real phone not checked. 
- **Stage 4, selection, skins, performances, versus screen (25 Dec):** done, see PHASES.md. Skins in `js/battle-skins.js`, floor circle, poses timing and portraits in `js/stage.js`. Stills `design/effekseer/stage4-*.jpg`. Next: stage 5 (three creatures; body size moves into fighter data). The phone site has not been rebuilt since stage 1.

- **Stage 5, creatures (25 Dec, uncommitted):** Gargoyle, Dragon and Abyss Beast are in, see PHASES.md. `js/dragon/` is generated: edit `ui/dragons/js/` and run `design/make_battle_dragon.py`. Next: stage 6 (one giant boss), which needs a short plan approved by the user first. Uncommitted changes under `ui/winter/` are another session's work: leave them out of a Battle commit. The phone site has not been rebuilt since stage 1.
- **Creature redesign and arenas (25 Dec, uncommitted):** new Gargoyle and Abyss Beast, richer Dragon, four arenas (`js/arena.js`, `js/arena-themes.js`, `js/textures.js`), see PHASES.md. Open: under the 60 fps target (two creatures about 47 on Auto, 25 to 34 fixed at Medium), and a 1 to 2 s pause on the first visit to an arena. When adding a still mesh that must move later, list it in the `weld(...)` keep set or it freezes (this once removed the Abyss Beast's tentacles).
- **Next evolution (26 Dec):** plan `design/lumi-next-evolution-plan.md`. Stages 0-8 built; 0-7 are in commit 2462dc1, stage 8 in the commit after it (see PHASES.md): flight, Sky (Frostpeak), flooded Ruins, falling floor (Colosseum), open air (Sanctum), three bosses. Stage 5 is the Gate Warden boss (`js/boss.js`, `js/boss-view.js`, menu button "Boss: Gate Warden"). Stage 6 is the Stone Colossus (`js/colossus.js`, `js/colossus-view.js`, button "Boss: Stone Colossus"). Stage 7 is the Tide Serpent (`js/serpent.js`, `js/serpent-view.js`; `js/colossus.js` runs both giants from a spec). 63/63 battle tests. Stage 8 (polish) added giants' music and sounds and a Serpent draw-call cut. **Open:** on mains (28 Dec) no slowdown from the plan, but real fights run 29-49 fps, not 60 (idle training holds 57-60); Volt Lumi weak and Dragon strong in computer matches; user has not played stages 1-8.


- **Done:** Ember's moves rebuilt with painted flame shapes, new Solar Burst, impact frames with a Full/Soft/Off setting, new sounds. Details in `PHASES.md`. Files: `ui/battle/js/{paint,ember,impact,impact-rules}.js` (new) and edits to `main.js`, `fx.js`, `audio.js`, `data.js` (Solar Burst camera), `camera.js`, `lumi-model.js` (sun pose), `index.html`, `battle.css`, `tests/battle.test.mjs`. `lumi-model.js` also holds Aqua's uncommitted `parts` export.
- **Tested:** battle tests 15/15; every move captured in a real window; speed compared with the last commit.
- **Not done:** sounds unheard, Low/phone unseen, occasional first-ultimate hitch.
- **Next:** wait for the user to approve the look (stills in `design/impact-frames/`). Only then stages 2 to 6 of their brief; stage 6 needs a short plan approved first. Ask before committing, pushing or redeploying the phone site.

## Living room interactions (23 Dec 2026, Claude Code, committed, not released)

- Phases 1 to 3 of the user's living-room brief: `design/room-interaction-audit.md`, `design/prototype/js/nook-{act,things,desk}.js` (copied by `make_room.py`). Details and gaps in PHASES.md. Phase 4 is built too (`nook-toys.js`: throwable toys, desk drawer). Phase 5 is built (`nook-feel.js`: visible moods, contextual behaviour). Phase 6 is built (`nook-decor.js`: Decorate button with themes, movable decorations, three layouts, weather). Phase 7 is built (`nook-secret.js`: nine secrets with clues). Phase 8 is built (`nook-sound.js`, `nook-polish.js`: Sound button with separate levels, room sounds, light and shade, Centre view; `core.js` tone() has channel levels). Phase 9 (saves and QA) is done: see PHASES.md. Left: play it by hand, listen to the sounds, check frame rate on a quiet machine. Committed, not pushed.

## Coucou: what we may use

- **Never use** the names "Coucou" or "Mochi", their character, animations, icons, sounds, images or videos. Their asset licence reserves these.
- Their code is MIT (reuse needs their notice), but write our own. Build features in Lumi's own design and wording.
- The comparison used their README, releases, licence files and first page of open issues. Coucou was not run.

## Battle Realm (22 Dec 2026, Claude Code, committed and pushed to `release-1.1.1` (cf57ff9), not merged or released)

- **What:** the user's Battle Realm brief. Phases 1-3 are built (six fighters, 3D skins and wardrobe, animated selection, move demos): `ui/battle/`, plan in `design/battle-realm.md`, details and testing in `PHASES.md`.
- **Run it:** Worlds > Battle Realm, or the `lumi-battle` preview and open `/battle/index.html`. Tests: `node --test tests/battle.test.mjs`.
- **Next:** the user plays it and says how it feels; then Phase 4 (open region). The user chose built-in effects over Effekseer for now.
- **Wardrobe changes:** run `python design/make_battle_wardrobe.py` (a test fails until you do).
- **Keep:** the island world stays soft and never-fail; health and knock outs exist only in the realm.

- **Evolution prompt written (24 Dec 2026, nothing built):** `design/lumi-battle-evolution-prompt.md`: new effects, power combos, skins, selection screen, creatures and a boss, in six stages.

- **Phone controls, second pass (31 Dec 2026, Claude Code):** new button arcs, Lock button, follow stick and phone minimap (`touch.js`, `battle.css`, `input.js`; PHASES.md). Untried on a real phone. The web copy on `lumi-battle-arena` still needs uploading: the Netlify connectors cannot reach that project.
- **Phone play (23 Dec 2026, deployed; 47375aa, merged into `main` by PR #14 (25b30a1), not released):** "Play on phone" shows a QR code for https://lumi-battle-arena.netlify.app (Netlify project `lumi-battle-arena`). After changing `ui/battle/`, run `python design/make_phone_site.py` and redeploy (ask the user first). Needs `segno`. Waiting for the user to try it on a real phone.

## Aqua Adventures (23 Dec 2026, Claude Code, not committed)

- A swimming world in `ui/aqua/`, opened from Worlds. Phases 1 (plan), 2 (movement prototype), 3 (Coral Kingdom), 4 (discovery: people, errands, treasure, journal) and 5 (boat, submarine, tools) of 8 are built. Phase 6 (other regions, one at a time) has three regions, Sunken Atlantis, the Crystal Caves and Tropical Paradise; three are left. Plan: `design/aqua-adventures.md`; changes, tests and gaps: `PHASES.md`.
- **Test:** `node --test tests/aqua.test.mjs`, `python -m unittest tests.test_aqua_app`. Preview: serve `ui/` and open `/aqua/index.html`; `aquaDebug.step(seconds, {y: 1})` plays without waiting. The Claude browser pane caps animation at 30 fps, so measure speed in the real window.
- **Rules:** soft and never-fail, no air meter, no damage. Movement constants are in `js/swimmer.js`, the seabed and objects in `js/world.js`, animals in `js/life.js`, the kingdom's drawing in `js/kingdom.js`, how the boat and submarine move in `js/craft.js`, their drawing, the lighthouse island and the trench in `js/harbour.js`. Atlantis: what stands there in `js/city.js`, its drawing in `js/atlantis.js`. Crystal Caves: rock, puzzles and finds in `js/caves.js`, drawing in `js/crystals.js`; `uGlows` in `js/sea.js` holds the six lights that colour the rock. Tropical Paradise: huts, lanterns, animals and the fishing rules in `js/tropics.js`, drawing in `js/islands.js`; its land is in `js/world.js`. People, errands, finds and creature entries are data in `js/story.js`; what has happened is one list of words in the save (`log`), and `clean()` drops words it does not know. In shaders use `uEye`, never `cameraPosition`; no Three.js sprites (our water code breaks them).
- **Look (visual evolution, 23 Dec 2026):** `js/surface.js` gives a material its surface with `skin(material, KIND)` or `beast(material, n)`; `js/flora.js` grows corals and plants, `js/fishes.js` draws every fish, `js/reeflife.js` (no browser needed) decides what small animals do and `js/creatures.js` draws them. Each extra kind of material costs opening time. Pictures: `design/aqua-evolution/`.
- **Next:** the user plays it and says how the swimming feels. Tune that first, then the next region of phase 6: Abyss, Skywater or Forgotten Ocean. Speed: Tropical Paradise adds no drawing work to older places, the new look does; repeat the timing on mains power (speed check in `PHASES.md`).

## Dragon Realms (23 Dec 2026, Claude Code, not committed)

- A new dragon world in `ui/dragons/`, opened from Worlds; the old Dragon World is untouched. The user's master brief has 9 phases; 1 (plan, `design/dragon-realms.md`) and 2 (one living dragon, Kindle) are built. Details and gaps in `PHASES.md`.
- **Test:** `node --test tests/dragons.test.mjs`, `python -m unittest tests.test_dragons_app`. Preview: serve `ui/`, open `/dragons/index.html`; `dragonDebug.step(seconds)` plays, `dragonDebug.shot(yaw, dist, height)` looks at the model.
- **Rules:** soft and never-fail. Behaviour in `js/sim.js` (no drawing), species data in `js/species.js`, rig in `js/dragon.js`.
- **Kindle redesigned** (realistic, Elden Ring mood, original): one surface from `js/sculpt.js`, shader scales in `js/hide.js`. About 50 fps in the small window. Walk, run and petting not yet looked at with the new body.
- **Glade darkened** to a misty dusk (`js/scenery.js`). Re-check speed on a quiet PC.
- **Phase 3 built** (egg in the ruin, nest, hatchling, Bonded and Best companion). 16 dragon tests. Details in `PHASES.md`.
- **Phase 4 built** (riding and flight: `js/flight.js`, Jolt in `js/sky.js`, sky embers). 22 dragon tests.
- **Phase 5 built** (Emberfall: `js/emberfall.js`, rings, keeper, three braziers, Elder, G to breathe flame). 25 dragon tests.
- **Phase 6 built** (abilities: gust H, flame G, leaf drifts, lanterns, wisp dance, journal J). 29 dragon tests.
- **Phase 7 built** (Sanctuary: `js/sanctuary*.js`, arch, furnishing, scales, Bramble) plus speed work. 35 dragon tests.
- **Phase 8, first part, built** (Frostfang: `js/frost-view.js`, blue ring, seals, Rime the Frostscale). 38 dragon tests.
- **Phase 8, second part, built** (Verdant Wildlands: `js/wild-view.js`, gold ring, buds, Fern). 40 dragon tests.
- **Visual evolution done** (`design/dragon-evolution/`): new surfaces, plants, skies, dragon skin, wings and traces.
- **Phase 8, third part, built** (Stormreach: `js/storm-view.js`, violet ring, beacons, Volt). 42 dragon tests.
- **Next:** the user plays it through by hand before more lands are added.

## Winterlight Realms: complete, and on the web (25 Dec 2026, Claude Code)

- All nine places, the story, the ending, postcards, gift links and phone controls are built. The village and sleigh came in commit 7a701de, the rest in the commit after it on `release-1.1.1` (not pushed).
- **Web copy: https://winterlight-realms.pages.dev** (Cloudflare Pages, project `winterlight-realms`, the user's PERSONAL account; the Cloudflare connector in the app is a work account, never use it for this). After changing the game: `python design/make_winter_site.py`, copy `design/netlify-winter` out of the repo, then `npx wrangler pages deploy <copy> --project-name winterlight-realms --branch main`. Ask before deploying again. A first project, `lumi-winterlight`, is left over: its address does not open from the user's network, so do not share it.
- The old link, https://lumi-winterlight.netlify.app, still opens an earlier version; Netlify refuses deploys (account credits used up).
- **Guidance for newcomers and "Credits and support" (25 Dec, not committed, live):** `js/guide.js`, `js/boot.js`, `js/thanks.js`, `js/full.js` (full screen).
- Tests: `node --test tests/winter*.test.mjs`. The user has seen it full screen on their phone; speed needs measuring on mains power. Details and gaps in `PHASES.md`.

## Winterlight Realms, first part (23 Dec 2026, Claude Code, committed in 7a701de)

- A Christmas world in `ui/winter/`, opened from Worlds. Of the brief's 8 phases, 1 (plan, `design/winterlight-realms.md`) and 2 (Evergreen Village) are built, with parts of 3 and 4. Materials as built: `design/winterlight-materials.md`. Details and gaps in `PHASES.md`.
- **Sleigh (phase 4, 23 Dec):** track shape in `js/run.js`, Jolt body in `js/sleigh.js` (loaded only near the sleigh), drawing in `js/track.js`. Pull, grip and turning are the constants in `step()` in `sleigh.js`; lantern places are `GATES` in `run.js`. The user says it feels good: leave the handling alone. **Next:** Frostpine Forest, if the user agrees.
- **Test:** `node --test tests/winter.test.mjs tests/winter-sleigh.test.mjs`, `python -m unittest tests.test_winter_app`. Preview: serve `ui/`, open `/winter/index.html`; `winterDebug.step(seconds, input)` plays, `winterDebug.place(x, z, yaw)` moves Lumi, `winterDebug.shot(eye, look, clock)` frames a picture.
- **Rules:** soft and never-fail. `world.js`, `story.js`, `save.js` and `sim.js` do not draw and are tested with Node. Keep the materials sheet true to the code.
- **Next:** the user plays it and says how it feels. Speed pass done (needles, shadows, start-up; see `PHASES.md`), still to be measured on mains power. Then the sleigh (Jolt) or Frostpine Forest.

## Backlog (in recommended order)

| # | Improvement | Today | Effort | Status |
|---|---|---|---|---|
| 1 | Allow or Deny agent requests from the island (Claude Code hooks first) | Shows steps only | Large | Built; live app check pending |
| 2 | "Waiting for you" state when an agent is blocked (needs 1) | Tools pending-request state | Small after 1 | Built for supported hook requests; live check pending |
| 3 | Notice when a new release is out | No update check found | Small | Not started |
| 4 | Lines added/removed on edit steps, tap to see the change | File name only | Medium | Not started |
| 5 | Drop a file on Lumi to ask about it or give it to an agent | Local preview and explicit AI action | Medium | File help built; agent attachment not implemented |
| 6 | Jump to the agent's terminal from its card | Tools opens a new resume terminal | Medium | Resume built; existing-terminal activation not implemented/live launch untested |
| 7 | Hold a key to dictate into any app | Optional Ctrl+Alt+D, preview then insert/copy | Medium to large | Built; real mic/insertion acceptance pending |

**Requirements for 1:** off by default; back up the user's Claude Code settings; show the change before writing it; if Lumi is closed, the hook must return at once so Claude Code is never blocked. Check the current hook documentation before building.

### More ideas (suggested 8 Dec; user selected item 8)

| # | Idea | Effort | Note |
|---|---|---|---|
| 8 | Usage meter for Claude Code and Codex: how much of the limit is left and when it resets; offer to update this handoff when it runs low | Medium | Built; Codex live local snapshots checked. Claude collector needs user setup; real UI check pending. |
| 9 | Drag Lumi off the island to sit on the desktop | Medium to large | |
| 10 | Answer an agent's multiple-choice questions on the island, also by keyboard (builds on 1) | Medium after 1 | Built for Claude hook questions; live setup pending |
| 11 | Recent copies list, skipping passwords; off by default | Medium | |
| 12 | GitHub status: review requests and failed CI | Medium | |
| 13 | Demo mode with sample data, nothing saved, for videos and screenshots | Small to medium | |
| 14 | Your own sound files in a folder | Small | |

Lumi already has: eyes following the pointer, dancing to music, weekly recap, share card, seasonal skins.

### Smoothness ideas (Claude Code, from Coucou's changelog and PRs; not measured on Lumi, not started)

- Measure first: time `update_hit_areas`' paint, and CPU when idle, hidden, dancing and expanding. The code notes a paint takes tens of ms.
- During the island's width/height transition (`ui/island.css:61`), paint a hit shape inside both start and end size once, instead of tracking every frame (`trackHitAreas` in `ui/island.js`).
- Idle CPU: check that looping animations stop when nothing shows them; consider slower polling while hidden.
- Test 100/125/150% scaling, moving between monitors, a top taskbar, and sleep/wake.
- Lumi already pauses animations when hidden or resting and respects reduced motion.

Don't chase Coucou's mail, crypto, payments or background agents. Lumi's strengths are the pet, focus and reminders.

## Log (newest first)

- **28 Dec 2026, Claude Code: looping video made, now 28 seconds.** `design/loop-video/lumi-loop.mp4` (1440 square, 60 fps); the first 14-second cut is `lumi-loop-14s.mp4`. Built from `design/lumi-loop-video-prompt.md`. Song: "Electro Dreams" by Arulo, Mixkit free licence (social and online ads yes; TV, radio and games no). How to remake it: `design/loop-video/README.md`. Nobody has listened to the mix yet. Not committed or published.
- **28 Dec 2026, Claude Code: Aqua Adventures, remaining regions, sky and weather, phone controls.** Everything planned is built, not committed. 73 Aqua tests pass. Still about 15% slower than before in a real window; measure again on a quiet, plugged-in laptop. Not played by hand, not tried on a real phone, sound not heard. Details at the end of `PHASES.md`.
- **23 Dec 2026, Claude Code: Aqua Adventures visual evolution.** New surfaces, light, corals, fish bodies and small reef animals in the same world. 61 Aqua, 19 other Node and 70 Python tests pass. Costs about a fifth of the frame rate in the village and 4 seconds at opening. Not committed.
- **23 Dec 2026, Claude Code: living room phase 9.** Swept all actions, 850 random operations, world switching and broken saves; fixed a sprite leak. 111 Node and 70 Python tests pass. Real-window fps too noisy to judge; new room draws about 325 calls a frame against 80 to 190 released. Committed 24 Dec.
- **23 Dec 2026, Claude Code: Aqua Adventures phase 6, third region, Tropical Paradise.** Islands with a village, waterfall, hidden lagoon, ribbon fishing, three people and four errands. 57 Aqua, 19 battle and character, and 70 Python tests pass; 40 to 60 fps there in a real window (Medium). Not played by hand, sound not heard. Not committed. Details in PHASES.md.
- **23 Dec 2026, Claude Code: Winterlight sleigh.** Rideable sleigh with Jolt physics, a hill track round the village and a seven-lantern run. 19 Winterlight Node tests and all Python tests pass; no slowdown measured. The user says it feels good; sound not confirmed. Not committed. Details in PHASES.md.
- **23 Dec 2026, Claude Code: Winterlight speed pass.** Cheaper needles, shadows and mirror taking turns, shaders built side by side. On battery: square 19 to 25 fps, pond 16.5 to 20, first start 12 to 7.5 s. All tests pass. Not measured on mains power. Not committed.
- **23 Dec 2026, Claude Code: Winterlight Realms phases 1 and 2.** Plan and a playable Christmas village with two quests. 81 Node tests and all Python tests pass; 27 to 60 fps at Medium in a small real window, slowest on the pond. Not played by hand, sound not heard. Not committed. Details in PHASES.md.
- **23 Dec 2026, Claude Code: Aqua Adventures phase 6, second region, Crystal Caves.** A hollow hill in the west with real caves, a lake with air above it, two light puzzles, five rare crystals and a treasure room. 50 Aqua, 19 battle and character, and 69 Python tests pass; 49 to 60 fps there in a real window (Medium), reopening checked. Not played by hand, sound not heard. Not committed. Details in PHASES.md.
- **23 Dec 2026, Claude Code: living room phase 8.** Sound button with separate levels (the app had no visible sound switch), room sounds, window light, shade, see-through Lumi, Centre view. 73 Node and 63 Python tests pass; 51 to 57 fps in a real window. Sounds not listened to. Committed 24 Dec.
- **23 Dec 2026, Claude Code: Aqua Adventures phase 6, first region, Sunken Atlantis.** A drowned city with three people, three errands and four kinds of puzzle. 45 Aqua, 19 other Node and 63 Python tests pass; 44 to 60 fps there in a real window (Medium), reopening checked. Not played by hand, sound not heard. Not committed. Details in PHASES.md.
- **23 Dec 2026, Claude Code: living room phase 7.** Nine secrets and object combinations with clues. 68 Node and 63 Python tests pass. Real-window fps was noisy (31 to 52, with or without the new file); recheck on a quiet machine. Not played by hand, sound not heard. Committed 24 Dec.
- **23 Dec 2026, Claude Code: living room phase 6.** Themes, eight placeable things, three layouts and weather. Fixed the phase 4 id clash that lost the bookshelf's Read action. 68 Node and 63 Python tests pass; 54 fps in a real window. Not played by hand, sound not heard. Committed 24 Dec.
- **23 Dec 2026, Claude Code: living room phase 5.** Visible moods and things Lumi does about the room; player input takes them back. Fixed the released "peek" wander opening menus by itself. 68 Node and 63 Python tests pass; 53 to 57 fps in a real window. Not watched at normal pace, sound not heard. Committed 24 Dec.
- **23 Dec 2026, Claude Code: living room phase 4.** Toys to drag and throw, a desk drawer with a marble. Own small physics, not Jolt. 68 Node and Python tests pass. Not played by hand, sound not heard. Committed 24 Dec.
- **23 Dec 2026, Claude Code: living room phases 1 to 3.** Object menus, furniture interactions, a desk corner, mirror reflection, aquarium. 68 Node and 63 Python tests pass; about 54.6 fps in a real window, same as before. Not played by hand, sound not heard. Committed 24 Dec.
- **23 Dec 2026, Claude Code: Dragon Realms phases 1 and 2.** Plan, a glade and one dragon to befriend. 68 Node and 63 Python tests pass; about 54 fps in a small real window. Not played by hand, sound not heard. Not committed. Another session was editing room/nook files in this folder at the same time.
- **23 Dec 2026, Claude Code: Aqua Adventures phase 5, boat, submarine and tools.** A boat to a lighthouse island, a submarine for a deep trench, a coin finder and a scooter, four more errands. 59 Python and 59 Node tests pass; speed (Medium) and reopening checked in a real window. Not played by hand, sound not heard. Not committed.
- **23 Dec 2026, Claude Code: Aqua Adventures phase 4, discovery.** Ten people to talk to, six errands, buried treasure, a door puzzle, a journal with a map. 59 Python and 51 Node tests pass; speed and reopening checked in a real window. Not played by hand, sound not heard. Not committed.
- **23 Dec 2026, Claude Code: Aqua Adventures phase 3, Coral Kingdom.** A second region with a village, turtles to ride, coral to wake and a hidden room. Water haze and Auto graphics fixed. 59 Python and 43 Node tests pass; speed measured in a real window (Medium mostly 50 to 60 fps). Not played by hand, sound not heard. Not committed.
- **22 Dec 2026, Claude Code: Aqua Adventures phases 1 and 2.** Plan plus a playable swimming prototype, opened from Worlds. 59 Python and 32 Node tests pass; checked in a real window with stand-in data. Not played by hand, sound not heard, Auto graphics 50 to 58 fps here. Not committed.
- **22 Dec 2026, Claude Code: Worlds grid on Home (layout B, user's choice).** All eight worlds open from a new "Worlds" tab. Tested in the browser and a real window with stand-in data; world activities not played through. Details in PHASES.md. Committed and pushed to `release-1.1.1` (cebb94f), merged into `main` by PR #13 (65d223a), not released.
- **22 Dec 2026, Claude Code: room experience upgrade, committed (6a355b9) and pushed to `release-1.1.1`, merged into `main` by PR #12 (db9ebde); not released.** Try-on no longer covers Lumi; docked wardrobe with saved looks; eight room lights; materials and soft shadows; lamp, habit plant, bookshelf. New `design/prototype/js/nook-{frame,light,home}.js`, copied to `ui/room` by `design/make_room.py`. Details, tests and roadmap in PHASES.md. Version is still 1.3.2; not released, installer not rebuilt.
- **12 Dec 2026, Claude Code: locks now say how to unlock (1.3.2).** User: locked clothes are fine, but nothing said why, so the Wearing list looked broken. (An earlier 'all free' change was made after a misread and reverted.) Panel (`ui/settings.js`): each locked item and move shows the points still needed, with a line saying how to earn them. Room tray (`design/prototype/js/nook-wardrobe.js`, copied by `make_room.py`): 'Unlock N ★' instead of 'Buy', the shortfall, and how stars are earned (`window.wardEarn` in `app-room.js`); zero-cost items say 'Free'. **Tested:** texts read in the real window with throwaway data. Installer `installer/Output/LumiIsland-Setup-1.3.2-Windows.exe` (64,250,759 bytes, SHA-256 `ef678adbd279f010dc23d5cfb734c813bc0886cb3d94dbf43d4d8241a2bed713`); packaged check passes; installer itself not run. Published as release `v1.3.2` on 12 Dec at the user's request.
- **11 Dec 2026, Claude Code: 1.3.1 published at the user's request.** Commit 8973fe9 pushed to `release-1.1.1` (not merged into `main`; no PR opened). Release `v1.3.1` is Latest, tagged on 8973fe9, with the installer; GitHub's digest matches the SHA-256 below. Notes in `installer/Output/RELEASE-NOTES-v1.3.1.md`. `main` still lacks 1.3.1 until the branch is merged.
- **11 Dec 2026, Claude Code: 1.3.1 built.** Version 1.3.1 in `lumi/config.py`, `installer/LumiIsland.iss`, README. Includes: eyes follow the cursor, wardrobe tray no longer covers Lumi, one-instance guard, window fits the screen, slower-room-start tolerance and a reason in the failure message. Installer `installer/Output/LumiIsland-Setup-1.3.1-Windows.exe` (64,254,290 bytes, SHA-256 `4b912c85a9787d3c29de2f1ad68ebca8e24f630b7257165768268d7d89567576`). **Build note:** use `py -3.13` for `installer/build_release.py` (`python` is now 3.15 and `.runtime` is 3.13); Inno Setup at `%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe`. **Tested:** `tests/verify_packaged_release.py` passes for 1.3.1; bundled UI files match source. **Not tested:** the installer run, the packaged window (the one-instance guard would exit if the installed Lumi is running), Avast. Not committed or published.
- **11 Dec 2026, Claude Code: pre-1.3.1 check.** **Tested:** 49 Python (after `pip install pypdf`) + 6 Node tests pass; native character check, native Tools check (18 pages) pass; real cursor moves change Lumi's eyes; room loads in the real window; Mirror tray keeps Lumi visible natively. **Found and fixed:** (1) the Lumi window was fixed at 1040x740, taller than a 1080p screen at 150% scaling, so its bottom (action bar, trays) sat off screen: `_fit_to_screen` in `lumi/window.py` now shrinks it to the work area; (2) room start gave up after 15 s and removed the frame, likely what the user's Avast-scanned first run hit (their `room.json` shows the room ran at least once): now it shows a 'taking a while' note and waits 90 s more. **Not tested:** the packaged exe, Avast behaviour, other DPI/monitors, mic/AI/Outlook live paths. Installed copy's room files match source (line endings aside). Version still 1.3.0 in `lumi/config.py` and the .iss; not committed.
- **11 Dec 2026, Claude Code: installed v1.3.0 problems (user report with screenshot).** Seen: two islands stacked, the room page saying 'couldn't open', and a blue box labelled 'Avast CyberCapture' (that box is Avast's own scan of the unsigned exe, not Lumi). Two islands: there was no single-instance guard; added a named mutex in `island7.py` (frozen and source use different names; second launch exits silently). Room: cause **not found**, not reproduced (works from source in a browser and per earlier native checks); suspects are Avast sandboxing the first run or no WebGL. The failure message now says why (`app-room.js` checks WebGL, `app-home.js` shows it). Mutex tested with two processes only; nothing run in the real window; installer not rebuilt (needs 1.3.1 or a re-release), not committed.
- **11 Dec 2026, Claude Code: eyes follow the cursor anywhere.** User reported Lumi's eyes did not follow the mouse. Cause: the island window is click-through, so `mousemove` in `ui/island.js` only fires over its own shapes. Added `_watch_gaze` in `lumi/window.py` (polls `GetCursorPos` every 80 ms, pushes `gaze` with window-pixel coordinates only when the cursor moved) and a `gaze` case in `updateState` that calls the new `lookToward()`; it skips when hidden, resting, a glance is playing or Lumi is not `mood-idle`. **Checked:** syntax, 6 Node + 48 of 49 Python tests (the one error is missing `pypdf` in this Python). **Not checked in the real window**; installer not rebuilt, not committed.
- **11 Dec 2026, Claude Code: wardrobe tray covered Lumi.** The Mirror tray (`#nkWd` in `nook-wardrobe.js`) sat over Lumi in the short app window. Added `nwLift()`: sets `CAM.voT` (the room's view offset, as the avatar and feelings panels do) to lift Lumi above the tray, and re-runs when the tray grows for 'Trying ...'. Edited `design/prototype/js/nook-wardrobe.js`, then `python design/make_room.py` copied it to `ui/room`. **Checked** in a browser at 1024x768: Lumi fully visible with and without a try-on. **Not checked** in the native window or at very small heights; installer not rebuilt, not committed. Offline: the room and window need no internet; only weather, currency, speech-to-text and cloud AI do (see lumi/weather.py, practical.py).
- **22 Dec 2026, Claude Code: Higgsfield anime draft.** Connected the Higgsfield MCP (free plan, 10 credits). Made an 8 s 480p draft "Lumi wakes up" (Kling 4.5 from a start frame I drew from the model sheet, because GPT Image needs a paid plan): `video/higgsfield/lumi-wake-draft-480p.mp4`. Cost 8 credits, 2 left. Checked by frame contact sheet (no mouth/limbs, eyes open, push-in to glinting eyes); sound not heard. Final 1080p would cost 20 more credits and was not run. Nothing committed or posted.
- **11 Dec 2026, Claude Code: voice-over.** Added narration (local Kokoro `af_heart`) to the 60 s, 15 s and vertical films: `video/launch13/make_voice.py`, then `make_audio.py` writes `mix-*-vo.wav`. Earlier sound kept as `video/renders/*-no-voice.mp4`; silent captioned copies unchanged. Checked by speech recognition and loudness (-13.3 LUFS), not by ear.
- **11 Dec 2026, Claude Code: launch campaign videos.** Built from the user's pasted brief in `video/launch13/` (git ignores `video/`): `film.js` (one clock, 60 s hero, own 15 s edit, own vertical layout, caption variant), `rig.js` (the app's face and `lumi-skins.js` art), `make_audio.py` (original music and sounds in code), `tools/capture_room.mjs` (films the real `ui/room` through headless Edge), `thumbs.html`. Rebuild: `python make_audio.py`, then `bash render.sh` (HyperFrames 0.8.223). Outputs in `video/renders/lumi-launch-*`. Kept accurate where the brief differed from the app: Lumi is peach and sits under the island, no limbs or grabbing on the island, no reading glasses during focus. **Checked:** all six MP4s have the right size and length, about -13.7 LUFS; frames looked at. Nobody has listened to the sound or watched it at full speed yet; not committed or published.
- **11 Dec 2026, Claude Code: launch video prompt.** Wrote `design/lumi-launch-video-prompt.md`: a paste-ready brief for a 60 s cinematic launch film (plus 15 s and 9:16 cuts) with shot list, micro-animations, sound design, brand palette and accuracy rules. No video rendered. Existing video projects live in `video/` (e.g. `video/launch`).

- **11 Dec 2026, Claude Code: launch audit.** Baseline 46 Python + 6 Node tests pass; no secrets tracked; outside text escaped; approval endpoint token-checked. Fixed: misleading 'nothing is sent' note in About, duplicate `frame-src` in app.html CSP, privacy policy said uninstall removes data (it does not). Native checks after changes: character, Tools (18 pages), About links, room: all PASS. See design/LAUNCH-AUDIT.md.

Format: `### date, agent`, then **Done**, **Tested**, **Not done / problems**, **Next**.

### 10 Dec 2026, Claude Code: spacing fixes, Google Meet and unread Gmail
- **Done:** fixed the skin picker (rows stretched about 700px tall), wide-window margins, stretched form fields and Home gaps. New `lumi/google.py`: Meet meetings from the Google Calendar secret iCal address, unread Gmail sender and subject by app password; both in Credential Manager. New Email page and `email` command. Details in PHASES.md. Uncommitted.
- **Tested:** made-up calendar and inbox only (6 unit tests, real window end to end), layout audit at three window sizes, native Tools check.
- **Not done / problems:** never run against a real Google account. School/work accounts cannot use app passwords. Proper Google sign-in (OAuth) would need a Google Cloud project and Google review.
- **Next:** user connects their own calendar and Gmail; ask before committing.

### 10 Dec 2026, Claude Code: one Lumi window with picture pages
- **Done:** Tools and Settings are now one window (`ui/app.html`, `app.css`, `app-nav.js`, `lumi/app_api.py`) with a Home page and original Lumi scenes (`ui/art/`, drawn by `design/make_scenes.py`; edit the script, not the SVGs). The four old settings/toolbox HTML and CSS files are gone. Details in PHASES.md. Uncommitted with the study features.
- **Tested:** all 17 pages in the real window with throwaway data, island entry points, saving a switch, close and reopen, narrow width, native Tools check, 35 unit tests. Light theme seen only as a static render.
- **Not done / problems:** installer not rebuilt; file picker, screenshot capture and microphone not retried from the new window.
- **Next:** user looks at it; ask before committing.

### 10 Dec 2026, Claude Code: offline recall cards
- **Done:** see the same-date entry at the end of PHASES.md. Uncommitted with the quiz, deadline and pop-up work; not in the published 1.2.0.
- **Next:** ask before committing. User should try it on their own notes. Ideas discussed, not built: quiz-to-phone page, hide-the-labels diagrams, copy-paste AI bridge. Audience age (university or school) still unanswered.

### 10 Dec 2026, Claude Code: quiz me from notes
- **Done:** see the same-date entry at the end of PHASES.md. Uncommitted with the deadline and pop-up work; not in the published 1.2.0.
- **Next:** ask before committing; these three could go out as 1.3.0 after the user tries them.

### 10 Dec 2026, Claude Code: deadline countdown
- **Done:** see the same-date entry at the end of PHASES.md. Uncommitted, with the pop-up fix; not in the published 1.2.0.
- **Next:** ask before committing. "Quiz me" is the other student idea suggested.

### 10 Dec 2026, Claude Code: fewer first-run pop-ups
- **Done:** see the same-date entry at the end of PHASES.md. Uncommitted; not in the published 1.2.0.
- **Next:** student ideas the user has seen but not asked for: deadline countdown, "quiz me", clock on the resting island, hide agent items until enabled, Gemini key walkthrough.

### 10 Dec 2026, Claude Code: island quick actions and panel redesign
- **Done:** user approved the mockup. See the same-date entry at the end of PHASES.md. Installer being rebuilt.
- **Tested:** native checks and unit tests pass (details in PHASES.md). Real hotkeys, mic, AI, Outlook and cross-app insert untested.
- **Next:** user tries the island actions. Ask before committing, installing or publishing.

### 10 Dec 2026, Claude Code: hook removal, feature tests, installer rebuilt
- **Done:** Allow/Deny can now be removed from Claude Code's settings (preview and backup), and the uninstaller does it. Fixed enabling being refused for settings files with CRLF line endings, ticked answers being cleared when a second request arrived, and the weekly Codex window showing as "168 hours". Rebuilt installer, SHA-256 `fa48dcdc537193541630ca36b4669bbd2e75ba1f4c6204ded68ee8d389dbd032` (replaces earlier ones).
- **Tested:** 23 Python tests; native character and Tools checks; native Allow, Deny, long command, queued requests, questions, quit-while-pending and command-bar math with throwaway data; Settings enable/remove flow with a throwaway profile; live currency lookup; packaged checks including uninstall cleanup. Character/Tools native checks ran before the small answer and label fixes.
- **Not done / problems:** installer and installed GUI not run; no real Claude Code request; AI actions, microphone, dictation insert, text selection, screen capture, Outlook, workspace and terminal launch untested.
- **Next:** user acceptance of those. Ask before committing, installing or publishing.

### 10 Dec 2026, Claude Code: review, hook text fix, installer rebuilt
- **Done:** reviewed the permission bridge and other new code (UI and character code only in part). Fixed the Claude hook and usage collector garbling non-English text (ANSI code page instead of UTF-8). Rebuilt the 1.2.0 installer; this replaces the one in the entry below. SHA-256: `1367aeb69582b7d74a944b62948d4ce38ae4b81f1522a3724e40271c7ff10d25`.
- **Tested:** 21 Python and 6 Node tests; non-ASCII round trip through source (3.13) and the rebuilt exe; `tests/verify_packaged_release.py` passes. The new installer is about 0.56 MB smaller than the earlier one; cause not checked.
- **Not done / problems:** installer and bundled GUI not run; no live Claude Code request. Disabling Allow/Deny or uninstalling leaves the hook in `~/.claude/settings.json` (no remove action).
- **Next:** ask the user about adding hook removal; then user-device acceptance. Ask before committing, installing or publishing.

### 10 Dec 2026, Codex — local 1.2.0 installer completed
- **Done:** built `installer/Output/LumiIsland-Setup-1.2.0.exe` (64,362,777 bytes). SHA-256: `4e9f50ddcef1ee94bc97b5974a5e0a37f24347bb6cc02fed79f26f82f7a90a65`. Checksum and `RELEASE-NOTES-v1.2.0.md` are next to it. App bundle is `dist/release-1.2.0/LumiIsland`.
- **Tested:** 20 Python and six Node tests, compilation/syntax/whitespace checks. Actual frozen helper commands passed closed-Lumi fallback, a live Deny response and the Claude usage collector with disposable repo-local APPDATA. Read back bundled version/modules and compared every bundled UI file to source. Inno Setup completed successfully; installer ProductVersion is 1.2.0.
- **Not done / problems:** installer itself and normal bundled GUI startup were not run; existing installed Lumi and its settings are unchanged. Live AI/microphone/Outlook/insertion/physical-monitor limits remain. No signing, publishing or commit.
- **Next:** user can install/review the file. Ask before publishing, committing or upgrading the installed copy. Rebuild with `python installer/build_release.py`, then Inno Setup on `installer/LumiIsland.iss`; local .runtime isolates build dependencies from unrelated Python packages.

### 9 Dec 2026, Codex — 1.2.0 release file in progress
- **Done:** user requested the release file and chose 1.2.0. Updated source/installer versions and README hash example; located Inno Setup and installing PyInstaller inside `.runtime`.
- **Tested:** 20 Python tests and six Node character tests pass against current source. PyInstaller app folder built; packaged modules/version and all UI files verified. Actual frozen helper commands pass closed-Lumi fallback, live Deny response and usage snapshot tests with repo-local disposable APPDATA.
- **Not done / problems:** installer compilation/checksum in progress. Build isolated `.runtime` dependencies to avoid pulling unrelated global ML packages into the installer. No commit, install or publishing authorized/performed.
- **Next:** finish installer, calculate SHA-256 and update this log/PHASES.

### 9 Dec 2026, Codex — Codex session detection diagnosis
- **Done:** investigated the user's report of missing running Codex sessions. Source config has `agent_watch: true`; installed `%APPDATA%/Lumi Island/config.json` has `agent_watch: false`. No external setting changed.
- **Tested:** ran the source AgentManager watcher read-only against actual local logs with watching enabled: found two fresh non-helper Codex logs and produced two running sessions with nodes. Codex app index was unavailable, but the log fallback worked.
- **Not done / problems:** did not establish which copy the user currently has open or change the installed configuration. No session-detection code change was needed based on this check.
- **Next:** enable Settings > General > Show Claude Code and Codex sessions in the installed copy if that is the one in use; investigate further if it still fails with that setting on.

### 8 Dec 2026, Codex — practical tools handoff
- **Done:** finished all ten integrated initial implementations and updated README, PHASES and `design/PRACTICAL-TOOLS.md`. Preserved Lumi's artwork, existing uncommitted work and user's external settings. No commit or release.
- **Tested:** native character regression passed 23 poses, reduced motion, activity interruption, five skins at actual 60px size, CSS zoom 100/125/150% and settled native resize geometry. Re-ran native Tools smoke after the validation fixes; crop prerequisite errors are now visible and non-finite coordinates rejected. Twenty Python and six Node tests pass; JavaScript syntax and tracked diff whitespace checks pass.
- **Not done / problems:** real hardware/provider/account acceptance and manual visual/accessibility checks remain as listed below and in PHASES. CSS zoom checks are not mixed-DPI hardware validation. Installer not built; installed release unchanged.
- **Next:** user-device acceptance of optional selection/dictation, screenshot send, configured AI, classic Outlook and launch actions; fix any observed integration issues before release. Ask before any external settings write or commit/release, per rules above.

### 8 Dec 2026, Codex — practical Tools native checks
- **Done:** all ten Tools sections run in the actual pywebview app using disposable repo-local data. Added source-build usage and connection limits to README. Fixed silent frontend validation failures and non-finite crop coordinates; included tzdata assets in the installer spec (no installer built).
- **Tested:** 20 Python tests pass, including local PDF extraction, token-confirmed rename/no overwrite, mocked AI isolation, dictation preview boundary and calendar-link validation. Six Node character/state/geometry tests pass. Native Tools smoke passed all ten sections, real bridge calculations/timezones, snippet save/search/delete, workspace save/delete, daily reminder pause/resume/delete, local file preview, synthetic-image crop, agent state and Claude question inputs. No private screen/audio/calendar content sent.
- **Not done / problems:** live provider calls, microphone/transcription, cross-app selection/insertion, Outlook, actual desktop capture and terminal/workspace launching have not been exercised. Calendar is classic Outlook only; Codex question protocol is not implemented. These limitations are documented, not presented as validated integrations. No commit/release/external settings changes.
- **Next:** finish PHASES/plan validation notes, native character regression and final checks; retain live-device items for a user-device acceptance pass.

### 8 Dec 2026, Codex — practical tools started
- **Done:** user authorized all ten useful functions. Audited command bar, chat providers, hotkeys, reminders, native bridge and agent permission queue. Wrote `design/PRACTICAL-TOOLS.md` with implementation and acceptance scope.
- **Tested:** audit only; no new functions tested yet.
- **Not done / problems:** implementation in progress. Calendar needs a supported user connection; microphone, cross-app insertion and live AI need real-device checks.
- **Next:** build shared local data and recurrence/calculation foundations, then the Tools window and native integrations.

### 8 Dec 2026, Codex — practical tools implementation
- **Done:** built shared Tools window, local math/unit/timezone conversion and dated Frankfurter currency lookup, saved search/snippets, workspace previews, classic Outlook upcoming meetings/Join, recurring reminders with pause/skip/snooze, selection shortcut, capture/crop preview, file/PDF/image import and confirmed rename, hold-to-record dictation with preview/insertion, Claude question responses and safe new-terminal resume. Native features remain user initiated. Added pypdf and tzdata dependencies locally and in requirements.
- **Tested:** 14 Python tests pass; new scripts compile and parse. Covers arithmetic bounds, workspace target restrictions, save failure behavior, reminder recurrence/restart/pausing, snooze anchor, and actual loopback question-answer hook JSON with validation.
- **Not done / problems:** native Tools UI, live provider/currency/Outlook/microphone and cross-app insertion checks remain. No external settings or accounts changed. Claude question support requires reviewing/enabling the updated hook preview; Codex questions are not guessed.
- **Next:** native smoke checks, boundary tests, docs and error fixes. This entry is interim, not a release readiness claim.

### 8 Dec 2026, Codex — customer feature review
- **Done:** reviewed README, current backlog, reminders and tool capabilities from a customer perspective. Suggested task-linked focus, recurring routines, opt-in editable memory, file help, small voluntary play moments, desktop perch, and simple quiet controls. Existing focus/reminders/music/skins/gestures were treated as current features, not new proposals. Recommendations remain proposals, not implementation selections.
- **Tested:** feature/code review only; no fresh native usability session or code changes. Consulted Apple Live Activities guidance and Finch's goal documentation for supporting design principles.
- **Not done / problems:** no feature selected or built in this review; prior physical-device and sustained-performance QA remains open.
- **Next:** choose a small customer workflow to validate; task-linked focus is the recommended first experiment.

### 8 Dec 2026, Codex — finish expression/transition checks
- **Done:** traced the failed settle assertion to the normal unattended-dashboard auto-close, pinned the panel only inside the test, and checked the real settled bounds. Added an 8% geometry safety margin for the existing 7% spring overshoot so collapse paint cannot extend beyond Lumi's visible island. Existing cute-look corrections retained.
- **Tested:** six Node tests and seven Python tests pass; Python compilation, four JS syntax checks and whitespace check pass. Native checks pass for all 23 poses, corrected sleepy/smile/affectionate styling, waking interruption, voice handoff, reduced motion, five skins at 60px, CSS zoom 100/125/150%, and full hit bounds after resizing. Runtime devicePixelRatio was 1.5.
- **Performance:** repeated 3-second expansion samples used 20 paints versus the initial 52. CPU varied from about 62% to 132% of one core and paint p95 from 49 to 161 ms, so there is no stable speed claim. Hidden samples were near zero CPU. Final snapshot is `.runtime/character-qa/performance.json`; these instrumented measurements are not a release benchmark.
- **Not done / problems:** CSS zoom is not a substitute for moving between physical monitors or changing OS scaling. Real music access is denied in the QA sandbox. No installer build, external settings changes, commit or release. Broader Lumi 2.0 creative work remains incremental.
- **Next:** physical monitor/scaling and system sleep/wake checks, then user review before any release. The deterministic native QA scripts can be rerun with `tests/run_character.py` and `tests/verify_character_native.py`.

### 8 Dec 2026, Codex — expression and performance polish in progress
- **Done:** reviewed expressions in the native window. Sleepy now has half-lidded open eyes rather than doubly compressed closed lids; affectionate uses happy arcs. Removed overlapping open/closed mouth drawing. Chat now interrupts waking. Added QA-only CPU/memory/paint profiler.
- **Tested:** initial 3-second samples: idle/dance about 13% of one CPU core, hidden 0.52%; repeated expansion 140.6%, native paint p95 54.73 ms. These are short instrumented process-tree samples, not release benchmarks.
- **Not done / problems:** testing an optimization that keeps native hit paint inside the common start/end shape during resizing. Core expression, scaling and regression checks still in progress.
- **Next:** measure the optimized path, verify click areas after settling, and document the final results in PHASES.md.

### 8 Dec 2026, Codex — preserve Lumi's cute look
- **Done:** user rejected the human-like face in a screenshot. Removed permanent brows and purple/grey material shading; restored the original dark eyes and full neutral eye aperture. Neutral face has no added mouth. Expression mouths are narrower and less open; curved smile hides during an open-mouth expression.
- **Tested:** character syntax and three Node behavior tests pass; `git diff --check` passes. Reloaded the real native window: neutral brows and mouth both report opacity 0, eyes have full unscaled aperture. Earlier native pass covered 23 poses, reduced motion, five skins and voice handoff; those checks predate this appearance correction.
- **Not done / problems:** broader Lumi 2.0 polish and performance/scaling QA remain unfinished. No commit or release.
- **Next:** preserve the original soft, simple character as the visual baseline; do not reintroduce permanent human eyebrows or grey/plastic shading.

### 8 Dec 2026, Codex — Lumi 2.0 in progress
- **Done:** documented research, architecture and rendering choice before implementation in `design/LUMI-2.md`. Added modular 18-emotion facial rig, internal material shading, quiet behavior policy, sleep/dream/wake sequence and Settings expression previews.
- **Tested:** three Node character tests pass, scripts parse. Installed requirements inside `.runtime`. Native QA runner uses isolated local preferences; first run exposed and fixed a test-runner URL-root error.
- **Not done / problems:** visual QA in progress. WinRT media session permission is denied in the sandbox; unrelated to character changes. No release or commit.
- **Next:** inspect real window, fix visual defects, run regression checks and record final test results.

### 8 Dec 2026, Codex — usage meter
- **Done:** user prioritized item 8. Added on-demand usage card in Settings > General, reading bounded Codex log tails and Claude usage-only snapshots. Shows remaining percentages, reset times, snapshot age, and a low-allowance handoff reminder. Added `--claude-usage-statusline` and a read-only setup snippet; no external settings edited. Documented in `PHASES.md` and README.
- **Tested:** seven Python tests pass (three usage tests plus four permission tests), JS syntax check passes. Actual Codex snapshot read in 0.311 seconds and showed two current windows. Claude missing-data state checked.
- **Not done / problems:** real Settings window and Claude collector in an active Claude session not tested; source Python lacks `webview`. Smoothness inspection found no running Lumi/Python process to measure; no performance change made. Other feature ideas remain unstarted.
- **Next:** enable Claude collector only after reviewing/backing up settings; verify both meters in real UI. Continue smoothness measurements in a runnable app environment.

### 8 Dec 2026, Codex
- **Done:** read the current Claude Code `PermissionRequest` hook documentation; built an opt-in loopback bridge, Allow/Deny island prompt, and Settings preview with backup and stale-preview check. Updated `README.md` and `PHASES.md`. Hook entry point exits silently if Lumi is unavailable.
- **Tested:** four Python tests pass: settings preservation/backup/stale preview, allow/deny hook JSON, closed/disabled/shutdown, and GUI process stdin/stdout pipes. Python compilation, both JavaScript syntax checks, and `git diff --check` pass.
- **Not done / problems:** no live Claude Code request or real pywebview window test; source Python lacks `webview`. No settings outside this folder have been touched. No commit made.
- **Next:** test the feature in the real app with a Claude Code permission request, then decide whether to ship. Enabling it in Settings will show the exact change and back up the user's Claude Code settings first.

### 8 Dec 2026, Claude Code
- **Done:** compared Coucou with Lumi, wrote the backlog above and this file.
- **Tested:** nothing to test (no code changed).
- **Not done / problems:** no improvement started.
- **Next:** ask the user which backlog item to build.
