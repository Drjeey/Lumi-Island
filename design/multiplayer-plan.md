# Shared rooms for Lumi Island: plan (not built yet)

Status: plan only. Nothing here is set up, signed up for or published. Every account step is the owner's to do.

## 1. What visitors would experience

- You enter a world (Music World first) and your own Lumi (name, colour and accessory from the avatar sheet) appears among the other people who are there right now, as small friendly Lumis with name tags.
- You see them walk, dance, make faces and wave, a moment behind real time (smoothed).
- You can interact with simple, safe actions: **wave**, **high-five** (both people tap), **dance together**, **join the dance circle**, and **say something from a fixed list** ("Hi!", "Nice moves!", "Love this song", "Photo?", "Thanks!"). Feelings (the 20 faces) are shared too.
- If nobody else is there, or the connection fails, everything works exactly as it does today (the existing friendly crowd characters stay).

No free typing, no voice, no accounts, no emails, no real names.

## 2. The technical shape

The site stays a static folder on Netlify. Netlify cannot hold live connections, so we add one small realtime service. The page opens one connection per room and exchanges tiny messages.

| Option | What it is | Fit |
|---|---|---|
| **A. Supabase Realtime (Broadcast + Presence)** | Hosted service; the page uses its JavaScript library; no server code to write. | Easiest start. Free plan: 200 concurrent connections, 100 messages/second, 2 million messages a month ([limits](https://supabase.com/docs/guides/realtime/limits), [quotas](https://supabase.com/docs/guides/realtime/quotas)). Paid plan reported at $25/month (third-party figure, verify). |
| **B. Cloudflare Worker + Durable Object (what PartyKit is built on)** | A small server we write (about 100 lines): one object per room. | Cheaper at scale because messages are billed as requests and can be batched; needs a Cloudflare account and a deploy tool. Pricing pages disagree about the free tier, so verify before choosing ([pricing](https://developers.cloudflare.com/durable-objects/platform/pricing), [free tier note](https://developers.cloudflare.com/changelog/post/2025-04-07-durable-objects-free-tier/)). |

**Recommendation: start with A** for the first working version (fastest, nothing to host), and keep the message format independent of the service so we can move to B if it grows.

### Rooms
- One room per world: **Music World** first, then **Book World**, then the **home island** (a plaza).
- Maximum **8 visitors per room**. A 9th person gets the next copy of the room ("Music World 2"), so crowds stay readable and cheap.
- Room names are generated; nobody types a room code, so no one can be invited by name or found by a private link unless we add that later.

### Messages (small JSON, all optional fields)
- `join` / `leave`: id (random per visit, not stored), nickname, colour, accessory, world.
- `move`: x, z, facing; sent at most **3 times a second, only while moving**, rounded to one decimal. Receivers smooth between updates.
- `act`: wave, dance on/off, circle on/off, feeling id, phrase id, high-five request/accept.
All values are small numbers or ids from fixed lists. Text is never sent, only ids, and every receiver ignores anything it does not recognise.

### Drawing other visitors
- Other Lumis are cheap copies (the same blob character already used for the concert crowd, with the sender's colour and accessory) instead of the full detailed Lumi, so 8 more characters stay inside the frame budget (about 60 fps).
- Name tags are a single pooled label per visitor, hidden beyond a distance.
- Reduced motion: no bobbing, and emotes appear as still bubbles.

## 3. Cost and limits in plain numbers (option A)

Every message a person sends is received by the other people in the room, and the free plan counts messages. A rough budget for a room of 8:
- someone who is moving sends 3 messages a second and receives about 21, so about 24 a second;
- people stand still most of the time, so assume about 7 messages a second per person on average;
- 2 million messages is then roughly **80 person-hours a month**, enough for a launch to friends and followers, but a viral week would run out.

What we do about it: send only while moving, round and thin the updates, cap rooms at 8, and **when the limit is hit or the connection drops the game quietly goes back to solo mode** (no error screen). The 200 concurrent connections cap means at most about 25 full rooms at once on the free plan. A paid plan or option B removes this.

## 4. Safety and privacy (decisions needed)

1. **Names.** Typed names are risky in a room with strangers, especially if children visit. Recommended: other people see a **generated nickname** ("Sunny Pip", "Mint Moth") plus your accessory; the name you typed is shown only to you. If you want typed names shared, they go through a word filter and a short length limit, and I would add a clear Report/Mute button.
2. **Age.** If the audience may include children under 13, shared rooms with other strangers carry legal duties in many places (for example the US COPPA rule). The fixed-phrase-only design is the safest, but this is a decision for you, possibly with advice. The site would also need a short privacy note: "Shared rooms send your nickname, colour and position to others in the room. Nothing is stored."
3. **No storage, no accounts.** The service only relays live messages; the random visit id is not saved. The provider will see technical details like IP addresses, as any host does.
4. **Never trust other people's messages.** Every incoming message is checked (position inside the room, ids from the fixed lists, rate-limited, size-limited) before it is used.
5. **Mute and leave.** A visible "Leave room" and a per-person "Mute" (hides their emotes and tag) on tap.

## 5. Build phases

| Phase | Result | Needs from you |
|---|---|---|
| S0 | Message format and a local fake "room" with robot visitors to test drawing and smoothing, no service. | Nothing. |
| S1 | Two phones/tabs see each other walk in Music World through the real service. | Create a free project on the chosen service and send me its **public** connection URL and publishable key (never the secret key). |
| S2 | Waves, high-fives, dance together, circle, phrases, feelings, name tags. | Choose the nickname approach (section 4). |
| S3 | Safety, mute, rate limits, quota fallback, privacy note, performance check with 8 robots. | Approve the privacy note wording. |
| S4 | Book World and home plaza rooms. | None. |

How I would test: two browser tabs side by side (one phone-sized), then robots for crowd and speed, and a deliberately blocked connection to prove the solo fallback. Real-phone testing and a few friends trying it at the same time is still yours to do.

## 6. Questions for the owner

1. Option A (Supabase, easiest) or option B (Cloudflare, cheaper at scale)?
2. Shared nicknames: generated only (recommended), or typed names with a filter and a report button?
3. Is the audience likely to include under-13s? (Decides whether shared rooms should launch at all, or only with the fixed-phrase design.)
4. Rooms: Music World only at first, or Music World and Book World together?
5. Are you happy to create the service project yourself and send only the public URL and publishable key?
