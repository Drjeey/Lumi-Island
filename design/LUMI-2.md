# Lumi 2.0 character evolution

## Visual correction from user feedback

The first implementation's permanent eyebrows, grey-purple shading and visible neutral smile were rejected as weird. The original cute Lumi is the baseline: full rounded dark eyes with glints, a soft cloud-white body, gentle cheeks and a simple neutral face. Brows are absent in everyday poses; only confusion uses a faint short accent. Mouths stay tiny and appear for a specific reaction. Depth must come from restrained neutral inset shading rather than a metallic/plastic finish. This direction takes precedence over the initial rendering experiment.

## Research and recommendations

Reviewed 8 December 2026. These are design recommendations from published material, not claims that we ran the competing products.

| Reference | Evidence and lesson | Application to Lumi |
|---|---|---|
| [Apple Live Activities](https://developer.apple.com/design/human-interface-guidelines/live-activities) | Compact, glanceable information and coherent expansion | Character moments must yield to the island's functional activities; no unsolicited panel opening |
| [Tamagotchi Uni manual](https://tamagotchi-official.com/manual/toy/uni/Uni_WEB_IS_EN.pdf) | Care and distinctive personality make a persistent character legible | Keep Lumi's three temperaments and relationship history; no neglect penalty |
| [Pou help](https://help.pou.me/) | Play, customization, progression, graphics settings | Discoverable reactions and a motion setting matter more than continuous spectacle |
| [Neko Atsume](https://www.nekoatsume.com/index_en.html) | Collectible cats and visitor identity | Rare, quiet variations should reward observation; don't introduce mandatory check-ins |
| [Finch](https://finchcare.com/) | Companion framing around self care | Reassurance and affection; sadness belongs to a brief event, never guilt for being absent |
| [Duolingo character animation](https://blog.duolingo.com/) | Recognizable stylized characters and expressive poses | Preserve silhouette and exaggerate eye/brow/body contrast at small sizes |
| [Desktop Goose](https://samperson.itch.io/desktop-goose) | Unexpected physical actions define a memorable personality | Borrow intentional surprise; never seize the cursor or interfere with work |
| [Animation Mentor expression guidance](https://www.animationmentor.com/blog/) | Eyes, readable poses, anticipation and overlapping actions communicate thought | Eyes lead a startle; compression precedes jump; landing settles before neutral |
| [Unity animation transitions](https://docs.unity3d.com/Manual/class-Transition.html) | Priorities and interruption are explicit state-machine concerns | Keep one owner of character state and bound queues; urgent activity cancels idle performance |

Sound is an optional accent using the existing synthesized palette. Hearts/sparkles have short, bounded lives. Lighting reinforces a pose rather than identifying an emotion by color alone. Idle gestures have long randomized spacing and pause in hidden/reduced-motion contexts. Emotional attachment comes from continuity, recognizable responses and safe absence; there are no streak losses or care debts.

## Existing architecture audit

- `ui/island.html`: one 60×50 CSS body with SVG face and skin/accessory layers. Eyes have individual groups, glints and arc lids; the mouth is an ellipse. Native mic and chat interactions wrap it.
- `ui/lumi-skins.css` / `.js`: original silhouettes, body colors, seasonal art. Existing inset shading. Pixel and star have distinct rendering constraints.
- `ui/lumi-state.js`: reaction > activity > ambient, two queued reactions, minimum holds and watchdog. Existing emotion durations and interruption list.
- `ui/island.js`: contextual ambient arbitration, gaze/blink/rest timers, gestures, chat, focus, voice amplitude, previews, native hit-area reporting.
- `ui/lumi-bond.js`, `lumi/bond.py`: playful/calm/cheeky profiles, relationship progression and unlocked moves. Keep these as the progression authority.
- `ui/lumi-sounds.js`: generated audio, opt-in, rate-limited, muted during voice.
- `lumi/window.py`: Windows pywebview, keyed transparency, rounded hit-area bitmap; coalesces painting. Moving/transparent art outside the solid shape risks dark fringes. Window width 600 CSS pixels, content-height fitting, display scaling handled in Python.
- Rendering uses no third-party animation library. Reduced motion is resolved from Settings and Windows; hidden/resting CSS pauses loops. Existing navigation and gestures must retain their meaning.

## Rendering decision

| Technology | Quality at 60×50 | Cost / compatibility | Decision |
|---|---|---|---|
| CSS gradients/transforms | Strong body volume, inexpensive compositing | Built into WebView2, no bundle addition | Use for material and body |
| SVG features | Crisp independent eyes/brows/mouth, morphable geometry | Built in; bounded transition work | Use for expression rig |
| SVG filters | Soft lighting possible | Large filter regions risk transparency fringes and raster cost | Avoid full-body blur |
| Canvas | Good particles | Needs repaint, accessibility and hit-area integration | Unneeded for a handful of effects |
| WebGL / Three.js | True mesh lighting and rotation | Continuous GPU context, larger bundle, new asset/rig pipeline | Defer until a rotating mesh requirement justifies it |
| CSS + SVG hybrid | Dimensional stylized appearance with current identity | No dependency, retains current skin/voice layers | Selected; explicitly simulated volume, not a true 3D mesh |

## Personality and behavior contract

Lumi is an attentive little observer: curious before acting, playful when invited, affectionate after attention, mildly theatrical for surprises, and content while alone. Quirk: it sometimes checks one side of the island, then checks the other as if it forgot what it sought. Calm uses longer rests and restrained poses; cheeky favors asymmetric looks; playful favors buoyant timing. Existing friendship unlocks remain available, never charged or lost.

Negative emotions are short performances in response to friction. They never signal that the user has neglected Lumi. Sleep is comfortable. Returning attention produces a gradual wake rather than an alert. Rare gestures are optional surprises with repetition suppression and no notifications.

## Implementation phases and acceptance

1. **Foundations and rendering:** modular expression definitions, independent eye/brow/mouth rig, internal material lighting. No dependencies. Must preserve all skins, voice mouth, gaze and native hit areas; test actual size and reduced motion.
2. **Performance and behavior:** bounded spontaneous scheduler, sleep/dream/wake sequence, animation priority and cooldowns. Disabled while hidden, busy or reduced motion. Test interruption, repeated inputs, and timers with deterministic clocks.
3. **Discoverability and polish:** expose the emotion library in existing Settings previews; tie new reactions to existing gestures and friendship variations. Bounded depth accents. Check screenshots at normal size, keyboard navigation and visual clipping.

Each emotion defines eye aperture/asymmetry, brow angle, mouth curvature/opening, face tilt, timing and effect. Shared lighting stays soft; lighting is supplementary. Animation priority: user listening > urgent error/startle > direct touch > ambient idle. Negative states return to neutral. Sleep sequence: quiet → sleepy → sleeping → dreaming; attention → waking → relaxed. Busy activities interrupt it.

## Test status

Implemented in the existing app: the modular facial rig and internal shading, quiet behavior policy, sleep/dream/wake sequence, activity interruptions, bounded accents and Settings expression previews. The user-directed cute-look correction takes precedence over stronger rendering experiments. Rendering remains CSS/SVG simulated volume, not a true mesh.

Latest native checks pass for 23 poses, sleepy/smile/affectionate styling, waking interruption, voice handoff, reduced motion, five skins at 60px, CSS zoom 100/125/150%, and restored full hit bounds after resizing. Runtime devicePixelRatio was 1.5. Six Node and seven Python tests pass. Native dependencies and isolated QA data are in `.runtime`; the QA runner leaves normal preferences and global shortcuts alone.

The first settle assertion raced the dashboard's normal unattended auto-close. The test now holds that panel and waits on actual transition state. Native hit paint uses a conservative common area while resizing and includes a margin for spring undershoot; full click bounds return after settling.

Remaining: physical multi-monitor/OS scaling and system sleep/wake checks, unrestricted live music testing, installer QA, and further user visual review. No release or deployment authorized.
