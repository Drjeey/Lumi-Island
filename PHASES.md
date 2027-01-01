# Lumi Island: improvement phases

The roadmap from the product audit, and a record of each phase as it's done. Refs such as `U12` and `F3` point to problems and features in the [audit report](https://claude.ai/artifact/L4SPRYMVe2Zudfhu2W4thX).

| Phase | Focus | Status |
|---|---|---|
| A | Critical fixes | Done, 30 Oct 2026 |
| B | High-impact improvements | Done, 30 Oct 2026 |
| C | Product enhancements | Done, 30 Oct 2026 (Gemini parts tested with a simulated Gemini; see "Not tested yet") |
| D | Experience refinement | Done, 31 Oct 2026 |
| E | Lumi as a companion (activity-driven expressions) | Done, 31 Oct 2026 (E1–E5) |
| P | Choice of AI provider (Gemini, Claude, OpenAI, or any OpenAI-compatible server) | Done, 31 Oct 2026 |
| F | Fixes from the island design critique (Impeccable, 25/40) | Done, 31 Oct 2026 |
| G | More feelings and play: new emotions, interactions, dancing, and Try a reaction in Settings | Done, 31 Oct 2026 |
| H | Claude Code and Codex on the island: run them, follow your own sessions as node states, and Lumi's coding look | Done, 1 Nov 2026 |
| I | Skins: twelve full characters for Lumi, a picker in Settings, and seasonal dress-up | Done, 6 Nov 2026 |
| Launch | Fixes from the friend's review: readable answers, local time, honest saves and media results, privacy defaults | Done, 23 Nov 2026 (not yet tried in the running app's UI; see that section) |

---

## Core app overhaul (25 Dec 2026, Claude Code, uncommitted)

The user asked for a full audit and improvement of everything outside the worlds.

**Problems found and fixed**
- Lumi's eyes were sent to the page about 12 times a second, even when nothing could change. Python now works out the eye position and sends only visible changes.
- Invisible animations (the "z"s and thought dots) ran all the time. They run only when shown. Breathing pauses after about 12 quiet seconds, then a breath now and again.
- Reactions were frozen once Lumi had rested for two minutes. A reaction now wakes Lumi.
- The network was checked every 10 seconds for ever. Now every 2 minutes unless the figures are open.
- The dashboard offered four fixed tools. A hidden island was hard to get back. Microphone errors were one vague message. Command search matched only the first word. Tools and Settings shared an icon. The focus log could be damaged by a crash while saving.

**New**
- Toolbox: 20 tools in four rows, up to four pinned to the dashboard, arrow keys, search.
- Controls: volume, microphone, brightness (screens that support it), memory, battery, network.
- Notifications: preview on the island, history grouped by app, snooze, dismiss, mute an app, quiet for an hour, quiet hours, held during focus with a count afterwards. Windows notifications are opt-in.
- Recent copies (opt-in), stopwatch with laps, quick reminders, tray icon.
- Voice: talk shortcut (press or hold), microphone choice, mute in live conversations, specific errors with a way to fix them.
- Two guides (toolbox, notifications). Calmer motion on battery saver.

**Speed** (one core, all processes, mains power, clicks passed through, one sample each)

| | Before | After |
|---|---|---|
| Just after use | 21.7% | 15.0% |
| Settled, 36 s | 16.8% | 10.0% |
| Cursor moving | 36.0% | 27.1% |
| Eye messages in 14 s | 162 | 63 |
| Memory at rest | 231 MB | 243 MB |

Startup varied too much between runs to claim a change.

**Tested in the real app** with a throwaway profile: every toolbox tool except Talk; pinning, arrow keys, Esc, notices, quiet, focus, reminders across a restart, stopwatch, hide and restore, free position, reopening, first launch, settings, and voice states driven by test messages. A crash found this way (a Windows audio object released twice) is fixed; repeated stress runs then passed. 27 new Python tests; Node 149/149.

**Not tested:** a real spoken conversation, the talk shortcut by hand, a second monitor, other display scales, sleep and wake, hours of running, the installer build.

## Practical tools (8 Dec 2026, implemented; live-device acceptance pending)

The user approved all ten useful functions. They share a normal **Tools** window opened from the island menu/command bar; Lumi's character artwork is unchanged. Architecture and acceptance details: [PRACTICAL-TOOLS.md](design/PRACTICAL-TOOLS.md).

| Feature | What changed | Trigger / dependencies / performance |
|---|---|---|
| Selected text | Explain, summarize, translate, rewrite with editable preview | Optional Ctrl+Alt+L, Windows UI Automation; bounded selection and explicit AI action |
| Screenshot help | Desktop preview, pointer/coordinate crop and explicit image question | User capture only, in-memory PNG; configured image-capable model |
| Dictation | Start/Stop or hold Ctrl+Alt+D, transcript review, Insert/Copy | Explicit shortcut opt-in; sounddevice/Google speech, max 60 seconds, original-window checks |
| Meetings | Next seven days, countdown and validated Join | Explicit classic Outlook COM refresh; max 30 meetings, no AI upload |
| Files | Drop/picker text/PDF/image preview, explain/summarize, suggested filename and confirmed rename | 10 MB limit, pypdf text extraction bounded by pages/characters; dropped copies cannot rename originals |
| Workspaces | Named apps/folders/HTTPS lists with exact target preview | Explicit save/launch, max 12 targets; no script execution |
| Calculator | Arithmetic/percent, units, timezones, optional dated currency conversion | Local AST/zoneinfo; explicit Frankfurter request for currency; tzdata included for Windows |
| Agent attention | Waiting approvals/questions, supported Claude answers, resume in new terminal | Updated opt-in Claude hook preview; validated CLI/session arguments; Codex questions unsupported |
| Saved search | Snippets plus local note/reminder search with source/copy | Local atomic JSON, bounded results/storage; no background clipboard collection |
| Recurring reminders | Daily/weekdays/weekly, pause/resume/skip and selectable snooze | Existing scheduler with persistent schedule anchor and missed-date advancement |

`lumi/practical.py` owns local storage/conversions, `desktop_tools.py` owns native helpers, and `practical_api.py` is the Tools bridge. The UI is `ui/toolbox.*`; the existing controller, command bar, reminder scheduler and permission bridge supply integration. No new rendering engine or character redesign.

**Validation:** 20 Python tests passed with the repo-local runtime; six Node character/state/hit-geometry tests passed; toolbox/island JavaScript syntax checks passed. Native tests drove the actual Tools window with disposable local data: ten sections, bridge arithmetic/timezones, snippet search, workspace persistence, daily reminder pause/resume/remove, file preview, synthetic-image crop (including validation errors), agent state and Claude question fields. Native character regression passed 23 poses, reduced motion, interruption, five skins at 60px, CSS zoom 100/125/150% and settled resize geometry. Provider/transcription boundaries are mocked in automated tests.

**Not yet validated:** real AI responses/images, UI Automation selection, microphone/Google transcription, original-app insertion, actual desktop capture, private Outlook data, terminal/workspace launches, packaged installer, manual visual/accessibility review and multi-monitor/scaling. No external settings or accounts were changed. Calendar support currently requires classic Outlook; PDFs have no OCR. Keep these limits visible when describing the feature.

---

## Phase A: Critical fixes (done, 30 Oct 2026)

All changes are in `island7.py` unless noted.

| ID | Item | Refs | What changed |
|---|---|---|---|
| A1 | Hide in full-screen apps | U22, F13 | A watcher hides the window while a full-screen app is in front, and shows it again when that app closes. It uses Windows' `SHQueryUserNotificationState`, plus a check for a non-maximized window covering the island's monitor (for full-screen browser video). It can be turned off with `hide_in_fullscreen` in `config.json`. |
| A2 | Launcher overflow, Lumi mood leak | U7, U8 | Launcher icons are 48px with 12px gaps, inside a 344px island. One `resolveMood()` sets Lumi's mood for every state, so a mood no longer carries over between panels. |
| A3 | Close panels on leave and Esc | U12 | Panels close about 0.6s after the pointer leaves, or on Esc, and never while hovered, while typing a note or while moving through the panel by keyboard. Python checks the pointer position (`_watch_pointer`) while a panel is open, because Windows doesn't reliably tell the page when the mouse slides onto see-through pixels. Focus ticks (`focus_tick`, `focus_end`) no longer replace an open panel. |
| A4 | Separate focus control; red only for errors | U2, U6 | The dashboard has its own Focus button, and the memory ring no longer starts a timer. Focus mode is amber. Memory shows "high" only after a full minute above 90% (sampled every 10s). Lumi never turns red. |
| A5 | Accessibility | U19, U20, U21 | All 14 controls are `<button>`s with `aria-label`s and a visible focus ring. The island acts as a button when compact (Enter or Space opens the dashboard). Listening and speaking show an icon and a word in the island, not just a colour. `prefers-reduced-motion` turns animations off. |
| A6 | Offline icons, native type | U9, U10, U11 | Font Awesome from the CDN is replaced by a built-in SVG icon set. Text uses Segoe UI Variable, with a minimum size of 11px and secondary text in `#A3A3AD`. The browser button shows a generic globe, not the Chrome logo. |
| A7 | Performance | U24 | Hit areas are measured only while something is animating, not on every frame. The unused `backdrop-filter` blur is removed. The shape-shifting animation is replaced by breathing and blinking, which pause after 2 minutes without the mouse nearby. |
| A8 | Mic notice and microphone library | U26, U27 | The first mic click explains where your voice goes; the second click starts listening (`voice_notice_seen` in `config.json`). If PyAudio isn't installed, the mic uses `sounddevice`, which installs on any Python version; `requirements.txt` now lists `sounddevice` in place of `PyAudio`. |

### Also fixed during Phase A

- **Dashboard tiles:** their text overflowed, so the island is now 548px wide and the tiles size to their content.
- **Panels that never closed:** clicking the island gave it keyboard focus, which stopped it from ever closing.
- **Speech bubble:** it now stays up until Lumi finishes speaking, instead of hiding after 6s.

### How it was tested

- **Browser copy of the interface:** colours, closing rules, focus ticks, all 14 controls keyboard-reachable and labelled, no internet requests, no work on every frame, and the dashboard fitting its worst-case text.
- **Python with stand-ins:**
  - the voice notice;
  - the `sounddevice` recorder fed a simulated microphone: speech, silence (times out after 5s) and non-stop speech (capped at 10s);
  - the memory threshold;
  - the focus messages.
- **The real app, driven with the mouse:** hover shows the mic, the island opens the dashboard, the right-click launcher fits, panels close after the pointer leaves, and the island hides in front of a full-screen window and comes back. The app log has no errors.

### Not tested yet

- A real voice conversation (needs a Gemini API key).
- Tab navigation in the real window (only checked in the browser).
- Windows' "Animation effects" setting driving reduced motion.

---

## Phase B: High-impact improvements (done, 30 Oct 2026)

| ID | Item | Refs | What changed |
|---|---|---|---|
| B1 | Split UI and Python | audit §11 | `island7.py` is now a 5-line launcher (so the auto-start entry keeps working). Python lives in `lumi/`: `window.py`, `api.py`, `config.py`, `system.py`, `media.py`, `apps.py`, `hotkey.py`, `chat.py`. The interface is plain files in `ui/` (`island.html/.css/.js`, `settings.html/.css/.js`), served by pywebview's built-in server. The Gemini SDK now loads on first use, which halved import time. |
| B2 | Settings window | F11, U5 | A second, normal window (right-click → Settings) in the Windows 11 Settings style. It follows the light or dark theme. Sections: General (start with Windows, position, display, hide in full screen, scroll volume, motion, shortcut), Lumi and voice (show Lumi, replay tour, Gemini key and model) and About. Every change applies at once (`apply_setting`). The API key is never sent back to the page. |
| B3 | First-run onboarding | F12, U1 | A four-step card under Lumi: click the island; the mic (shown during the step); the command bar shortcut; right-click for Settings. Skippable, saved as `onboarding_done`, and can be replayed from Settings. |
| B4 | Compact live activities | F3, U4 | The idle pill shows the most important live thing: listening/speaking > confirmation or volume > focus countdown (with a progress line) > now playing (artwork, title, animated bars). The old 52px focus panel is gone. Clicking now-playing opens the player; anything else opens the dashboard. |
| B5 | Real Now Playing | F1, U13 | `lumi/media.py` follows Windows' media session (WinRT `GlobalSystemMediaTransportControlsSessionManager`): title, artist, app, play state and artwork. The controls act on that session, falling back to media keys when there's none. The player has a "Nothing playing" empty state and a play/pause button that reflects the state. |
| B6 | Volume HUD | F2, U15 | Scrolling on the island (not on Lumi; can be turned off) changes the volume 2% per notch through Core Audio (`pycaw`) and shows a level bar in the island. One worker thread keeps the audio device open, so changes take about 2 ms. |
| B7 | System panel | U25 | Live refresh every 2s while the dashboard is open (`watch_stats`), and nothing when it's closed. Ping is replaced by a Network tile (Online/Offline, checked every 10s). Battery says "Charging" or "Plugged in". |
| B8 | Command bar and global shortcut | F4, U3, U14 | Win+Alt+Space (changeable) opens a search box in the island from anywhere. Empty, it shows 4 pins with real app icons (your default browser, File Explorer, Terminal, Calculator). Typing searches all 150+ installed apps, including Store apps, plus commands (`focus 45`, `note …`, `play`, `next`, `previous`, `music`, `settings`, `quit`), with a web search as the last option. Arrow keys and Enter work, Esc closes and gives the keyboard back. The hard-coded launcher is removed (right-click is now the menu). |
| B9 | Snap and fit | U17, U23 | In "Top centre" mode the window snaps to the top centre of the chosen display at start-up, after a drag (the drop picks the display) and when displays change. "Free" keeps the old drag-anywhere behaviour. The window's height follows its content, so long replies and the command bar are never cut off. Lumi's replies are capped at 5 lines. |

### Also fixed during Phase B

- **Dragging crashed:** declaring argument types on the shared `ctypes.windll.user32` changed them for pywebview too, and broke its drag code. `lumi/` now uses private `ctypes.WinDLL` copies.
- **Shortcut conflict:** the planned default, Ctrl+Alt+Space, is captured by the Claude desktop app's keyboard hook, so Windows let Lumi register it but the key press never arrived. The default is now Win+Alt+Space, checked to actually arrive, and your `config.json` was updated.
- **Settings opened behind other windows:** the new window is now brought to the front.
- **Slow start-up:** the window took about 15s to appear; it now takes about 2s.
- **Shortcut capitalisation:** shortcuts typed in Settings are tidied ("ctrl + alt + k" becomes "Ctrl+Alt+K").
- **Web search option:** it's always kept as the last command-bar result.

### How it was tested

- **Browser copy of the new interface** (Python replaced by sample data), with no script errors:
  - live-activity priority, focus progress and long-title truncation;
  - the volume readout appearing and disappearing;
  - the music panel's real data and Play/Pause label;
  - live dashboard refresh, including Charging and Offline;
  - the menu;
  - the command bar: pins, results, arrow keys, Enter runs and confirms, Esc closes;
  - the four-step tour;
  - the Lumi-hidden and reduced-motion preferences;
  - the content-height report;
  - everything fitting inside the island.
- **Python checks:**
  - **Settings:** a bad shortcut, a valid shortcut, unknown keys, a bad motion value, preference pushes, and the API key never being returned.
  - **Command bar:** search for `fo`, `focus 45`, `note buy milk`, `calc` and `n`, plus the pins.
  - **App index and icons:** 152 apps, with all 4 pin icons extracted.
  - **Volume:** a change from a worker thread, followed by a change back.
  - **Media:** the media-session API answered.
  - **Shortcut delivery:** a probe confirmed Win+Alt+Space actually arrives.
- **The real app, driven with the mouse and keyboard:**
  - snapped to the top centre at start-up;
  - Win+Alt+Space opened the command bar, took the keyboard, and the window grew (299 → 413 → 430px);
  - typing "calc" listed Calculator with its real icon, and Esc closed the bar;
  - the right-click menu opened Settings in front, and it closed cleanly;
  - scrolling changed the volume (20 → 22 → 20) and showed the readout;
  - dragging the island away snapped it back to the top centre with no errors.

### Not tested yet

- **Now Playing with real music:** nothing was playing during testing, so artwork reading and the controls on a live session are untested.
- **Multiple displays:** only one display was available.
- **"Free" position mode** in the real app.
- **Each Settings toggle clicked in the real window:** they were tested through the same API the page calls.
- **Start with Windows:** left off.
- **Store-app icons other than the four pins.**

### Side effects during testing

- An early test pressed Ctrl+Alt+Space, which opened the Claude desktop app's quick-entry box and may have typed "calc" into it. The test script now types only when the island has the keyboard.

## Phase C: Product enhancements (done, 30 Oct 2026)

No Gemini API key was available, so everything that talks to Gemini was tested against a simulated Gemini. The no-key path was tested in the real app.

| ID | Item | Refs | What changed |
|---|---|---|---|
| C1 | Typed chat | F7, U16 | Click Lumi (not the mic) to open a chat panel in the island. It holds a scrolling conversation that grows to fit (up to 260px of messages), shows a typing indicator, and gives clear errors. The command bar offers **Ask Lumi "…"**: first for anything that looks like a question, otherwise just above the web search. Choosing it opens the chat and sends the question. Voice and typed chat share one conversation (`ChatController.messages`, last 40 messages), using Gemini's chat sessions so Lumi remembers earlier turns. The panel stays open while you type or wait for a reply. Esc or ✕ closes it. |
| C2 | Lumi can act | F9 | `lumi/tools.py` gives Gemini 9 tools: start/stop focus, add to and read the note, control media, what's playing, open an app, system status, and change volume. They're passed as plain Python functions, so the SDK's automatic function calling runs them and lets Gemini answer afterwards. Each action shows a confirmation in the island and a small "success" hop from Lumi. A new "thinking" state (eyes glance up, "Thinking" in the island) covers the wait. |
| C3 | Better focus sessions | F6 | `lumi/focus.py` replaces the old timer. The dashboard's Focus tile opens a **focus panel** with 15/25/45/60-minute choices (remembering the last one), today's total, a 5-minute break and Start. While running, it shows the time and Stop. Breaks turn the compact timer green with the label "Break". When a session ends, a card offers a break; when a break ends, it offers another round. Sessions, including minutes from ones stopped early, are logged in `focus_log.json`. Command bar: `focus 45`, `break`. **Not done:** turning on Windows Do Not Disturb. Windows has no public API for it, and the known workarounds use undocumented internals, so it's left out. |
| C4 | API key in Windows Credential Manager | U26 | `lumi/credentials.py` stores the key with `keyring` (Windows Credential Manager, entry "LumiIsland"). A key found in `config.json` from earlier versions is moved there on start-up and blanked in the file. Settings can save or remove the key but never read it back. `GEMINI_API_KEY` still takes priority. |
| C5 | Streaming voice (Gemini Live), preview | F8 | `lumi/live.py`, switched on in Settings → Voice → Live (preview). The mic streams 16 kHz audio to the Live API and Lumi's 24 kHz voice plays back as it arrives. Interrupting Lumi stops its voice at once. Lumi's tools work here too, and the transcription appears in the speech bubble and the chat history. While Lumi talks, only clearly louder speech is sent, so Lumi doesn't hear itself through the speakers. The session ends on a second mic click or after 30s of quiet. The live model is a setting (default `gemini-2.5-flash-native-audio-preview-09-2025`), because Live model names change often. Live mode has its own first-use privacy notice. |
| C6 | Research | F5, F10, F14 | See "C6 findings" below. Nothing was built. |

### C6 findings

| Idea | What I checked | Finding | Recommendation |
|---|---|---|---|
| **Notification mirroring** (F5) | Asked Windows for this app's notification-listener access status, without reading any notifications | Status **1 (allowed)**: Windows lets this unpackaged desktop app use `UserNotificationListener`. Change events may still need a packaged app, but polling every few seconds works. | Feasible. Build it as an **opt-in** setting with a per-app allow list (notification text is sensitive), showing the app icon and title in the compact island for 4s. A good fit for Phase D or later. |
| **Next meeting** (F14) | Checked whether Outlook is installed, without opening it | Classic Outlook is registered for automation, and the new Outlook app is also installed. | Feasible **without any sign-in** through classic Outlook's local calendar (`pywin32`), but only while classic Outlook is the one set up. The new Outlook and Google Calendar would need Microsoft Graph or Google sign-in and an app registration. Worth a small spike first. |
| **File / clipboard tray** (F10) | Compared with Windows' built-in features | Windows already has clipboard history (Win+V) and drag-and-drop between windows. A tray would add a second place for files with privacy risks (clipboard contents). | **Don't build** unless users ask for it. |
| **Multiple notes** | No user evidence available | The single quick note and the new `note …` command and Lumi tools cover quick capture. Multiple notes would start turning the island into a notes app. | **Don't build yet.** Revisit if people say one note isn't enough. |

### Also fixed during Phase C

- **Panels closing on their own:** a panel opened from another panel (dashboard → focus) can be narrower, leaving the pointer outside it, so it closed immediately. A new panel now stays open until the pointer has entered it once, or for 4s.
- **Dashboard Focus button:** it now opens the focus panel instead of starting 25 minutes straight away, and while a session runs it shows the remaining time.

### How it was tested

- **Python, with a simulated Gemini and temporary files:**
  - **Focus:** start, early stop (logs 2 minutes), completion (adds to today), and a break that keeps your last length.
  - **Tools:** all 9, each with its confirmation.
  - **Conversation:** memory across turns; a tool call during an answer really edits the note; spoken questions get the "short answer" hint; errors start a fresh session; empty input and no key are handled.
  - **Live voice, with a simulated stream:**
    - an input transcription, then a tool call (started a 30-minute focus and sent the result back);
    - streamed audio and the output transcription;
    - an interruption.
    - While Lumi talks, quiet microphone audio is held back and louder speech gets through.
  - **Real SDK:** it builds a valid description for each tool.
- **Credential Manager:** save, read back, remove, and moving a key out of `config.json`, using a separate test entry that was deleted afterwards.
- **Browser copy of the interface:**
  - **Focus panel:** chips, Start, compact focus and break (green, "Break"), the running view, and the end-of-session card starting a break.
  - **Chat:** opening by clicking Lumi, the typing indicator and thinking mood, replies, errors, growth and scrolling, and closing.
  - **Command bar:** the "Ask Lumi" row sending the question into chat.
  - **Feedback:** the success hop and confirmation, and the thinking status.
  - No script errors.
- **The real app:**
  - clicking Lumi opened chat; typing "hello" and Enter showed the reply "Add a Gemini API key in Settings so I can chat!";
  - dashboard → Focus opened the focus panel, which stayed open and closed after the pointer left;
  - the log was clean.

### Not tested yet

- **Anything against the real Gemini service:** answers, tool calls chosen by the model, and Gemini Live. The default live model name is a best guess and may need changing in Settings.
- **Live voice audio on real hardware:** echo handling with speakers is especially uncertain; headphones are safer.
- **A full 15–60 minute focus session in the real app:** the completion path was tested with a 2-second session in Python.

### Side effects during testing

- One real-app run clicked before the island was ready. Two clicks probably landed on the title and menu bars of your VirtualBox Manager window. A third may have toggled its **Properties** details pane, which only changes what's shown. No dialogs were opened or confirmed. The test script now checks that the island's own window is under the pointer before every click.

## Phase D: Experience refinement (done, 31 Oct 2026)

Option A was chosen: Lumi's expressions are drawn in code (SVG + CSS), not Rive.

| ID | Item | What changed |
|---|---|---|
| D1 | Lumi's expressions | Lumi's face is now an SVG with open eyes, happy arcs, closed lids, a mouth, cheeks, floating z's and sparkles. Moods: idle, listening (wider eyes, pulse), thinking (eyes glance up), speaking (moving mouth, no squint), success (happy eyes, cheeks, hop), **puzzled** after errors (head tilt, flatter eyes; never a red body), music (closed happy eyes, gentle sway), focus (calm half-closed eyes), break, and **sleepy**. |
| D2 | Spring motion | One spring curve (`linear()` easing, about 7% overshoot) for every change of shape. Expanding takes 0.42s and collapsing 0.28s, panel contents fade in after the shape settles, and every island button gives a press response. Reduced motion still turns it all off. |
| D3 | Personalisation | Six Lumi colours (Cloud, Peach, Mint, Sky, Lilac, Butter) in Settings → Lumi and voice, with a live preview, applied at once (`lumi_color`). |
| D4 | Delight | **Sleepy:** after 10 minutes with no keyboard or mouse input anywhere (Windows' last-input time), Lumi falls asleep and gives a little stretch when you're back. **Empty note:** a line drawing of a sheet and pencil. **Milestones:** 5 focus sessions in a day and every 7-day streak get one spin with sparkles, each shown once (`milestones_shown`); can be turned off (`celebrations`). |
| D5 | Weekly summary | Once per week (8s after start-up, only if last week has data) a card recaps last week: focus time, sessions, days, this week so far, current streak. "Stop weekly recaps" turns it off (`weekly_summary`, also in Settings); the command bar's `summary` shows it any time. |

### How it was tested

- **Python, with a temporary log:**
  - a 7-day streak was counted correctly;
  - the 5th session of the day triggered its milestone, and the 7-day streak followed at the next finish;
  - neither repeated afterwards, and nothing showed with celebrations off;
  - this-week and last-week totals were right;
  - the weekly summary was offered once per week, every time when asked for, and never when turned off;
  - the colour reached the page's preferences;
  - Windows' last-input time was read correctly.
- **Browser copy of the interface:** all nine expressions were drawn side by side and checked by eye, and both scripts compile.

- **The real app (31 Oct):**
  - with `lumi_color` set to Mint, Lumi was drawn in mint with the new SVG face; set back to Cloud afterwards, it was drawn in the default colour;
  - the dashboard opened with the spring motion and closed after the pointer left;
  - `summary` in the command bar showed the weekly recap card;
  - the log was clean.

### Also fixed during Phase D

- **Weekly recap with no sessions:** it said "No focus sessions last week." with a **Nice** button. The button now reads **OK** when there's nothing to celebrate, and the card suggests how to start a session.

### Not tested yet

- **Sleepy mode in the real app:** it needs 10 real minutes away; the logic and Windows' last-input time were tested in Python.
- **A milestone celebrating live:** it needs a 5th session in a day or a 7-day streak; the rules were tested in Python and the animation in the browser.
- **Clicking the colour swatches in the Settings window:** the colour path itself was checked through `config.json` in the real app.

## Phase E: Lumi as a companion (done, 31 Oct 2026)

Full proposal: [Lumi Companion Proposal](https://claude.ai/artifact/2fWrNWpmGuKjcVi9G6H7UN).

**Finding:** Lumi has no LangGraph. Its agent is one Gemini chat session with the SDK's automatic tool calling, so Lumi only learns about a tool after it has run. **Recommendation:** don't add LangGraph now. Instead:

- run the tool loop in `chat.py` (automatic tool calling off);
- send versioned activity events (`run`, `seq`, `phase`, `tool`, `kind`, `status`, `label`) through a new `lumi/activity.py`;
- drive Lumi's look from a new `ui/lumi-state.js` with three layers (reaction > activity > ambient), minimum durations and a 45s watchdog.

The event format is ready for LangGraph's `custom` stream mode if approval steps or multi-step workflows are ever added.

| ID | Item | Size |
|---|---|---|
| E1 | Bring Lumi to life: glances, float, boop, daily greeting, animation intensity setting | S |
| E2 | Character state manager (layers, priorities, minimum durations, watchdog) | M |
| E3 | Real activity events: own the tool loop, ActivityBus, tool metadata, activity label, chat receipts, streaming replies | M |
| E4 | Voice sync: listening ring and mouth driven by audio level; live voice through the same events | M |
| E5 | Context and polish: cancel a run, waiting state, contextual reactions | S |

### E1–E2 (done, 31 Oct 2026)

| ID | What changed |
|---|---|
| E2 | New `ui/lumi-state.js`, the **character state controller**. Three layers, highest first: reaction (success, puzzled, greet, celebrate; queued up to 2; since E3 only bad news cuts one short), activity (listening, thinking, speaking), ambient (idle, music, focus, break, sleepy). States have minimum on-screen times (thinking 400ms, and so on), so fast events don't make Lumi flicker. Listening and reactions are urgent and show at once. A 45s watchdog clears a stuck thinking state and says "That took too long. Try again?". Every mood change in `island.js` now goes through it: the old `setMood` / `resolveMood` / `puzzledUntil` code is gone, and voice, typed chat, errors, tool confirmations, focus, presence and milestones all report to it instead. |
| E1 | **Signs of life:** a greeting once a day on first open ("Good morning / afternoon / evening", `last_greeting`) and "Welcome back" after being away; a glance to one side every 20–40s when the pointer isn't nearby; a gentle float while breathing; a "boop" squash when you press Lumi; and the eyes glance up when a panel opens or closes. **Animation setting:** Settings → General → Animation is now Follow Windows / Full / Subtle / Off. Subtle drops floating and glances; Off keeps Lumi's colours and faces with no motion. The old "reduced" value counts as Off. |

**Also fixed:** a focus session that ended with a milestone would have played a success hop and then the milestone spin; now only the spin plays.

**How it was tested:**
- **The controller in Node, with a fake clock (20 checks, all passing):**
  - no flicker when events are 50ms apart;
  - minimum durations are kept;
  - listening interrupts at once;
  - reactions win over activity, and activity over ambient;
  - the queue keeps the newest two;
  - the watchdog fires after 45s, but progress resets it;
  - long speech isn't cut off;
  - reset returns to ambient.
- **Browser copy of the interface:**
  - statuses, errors, tool success, milestones, focus, away and back, and typed chat all reach the right expression through the controller;
  - Full, Subtle, Off and Follow Windows set the right classes;
  - boop and the panel glance work;
  - no script errors.
- **Real app:** "Good morning" appeared on first open and `last_greeting` was saved; the controller loaded with a clean log. The same run also confirmed **Now Playing with real media** (artwork, title, moving bars), which earlier phases hadn't been able to test.

**Not tested yet:** the watchdog in the real app (it takes 45 real seconds of being stuck), and glances, which are random and every 20–40s, in the real app.

### E3 (done, 31 Oct 2026)

Lumi now reacts to what is really happening during a request, step by step, instead of guessing from "thinking" and "done".

| Area | What changed |
|---|---|
| Tool loop | `chat.py` runs the Gemini tool loop itself (automatic tool calling off). Replies are read with `send_message_stream`, so each step is known as it happens. At most 5 tool rounds per question, then Lumi must answer in words. |
| Events | New `lumi/activity.py` (`ActivityBus`). Each typed question, voice question or live session is one **run**. Events carry `v`, `run`, `seq`, `phase`, `source` and, where relevant, `tool`, `kind`, `status`, `reaction`, `receipt`, `label`. Phases: run_started, listening, transcribing, understanding, tool_started, tool_finished, responding, run_finished. Events from an old run are dropped. Every run ends with exactly one `run_finished` (ok, error or cancelled), even if code throws. Events never contain prompts, model text or tool arguments; labels come from fixed tables. A page that reloads mid-run picks up from `activity_snapshot()`. |
| Tools | `tools.py` has a `ToolSpec` per tool: action or lookup, a label ("Checking your note…"), a reaction (hop or nod) and, for lookups, a receipt. `LumiTools.run()` reports start and finish for typed chat, voice and live voice alike. Tools that can't do what was asked now raise `ToolFailed` (no app match, no focus running, unknown media action, volume failure), so Gemini and the user both hear about it. |
| Lumi's face | New looks: attentive (request received), checking (a lookup: eyes scan), working (an action: busy bob), replying (mouth moves while a typed answer streams), nod (a lookup or small action succeeded), reconsider (a tool failed: small head shake). Bad news (reconsider, puzzled) now cuts a playing success hop short instead of waiting behind it. A failed run shows puzzled only once. |
| Island | While the island is compact, it shows what Lumi is doing ("Starting focus…", with a search or spinner icon); an action's confirmation then appears as a short toast, and a failure as a speech bubble. |
| Chat panel | The "•••" line shows the current step ("Checking your note…"); each tool leaves a receipt line (✓ "Focus started for 25 minutes", ✗ "No focus session is running"); the answer streams in word by word. |

**How it was tested:**
- **Python, with a simulated streaming Gemini (5 scenarios, all passing):**
  - a tool that works, a tool that fails, then a streamed reply: exact event order, seq 1..n in one run, the right receipts and reactions, the failure sent back to Gemini, `chat_delta` matching the final reply, and no question text in events;
  - Gemini throwing: the run ends with one `run_finished: error`, and the session is reset;
  - a lookup inside a voice run: `kind=lookup`, the fixed receipt, no chat streaming;
  - a model that keeps asking for tools stops after 5 rounds;
  - the bus: stale events dropped, a new run cancels the old one, errors in the block finish the run as error, snapshot.
- **The controller in Node:** the 20 E2 checks plus 4 new ones on interrupting reactions (one old check updated for the new rule).
- **Browser copy of the interface, fed the same events Python sends:**
  - compact island: attentive, then thinking, working, success (with toast), reconsider, then idle; labels change with each tool; the stale event never shows;
  - chat panel: labelled working line, ✓ and ✗ receipts in order, streamed reply, replying mouth, checking for lookups;
  - a failed question shows puzzled exactly once.
- **Real app (guarded clicks only):** restarted on the new code with a clean log; a typed question with no Gemini key runs as an activity run and ends with one error and a puzzled Lumi; Esc closes the panel.

**Not tested yet:** real Gemini answers with real tool calls, and voice and live voice runs. There is no API key on this PC; the event path for them is covered by the simulated tests above.

### E4 (done, 31 Oct 2026)

Lumi's listening ring and talking mouth now follow real sound instead of looping.

| Area | What changed |
|---|---|
| Levels | New `lumi/levels.py`: a `LevelMeter` turns audio loudness (RMS) into 0–1 on a log scale and sends `level` messages (`{kind: 'mic' or 'voice', value}`) at most 12 times a second, only while audio is flowing, plus one `end` when it stops. The loudest moment between updates is kept, so short syllables still show. No audio or words are sent to the page. |
| Standard voice | While recording, the mic level drives the ring. The room's own noise, measured in the first 0.3 s, doesn't move it. Windows text-to-speech reports when each word starts but not how loud it is, so each word opens the mouth, which then nearly closes until the next word. |
| Live voice | The ring follows your mic while Lumi listens. The mouth follows the audio the speakers are actually playing, so it is closed during pauses. The session now reports through the activity events: `listening`, `responding` once per turn, and `listening` again after the turn or the moment you interrupt. An interruption stops the voice and the mouth at once. |
| Page | Levels set `--mic` and `--voice` on Lumi (registered CSS properties with an 80ms ease), plus `data-mic` / `data-voice` attributes that mood changes don't touch. With levels, the ring grows from 1px to 12px and gets stronger; the mouth opens from nearly closed to fully open. Without levels (an older mic path), or if levels stop arriving for 0.6 s, the old loops play instead. With Animation set to Off, levels are ignored. |

**How it was tested:**
- **Python (22 checks, all passing):**
  - the meter: scale, noise floor, at most 12 updates a second, short peaks kept once, a single `end`, word pulses;
  - standard-voice recording with a fake microphone and clock: still for room noise, large for speech, ends when recording stops;
  - **the real Windows speech engine, run silently: it reported 5 word starts for "one two three four"**;
  - live voice with a fake Gemini Live session and speakers: playback level, the event order (responding, listening on interrupt, responding, listening), the mouth stopping within 150ms of an interruption (measured: 0ms), and "listening" shown at that moment.
- **Browser copy of the interface:** without levels the old loops run; with them the ring goes from 2.1px (quiet) to 10.9px (loud); the mouth scales from 0.5 × 0.25 (silent) to 1 × 1.05 (loud) and follows values in between; word pulses open then settle to 0.15; a lost `end` falls back after 0.6 s; levels survive mood changes; Animation Off ignores them. The browser pane was hidden, so transitions were finished instantly (Web Animations API) to read the final styles.
- **Real app:** restarted on the new code with a clean log. The provider tests (46) still pass.

**Not tested yet:** speaking to Lumi in the real app (it needs your microphone, and live voice needs Gemini, which was timing out), and how the ring looks with your own mic's loudness. If it's too lively or too calm, `QUIET` and `LOUD` in `lumi/levels.py` set the range.

### E5 (done, 31 Oct 2026)

You can stop Lumi mid-request, Lumi has a "waiting for your answer" look ready for future approval prompts, and it reacts quietly to music and breaks.

| Area | What changed |
|---|---|
| Stop | **Esc**, the chat's send button (it becomes **Stop** while Lumi works), or a new **stop button** in the compact island stops the request. The run ends at once as `cancelled`: Lumi goes back to normal with no reaction, the chat frees up immediately and shows "Stopped", and any part of the reply that had already arrived stays, faded. Esc with nothing running closes things as before. |
| Behind the scenes | `ActivityBus.cancel()` ends the open run and flags it (`Run.cancelled`). The work stops at its next safe point (`run.check()`): while the reply streams, before each tool round, before each tool (a tool requested after Stop never runs), and every 0.1 s while recording. Speech stops between words. Turning the mic off ends a live session as `cancelled`. A reply that arrives after Stop is dropped. The stopped request's conversation is set aside, so the next question starts a fresh one at once instead of sharing it. A newer request also cancels an older one. |
| Waiting | The `needs_input` phase shows the waiting look (Lumi looks at you, blinks slowly, sways a little) with the question as the island label, and has no time limit. Nothing uses it yet; it's ready for approval prompts. |
| Small reactions | Music starting gets a nod; a new track makes Lumi glance up at the title; a focus break starting gets a little stretch. They happen only when Lumi isn't busy, and at most once every 20 s. After any request, Lumi goes back to what's true on the PC (music, focus, break, sleepy). |

**How it was tested:**
- **Python (24 checks, all passing):**
  - the bus: cancel with nothing running, exactly one `run_finished` (cancelled), late events dropped, `check()` raising, no run left open, a new run cancelling the old;
  - typed chat cancelled while the reply streams: the result says cancelled, nothing is streamed after Esc, and the conversation is reset;
  - a tool requested after Esc never runs;
  - voice cancelled while recording: stops at the next 0.1 s block, with no error and the ring ended;
  - speech stopping at the next word;
  - live sessions ending by mic-off (`cancelled`) and by idle timeout (`ok`);
  - the window's `cancel_run` (hush, set the conversation aside, stop live voice);
  - Stop then an immediate new question: it gets a fresh conversation, and the stopped question's late reply doesn't disturb it.
- **Earlier suites still pass:** providers (46), E4 (22; I made its fake speaker drain in 20ms steps because one check was timing-dependent), and the state controller in Node.
- **Browser copy of the interface:**
  - chat: Stop during a tool frees the chat at once and shows "Stopped", and the next question works;
  - compact island: the stop button appears only during a request (the island widens to 196px; the button sits inside the island and clears the label) and stops it;
  - Esc: cancels while a request runs and closes the chat when nothing runs; no reaction on cancel;
  - waiting: the look, the label and the stop button;
  - music: one nod, nothing again within 20 s, a glance on track change; a break starting gets one stretch; the break look returns after a request.
- **Real app:** restarted on the new code with a clean log.

**Not tested yet:** stopping a real request in the real app (no provider was answering during testing), and seeing the new stop buttons on screen: the browser pane was hidden, so layout was checked by measurement rather than by eye.

## Phase P: Choice of AI provider (done, 31 Oct 2026)

Lumi is no longer tied to Gemini. Settings → Lumi and voice → **AI model** chooses who answers: **Gemini**, **Claude**, **OpenAI**, or **Other (OpenAI-compatible)**. "Other" covers Ollama, LM Studio, OpenRouter, Groq and similar servers.

| Area | What changed |
|---|---|
| Provider layer | New `lumi/providers/`: one adapter per provider (`gemini.py`, `claude.py`, `openai_compat.py`), each offering the same small interface, `send(message, on_text) -> (text, tool calls)`. `chat.py` keeps one tool loop for all of them, so activity events, reactions, receipts and streaming work the same whichever provider answers. Each SDK is imported only when its provider is chosen. |
| Tools | Tool schemas are built from the same Python methods (names, type hints, docstrings) for every provider. Arguments are checked against the schema before a tool runs; wrong ones are sent back to the model as an error instead of running the tool. |
| Claude | Official `anthropic` SDK; default model `claude-opus-5-5`, with Sonnet 5.5 and Haiku 5.5 suggested in Settings. Effort `low` on current models (short answers come back faster). Server-side refusal fallback (`fallbacks: "default"`) on models that support it. A refusal ends the run with "I can't help with that one." Thinking blocks are passed back unchanged, tool inputs stream and are checked before use, and a cut-off tool call is never run. |
| OpenAI and others | Official `openai` SDK with an optional server address (default `http://localhost:11434/v1`, Ollama). The key is optional for "Other". If a local model can't call tools, Lumi keeps chatting without them. |
| Keys | One Windows Credential Manager entry per provider. Environment variables still win: `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`. The existing Gemini key is kept as it is. |
| Voice | Standard voice works with every provider. Live voice is Gemini Live, so it's offered only with Gemini; with another provider the mic uses standard voice, and Settings says so. The first-use privacy notice and the About page now name the provider your words go to. |
| Timeouts | Every provider now has a 60-second request timeout, so a stalled service ends the request with an error instead of leaving Lumi thinking. |

**Also fixed:** hidden Settings pages were still showing, because a CSS `display` rule overrode the `hidden` attribute. All three pages appeared stacked, and the Remove key button couldn't be hidden.

**How it was tested:**
- **Python, with fake SDK clients for each provider (46 checks, all passing):**
  - tool schemas and argument checks;
  - Claude: the exact request (fallback beta on Opus 5.5 and none on Haiku, effort, tools with input streaming, no sampling parameters), streamed text, tool calls, all tool results in one turn with `is_error` on bad arguments, thinking blocks kept, refusal, a cut-off tool call, unreadable tool JSON retried, and blocks from a declined model left out after a mid-answer fallback;
  - OpenAI-compatible: tool calls rebuilt from streamed pieces, broken JSON, tool messages, and a model without tool support;
  - Gemini: function calls (float minutes made whole) and streamed text;
  - the shared tool loop: events in order, bad arguments never run, the tool-round cap resetting the session, a refusal, and errors naming the provider;
  - choosing a provider: missing keys, a local server with no key, an unknown provider falling back to Gemini, and the privacy-notice wording.
- **Browser copy of Settings:** switching providers swaps the key row, the model and its suggestions, and the server row (Other only); live voice is disabled for non-Gemini providers, with an explanation; keys save per provider.
- **Real app:** restarted on the new code with a clean log.
- **Real Gemini (your saved key, model `gemini-3.8-flash`):**
  - one request reached Gemini, which asked for the `start_focus` tool through the new path;
  - the next requests timed out on Google's side (504 DEADLINE_EXCEEDED, even for "Say OK."), which is what led to adding the timeouts.

**Not tested yet:** a full real answer from any provider (Gemini was timing out on Google's side during testing; there are no Claude or OpenAI keys on this PC), and the chat panel in the real app with a provider other than Gemini.

## Phase F: Fixes from the island design critique (done, 31 Oct 2026)

An Impeccable critique of `ui/island.html` scored the island **25/40 (Acceptable)**, with 3 major and 2 minor issues. The report is saved in `.impeccable/critique/`. You chose to fix all five, to make Lumi peek as a setting, and to keep short labels in a steady pill.

| Issue | What changed |
|---|---|
| **P1: labels didn't fit the pill** (they wrapped and clipped with Stop showing) | Shorter labels (verb + noun: "Reading note…", "Adjusting music…", "Checking PC…"; "Thinking…" instead of "Understanding…"). The label is always one line, ending in "…" if it's too long. The pill is now sized to the measured label plus the Stop button (140–280px), instead of a fixed width. |
| **P1: the pill jumped during a request** (status, then a toast, then status again, with Stop vanishing) | While a request runs, receipts appear inside the same status shape ("✓ Focus started for 25 minutes"), so Stop stays. Lookups add no toast, since what Lumi looked up is in its answer. The last action is confirmed once, when the request ends. |
| **P1: Lumi covered your work all day** | New setting, Settings → Lumi and voice → **When Lumi is quiet**: *Peek from under the island* (the new default) or *Always show in full*. Peeking tucks Lumi behind the pill with only its eyes showing. It comes out for anything it has to say (a mood change, a reaction, a bubble, a card, a request) or when the pointer comes near the island or Lumi, and tucks back 1.5 s after things are quiet. In the real app, 32px of Lumi now shows below the island, against 66px before, and the window's clickable area shrank with it. |
| **P2: errors were dead ends** | Chat errors now carry their way out: **Open Settings** (missing key, can't connect) or **Try again**. Python says which (`action: settings / retry`). Voice and live-voice errors that only Settings can fix, and a shortcut that can't be registered, now show a clickable card with Open Settings instead of a vanishing bubble. When a request gets stuck, the watchdog stops it and offers **Try again** (asks the question again, or listens again). |
| **P2: keyboard, screen reader and contrast** | The island's spoken label now describes what's showing ("Now playing: Blue in Green by Miles Davis. Press Enter for the player"; "Focus, 24:59 left. Press Enter for the timer"). The command bar announces the highlighted result (`aria-activedescendant`, `aria-selected`, a correct `aria-expanded` and `aria-controls`). The focus chips are one Tab stop, and the arrow keys move the choice. The chat and command fields show a focus ring. White text on blue now uses `--blue-strong` `#2E6BE0` (4.9:1; it was 3.2:1). The "✕" and "⚠" text characters, and the "✓"/"✕" marks in receipts, are now drawn icons. |

**How it was tested:**
- **Python:**
  - 6 new checks: label length, "Thinking…", the new setting (default, saving, rejecting bad values, sent to the page), and the Settings action on a missing-key error;
  - every earlier suite still passes: providers 46, E4 22, E5 24, and the state controller in Node.
- **Browser copy of the interface:**
  - all 11 labels fit on one line (17px tall) without touching Stop;
  - for a whole request the pill keeps one shape, and Stop is never hidden;
  - the receipt shows inside the pill, a lookup adds no toast, and there's one confirmation at the end;
  - peek tucks in after 1.5 s (top 27px) and comes out for the pointer, a bubble and a reaction; "Always" keeps Lumi out;
  - the Settings card and its button work, and chat errors show Open Settings or Try again;
  - the spoken label for music, the command-bar announcements and the arrow keys on the chips all work;
  - the Next button is `#2E6BE0`.
- **Design detector** (re-run on `ui/island.html` and `ui/settings.html`): the contrast failure is gone. What's left is the three dashboard-tile warnings (false positives: their contents are centred in a fixed 76px height) and the same kind of warning on Settings' existing position switch, which wasn't touched.
- **Real app** (state read over a local DevTools port, no clicks): Lumi peeks with its eyes at 42–54px, just under the pill's edge at 45px. The log is clean, and the app was restarted without the port afterwards.

**Not tested yet:** how the peek looks and feels on your screen over a day; the Try again and Open Settings buttons with a real provider; and a screen reader actually reading the new labels.

## Fix: "the AI isn't working anymore" (31 Oct 2026)

**Cause:** nothing in Lumi was broken. The saved model `gemini-3.8-flash` was overloaded at Google: "503 UNAVAILABLE … high demand", and earlier 504 timeouts. The key is valid, and the model exists. A check of the model list also showed that Lumi's built-in default, `gemini-2.5-flash`, has been retired (404), so a fresh install would have failed too.

| Change | Details |
|---|---|
| Your model | Switched to **`gemini-3.5-flash`** (your choice), which answered at once. You can change it back in Settings. |
| New defaults | The default model is now `gemini-3.5-flash`. Settings suggests `gemini-3.5-flash`, `gemini-3.8-flash` and `gemini-3.5-flash-lite`. The live-voice default is still available and unchanged. |
| Backup model (your choice) | New setting, **Backup model**, in Settings → AI model (Gemini only); the default is `gemini-3.5-flash-lite`, and leaving it empty turns it off. If the chosen model is busy (rate-limited 429, overloaded 500/503/504, or no answer within 25 s), Lumi asks the backup the same question, carrying the conversation over. The rest of that conversation stays on the backup; the next conversation tries your model first again. Lumi shows "Trying another model…", which also counts as progress, so the 45 s watchdog doesn't give up during the switch. Other errors, such as a bad key, a retired model or a bad request, are shown as before with their buttons, and Stop is never retried. |
| Music buttons | Fixed a crash ("A coroutine object is required"). Windows' media calls return a Windows async operation, not a Python coroutine, so they're now awaited inside one. If an app ignores the request, the keyboard media key is sent instead. |

**How it was tested:**
- **Offline checks (12 new, all passing):**
  - a busy model hands over to the backup with the history, and the conversation stays there;
  - 429, 504 and network timeouts count as busy; 400, 401, 403 and 404 don't;
  - Stop is never retried; with no backup set, the error is shown;
  - play/pause works, and an ignored "next" falls back to the media key.
- **Earlier suites still pass:** providers 46, critique fixes 6, E5 24.
- **Real Gemini, through Lumi's own chat code, with a pretend focus timer:**
  - with your settings, it answered "hello there";
  - with `gemini-3.8-flash` (busy), it switched at 27.5 s with "Trying another model…" and the backup answered at 34.5 s.
- **Real app:** restarted on the new code with a clean log.

**Not tested yet:**
- the music buttons with real music playing;
- typing a question in the real chat panel. Answers came back, but Google was slow: 35 s for a short reply.

## Phase G: More feelings and play (done, 31 Oct 2026)

You chose eight new emotions, five new ways to play with Lumi, and a way to try out reactions that normally happen only now and then: buttons in Settings that play on the real Lumi.

**New emotions and what triggers them**

| Emotion | Looks like | Happens when |
|---|---|---|
| Surprised | Wide eyes, a little "o", a jump | You summon the command bar (at most every 20 s, and only when Lumi isn't busy) |
| Shy | Blushes, looks away, small head tilt | Your pointer rests on Lumi for 2.5 s, or you say something nice in chat ("thank you", "you're the best"…) |
| Sad | Droopy eyes, a sigh, slightly muted colour (2.2 s) | You stop a focus session early, or two requests fail in a row (instead of a second "puzzled") |
| Giggle | Happy eyes, quick mouth, a bouncy wiggle | You double-click Lumi |
| Happy | Happy eyes, rosy cheeks, a contented wiggle | You pet Lumi (rub the pointer back and forth over it) |
| Dizzy | Spinning eyes and a wobble | You shake the island (drag it quickly back and forth) |
| Yawn | Closed eyes, a big yawn and a stretch | Before dozing off when you're away, and now and then before Lumi goes still after a quiet spell (Full animation only, at most every 20 minutes) |
| Notice | Perks up, looks at the island, a small drawn "!" | Lumi has something new for you: a weekly summary, "break's over", or a voice notice. Windows notifications from other apps aren't read: notification mirroring is still an optional extra, not built. |
| Thinking in chat | Thought dots drift up beside Lumi | While Lumi thinks or looks something up (typed chat and voice) |

**New interactions**
- **Dance:** while music is playing, Lumi bobs to a steady beat. It dances in the background look, so it also dances while peeking. It's calmer with Subtle animation and off with Animation Off. The beat is fixed, not taken from the song.
- **Pet:** rub the pointer back and forth over Lumi; it gets happy.
- **Double-click:** Lumi giggles. A single click still opens chat, now after a 0.26 s wait to tell the two apart.
- **Press and hold:** Lumi squishes, and hops when you let go. A hold never opens chat.
- **Shake the island:** a quick back-and-forth drag makes Lumi dizzy. Python spots it from the window's drag positions: 4 turns within 1.2 s, at least 8px each way, once every 3 s.

**Try a reaction** (Settings → Lumi and voice): buttons in three groups.
- **Reactions (14):** Greet, Happy, Giggle, Surprised, Shy, Sad, Dizzy, Yawn, Notice, Done, Nod, Rethink, Puzzled, Celebrate.
- **While working (7):** Listening and Speaking (with made-up sound levels so the ring and mouth move), Thinking, Checking, Working, Replying, Waiting.
- **Moods (5):** Dancing, Music, Focus, Break, Sleepy.

Each one plays on the real Lumi for about 2.5–3.5 s, with its name shown in the island. Lumi comes out of peeking for it, and a try-out never plays over a real request.

**How it was tested:**
- **Python (9 checks):**
  - shake detection: a normal drag, a quick back-and-forth, the 3 s pause, tiny jitters, a slow back-and-forth;
  - the Settings try-out API (sends the reaction; refuses unknown names; 26 entries);
  - stopping focus early sends `stopped` and `kind`.
- **Node:** all 8 new reactions have timings, and the earlier state-controller checks still pass.
- **Browser copy of the interface:**
  - all 26 try-outs apply the right look without peeking; the "!" and thought dots show (opacity 1); Listening and Speaking get moving levels;
  - double-click giggles without opening chat, and a single click opens chat;
  - holding squishes, then hops on release without opening chat; petting gives happy; resting the pointer gives shy;
  - the shake message gives dizzy;
  - dancing starts with music, stops on pause, and stays off with Animation Off;
  - focus stopped early gives sad, going away gives a yawn, and two failures in a row give puzzled then sad;
  - a compliment gives shy, the weekly summary gives notice, and the command bar gives surprised (when Lumi isn't busy).
- **Real app** (over a local DevTools port, no clicks, no screenshots): the giggle try-out played (`mood-giggle`, "Giggle" in the island, Lumi out of peeking, back to normal after), and the log was clean. Restarted without the port afterwards.

**Not tested yet:** how each emotion looks on your screen (that's what Try a reaction is for), petting and shaking with a real mouse, and dancing over a long listening session.

## Phase H: Claude Code and Codex on the island (done, 1 Nov 2026)

You asked for Lumi to run Claude Code and Codex from the island, to show what a session is doing as node states, and for a new expression: Lumi in glasses, thinking, while they run.

**Where the tools are:** neither is on PATH. Lumi finds the ones the desktop apps install: the newest `claude.exe` under `%LOCALAPPDATA%\Claude-Data\…\claude-code\<version>\`, and `codex.exe` under `%LOCALAPPDATA%\OpenAI\Codex\bin\`. PATH and npm installs are checked first.

| Part | What it does |
|---|---|
| **Run from the island** | New **Agents** panel (dashboard tile, the compact island while an agent works, or the command bar). Pick Claude Code or Codex, a folder, and **Can edit files** or **Read only**, then type the task. Claude Code runs as `claude -p … --output-format stream-json` (edit: `--permission-mode acceptEdits`; read only: only Read, Grep, Glob and web tools). Codex runs as `codex exec --json` with the `workspace-write` or `read-only` sandbox. Neither can ask for approval when run like this, so a step it isn't allowed to take shows as a failed node. **Stop** ends the agent and everything it started. |
| **Command bar** | `claude <task>` and `codex <task>` start straight away in the last folder (or open the panel with the task filled in if no folder has been chosen yet); `agents` opens the panel. |
| **Your own sessions** | Sessions you run yourself (terminal, Claude desktop, Codex desktop) show up too. Lumi reads the logs both tools keep on this PC: `~/.claude/projects/*/*.jsonl` and `~/.codex/sessions/<date>/rollout-*.jsonl`, only files written in the last 20 s, every 1.5 s. Codex's built-in reviewer logs are skipped. Nothing is sent anywhere. Off switch: Settings → General → **Show Claude Code and Codex sessions**. |
| **Node states** | Each session is a chain: your task → each step (Thinking, Reading *file*, Editing *file*, a command, Searching files, Searching the web, a tool, Starting a helper, Updating the plan) → Done / Stopped / problem. Nodes are blue and pulsing while running, grey when done, red if failed; repeats merge ("Editing island.js ×9"). The compact island shows the current step and the last 7 nodes as dots; the panel shows the full chain, with tabs when several sessions are going. |
| **Lumi's coding look** | While any agent works, Lumi wears round reading glasses, reads along a line, looks up to think (thought dots), and bobs gently. A new session gets a "notice"; finishing gets a hop, a problem gets "puzzled". **Coding** is in Settings → Try a reaction → Moods. |
| **Fixable failures** | Known errors become a next step, e.g. "Claude Code's own login has no credit. In a terminal, run claude and type /login." |

**Something to know:** on this PC the standalone `claude.exe` answers **"Credit balance is too low"**. The Claude desktop app signs in its own way; the command-line tool outside it uses a login with no credit. Until you run `claude` in a terminal and `/login` with your subscription, runs from the island will stop with that hint. Following your own Claude Code sessions isn't affected, and Codex works.

**How it was tested:**
- **Parsers on real logs:** this Claude Code session's own log (prompt, edits merged into one node, a running command), a real Codex desktop session (commands, an image, answers, Done), and the Codex and Claude probe outputs.
- **Real runs through the manager:**
  - Codex, read-only, "list the files here": prompt → Running a command (`Get-ChildItem -Name`) → answer → Done in 15 s;
  - Claude Code: ends as a problem with the login hint;
  - Stop during a Codex command: ended as Stopped 0.5 s later;
  - bad input (no task, missing folder, unknown agent) gives a message;
  - the watcher found this live session, with its title and folder;
  - the command bar offers `Ask Claude Code: "fix the bug"`.
- **Browser copy of the interface** (with a pretend Python side):
  - panel opens with the right defaults; folder picking, mode and agent switches work; the run is sent with folder, task and mode;
  - nodes appear live with icons and states;
  - the pill shows `Codex · Reading settings.css` with dots, then "is done" (green) or "hit a problem" (red), and clears after 6 s;
  - Lumi wears the glasses while it runs (screenshot), and in the try-out;
  - tabs switch between sessions; Stop only shows for sessions started from Lumi;
  - the dashboard fits the new tile (button tiles 64 → 58 px, no overflow).
  - Fixed during testing: the panel shifted 23 px sideways when the task field took focus while the island was still growing.
- **Real app:** started on the new code with a clean log (only the existing comtypes warning).

**Follow-up, same day: testing a Claude Code run after you logged in.**
- Runs still stop at once with "Credit balance is too low", in both read-only and edit mode.
- `claude auth status` shows why: the CLI is signed in with `authMethod: api_key` ("/login managed key"). That's an Anthropic Console organization billed per use, and it has no credit. It isn't your Claude subscription.
- **To fix:** in a terminal, run `claude`, type `/logout`, then `/login`, and choose the **Claude account with subscription** option (not Anthropic Console).
- Also fixed: when Lumi is started from inside a Claude desktop session (as it was during testing), the agent no longer inherits that session's private endpoint and sign-in settings (`ANTHROPIC_BASE_URL`, `USE_LOCAL_OAUTH`, `CLAUDE_AGENT_SDK_*`). It wasn't the cause here, but it would have sent runs to the wrong place.

**Not tested yet:**
- how it looks on your screen over a real working session;
- an island-started Claude Code run that succeeds (needs the subscription login above);
- a Codex run in "Can edit files" mode that changes files;
- several agents at once over a long time.

## Fix: critical and high bugs from the functional test (6 Nov 2026)

A functional test of the whole app found 1 critical and 7 high bugs. All eight are fixed. The medium and small ones from that test are not.

| # | Bug | Cause | Fix |
|---|---|---|---|
| 1 | **Settings couldn't load:** empty dropdowns, every switch off, no messages | pywebview runs each reply beside a global `var keys`; `settings.js` also declared `keys`, so the browser rejected every reply, and pywebview still reported success | Renamed it `keyInfo` (`ui/settings.js`) |
| 2 | With no saved folder, the command bar started an agent in Lumi's own folder, able to edit files | `Path('')` means the current folder, so the check always passed | `lumi/api.py` opens the panel; `AgentManager.run` refuses an empty folder |
| 3 | API errors in sessions you run yourself (rate limit, no credit, server trouble) stayed "running" for 10 minutes | Only `end_turn` ended a turn. Claude Code writes errors as its own `stop_sequence` lines | A line flagged as an API error ends the session as failed, with its hint. A plain `stop_sequence` line ("No response requested.") ends it as finished |
| 4 | Prompts starting with pasted text were ignored in sessions you run yourself | Anything starting with `<` counted as bookkeeping | New `_asked()` in `lumi/agents.py` keeps your words, or the paste if that's all there is |
| 5 | The Agents panel never closed by itself | `focusKeepsOpen()` excluded the chat box but not the agent box | Excluded it too; the box keeps the panel open only while it has text |
| 6 | Replies still streaming were cut off at 45 s | Streamed text didn't count as progress for the watchdog | Each piece of text restarts it. A reply that really stalls still gets the card after 45 s |
| 7 | Dragging across text moved the window | `easy_drag=True` drags from anywhere, and the drag class covered the whole island | `easy_drag=False`. Notes, chat, agents and the command bar now drag by their headers (the command bar has none). The compact island, Lumi, and the dashboard, music, focus and menu panels drag as before |
| 8 | Two agents could start at once, leaving one that Stop couldn't reach; a finished run could block the next with "still working" | The check and the start were separate steps, and a process still exiting counted as working | `_starting` holds the place until the process exists; a session that has reported its end no longer blocks; the form ignores a second Enter |

**A mistake caught while fixing #3:** the test report called these sessions stuck, and the first fix marked `stop_sequence` as finished. That made a Claude Code "no credit" failure show as Done. A check of real logs then showed that every `stop_sequence` line is written by the tool itself, and most are errors, so #3 was changed to the fix above.

**How it was tested** (on scratch copies of the fixed code, with a separate `config.json`):
- **Python (new checks, all passing):** an empty folder from both paths; API errors in both spellings; empty turns; pasted prompts; three submits at once start one agent; a lingering process doesn't block; a failed start doesn't block the next.
- **Real logs, replayed:** 40 Claude Code logs with no crashes, none older left "running", and 26 prompts with pasted text started a clean turn.
- **The real app, driven over a local DevTools port with simulated mouse events:**
  - Settings shows saved values, shows errors, gets replies and has no script errors;
  - text in the note, chat and agent box doesn't move the window, while the island, Lumi, the dashboard and panel headers do;
  - a real Claude Code run shows as failed with the login hint, and Codex starts straight after and finishes;
  - double Enter sends one run;
  - streaming past 52 s isn't cut off, and a stalled reply gets the card at 45 s;
  - no script errors.
- **One check failed once:** in one full run the Agents panel stayed open. It closed in the other full run and 6 out of 6 repeats, including right after Settings. The repeats show the real cursor crossing the island at times, and a cursor resting on the panel keeps it open on purpose. That's the likely cause, but it isn't proven.

**Not tested yet:** dragging and selecting text with a real mouse; a successful Claude Code run (the account still has no credit); the folder picker. Voice, multiple displays and hiding in full-screen apps weren't part of this test.

## Phase I: Skins (done, 6 Nov 2026)

You chose full characters (shape, details and accessories, not just a hat) in all four themes. Each is drawn in code, so it stays sharp and needs no image files.

| Theme | Skins |
|---|---|
| Original | Classic (the only skin that uses the Colour setting) |
| Animals | Cat, Bunny, Bear |
| Tech | Robot, Pixel, Hologram |
| Nature | Cloud, Slime, Sprout |
| Seasonal | Santa hat, Pumpkin, Party |

| Area | What changed |
|---|---|
| Moods | Moods used to repaint Lumi's body directly. They now set one variable, `--body`, which the body and the ears, tails and drips all use, so everything tints together and returns to the skin's colour afterwards |
| Drawings | `ui/lumi-skins.js` holds each skin's art, used by both the island and Settings, so the picker shows exactly what you'll get. `ui/lumi-skins.css` holds the shapes. Names and colours are in `SKINS` in `lumi/config.py` |
| Drawing rules | Art keeps clear of the eyes, the glasses and the "!", and fits the 15px under the island. Nothing outside the body is see-through, because the window's transparency is a colour key and soft edges would fringe. Details on the body (pumpkin ribs, cat stripes) are a shade of the current colour, so they suit every tint |
| Settings | Lumi and voice → **Skin**: a tile for each skin. Picking one applies at once, and Lumi comes out for a happy wiggle so you can see it even while peeking. With any skin but Classic, the Colour row is disabled and says why. The small Lumis in the command bar and Agents panel take the skin's colour |
| Seasonal | **Dress up for the season** (off by default): Pumpkin 24–31 October, Santa hat 18–26 December, Party 31 December–1 January. Your own skin comes back afterwards, and the change happens within a minute even if Lumi is left running |

**How it was tested** (a scratch copy of the app; your `config.json` wasn't touched, and with no `skin` saved you start on Classic):
- **Every skin in 13 moods, on one contact sheet, checked by eye.** This caught two things, both fixed: fixed-colour details clashed with mood tints (orange pumpkin ribs on blue), and the hologram's floor tilted with Lumi's head.
- **The real app, driven over a local DevTools port:** ears tint with the body and the skin's colour returns; a mood change never removes the skin; picking a skin dresses Lumi at once and brings it out; the Colour row disables and explains itself; an unknown skin is refused; back to Classic restores your colour and removes the accessories; the seasonal switch saves and leaves today alone; a reload keeps the skin; no script errors.
- **Real views:** peeking (ears and hats tuck behind the island), full view, the coding glasses, and a speech bubble.
- **Python:** the first and last date of each season and the days either side; a seasonal skin overriding the chosen one; a bad saved skin falling back to Classic.
- **Design detector:** nothing new to fix. The padding warnings are on older parts of the UI, and the stripes advisory is the hologram's scanlines, which are deliberate.

**Not tested yet:** how the skins look on your own desktop, against your wallpaper (the sheet used a plain dark background); a festive date arriving in the real app (only the date logic was tested); the skin picker with a keyboard or screen reader.

### More Christmas skins (9 Nov 2026)

You chose four more, and a different Christmas skin each day.

| Skin | Looks like |
|---|---|
| Reindeer | Brown, with antlers, soft ears, a lighter muzzle and a shiny red nose |
| Snowman | Snow-white, with a top hat, a carrot nose and a red striped scarf |
| Gingerbread | Biscuit brown, with white icing at the top and bottom, and two gumdrop buttons |
| Elf | A green hat with a gold bell, a red band, and pointy ears that tint with Lumi |

**Seasonal dress-up:** from 18 to 26 December Lumi now wears a different Christmas skin each day, in turn: Santa hat, Reindeer, Snowman, Gingerbread, Elf, then round again. Christmas Day is the Snowman. Halloween and New Year are unchanged. The list is `CHRISTMAS_SKINS` in `lumi/config.py`, and the Settings description says so.

**How it was tested** (a scratch copy of the app):
- **Python:** 17 to 27 December gives nothing, then the five skins in turn, then nothing; Halloween, New Year and an ordinary day are unchanged; every skin in `SKINS` has a drawing.
- **The new skins in 13 moods, next to the Bear, checked by eye:** they tint correctly and keep clear of the eyes, glasses and "!". The snowman's thin scarf stripes read like ruler marks at real size, so they're now bolder and fewer, checked again close up.
- **The real app:** peeking (hats and antlers tuck behind the island) and full view with the coding glasses; Settings shows 17 tiles and the new description; clicking Gingerbread, Snowman, Gingerbread and Santa hat dresses Lumi each time; no script errors.
- **One false alarm:** a check said picking Gingerbread didn't change Lumi. My first test run had already picked it, so the second click landed on the tile that was already chosen, where correctly nothing happens.

**Not tested yet:** a Christmas date arriving in the real app (only the date logic was tested).

### Christmas reactions (9 Nov 2026)

You asked for all five. They happen only from 18 to 26 December with **Dress up for the season** on, and some replace a reaction Lumi already had, so they add no extra noise. All five are also in Settings → Try a reaction → **Christmas**.

| Reaction | What you see | When |
|---|---|---|
| Snowfall | Snowflakes drift down past Lumi, who looks up and sways | Every 4–8 minutes while Lumi is quiet and you're at the PC (reusing the 20 s limit on small reactions) |
| Present | A gift pops up beside Lumi, the lid flies off, sparkles burst and Lumi hops | Instead of the hop when a focus session finishes |
| Jingle | A gold bell swings above Lumi while it wiggles with happy eyes | Instead of giggle (double-click) and happy (petting) |
| Brrr | A shiver, squeezed eyes, a small "o" and three puffs of frosty breath | Coming back after being away, before the usual welcome |
| Merry Christmas | Two hops, red and green sparkles, and a flurry of snow | Lumi's first hello on 25 December, in place of "Good morning" |

| Area | What changed |
|---|---|
| Python | `is_christmas()` in `lumi/config.py`. The page's preferences now carry `christmas`, and the once-a-minute check sends them again when Christmas begins or ends, even when the skin stays the same (if you'd already chosen the Santa hat). The greeting on 25 December is "Merry Christmas" |
| Page | New elements beside Lumi: snow, gift, bell and breath. Each is solid and leaves by shrinking, not fading, because half-see-through pixels would show grey through the window's colour key. Snowflakes have a pale blue edge so they show on light skins and wallpapers. With Animation off nothing appears, and Lumi keeps its face |
| No sound | Jingle is visual only for now; sound effects are the next step |

**How it was tested:**
- **Python:** 18 to 26 December only; the flag on only with the seasonal switch on; the watcher noticing Christmas starting with an unchanged skin; "Merry Christmas" on the 25th only with the switch on, and the usual greeting otherwise.
- **The real app (a scratch copy):** each reaction played from its Settings chip and captured at four moments; with Christmas off, focus finishing, double-click, coming back and petting still give the old reactions, and with it on the new ones; the welcome follows Brrr; gift, bell, snow and breath are hidden afterwards, and stay hidden with Animation off; no script errors.
- **Seen and fixed:** the snowflakes nearly vanished against a light Lumi, so they're now a little bigger with a pale blue edge, checked again on the Snowman and on Classic.

**Not tested yet:** the 4–8 minute snowfall timer running in the real app (its condition was reviewed, and the reaction itself tested); the reactions on your own wallpaper.

### Star and Jumper: skins from your followers (9 Nov 2026)

You asked your followers for Christmas skin ideas and got three. Two are built:

| Idea | Built as |
|---|---|
| "A star with a Christmas hat, holding a peppermint stick" | **Star**: a golden, softly rounded five-point star in a Santa hat, with a red-and-white candy cane in a tiny hand (Lumi's first hand). Built as suggested |
| "Minion with a Christmas hat" | Not built: Minions belong to Illumination and Universal, and a lookalike in an app you're launching could be taken down. What the reference pictures had in common was a cosy Christmas outfit, so that became **Jumper**: Lumi in a red knitted jumper with a collar, a green band of white knitted dots, a snowflake and a ribbed hem |

| Area | What changed |
|---|---|
| Star | The body is drawn in `lumi-skins.js` (the usual one steps aside), so moods tint the star itself. A star can't wear the listening ring (it would be a box), so on this skin listening shows as the blue tint and wider eyes |
| Click area | The painted area that makes Lumi clickable shows as a dark patch wherever nothing covers it, and the usual oval would poke out between the star's points. For the Star it's a smaller oval (`hitTargets` in `island.js` now allows a per-skin inset), and changing skin repaints it |
| Jumper | The jumper is part of the body's own fill (CSS layers), so it follows Lumi's shape exactly; the face above stays the skin's cream colour and tints with the moods |
| Rotation | Over Christmas, in turn: Star, Santa hat, Reindeer, Snowman, Gingerbread, Elf, Jumper. The Star opens it on 18 December and is back for Christmas Day |

**How it was tested:**
- **Both in 13 moods, next to the Santa hat, checked by eye:** they tint correctly, the hat and candy cane stay on through tilts, and the jumper never covers the mouth.
- **The star's click area, measured in the real app:** every point on the painted oval sits at least 3.4 units inside the star's edge, so there are no dark patches; other skins keep the usual, bigger oval.
- **The real app:** peeking (the star's eyes just under the island), full view, the coding glasses on the star, and the jumper; Settings shows 19 tiles; picking Star and Jumper dresses Lumi each time from a clean start; no script errors.
- **The rotation:** 18 to 26 December gives Star, Santa hat, Reindeer, Snowman, Gingerbread, Elf, Jumper, Star, Santa hat; nothing either side.
- **One false alarm:** a re-run said picking Star didn't work, because the first run had already saved Star. From a clean start it works every time.

**Not tested yet:** clicking the star with a real mouse (the click area was checked by geometry).

## Sound effects, phase 1: Christmas (9 Nov 2026)

**Decisions:** sounds are made in code, not from files, because the bundled sound files in `video/` have no recorded licence for shipping in an app. Sounds are **off by default**, and Lumi asks once (your choice). Phase 2 (everyday moments: focus done, break over, milestones, agents finishing, small cartoon sounds) is next.

| Area | What changed |
|---|---|
| Engine | New `ui/lumi-sounds.js`: each sound is a short recipe of tones and filtered noise, all in C major, timed to its animation. A reaction plays its sound when it starts (`onReaction` in `lumi-state.js`), so a queued reaction's sound waits for its turn |
| Sounds | Jingle (sleigh bells as the bell swings), Present (a pop as the lid flies off, then a rising sparkle), Snowfall (three far-off chimes, the softest), Brrr (teeth chattering through the shiver), Merry Christmas (four bright notes over the hops) |
| Quiet rules | Silent when Sounds is off; while Lumi listens or speaks, so the mic never hears it; while the island is out of sight for a full-screen app or Hide 1 hour (Python now tells the page, `visibility`); and at most one sound every 1.5 s |
| Asking once | Six seconds after start, never during the first-run tour, Lumi asks "Want me to make little sounds?" Showing it counts as asking (`sounds_offered`), answered or not. "Yes, please" turns sounds on and plays a jingle |
| Settings | Lumi and voice → **Sounds** (says what's covered and when it stays quiet) and **Sound volume** (0–100, default 60, disabled while sounds are off). Letting go of the slider plays a jingle at the new volume. With sounds on, the Christmas try-outs play their sounds too |

**How it was tested:**
- **Each sound rendered to a file in the real app and measured:** none clips at full volume; all are under 2.5 s. The first pass was uneven (the present's pop 6 dB louder than the jingle, Brrr barely audible), so they were rebalanced. Now Jingle, Present, Brrr and Merry Christmas peak at −12 to −13 dBFS, and Snowfall at −22 dBFS on purpose. The five sounds were exported at the default volume for you to judge by ear.
- **Python:** the offer once, and never during the tour; volume outside 0–100 refused; the answer turning sounds on and off; the preferences carry both settings.
- **The real app (scratch copy, sound output spied on, so nothing played):** the offer card appears by itself; off is silent; on plays at the chosen volume; reactions without a sound stay silent; silent while listening, speaking or hidden; a second sound within 1.5 s is skipped; Hide 1 hour really tells the page, and again when it's back; the answer turns sounds on; the Settings switch, slider (saves, then jingles at the new volume), refusal of 140 and disabling all work; no script errors (after fixing one: a test's offline renderer refused to be "resumed").
- **Not tested yet:** hearing the sounds through your speakers in the app (they were checked as files); the full-screen case for real (Hide 1 hour uses the same message); Windows' own volume and mute (sounds go through the normal Windows mixer).

## Character polish (9 Nov 2026)

You asked for Lumi's designs to look much better. Every skin and panel was captured from the real app first, enlarged, on a dark and a light background. The panels held up well, so this pass is about the characters, which looked flat and lost their edge on light wallpapers.

| Area | What changed |
|---|---|
| Depth | Every body now has light from the top left, shade to the bottom right and a thin darker rim (`--shade` in `ui/lumi-skins.css`). It's all inside the body, so nothing see-through meets the window's colour key. The listening ring is drawn on top of the shading instead of replacing it. Cloud, Pixel and Star keep flat bodies, because their shapes aren't a single rounded form |
| Edges | The rim gives pale skins (Bunny, Santa hat, Snowman, Classic) an edge on light wallpapers |
| Faces | Eyes have a larger glint and a second small one. Lumi has a faint blush all the time, which moods deepen; not on Robot, Pixel, Hologram or Star |
| Colour | Cloud is a soft blue-white (`#E6F0FF`) so it shows on light backgrounds; Slime and Pixel are slightly less neon. The Star has a highlight, and its sparkle is gold instead of white, which vanished on light backgrounds |
| Settings | The skin tiles use the same shading, eyes and blush, so the picker still shows exactly what you get |
| Panels | Text selection in notes and chat now uses Lumi's blue. Nothing else changed |

**How it was tested:** before and after sheets of all 19 skins at 3x on dark and light backgrounds, compared by eye; in the real app (a scratch copy), idle, listening (the ring and the shading together, with and without a mic level), shy, sad and the Star; the Settings tiles; no script errors.

**Not tested yet:** the new look on your own wallpaper; every mood on every skin after this change (the shading sits under the face, and five states were checked).

### Panel polish (9 Nov 2026)

You asked for the panels too. They were already clean, so this is a refinement, not a new look: the panels now share the characters' light from above.

| Area | What changed |
|---|---|
| Surfaces | New tokens in `ui/island.css`: `--surface` (a touch lighter at the top), `--surface-hover` and `--lift` (a hairline of light on the top edge). Dashboard tiles, focus chips, agent chips, chat bubbles, menu buttons, the selected command-bar row, the card and the speech bubble all use them. The island itself has a very slight top-to-bottom gradient |
| Buttons | The amber focus buttons, the blue send button and the card's main button have a soft gradient and a lit top edge, so they read as pressable |
| Dashboard rings | Drawn as a masked band instead of a ring with a painted centre, so they sit correctly on the new surface |
| Music | Larger artwork tile (60 px) with a violet tint when there's no cover, and tighter spacing |
| Notes | The small capitals "QUICK NOTE" label is now a proper title with an icon, matching Focus and Agents |
| Menu | Settings, Hide 1 hour and Quit each sit on their own button shape instead of bare text |
| Mini Lumis | The small Lumis in chat and the command bar have the same shading as the character |

**How it was tested:** every panel captured before and after from the real app (a scratch copy) and compared by eye: dashboard, music, focus, notes, menu, chat, Agents, command bar, the card and the speech bubble. Nothing overflows, and there are no script errors.

**Not tested yet:** hover and pressed states by eye (their styles were changed with the rest); the focus panel while a session runs.

## Fix: second bug pass, including poor connections (10 Nov 2026)

You asked for a check for bugs, glitches and poor connectivity. The whole test suite was run again first: nothing new had broken, so this pass fixes the medium and small bugs left open on 6 November, plus how Lumi behaves when the internet is poor.

| Area | Bug | Fix |
|---|---|---|
| Connection | "Offline" was decided from one address (1.1.1.1), which some networks block | Online if any of three addresses answers (`ONLINE_PROBES` in `lumi/system.py`) |
| Connection | With no internet, chat said the provider "didn't answer", and voice said the speech service was unreachable | Both now say you're offline, after a 2-second check; chat keeps Try again |
| Connection | An agent that failed for lack of internet showed the tool's raw error | Network errors become "No internet connection. Check your network, then try again." |
| Settings file | Saved in place, so a crash mid-save could leave half a file, and an unreadable file was silently replaced by defaults | Written beside the file and swapped in (retrying if another program holds it open, then falling back to a plain write). An unreadable file is kept as `config.json.bak` |
| Settings | Text such as "false" for a switch was stored as on; a negative display was accepted | Both refused |
| Focus | The timer counted ticks, so a slow page made it run late (60.7 s for a minute) | Counted from the clock: 60.01 s measured |
| Focus | "Today" counted sessions stopped early; the weekly recap didn't | Both count finished sessions |
| Focus | One bad line in `focus_log.json`, or a log of the wrong shape, crashed the summary | Bad entries are skipped |
| Focus | The weekly recap was never offered by itself | Offered 25 s after start, and it waits behind any card you haven't answered |
| Command bar | `focus 500` and `focus abc` quietly became 25 minutes | `focus 500` offers 240 minutes (the longest), `focus 0` one minute, and `focus abc` offers no session |
| Chat | A failed answer vanished when the panel was reopened | Kept in the conversation |
| Chat | A second question could use the first one's conversation while it was still answering | It gets its own |
| Chat | Every AI setting change left a speech thread running; stuck speech could hold the microphone for ever | The old conversation's thread ends; speech has a time limit |
| Lumi's tools | "Volume up 1%" did nothing but reported success | A small request moves one step |
| Agents | The page was told about updates while holding the lock, and the tools were looked for on disk 4 times a second | Told outside the lock; the search is remembered for 30 s |
| Agents | Two calls sharing a step showed it done when the first ended; "Starting up" and "Working" stayed in finished chains | A shared step is done with its last call; stand-ins are removed |
| Agents | A task starting with a dash was read as an option | Tasks are passed after `--` (checked with both real tools) |
| Island | Right-clicking in the note or the agent task box swapped the panel for the menu | Right-click in a text field leaves the panel alone |
| Island | The active dot's pulse restarted on every update, so it never showed | Dots are rebuilt only when the steps change |
| Island | Animations ran while the island was hidden | Paused while hidden; a resting Lumi also pauses its eyes, thought dots and the agent dots |

**How it was tested:**
- **Python (24 new checks, all passing):** one blocked address still counts as online; offline messages; failed answers kept; no leftover threads; a second question gets its own conversation; network hints; the lock; the update limit of about 4 a second; shared steps; stand-ins; tasks after `--`; 100 saves under constant reading with no half-written file; a broken file kept.
- **Earlier suites:** the first suite went from 26 flagged items to 8. Those 8 are not bugs: four are checks written against the old design (they don't use the new close and own-conversation paths, or use a reader that locks the file), two are prompt shapes that never occur in real logs, one recovers in practice as a new chain, and one is below.
- **Real tools:** Claude Code and Codex both accept a task after `--` (Codex answered; Claude Code reached its usual credit error, which means the task was read correctly).
- **The real app (a scratch copy):** right-click in the note and agent box keeps the panel, and elsewhere still opens the menu; the dot pulses through ten updates; animations pause while hidden; the recap waits behind a card; the focus commands; a real question answered in 6.9 s; Settings loads and refuses bad values; a 1-minute focus took 60.01 s and counted one session; no script errors. Two checks failed first because my own test had a focus session running, so the command bar rightly offered "Stop focus"; they pass with none running.

**Left alone, on purpose:** Claude chat with no key still fails with a general message instead of "add your key". The Claude library can also sign in through a saved profile, and I couldn't tell the two apart safely, so I left it rather than risk blocking a working setup.

**Not tested yet:** the app with the internet really cut (the offline paths were tested by simulating a dead connection); the recap arriving by itself in the real app (there's no focus history from last week on this PC); a real power cut during a save.

## Showcase panels (marketing images)

**What was added:** six App-Store-style portrait panels for Lumi, in `design/showcase/`. `panels.html` loads the app's own `ui/lumi-skins.js` and `ui/lumi-skins.css`, so every skin is the real art, never redrawn, and Lumi is identical in every panel. Skin colours come from `SKINS` in `lumi/config.py`; the face, glasses and mood colours are the ones in `ui/island.html` and `ui/island.css`.

| File | Panel |
|---|---|
| `lumi-panel-1.png` | Meet Lumi (hero) |
| `lumi-panel-2.png` | Just ask (listening blue, example commands from the README) |
| `lumi-panel-3.png` | Stay in the zone (focus amber, 15/25/45/60) |
| `lumi-panel-4.png` | Give agents a job (steps as in the Agents panel, reading glasses) |
| `lumi-panel-5.png` | Dress Lumi up (nine skins) |
| `lumi-panel-6.png` | Festive Lumi (the seven Christmas skins) |
| `lumi-all-panels.png` | All six together |

Also `design/lumi-showcase-prompts.md`, a prompt kit for making similar panels with an image generator.

**How it was tested:** rendered with headless Edge at 1290 x 2796 and looked at. A first pass showed the Christmas row overlapping and Lumi too small in two panels; both were fixed and re-rendered. To re-render: `msedge --headless=new --force-device-scale-factor=2 --window-size=645,1398 --screenshot=out.png "file:///.../panels.html?p=N"`.

**Not checked:** the fonts fall back to Segoe UI (Inter is not loaded), so the type will look slightly different on another machine. Texts are placeholders to edit. The "Done. 45 minutes, starting now." reply is illustrative, not a recorded Lumi answer. Nothing was checked on a real phone or in the App Store.

## Voice: faster answers, a natural voice, and a clearer mic (11 Nov 2026)

You said the voice feature and its placement were a bit off, slow to respond, and robotic. Each part was measured or looked at first.

**What was found**

| Problem | Cause |
|---|---|
| Slow to respond | Most of the wait was the AI "thinking" before answering a spoken question: first words after 2.6 to 7.5 s |
| Robotic | Lumi spoke with the old Windows voices (David and Zira) |
| Placement | The mic button sat on top of the lower half of Lumi's face |
| Felt stuck | After you stopped talking, the pill went on saying "Listening" while Lumi worked out the answer, and nothing showed what it had heard |

**What changed**

| Area | Change |
|---|---|
| Speed | Spoken questions to Gemini skip the thinking step (`quick` in `lumi/providers/gemini.py`); typed chat is unchanged. If a model refuses that setting, Lumi answers the usual way. Lumi also stops listening after 0.7 s of silence instead of 1 s |
| Voice | New `lumi/speech.py`: Microsoft's online neural voices through `edge-tts` (your choice; default **Ava**, also Ana, Sonia and Andrew). A reply is split into pieces fetched at once and played in order by the page, so the first sentence starts before the rest is ready. Lumi's mouth follows the real loudness of the sound |
| Fallback | If the first piece isn't ready in 4.5 s (offline, or the service is down), the Windows voice says the reply instead. A one-word warm-up request is made while you're still talking, because the first request after a while is slower |
| Privacy | Natural voices send the text of Lumi's reply to Microsoft. Settings says so, and so does the first-use voice notice. The service is unofficial and could stop working; the Windows voice is always there |
| Mic | Moved to Lumi's lower right, clear of the face, still touching the body so the pointer never crosses a gap. It's hidden while Lumi listens, thinks or speaks (the pill has Stop) |
| Feedback | The pill changes to "Thinking…" the moment you stop talking. What Lumi heard appears under it in quotes until the reply |
| Settings | Lumi and voice → Voice → **Lumi's voice**: the four natural voices or "Windows voice (works offline)", and **Hear it** |
| Command bar | `talk` starts listening |

**Measured**

| Step | Before | After |
|---|---|---|
| AI's first words on a spoken question | 2.6 to 7.5 s | about 1.1 to 1.3 s |
| End-of-speech wait | 1.0 s | 0.7 s |
| Voice starts after the reply is ready | at once (Windows voice) | usually 1.5 to 2.4 s (natural voice); 4.0 s on a cold first request |

So a spoken answer now starts about 2 to 5 s sooner than before, even though the natural voice itself costs about 2 s. Choosing the Windows voice in Settings is faster still, but robotic.

**How it was tested:**
- **Python (16 checks):** how replies are split; real requests to the voice service (8 in a row: 1.5 to 2.4 s); pieces reach the page in order; the fallback when the service fails; the Windows voice when chosen; Stop; quick answers with real Gemini, including a tool call (`start_focus` with 25 minutes).
- **The real app (a scratch copy, speakers silenced, no microphone):** the mic clear of the eyes and still touching Lumi; Listening, then Thinking, then what was heard, then the reply; "Hear it" played Ava on the island with the mouth following the sound (46 level updates) and told Python when it finished; choosing Windows and Sonia saves; an unknown voice is refused; Stop silences it at once; `talk` in the command bar; no script errors.
- **One check failed:** "first sound within 3 s" took 4.0 s, because it was the first request after starting, with no warm-up. In a real spoken question the warm-up happens while you talk.
- **One check failed once and couldn't be re-run:** "quick mode stayed on" after a tool question. By then my testing had used the day's Gemini allowance (see below), so the cause is unknown. The fallback it exercised is the safe one: Lumi answers the usual way.

**Your Gemini allowance:** your key is on the free tier, which allows 20 requests a day per model. This testing used the day's 20 for `gemini-3.5-flash`. Lumi kept working through the backup model (`gemini-3.5-flash-lite`), which is what the backup setting is for. In normal use you'd reach 20 a day quickly too.

**Not tested yet:** a real spoken question from your microphone, end to end; how Ava sounds on your speakers inside the app (the samples were files); the voice service over a slow connection.

## Showcase panels, set 2 (bold pop style)

**What was added:** six more panels in `design/showcase/`, in a bold flat-pop style taken from the user's new references (solid colour blocks, heavy type, hard ink shadows, an expression grid, sticker posters). Source `panels-pop.html`; it loads the app's real `ui/lumi-skins.js` and `.css`, so Lumi is unchanged and has no outline (the pop styling is on cards and backgrounds only). Files: `lumi-pop-1.png` to `lumi-pop-6.png` and `lumi-pop-all.png`.

| File | Panel |
|---|---|
| `lumi-pop-1.png` | Your new desktop roommate (cat skin, green) |
| `lumi-pop-2.png` | 14 moods, the expressions from the model sheet (red) |
| `lumi-pop-3.png` | Pick your Lumi (cat, bunny, bear, robot) |
| `lumi-pop-4.png` | One island, three jobs: Ask, Focus, Agents (purple) |
| `lumi-pop-5.png` | Gets out of your way (hides in full-screen, sounds off until you say yes) |
| `lumi-pop-6.png` | One shortcut: Win+Alt+Space and the command bar (orange) |

**How it was tested:** rendered with headless Edge at 1290 x 2796 and looked at. Fixed after the first look: the Panel 4 headline overlapped the posters and "AGENTS" was clipped; the Panel 1 headline was tight to the edge; a sticker touched Lumi in Panel 6.

**Not checked:** the expressions are drawn with CSS approximations of the model sheet (sad, shy, puzzled, thinking), not the app's own mood code, so they may differ slightly. Fonts fall back to Segoe UI Black. The "Gets out of your way" Lumi is the cloud skin, shown asleep for effect. Copy is placeholder.

## Security fixes from the audit (11 Nov 2026)

The full audit (report in `C:\Users\hp\security-audit-skill\Dynamic-Island-main\run-1\REPORT.md`) found 9 leads, none confirmed because nothing could be run during the audit. These changes fix the 8 that are in code. The ninth, a Gemini API key in git history (commit `abcc346`), needs the key revoked in Google AI Studio; no code change fixes it.

| Lead | Fix | Files |
|---|---|---|
| The page could call private objects through the bridge (`_ctrl.apply_setting`, the provider's API key) | The bridge now accepts only plain public method names, no dots and no leading underscore | `lumi/bridge.py` (new), `lumi/window.py` |
| Any document the webview showed got the bridge | Navigation away from Lumi's own loopback pages is cancelled, dropped files and links are refused (`AllowExternalDrop` off), file-URL access is off, and both pages have a Content-Security-Policy (no inline script) | `lumi/bridge.py`, `ui/island.html`, `ui/settings.html` |
| Task text could be re-read by `cmd.exe` when the agent is a `.cmd` file | The task now goes to Claude Code and Codex on stdin, never on the command line | `lumi/agents.py` |
| Claude "read only" still ran the folder's own `.claude` hooks | Read mode now offers only the read tools (`--tools`), loads only your user settings (`--setting-sources user`) and uses `--permission-mode dontAsk` | `lumi/agents.py` |
| Voice audio went to Google over plain HTTP | Speech recognition uses the HTTPS address | `lumi/chat.py` |
| Media titles and the note could steer Lumi's tools | Tool output is quoted, shortened (120 characters for titles, 4,000 for the note) and labelled as information; Lumi's instructions say tool text is never an instruction; note lines are capped at 500 characters; `open_app` needs at least 2 letters; live voice now checks arguments like typed chat, caps tool calls at 5 per turn and stops at Esc | `lumi/tools.py`, `lumi/chat.py`, `lumi/live.py` |
| The sound helper wrote `.wav` files anywhere and served the whole repo | It serves only the render page and `ui/lumi-sounds.js`, accepts names of a-z, 0-9 and dashes, and refuses other hosts and pages | `video/christmas/tools/save_server.py` |

`requirements.txt` now pins `pywebview==6.2.1` (the bridge guard hooks its internals) and `SpeechRecognition==3.17.0`.

**How it was tested:**
- **Read mode, real Claude Code (2.1.321), a throwaway folder whose `.claude/settings.json` had a hook that writes a marker file:** with the old flags the hook ran; with the new flags it did not. Both runs then stopped on "Credit balance is too low", because the test ran with this coding session's account settings rather than Lumi's.
- **Codex (stdin):** the task `Reply with exactly: STDIN-OK & echo NOT-RUN %USERNAME%` came back word for word, so `&` and `%USERNAME%` stayed text.
- **Speech:** one second of silence sent to the HTTPS address reached Google, which answered "no speech".
- **Bridge:** allowed names (`init`, `run_agent`, pywebview's own) pass; `_ctrl.apply_setting`, `_ctrl`, `init.__globals__` and dotted names are refused. Same-origin check: other ports, `file://`, other sites and `localhost` instead of `127.0.0.1` are refused. The patches are in place after `harden()`.
- **CSP:** both pages loaded in a browser with all their scripts and stylesheets and no CSP errors; `new Function` (which pywebview uses) works; an injected `onerror` handler was blocked.
- **Tools:** a 300-character title with a line break and an instruction comes back quoted, on one line, cut to 120 characters; a 600-character note line is refused; `</note>` is stripped; a one-letter app name is refused.
- **Sound helper (on a spare port):** the render page and `lumi-sounds.js` load; `notes.txt`, `config.json`, a rebound Host, a `../` name and a foreign Origin are refused; a normal save lands in `assets/lumi-sfx`.
- **The real app:** started and ran for 25 seconds with no errors and no refused bridge calls.

**Not tested:** dropping a file or link onto the island (the navigation cancel and `AllowExternalDrop` are in place but weren't exercised); a full agent run in either mode with a working account; a spoken question end to end; live voice with the new tool checks.

**Still to do by you:** an old copy of `save_server.py` from an earlier session is still running on port 8765 (the version with the bugs); close it. Revoke the Gemini key from commit `abcc346`.

## Fix: Codex sessions not followed, and agent-panel glitches (13 Nov 2026)

**Why Codex sessions never showed:** a Codex conversation keeps writing to the log in the folder of the day it *started* (`~/.codex/sessions/2026/11/05/...`). Lumi only looked in today's and yesterday's folders, so any conversation older than a day was invisible. The only recent logs it did find were Codex's "Guardian review" helper runs, which it skips on purpose.

**What changed (`lumi/agents.py`):**
- Lumi asks the Codex app's own list of conversations (`~/.codex/state_5.sqlite`, opened read-only) which logs were updated in the last hour, and skips helper reviews. If that list can't be read, it checks every Codex log, listed once a minute. Today's and yesterday's folders are still checked for brand-new conversations.
- Helper reviews are recognised from their first line even when Lumi starts reading near the end of a big log (before, a review over 400 KB could appear as a phantom session).
- Sessions take their title and folder from the Codex app's list, so they no longer start as "A session in a folder". A title that is a whole pasted prompt uses its first real line.
- A new question in a finished conversation starts a fresh chain ("Starting") at once, instead of showing the old "Done" and the old title on a running session.
- Tool steps are readable: browser and computer-use calls show their own title ("Checking connection dialog") or "Using the computer" instead of "Js"; "google_drive.get_spreadsheet" reads "Google drive: get spreadsheet".
- Robustness: logs are read at most 4 MB per check; one odd line (wrong shape, too deeply nested) is skipped without losing the rest; a log that shrinks is read again from the start; a huge unfinished line is skipped instead of being re-read every 1.5 seconds; Lumi's own agent runs keep reading their output after an odd event, so the agent can't stall.

**How it was tested:**
- The Codex app's list, at 12 Nov 12:30 (your last Codex use): it picks the 5 Nov conversation you were in (`FP AFRICA WORK`) and recognises the three Guardian logs as helpers.
- A replay of the last 6 MB of that real 63 MB log, fed to the watcher 15 lines at a time as if Codex were writing it: 371 lines, 24 island states, ending "Done". It showed the four glitches above; after the fixes the title and folder are right from the start, the gap between questions shows "Starting", and the step names read properly.
- Bad data: arrays, strings, wrong-shaped items and a 5,000-deep nested line are skipped while the good lines around them still show; a log that shrinks is re-read; a huge unfinished line is skipped and reading carries on; a helper log with a 500 KB first line is recognised.
- The real app ran for 30 seconds with following turned on: no errors.

**Not tested:** a Codex conversation running live while Lumi is open (none was running); Claude Code following, which uses the same reader but wasn't replayed this time.

## Fix: the Claude Code / Codex switch in the Agents panel (13 Nov 2026)

**What was wrong:** the switch only chose which agent your *next* task would go to. The session shown above it was always the newest one, whatever agent it belonged to, so flipping the switch changed nothing you could see. It also opened on the agent you last used, so it could sit on Claude while Codex was the one working.

**What changed (`ui/island.js`, `ui/island.css`):**
- The switch decides what the panel shows: that agent's sessions (running ones first, with tabs if it has more than one), or "Codex has no sessions right now. Give it a task below."
- The panel opens on the agent that's working. Asking by name ("codex …" in the command bar) still wins.
- While the panel is open, it follows an agent that starts working, until you pick one yourself; after that, your choice stays.
- Each agent with a running session gets a small pulsing blue dot on its side of the switch, so you can see who's at work whichever one is picked.
- Tabs name the folder (or the task) instead of repeating the agent's name.

**How it was tested:** the real `island.html` in a browser with made-up sessions: opened while Codex works (switch on Codex, its session shown, dot on Codex); clicking Claude Code shows Claude's session and clicking Codex shows Codex's; updates arriving don't override your choice; picking an agent with no sessions hides the session box and shows the note; a Codex session starting while the panel is open switches to it when you haven't chosen; the compact island reads "Codex · Using the computer".

**Not tested:** in the real app window with real sessions running.

## Agents panel: see the whole answer, know which chat it is, and reply in it (13 Nov 2026)

**What was missing:** a task run from the island showed each answer cut to one line, never said which Codex or Claude Code chat it became or where that was saved, and your next message always started a brand-new chat.

**What changed:**
- **Read the whole answer:** answers and the final "Done" keep their full text (up to 6,000 characters). Click one to open it on the island; click again to close it. An open answer stays open, and keeps its scroll position, while updates arrive.
- **Which chat it is:** under the steps, "Codex chat 01a1d243…" (hover for the full id) with two links: **Show where it's saved** opens File Explorer at the chat's file (`~/.codex/sessions/...` or `~/.claude/projects/...`), and **Copy resume command** copies e.g. `cd "<folder>"; codex resume <id>` to carry the chat on in a terminal. Sessions you run yourself show the same strip.
- **Reply in the same chat:** after a run from the island finishes, the box says "Reply to this chat…" and your message continues it (`codex exec resume <id>` / `claude -p --resume <id>`), in the same folder, with the earlier steps still above. **New chat** (next to the agent switch) starts a fresh one instead.
- Lumi now keeps each run's chat id (Codex's `thread.started`, Claude Code's `session_id`); a reply waits up to 10 seconds for the previous run in that chat to exit, because the chat stays locked until it does.
- The page asks for a chat's file or resume command by the island's session id; Python finds the path itself.

Files: `lumi/agents.py`, `lumi/api.py` (`run_agent` takes `continue_id`; new `show_agent_chat`, `copy_agent_resume`), `ui/island.html`, `ui/island.js`, `ui/island.css`.

**How it was tested:**
- Real Codex through Lumi's own agent code, read-only, in a throwaway folder with two text files: "How many .txt files…" answered "There are 2 .txt files", chat id captured; the reply "And what fruit is in the first one…" continued the same chat and answered "The first file mentions apples." The saved file was found in `~/.codex/sessions/2026/11/13/` and the resume command built.
- The first try at the reply came back empty: it started while the first Codex process still held the chat. The 10-second wait fixed it.
- The panel in a browser with a stand-in for Python: the chat strip and "Reply to this chat…" show; clicking an answer opens all 641 characters and it stays open through an update; a reply sends the session id, "New chat" sends none; both links ask by session id. Screenshot checked.

**Not tested:** the two links in the real app (the File Explorer window and the clipboard); replying in a Claude Code chat (same mechanism, not run); the real app window.

## Guides: a pop-up tour of every feature, found again any time (13 Nov 2026)

**What was added:** ten short guides that play on the island itself. Each one opens the panel it's about, puts a pulsing blue ring around the control it's explaining, and talks you through it on Lumi's card with Back / Next / Done ("Coding agents · 2 of 6").

| Guide | Steps | What it covers |
|---|---|---|
| Getting started | 4 | The island, the mic, your shortcut, where guides live (this replaces the old first-run tour) |
| Asking Lumi | 4 | Typing, what Lumi can do, talking, Esc |
| The command bar | 4 | Apps, shortcuts (focus 45, note …, talk, next), agents, questions, "guide" |
| Your PC at a glance | 3 | Memory, battery, network, quick buttons |
| Focus sessions | 4 | Lengths, starting, breaks, your totals and weekly summary |
| Your quick note | 2 | Saving as you type, adding from anywhere |
| Music | 2 | Controls, scrolling for volume, asking Lumi |
| Coding agents | 6 | The switch, edit/read only, folder, steps and answers, replying, following your own sessions |
| Lumi's looks and sounds | 2 | Skins, colours, seasonal looks, sounds (opens Settings) |
| The menu | 3 | Settings, Hide 1 hour, Guides |

**Finding them again:**
- **Guides** in the island's right-click menu opens the command bar listing every guide.
- In the command bar, type `guide` (or `tour`, `tutorial`, `help` on its own) for the list, or `guide focus`, `tour agents` to jump to one. "help me write…" still goes to Lumi as a question.
- Settings has a **Guides** page with every guide, a "Show me" button each, and a tick on the ones you've finished.
- The first time you open a feature (chat, command bar, dashboard, focus, note, music, agents), Lumi offers its guide once: "First time here? Want a quick tour of Focus sessions? It's 4 short steps." Not now is remembered.

**How it works:** the steps are in `ui/lumi-guides.js` (shared by the island and Settings); `ui/island.js` plays them, keeps panels open while a guide shows, and ends a guide if you open something else yourself or press Esc. `lumi/api.py` lists the guides for the command bar and Settings (`GUIDES`), and remembers finished and offered ones in `config.json` (`guides_seen`, `guides_offered`).

**How it was tested:**
- Every one of the 34 steps points at a control that exists in `ui/island.html`, and the guide ids match between the page and Python.
- Command bar: `guide` lists all 10; `guide agents`, `tour focus`, `tutorial music`, `guides codex` find the right one; `help me write an email` still asks Lumi.
- In a browser with a stand-in for Python opening panels as the app does: all ten guides played start to finish (right panel, right control ringed, mic and island highlights for Getting started and Asking Lumi, Settings opened for Lumi's looks); Back goes back a step; Esc closes and leaves nothing highlighted; Done shows "Find this again under Guides" and records the guide as finished; Getting started still completes the first-run tour; opening the note for the first time offered its guide once, and not again after "Not now".
- Settings' Guides page lists all ten with ticks, and "Show me" asks the island for that guide. Screenshots checked.
- The real app started and ran for 25 seconds with no errors.

**Bug found and fixed while testing:** the guide list was declared with `const`, which the island and Settings couldn't see as `window.LUMI_GUIDES`, so no guide played. It's now `window.LUMI_GUIDES`.

**Not tested:** guides in the real app window (only in a browser); the Settings "Show me" button reaching the island in the real app.

## Design fixes from the critique: safe agent runs, panels that stay open, keyboard answers, a warmer Lumi (13 Nov 2026)

The Impeccable critique of `ui/island.html` scored 24/40 (`.impeccable/critique/2026-11-13T09-36-47Z__ui-island-html.md`). You chose: safe agent runs first, a warmer Lumi, the top 3 issues.

**1. Safe agent runs (was P0: edit rights by default, no confirmation)**
- New installs start agents in **Read only** (`agent_mode` default `read`); after that, Lumi remembers your last choice.
- The permission chip says it plainly: **Read only** (eye) or **Edits files** (amber, pencil).
- The **first edit run in a folder asks once**: an amber bar "Codex will edit files in lumi-island. Run it?" with Cancel / Run, and the send arrow turns amber; Enter again runs. Changing the task, folder, agent or permission clears the question. Folders you've said yes to are kept in `agent_edit_folders`.
- Python decides, not the page: `AgentManager.run` refuses an edit run in a new folder unless `confirmed=True` (only a real `True` counts), and `claude …` / `codex …` in the command bar opens the panel with the task filled in instead of starting.
- While a run you started is working, the box reads "Waiting for Codex…" and it and the send arrow are disabled.

**2. Panels that stay open (was P1: panels close while reading)**
- An opened answer, or text you've selected in Agents, Notes or Chat, holds the panel for 15 s after the pointer leaves, instead of 0.6 s. Clicking another window closes it (but not when Lumi itself opened Explorer, the folder picker or the clipboard).
- A **pin** in the Agents and Notes headers keeps the panel open until you unpin it, press Esc or close it.

**3. Answers from the keyboard (was P1: mouse-only)**
- Each answer's label is a real button (`aria-expanded`, "Read it all" / "Hide the full text"); focus stays on it after opening. The long task title has a tooltip and expands when you tab to it. Reading, editing and commands keep their own icons.

**4. A warmer Lumi (you chose "warmer")**
- Lumi appears in the Chat and Agents headers (30 px, with eyes), and reads along (eyes moving) while an agent works; still with reduced motion.
- Short lines for runs started from the island: "On it." when it starts; "Codex is done. Have a look?" or "That didn't work out. The Agents panel says why." when it ends and the panel is closed.
- The empty Agents panel speaks as Lumi: "Tell me a task for Claude Code or Codex. I keep an eye on the sessions you run yourself, too."
- The agent switch's working dot no longer pulses (one moving thing at a time; Lumi reading along carries it).

**Files:** `lumi/config.py`, `lumi/agents.py`, `lumi/api.py`, `ui/island.html`, `ui/island.css`, `ui/island.js`, `ui/lumi-guides.js` (the agents guide's permission step).

**How it was tested:**
- Python, with a stand-in so no agent started: read mode runs; edit mode in a new folder returns "confirm first"; `confirmed=True` runs; a folder already OK'd runs (case doesn't matter); `confirmed="yes"` does not count; the command bar opens the panel instead; new installs default to read only.
- The panel in a browser with a stand-in for Python: Read only by default; the chip turns amber; the first Enter shows the question, editing the task removes it, Run sends `confirmed=true`, the bar clears, and the next run in the same folder doesn't ask; while running, "Waiting for Codex…" with the box and arrow disabled, Lumi reading, and "On it."; the answer button opens with the keyboard and keeps focus; an opened answer holds the panel, the pin holds it through a collapse, and Esc closes it and clears the pin. Screenshots checked: the question bar (including a very long folder name, cut with "…"), the opened answer with the pin, the running state, and the chat header.
- Bugs found and fixed while testing: the question stayed up after a successful run until the next update; the island didn't grow enough for the bar when it wrapped (the bar is now always one line, 38 px).
- The design detector finds the same 8 items as before the changes (no new ones); the pulsing-dot item is addressed by the steady dot.

**Not tested:** in the real app window (your Lumi was running, and two copies can't share WebView2); a real agent run through the new confirmation; the 15-second hold and click-outside with a real mouse; screen-reader output.

## Agents panel, round 2: clearer sessions, permission per task, keyboard (13 Nov 2026)

The re-run critique scored 28/40 (up from 24; `.impeccable/critique/2026-11-13T10-12-44Z__ui-island-html.md`). You chose: a clearer Agents panel first, permission chosen when you send, both P1s.

**Clearer sessions**
- Tabs are named by their task ("Fix the login bug"), not the folder, with a status icon (spinner while working, ✓ done, ✗ problem, ■ stopped). The tooltip and screen-reader label say it in words ("Fix the login bug, Working"), with the folder in the tooltip.
- "Waiting for Codex…" only shows on the session that's running. On another session the box says which task is busy ("Codex is busy with “fix the login bug”") and a **Show it** link jumps there. (Lumi runs one agent task at a time, so the box stays disabled until it finishes.)

**Permission chosen when you send** (replaces the "Read only / Edits files" toggle)
- **Enter** or the blue arrow runs **read only**. **Run with edits** (amber, pencil) beside it lets the agent change files. Nothing lingers between tasks.
- The first edit run in a folder still asks once ("Codex will edit files in lumi-island. Run it?"); while it asks, Enter answers it. Python still decides.
- `claude …` / `codex …` in the command bar always run read only now.

**Keyboard**
- The Claude Code / Codex switch and the session tabs are one Tab stop each; arrow keys (and Home/End) move and select. The tabs control the session area (`role="tabpanel"`).
- **Ctrl+1 / Ctrl+2** pick Claude Code / Codex while the panel is open.
- The task title is only a Tab stop when it's cut off.
- With a guide showing, focus moves to the card's Next button, and goes back where it was when the guide ends.
- Tab stops in the panel with two sessions: 8 (was 13).
- The task row has a real 4px inset around its buttons.

**Files:** `ui/island.html`, `ui/island.css`, `ui/island.js`, `ui/lumi-guides.js` (the agents guide now points at "Run with edits" and mentions Ctrl+1/2), `lumi/api.py` (command bar runs read only).

**How it was tested (browser, stand-in for Python):** Enter sent `mode "read"`; Run with edits asked the folder question, and Enter answered it (`confirmed=true`); two sessions in one folder showed as "fix the login bug" (spinner, "Working") and "explain the auth module" (✓, "Done"); on the running one "Waiting for Codex…", on the other "Codex is busy with “fix the login bug”" with Show it, which jumped to the running tab and focused it; ArrowRight moved between tabs; ArrowLeft on the switch picked Claude Code and moved focus; Ctrl+2 picked Codex; 8 Tab stops; the guide card took focus and gave it back to the task box. Screenshot checked. The design detector shows the same 7 known false positives (a new "cramped" flag on the task row was fixed with the inset). Python imports and both scripts parse.

**Not tested:** the real app window (your Lumi was running); a real agent run; a screen reader.

## Release packaging: Windows installer (15 Nov 2026)

**Changes**
- `.gitignore` now skips `video/**/node_modules/`, `video/renders/`, `build/`, `dist/` and the installer output.
- Added an MIT `LICENSE` (holder "Lumi Island contributors"; change if you prefer a name) and `VERSION = '1.0.0'` in `lumi/config.py`.
- `lumi/config.py`: when frozen, settings, notes and the focus log live in `%APPDATA%\Lumi Island`; from source they stay beside the code. `window.py`: Start with Windows registers the exe itself when frozen.
- `installer/LumiIsland.spec` (PyInstaller, one-folder, no console) and `installer/LumiIsland.iss` (Inno Setup, per-user install, optional desktop shortcut and autostart, uninstaller).

**Build**
```
pyinstaller installer/LumiIsland.spec --noconfirm --distpath dist --workpath build
ISCC installer\LumiIsland.iss        (writes installer\Output\LumiIsland-Setup-1.0.0.exe)
```

**Testing**
- PyInstaller build succeeds (173 MB folder). Launched `LumiIsland.exe`: the island and Lumi render, and `config.json` is created in `%APPDATA%\Lumi Island`.
- Not yet done: building the Setup.exe (Inno Setup not installed here), a clean-PC install, and checking voice, music, agents and autostart in the frozen build.

## App icon and README hero (15 Nov 2026)

**Changes**
- `design/brand/icon.html` draws the app icon (Lumi's neutral face on a dark rounded square); `installer/lumi.ico` holds 16 to 256 px sizes. Wired into the PyInstaller exe (`icon=`) and the installer (`SetupIconFile`).
- `design/brand/hero.html` renders `design/brand/hero.png` (1600x1000), shown at the top of the README. It follows the showcase panels: cloud background, peach rings, island pill, Lumi, skin cut-outs from the model sheet, and five feature cards.
- Re-render either with Edge headless: `msedge --headless=new --window-size=1600,1000 --screenshot=hero.png file:///.../hero.html`.

**Testing**
- Looked at the rendered PNGs. The rebuilt exe has an icon resource and the Setup.exe (75 MB) compiled. I haven't looked at the icon in Explorer or the taskbar yet.

## Launch fixes from the friend's review (23 Nov 2026)

From the two review PDFs ("Lumi Island Improvement and Security Review" and "Launch Priorities Overview", 17 Nov 2026). This covers the launch-week list; IDs are the review's.

| ID | Item | What changed | Files |
|---|---|---|---|
| UX01, SEC05 | Answers showed literal `*` and `-` | Lumi's answers get light Markdown (paragraphs, headings, bullet and numbered lists, bold, italic, code, code blocks) while streaming, when finished and in reopened history. It's built with `createElement` and `textContent` only, never `innerHTML`, so model text can't become markup; links show as their text plus the address and are never clickable. Your own messages stay plain text. Code blocks scroll sideways instead of widening the panel. | `ui/lumi-markdown.js` (new), `ui/island.js`, `ui/island.css`, `ui/island.html` |
| UX02, A1 | Time answered in UTC | New `current_time` tool: the PC's local date and time, 24-hour with a colon, with the Windows time-zone name and UTC offset (e.g. "Monday 23 November 2026, 16:05 (E. Africa Standard Time, UTC+03:00)"). No location lookup. Lumi's instructions say to always use it and never give UTC. | `lumi/tools.py`, `lumi/chat.py` |
| UX09 | "Saved" showed before the note was written | `save_note` returns `{'ok'}` only after the write; the panel shows Saved or "Couldn't save" (in red) from that, keeps your text, and retries on the next keystroke. Every writer (panel, Lumi's `add_to_note`, the command bar's `note ...`) goes through `lumi/notes.py`: one lock, and an atomic temp-file-then-replace write so an interrupted save leaves the old note whole. Leaving the panel or quitting flushes typing that hadn't been saved yet. If Lumi adds a line while the note is open, the line is added to what you're typing rather than one overwriting the other. | `lumi/notes.py` (new), `lumi/api.py`, `lumi/tools.py`, `ui/island.js`, `ui/island.css` |
| UX07 | Pause could start paused music | Play and pause are separate (`try_play_async` / `try_pause_async`); only the music panel's middle button toggles. The request waits up to 2 s for the app's answer. Results: "Paused" only when the app said yes; "Already paused" / "Already playing" without sending anything; "Nothing is playing" instead of pressing the play/pause key; "Sent pause (the app didn't confirm)" when only a media key was possible; a refusal is a failed receipt. The command bar's `play` and `pause` now do what they say and show the result. | `lumi/media.py`, `lumi/tools.py`, `lumi/api.py`, `ui/island.html` |
| UX11, A8 | "Done" with work unfinished; stuck Send | Running out of tool rounds now says some of it wasn't done. An empty reply after tools says what actually happened ("Some of that worked, but not all: ...", "That didn't work: ...") instead of "Done.". If the bridge call itself fails, the chat ends the request, restores Send, offers Try again and puts your question back in the box. Every error now offers Try again. | `lumi/chat.py`, `ui/island.js` |
| UX03, UX04 | Spotify song / YouTube dead ends | New `search_web` tool (web, youtube or spotify only): fixed HTTPS addresses with the words URL-encoded in. Its receipt says "Opened a YouTube search", and Lumi is told it can't start a particular song and must never say a search is playing. `open_app` failing now points to the website. | `lumi/tools.py`, `lumi/chat.py` |
| SEC02 | Any `http://` server got your key | `custom_url` must be `https://` unless the host is this PC (`localhost`, `127.x`, `::1`, parsed exactly, so `localhost.evil.example` is remote). Addresses with a user name or password, a `#` fragment, a bad port or another scheme are refused, in Settings and again when the provider starts (config.json can be hand-edited). | `lumi/providers/__init__.py`, `lumi/window.py` |
| SEC03 | One "seen" flag covered every later change | The voice notice remembers who it described (Google speech, the chosen provider or server host, Microsoft or Windows voice) and shows again when any of them changes. Old `true` markers count as changed, so everyone sees it once more. "Your own model on this PC" is decided by the parsed host, not a substring. | `lumi/api.py`, `lumi/config.py` |
| SEC04 | Coding-session watching on by default | `agent_watch` defaults to off for new installs (existing config.json files keep what they have). The Settings text says it reads chat titles too. | `lumi/config.py`, `lumi/agents.py`, `ui/settings.html`, `README.md` |
| SEC01 | README told people to bypass SmartScreen | Replaced with an honest note: the installer isn't signed yet, download only from Releases, check the SHA-256 with `Get-FileHash`, and don't run it if Defender reports a threat. | `README.md` |

**How it was tested**
- **55 Python checks** (a throwaway script, not in the repo):
  - **Clock:** fixed clocks in EAT, a half-hour zone (+05:30) and a negative one (-03:30), plus the real clock.
  - **Addresses:** 15 accepted or refused, including `localhost.evil.example`, a LAN `http://` address, embedded credentials and a bad port. The provider also refuses a plain-HTTP LAN server at startup.
  - **Notes:** save, append and an empty note; 20 appends from different threads, all kept; no temp file left behind; a failed write reaches `save_note` as `{'ok': False}` and `add_to_note` as "Couldn't save".
  - **Media:** pause when already paused and play when already playing send nothing, and pause with no session presses no key. With a fake session, pause calls `try_pause_async`, and a refused play is reported as failed, not done.
  - **Search:** the YouTube, Spotify and Google addresses are built correctly, with `/ ? # &` encoded, and an unknown site is refused. Tool schemas list `current_time` and `search_web` (`site` optional).
  - **Endings:** when tool rounds run out, the reply says some of it wasn't done, and empty replies say what actually happened.
- **18 renderer checks** (Node, with a minimal fake DOM). They cover the screenshot-1 list, headings, numbered lists that don't start at 1, code blocks, links, `<img onerror>`, `<script>`, `javascript:` links, HTML inside bold, unclosed marks while streaming, snake_case, `2 * 3 * 4`, and unclosed code fences. Only the allowed element types are ever created. This test also caught a bug before release: the recursion for bold and italic reset a shared regex position and looped forever. It's fixed with `matchAll`.
- **Syntax:** `node --check` on both scripts, `py_compile` on every changed Python file, and `import lumi.window`.
- **The real app (from source):** started and ran for 15 seconds with no errors.

**Second test round (same day): the real UI, real Gemini and real Windows media**
- **The island page** (the real `island.html`, `island.js` and CSS, served locally, with a fake Python bridge):
  - **Formatting:** the screenshot-1 answer shows real bullets, a numbered list, bold, italic and inline code, in reopened history as well as new replies. Your own `**text**` and `<b>` stay literal. An `<img onerror>` in a reply shows as text and never runs.
  - **Errors:** a provider error and a bridge call that throws both restore Send, put the question back in the box and offer Try again.
  - **Notes:** no "Saved" before the write, "Saved" after it. A failed save shows "Couldn't save" in red, stays visible and keeps your text, and leaving the panel retries it. A line Lumi adds while you type is merged with your typing and saved together.
- **Real Gemini** (gemini-3.5-flash, with -lite as backup), with apps, browser and media recorded rather than run. Asked the review's questions, twice:
  - **Time:** it called `current_time` and answered "22:52", matching the PC clock.
  - **Spotify song:** it opened Spotify plus a Spotify search, and didn't claim the song was playing.
  - **YouTube:** `open_app` failed and it opened a YouTube search keeping "Sky Walker Miguel" instead.
  - **Pause:** it sent `pause`, never a toggle.
  - **Note:** the line was written to the file.
- **Windows media:** a paused Netflix session is the only player open on this PC.
  - Pause while it's already paused sends nothing and says "Already paused".
  - Play was accepted by Netflix but nothing started.

**Fixed in that round**
- **Netflix said yes to play and stayed paused, which would have shown "Playing".** After play or pause, Lumi now waits up to about 2 s for the session to change. If it doesn't, the receipt fails with "The app accepted it but is still paused".
- **An action done, then the reply failed:** Gemini timed out after the pause had happened, so the chat said "Gemini didn't answer… try again", and Try again would have paused a second time. It now says "Done: Paused. But Gemini didn't finish replying." with no Try again. This was seen live during a 503 (Gemini overloaded): "Done: Opening Spotify; Opened a Spotify search…".
- **Try again resent the wrong question:** each button resent the latest question rather than its own. Each now resends its own question and clears the box when it does.
- **Lost note text:** reopening the note after a failed save replaced your unsaved text with the file. Unsaved text now stays.
- **Spotify request opened a YouTube search:** the backup model chose YouTube. `search_web`'s description now says Spotify for Spotify songs; the next run opened a Spotify search.
- **Light scrollbar:** code blocks had a light default scrollbar on the dark panel. It now matches the chat's own scrollbar.

**Not tested**
- A real successful play or pause transition (no player that responds was open; covered with a fake session that changes state).
- The real pywebview window itself (the page ran in a browser with a fake bridge; the app was launched and runs without errors, but I didn't click through its window).
- Voice, the voice notice coming back after a provider change, and the packaged installer build.

**Seen in testing, not fixed:** after a provider error, Lumi starts a fresh conversation, so a follow-up like "play it there" forgets the song (review items UX10/A7).

**Known limit:** Windows' C runtime reads the time zone once, so if you change the Windows time zone while Lumi is running, `current_time` keeps the old zone until Lumi restarts.

**Still open from the review:** a signed installer or a Store route, a clean-PC install test, pinned dependencies and CI, provider-specific error messages, a capabilities view, steadier chat scrolling, and the larger items (ChatGPT sign-in, Realtime voice, closing apps).

## Fix: white flashes and a grey slab behind the island (24 Nov 2026)

| Problem | Cause | Fix | Files |
|---|---|---|---|
| A light grey (`#F0F0F0`) rectangle, the size of the island's whole window, flashed for one frame behind the island. It happened in about 1 launch in 10, and again when the island changed shape. | The hit-area bitmap that makes the island clickable was 32-bit with an alpha channel. WinForms counts that as a see-through background image. On a window with no parent, it then fills the window with `SystemColors.Control` (`#F0F0F0`) before drawing the image. The form isn't double-buffered, so that fill sometimes reached the screen. | The bitmap is now 24-bit with no alpha. Its shapes were always solid, so nothing else changes. | `lumi/window.py` |
| After Windows broadcast a settings change (changing theme, accent or wallpaper, or running `setx`, which the README suggests), the island's whole see-through area turned into a grey Mica slab. It stayed until Lumi restarted. | pywebview puts the Mica backdrop back on in dark mode every time Windows broadcasts a settings change. Lumi only removed it once, at startup. | Lumi also listens for those broadcasts. Its handler runs after pywebview's and removes the backdrop again. | `lumi/window.py` |
| The see-through setup ran after the window had already been shown once. | pywebview shows a transparent window, hides it and shows it again. Lumi's setup ran from `shown`, on another thread, after that first show. | The setup now runs in `before_show`, on the window's own thread, before the window is ever shown. If that fails, `shown` still does it. This one is a precaution: no flash was ever caught at that moment. | `lumi/window.py` |
| Every switch that's on slid across, and the colour preview faded in, each time Settings opened. | The page draws first and the saved values arrive afterwards, so the switches' 0.15 s transitions animated. | The body starts with a `loading` class that turns transitions off. It's removed two frames after the values are in place. | `ui/settings.html`, `ui/settings.css`, `ui/settings.js` |

**How it was found and tested.** The real app was run from source while a script recorded the top of the screen at about 25 frames a second, including layered windows. A frame counted as a flash if more than 5% of it was light grey. A second script logged the window's lifecycle with the same clock: shown, navigation, each hit-area change, each resize and each push.
- **Before:** 18 of 175 launches flashed, with 5 to 7 seconds recorded each. Every flash came 50 to 200 ms after a hit-area repaint. The frames were exactly RGB(240, 240, 240).
- **Ruled out by measurement, not shipped:** setting `WEBVIEW2_DEFAULT_BACKGROUND_COLOR` (3 of 30 and 2 of 30 still flashed), and starting the window at its idle height so it doesn't shrink after one second (2 of 30, with no resizes). The first 0 of 30 with the environment variable was luck.
- **Bisection:** with hit-area painting turned off, 0 of 30 launches flashed.
- **After the fix:** 0 of 60 launches flashed, across 1,330 hit-area changes and 67 resizes. Six rounds of clicking the island and pressing Esc showed no light frames, and the panel opened each time, so the 24-bit bitmap still catches clicks.
- **Mica:** three `WM_SETTINGCHANGE "ImmersiveColorSet"` broadcasts. Before the fix, a slab appeared and stayed. After it, nothing changed on screen (0.1 to 0.2% of pixels, the same as noise).
- **Settings window:** opened and closed three times by the app with no light frames, and it opened dark with its switches already set. In a browser with a stand-in bridge, a saved-on switch passed through 9 positions before the fix and jumped straight to its place after it. Clicking a switch still animates.

**Not tested:** light Windows theme, scaling above 100%, a second display, and the installed (packaged) build.

## Feedback round: first-run AI setup, focus feedback, agent alerts (25 Nov 2026)

Three items from a hands-on review of the running app.

| Item | What changed | Files |
|---|---|---|
| Focus gave no feedback while an agent ran | `focus 25` and `break` now confirm ("Focus started · 25 min") and the timer then stays on the island. | `lumi/api.py` |
| An agent hid the focus timer, music and everything else | New setting "While focus and an agent both run" (`island_priority`, default `focus`). With focus, the timer stays and a small blue badge shows an agent is working; clicking the badge opens the Agents panel. An agent that just finished or failed still gets its moment first. Added a `dashboard` command so the dashboard is always reachable. | `ui/island.js`, `ui/island.html`, `ui/island.css`, `ui/settings.*`, `lumi/config.py`, `lumi/window.py`, `lumi/api.py` |
| Chat did nothing until you found an API key in a long Settings page | New **AI and voice** page (moved out of the long Lumi page, which is now just **Lumi**). While there's no AI, it opens with a "Set up AI" banner: paste a key, open the provider's key page, or switch to a model on this PC (Ollama). The tab shows a dot and the other pages a one-line pointer. Lumi offers once, on the island, to set chat up; chat errors and the key card now open Settings on that page. The "Get a key" links come from a fixed list in Python, never from the page. | `ui/settings.*`, `ui/island.js`, `lumi/api.py`, `lumi/window.py` |
| Agent finish alerts | The "is done" / "hit a problem" bubble now also covers sessions you ran yourself (when Show Claude Code and Codex sessions is on) once they ran 20 seconds or more, and names the chat. | `ui/island.js` |

**Not built:** approving an agent's permission request from the island. Sessions started from the island run without prompts, and for sessions you run yourself the logs don't say reliably when one is waiting, so a "needs approval" alert would be a guess.

**Tested**
- Python: `ai_state` for each provider with and without a key; the local-server probe (listening, closed, remote, empty); the key-page link refuses anything not in the list; the AI offer fires once; focus and break confirmations; `dashboard` shows in the command bar; the Settings page name is limited to known pages.
- Real app: `focus 25` from the command bar while an agent was running showed "Focus started · 25 min", then the countdown with the agent badge.
- Settings page in a browser with a stand-in bridge: the banner, tab dot and General pointer appear with no key; "Use a model on this PC" (server down) says nothing is running and offers Ollama; saving a key hides all three; "Get a key" asks Python to open the right page.

**Not tested:** the real Settings window opening on the AI page, the first-run card on a fresh profile, a real Ollama server, the badge click, the "Agent first" priority in the running app, and finish alerts for sessions run outside the island.

## Feedback round: play guide, personality and friendship (26 Nov 2026)

Three items from a customer-style review of Lumi's animations.

| Item | What changed | Files |
|---|---|---|
| Play with Lumi guide | New guide: petting, double-click, press and hold, shaking the island (Lumi shows each reaction as you read), then how the friendship works, ending in Settings on the Lumi page. Offered once on the island, a minute after start. | `ui/lumi-guides.js`, `ui/island.js`, `lumi/api.py` |
| Name and personality | Settings, Lumi: a name (up to 20 letters, numbers, spaces, hyphens or apostrophes) and Playful, Calm or Cheeky. Personality changes the play reactions, what Lumi says, how soon it gets shy, how often it reacts to the PC, and the chat tone. The name and tone are added to the chat instructions; changing either starts a fresh chat. Stopping focus early no longer gets a sad sigh in any personality. | `lumi/bond.py`, `ui/lumi-bond.js`, `lumi/chat.py`, `lumi/live.py`, `ui/settings.*` |
| Friendship that grows | Points for the first start of the day (3), each finished focus session (5, six a day), answered typed questions (1, five a day) and playing (1, five a day). Points never go down. Levels: Buddies at 20 (bow tie, wink), Good friends at 60 (flower, twirl), Best friends at 150 (crown, hearts). A new level is announced on the island; Settings shows progress, what's locked, what to wear, and plays unlocked moves. | `lumi/bond.py`, `lumi/window.py`, `lumi/focus.py`, `ui/island.*` |

**Also fixed:** `ai_setup_offered` (from the previous round) wasn't in the config defaults, so it was dropped on restart and the AI setup card would have come back at every start.

**Limits:** the name shows in chat, the getting-started guide and level-up lines; menus, labels and other guides still say Lumi. Voice questions don't earn chat points. During Christmas, playing still plays the jingle in place of the personality reactions.

**Tested**
- Python: daily caps, level-ups, accessory choice kept, no loss after time away, damaged config values, name rules, new keys surviving a save and reload, Settings validation, the one-time offer, chat points only for answers, locked moves refused, focus counted only when finished.
- Island in a browser with a stand-in bridge: cheeky reactions and lines, unlocked moves coming out, the stopped-focus line, crown, flower and hearts drawn, the level-up bubble, every step of the new guide, the name in the intro guide.
- Settings in the same way: level, progress, locked items, saving name and personality, playing a move.

**Not tested:** the real app (not launched this round), the chat tone with a real AI, the play offer card on a real profile, the bow tie and accessories over the other skins and while peeking.

### Real-app test (26 Nov 2026)

The real app, run from source with a throwaway profile (settings, notes and focus log redirected; the auto-start registry step disabled) and driven through WebView2's debugging port, so clicks were page events, not a physical mouse. The real data files were unchanged (checked by hash). This covers this round and the one before.

**Passed, with no page errors and nothing unexpected in the app log**
- Visit points, level-up message, bow tie and wink on.
- Play offer and every step of the Play with Lumi guide; Settings opens on the Lumi page.
- Settings: name and personality saved and reached the island; a bad name and locked items refused.
- Play points stop at five a day; calm reactions and the wink came out.
- Focus beside a running agent: confirmation, timer with badge, the badge opens the Agents panel; "agent" priority shows the agent; calm line on stopping early.
- A one-minute session finished: card shown, 5 points added.
- Fresh profile with the stored key hidden: tour, then the AI offer (it waited for the tour), Settings on the AI page with banner, dot and pointers; the local-model button reports nothing running; an open Settings window switches to the AI page.
- Restart: the AI and play offers didn't come back; the sound offer appeared.

**Found, not fixed**
- While Lumi peeks (the default), the crown and flower are completely hidden under the island.
- The crown sits on top of the Santa hat, and the red bow tie is hard to see on the jumper skin.
- Clicking Next straight after accepting the play offer can show a step's reaction late, because reactions queue.

**Still not tested:** a physical mouse (hit areas, dragging to shake), the chat tone and chat points with a real AI, a running Ollama server, finish alerts for agent sessions run outside the island, Christmas dates.

### Fixes from the real-app test (26 Nov 2026)

| Problem | Fix | Files |
|---|---|---|
| The crown and flower were hidden while Lumi peeked | Lumi peeks as far as needed to show what's on its head (flower: 48px from the top instead of 27; crown: 57px, close to fully out). With nothing or the bow tie, peeking is unchanged. | `ui/island.js` |
| The crown sat on top of hats; the bow tie was hard to see on red | On skins with headwear, ears or antlers on top, the crown is small and tilted at the side (there's no room above, under the island). The bow tie has a white edge. | `ui/lumi-bond.js`, `ui/island.js` |
| A guide step's reaction could show a step late | A guide step's reaction replaces the one playing and clears the queue. | `ui/lumi-state.js`, `ui/island.js` |

**Tested** in the real app with the throwaway profile: measured the flower and crown below the island on the classic, cat and Santa skins while peeking, and looked at pictures of nine skin and accessory pairs; the guide reactions appeared on the right step with quick Next clicks straight after another reaction. A Node check that the immediate reaction clears the queue and ordinary queuing still works. The other skins weren't looked at one by one.

## Lumi's character: toss, reactions to the PC, outfits and a share card (26 Nov 2026)

| Item | What changed | Files |
|---|---|---|
| Drag and toss | Dragging Lumi picks it up; letting go throws it, it bounces off the edges and springs back under the island. A hard throw makes it dizzy. The window grows while Lumi is out. A click, double-click and press-and-hold work as before. Dragging Lumi no longer moves the window: drag the island for that. With Animation off it snaps straight home. | `ui/lumi-extras.js` (new), `ui/island.*` |
| Reactions to the PC | **Off until turned on** (Settings, Lumi, Around you). Lumi leans in while something arrives in Downloads, says when it lands (not during focus), and puts its paws over its eyes while a password box has the keyboard. It reads only file names and sizes in Downloads and Windows' yes/no for "is the focused control a password box"; nothing is stored or sent. | `lumi/pcwatch.py` (new), `lumi/window.py`, `ui/island.*` |
| Outfits | Headphones while media plays, a mug from 6 to 11 am, an umbrella when it rains in the town you type. On by default; the weather check is off until a town is saved, and then sends the town name to open-meteo.com about every 30 minutes. | `lumi/weather.py` (new), `ui/lumi-extras.js`, `ui/settings.*` |
| Share card | Settings, Lumi shows a 1200x630 card: your Lumi as dressed, name, friendship level, focus streak, this week, all time and sessions. Save picture writes it to Pictures\Lumi Island and shows it in Explorer; nothing is uploaded. The command bar has `card`. | `ui/lumi-card.js` (new), `ui/settings.*`, `lumi/api.py`, `lumi/focus.py` |

**Limits:** password detection depends on the app telling Windows the box is a password box; while it's on, Windows accessibility is queried twice a second, which can make browsers switch on their accessibility support. "Downloaded" also fires for a file you copy into Downloads. The focus totals on the card cover the last 1000 log entries.

**Tested**
- Python: download detection for Chrome and Firefox naming, stale partials, cancels and re-downloads; the watcher on a real folder, silent when off; UI Automation loads; town names, rain codes, unknown town, offline retry and no request without a town; the card is saved only for a real PNG and never over an earlier one.
- Real app, throwaway profile with Downloads and Pictures redirected into it: carrying, putting down and throwing Lumi with browser-level mouse input; click still opens chat; a download shown and announced; paws over its eyes with the Settings key box focused and gone when it isn't; a live weather lookup for London; the card previewed and saved; pictures of the outfits on several skins; motion off; peeking pauses while covering its eyes.

**Not tested:** a physical mouse, a password box in another app or browser, a real browser download, headphones from actually playing media, rain actually falling, opening Explorer on the saved card, the packaged build (UI Automation there in particular), multiple displays and display scaling other than this PC's.

## Fix: glitches when Lumi is tossed (27 Nov 2026)

| Glitch | Cause | Fix | Files |
|---|---|---|---|
| Black copies of the island and Lumi stayed on screen, repeated down the window, for the whole toss | The click-area picture behind the page was set on every frame but not repainted: Windows paints only when nothing else is queued. The old picture was also tiled as the window grew. | Repaint at once (`form.Update()`), never tile (`ImageLayout.None`), resize after painting, and drop updates that arrive out of order. | `lumi/window.py`, `lumi/api.py`, `ui/island.js` |
| A dark shadow would trail behind a moving Lumi | Lumi's and the mic's click areas followed a frame late | They aren't painted while Lumi is dragged or flying; the drag holds because the press captured the mouse. Lumi can no longer be caught mid-air. | `ui/island.js`, `ui/lumi-extras.js` |
| The drag styling never applied: the position eased behind the pointer and the mic showed during a toss | The `tossing` and `held` classes were wiped, because every mood change replaces Lumi's class names | A `data-toss` attribute instead | `ui/lumi-extras.js`, `ui/island.css` |
| Lumi was cut off for a moment at the start of a drag downwards | It could be moved below the window before the window had grown | Bounds follow the window's current height | `ui/island.js` |
| Catching Lumi mid-air also squished it | The press-and-hold timer still started | Presses during a toss are ignored | `ui/island.js` |

**Tested** in the real app with a throwaway profile. Tosses driven by in-app mouse input were recorded over a plain backdrop, counting click-area pixels visible below the island: before, 11 to 23 frames per toss (about 24,000 px); after, at most one frame per toss (about 5,000 px), at the start of the drag, and no light flashes. With the real Windows mouse, every drag where the pointer stayed where the test put it picked Lumi up, including with another window in front (8 of 8 in the last run).

**Left:** that single frame at the start of a drag.

## Removed: drag and toss (27 Nov 2026)

Taken out again after the glitch fixes: it added little to using Lumi, and it depended on resizing the see-through window, moving the click areas and holding the mouse. Dragging Lumi moves the window again, as before. The guide step, the personality lines and the toss styles are gone too. The two sections above that describe tossing are kept as a record.

**Kept from the toss fixes:** the click-area repaint fix in `lumi/window.py` (repaint at once, never tile, resize after painting, drop out-of-order updates), which is shared by everything that changes shape. Its effect was only measured during tosses.

**Tested** in the real app with a throwaway profile, using in-app mouse input: click opens chat, double-click and press and hold react, Lumi's body is a window-drag area again, the island opens its panels and closes them with no click-area pixels left showing, every step of the play guide appears, and there were no page errors.

**Seen, not fixed:** as a card (such as a guide step) closes, a dark block in its shape can show for a moment while it fades, then clears. The card's click area stays painted during the fade. Not compared with the code from before these changes.

## Fix: black block left when a card closes (27 Nov 2026)

| Cause | Fix | Files |
|---|---|---|
| **A backlog added by the toss fix above:** with `form.Update()` each repaint of the click areas takes 30 to 60 ms, and every update from the page was queued. The screen fell behind, in one logged close by over a second. | One repaint waits at a time and takes the newest update when it runs. | `lumi/window.py` |
| A card left the page at once, but the paint behind it was only removed a repaint later. | A closing card stays on screen 0.25 s longer, after its paint has gone, and the window shrinks only then. | `ui/island.css`, `ui/island.js` |

**Tested** in the real app with a throwaway profile, recorded over a plain backdrop: six closes of the play guide's card showed no block in any frame; the time from closing to the repaint that drops the card's area was 49 to 62 ms in three closes; the card catches clicks while open, with Animation on and off; clicks, panels and the guide still work.

**Seen, not fixed:** for a single frame, a dark strip can show under the card when the guide moves to a shorter step, and a dark edge can show beside Lumi while it hops or spins.

## Fix: dark flickers beside a moving Lumi and under a shortening card (27 Nov 2026)

| Flicker | Cause | Fix | Files |
|---|---|---|---|
| A dark edge, sometimes a whole circle, beside Lumi as it hopped, wobbled, squished or spun | The click area painted behind Lumi stayed where Lumi had been | While Lumi moves, only what it covers in every pose is painted (nothing during a spin), and each bigger movement starts 0.1 s late so that smaller paint is up first. Three short reactions are 0.1 s longer so they aren't cut off. | `ui/island.js`, `ui/island.css`, `ui/lumi-state.js` |
| A dark strip under the card when the guide moved to a shorter step | The card shrank before its paint did | The paint shrinks first; the card keeps its height for 0.25 s | `ui/island.js` |

**Trade-off:** while Lumi moves, its click area is smaller (the middle of its body), including all the time it dances to music or reads while an agent works; a click during a spin passes through.

**Tested** in the real app with a throwaway profile, recorded over a plain backdrop. Before: dark paint showed in 80 of 564 frames of reactions, 15 of 184 while pressing Lumi, and 4 of 209 changing guide steps. After: 0 of 445, 1 of 177, and 0 of 162; Lumi was drawn in every frame checked. Double-click, press and hold, a single click and the guide's buttons still work.

**Seen, not fixed:** the one frame left was an opened panel (the chat) closing, where the island's own paint lags behind it as it shrinks. The star skin wasn't recorded.

## Fix: cramped right-click menu (27 Nov 2026)

The menu was 324px wide with four equal buttons of about 71px, so the labels ran to the buttons' edges and "Hide 1 hour" wrapped onto two lines. It's now 468px, each button is as wide as its label needs plus 14px each side, and labels don't wrap (`ui/island.css`).

**Tested** in the real app with a throwaway profile: pictured and measured the menu before and after; all four labels now sit on one line inside their buttons. The dashboard was checked too and left as it was.

## Small fixes 27 to 34 (27 Nov 2026)

| # | Item | What changed | Files |
|---|---|---|---|
| 27 | Python icon on Settings | Run from source, windows use Lumi's icon and the app gets its own taskbar identity. The installed build already takes its icon from the exe. | `lumi/window.py`, `lumi/config.py` |
| 28 | About said files were "next to the app" | About shows the real data folder; README says both cases. | `ui/settings.html`, `ui/settings.js`, `lumi/api.py`, `README.md` |
| 29 | Colour swatches and scrollbar | Swatches on their own line with space around them; a wider, lighter scrollbar thumb. | `ui/settings.css` |
| 30 | Sound defaults | Checked, no change: sounds are off by default, the volume slider is disabled until they're on, and every sound belongs to a Christmas moment, as Settings says. The earlier feedback that they were on by default was wrong. | none |
| 31 | Python 3.15 warning | It comes from comtypes 1.4 about enum behaviour on 3.15. None of the COM modules generated on this PC define such enums. comtypes 1.5.0 adds 3.15 support, so `requirements.txt` asks for it. | `requirements.txt` |
| 32 | `focus_log.json` | Added to `.gitignore`. | `.gitignore` |
| 33 | Chosen name | The name replaces "Lumi" in the island's and Settings' labels, guides, command bar titles, the voice sample and error messages. "Lumi Island" keeps its name, and nothing you or the AI wrote is changed. | `lumi/bond.py`, `lumi/api.py`, `ui/lumi-bond.js`, `ui/island.js`, `ui/settings.js` |
| 34 | Voice questions and friendship | Answered spoken questions count, in standard and Live voice, within the same daily limit as typed ones. | `lumi/chat.py`, `lumi/live.py`, `lumi/api.py` |

**Tested**
- Python: renaming (app name and your own words left alone), command bar titles, chat points counted once for typed and spoken answers and not for errors or cancels, sound default, ignore rule.
- Real app, throwaway profile named "Momo": island labels, command bar, guides and Settings show the name with no "Lumi" left in them; renaming in Settings updates the page both ways; About shows the data folder; sounds off with the slider disabled; the colour row and scrollbar pictured; the Settings window reports Lumi's icon.

**Not tested:** a real voice conversation; the installed build; the light theme.

**comtypes 1.5.0 (installed later the same day):** no warning with warnings switched on, and the app's log was empty after a launch. Volume (also from a worker thread), the password-box query and the offline voice list still work.

## Leftover testing (28 Nov 2026)

Run after commit `97e5d07` was pushed to the branch behind pull request 4.

| Test | Result |
|---|---|
| Settings in the light theme (emulated) | All pages pictured; no text under a 4.5:1 contrast ratio found by script on the checked elements. |
| A password box in another program (source run) | Lumi covered its eyes in 11 of 11 samples while it had the keyboard, 0 of 11 on a plain box. |
| Installed-style build (`installer/LumiIsland.spec`, built into a scratch folder, settings and temp redirected) | Starts with no page errors; new UI files packaged; friendship level-up, command bar, menu, dashboard, focus, Settings, About folder, share card preview and the window icon work. |
| Password detection in a frozen build | A console probe packaged the same way opens UI Automation and gets an answer. In the full build it wasn't seen live: the screen was locked for that attempt. |

**Fixed from this:** the Moves buttons squeezed their label into a thin column (they now sit on their own line), and the Name setting's description was out of date (`ui/settings.html`, `ui/settings.css`).

**Note for building:** the build included COM modules already generated on this PC. A build on a clean machine would generate them at run time, which wasn't tested.

**Still not tested:** a real voice conversation, a real browser download, headphones with media actually playing, the Inno Setup installer and a clean-PC install, and the real light theme of Windows.

## Reminders (29 Nov 2026)

| What | How it works | Files |
|---|---|---|
| Setting one | Command bar: `remind 20m stretch`, `remind at 15:30 call mum`, `remind tomorrow at 9 report`, or the time at the end. A bare "at 5" means the next five o'clock; "tomorrow at 3" means the afternoon. Chat and voice have `set_reminder`, `list_reminders` and `cancel_reminder` tools. | `lumi/reminders.py` (new), `lumi/api.py`, `lumi/tools.py`, `lumi/chat.py` |
| When it's due | A card under Lumi with Done and Snooze 10 min. It's repeated every 15 s until answered, so it waits out a guide, a request, the command bar or a hidden island, and comes back after a restart or sleep, marked as late. | `ui/island.js`, `lumi/window.py` |
| Managing them | `reminders` in the command bar lists them; Enter cancels one. Up to 50, up to a year ahead, stored in `reminders.json` on this PC (ignored by Git). | `lumi/config.py`, `.gitignore`, `ui/settings.html`, `ui/lumi-guides.js`, `README.md` |

**Limits:** Lumi has to be running. A reminder doesn't interrupt a full-screen app: it shows when the island is back. No sound, no repeating reminders, and no calendar.

**Tested**
- Python: the time formats and the ones that must be refused; storage, repeat, snooze, restart, a damaged file and a failed save; command bar results (a half-typed word still finds apps); the three tools, including an ambiguous cancel.
- Real app, throwaway profile: set from the command bar and shown when due; back after another card replaced it; Snooze; list and cancel; held during a guide and shown after; typed markup shown as text; back after a restart; Done removes it.

**Not tested:** asking a real AI (chat or voice) to set one; waking from sleep; a full-screen app in front.

## Lumi 3D model sheet and Claude Design prompt

**What was added:** `design/showcase/lumi-3d-model-sheet.png` (2400 x 1700), a 3D-style model sheet for Lumi with small floating mitten hands: main waving pose, eight hand poses with their triggers (wave, clap, thumbs up, cover eyes, cheeks, cheer, chin, hold), the same hands on six skins, spec text and colours. Source `design/showcase/lumi-3d-sheet.html`, which loads the real `ui/lumi-skins.js` and `.css` and adds soft-3D shading and the hands. `design/lumi-3d-claude-design-prompt.md` holds PROMPT A (Claude Design, an interactive Three.js Lumi with poses, expressions, interactions, five mini-activities and a reactions table), PROMPT B (image generator) and six follow-ups.

**How it was tested:** rendered with headless Edge and looked at; the first render had a caption overlapping the text and hands that were too small, both fixed. The prompts were not run through Claude Design or an image generator.

**Not checked:** the sheet is a 2D approximation of 3D shading, not a real 3D render, and the hands are a design proposal (no hands exist in the app). The cover-eyes pose hides the eyes by design.

## Lumi Island: world brainstorm and Claude Design prompt

**What was added:** `design/lumi-world-prompt.md`, a brainstorm and paste-ready prompt for an interactive 3D world for Lumi ("Lumi Island", a floating diorama). It maps six zones to real features (Focus Meadow, Music Grove, Workshop for agents, Wardrobe Cottage for skins, Dream Cloud, Star Pond), plus seasons; lists 14 actions with hand poses, mechanics (stardust, island growth, friends and wishes, mood colours, a no-failure rule), effects, sound and accessibility; a five-stage build plan; follow-up prompts; and an image prompt for concept art.

**How it was tested:** nothing was run; this is a written brief. The prompt has not been tried in Claude Design.

**Not checked:** how well Claude Design handles a build this size (hence the stages); the world uses demo data only, not the app's real focus or agent data.

## Lumi Island, Stage 1 in Claude Design (external)

**What happened:** the Stage 1 prompt from `design/lumi-world-prompt.md` was sent to the Claude Design project (file `Lumi-Island.html`; `Lumi.html` untouched), then a fix round: Lumi scaled up, brighter grass, softer pastel dock and Debug panel, a pond with lily pads, a bench, 7 rocks, 10 flower clusters, wheel and pinch zoom (0.35x to 1.2x), bigger fireflies, falling leaves. The work lives in Claude Design, not in this repo.

**How it was tested:** driven by hand in the built-in browser pane (small, about 800 px wide). Seen working: island render, Wave label, Nap dimming, night with fireflies and a sleeping Lumi with "z", wake-up label and hop toward the clicked spot, pond and bench, pastel dock.

**Not verified / issues:** pet hearts and cheek hands were not seen; the hands appear as round nubs at head height that read as ears, with no visible thumb; keyboard controls, mouse-wheel zoom, 60 fps, 390 px layout not checked. Claude Design closes on 14 December 2026; the project must be moved to Claude before then.

**Update (hands fix round, Claude Design):** the hands fix was sent and applied: hands lower and in front, bigger angled thumbs, hands on cheeks held during petting, hearts about every 0.14 s. Checked in the small pane: during Wave a single round hand shows at Lumi's side at cheek height (lower than before), but it was too small on screen to confirm the thumb or the pet hearts. Two mouse-wheel zoom attempts hung the preview (it needed a reload); a third worked, so zoom may be flaky. Not verified in a full-size window.

**Update (Stage 2, Claude Design):** Stage 2 (Star Pond and Focus Meadow) was sent and built in `Lumi-Island.html`: falling stars with ripples, Stars / Missed / Stardust / Flowers chips (localStorage), a meadow patch with a sprout, a Focus panel (15/25/45/60/Break 5, Start/Stop, "Demo-safe timer"), and Debug buttons (poses, Drop star, Speed up 60x, Finish timer). Checked by hand in the small pane: the chips, the focus panel, a 25 min countdown (24:57 left), Lumi turning amber and walking to the meadow, stars pausing during focus (Missed stayed at 10), Finish timer giving Flowers 0 to 1. Not verified: catching a star, the 5-catch shower, the break offer, the tree growing, hands holding the timer ring, wheel zoom, 390 px. Concerns: Missed keeps climbing while idle (10 vs 1 caught), against the calm no-failure rule; the open Focus panel shrinks the island to a sliver in a small window.

**Update (Stage 2 fixes, Claude Design):** a fix round was sent and applied: the "Missed" chip and counter removed (uncaught stars now land and fade quietly), and the Focus meadow and Debug panels start collapsed as two small pills above the dock so the island stays large. Checked by hand in the small pane: chips now read Stars / Stardust / Flowers, the island is large again, and tapping a falling star showed "Going for the star", Lumi walked to it, and Stars went 0 to 1 and Stardust 4 to 5. Not verified: the 5-catch shower, opening the drawers, the break offer, the tree growing, hands holding the timer ring, wheel zoom, 390 px. Claude Design said the wheel zoom code was unchanged.

## Lumi Island: creative direction and Christmas expansion plan (pre-Stage 3)

**What was added:** `design/lumi-island-creative-direction.md`, a proposal written before Stage 3: audit of Stages 1 and 2, analysis of the five reference images, data-driven creature and element-skin system, seven world concepts, "soft combat" (calm or befriend instead of kill), my own system ideas (island friends, Wish Jar, living island, photo mode), the Frostbound Festival (frozen village that restores as quests finish, Frost King boss, seasonal rewards, event plus permanent Winter world), architecture, a revised roadmap with a schedule to 25 December, risks, and image-generator prompts.

**How it was tested:** nothing was built or run; it is a written plan. Nothing was sent to Claude Design.

**Not checked / open:** it needs your decisions (soft or full combat, event structure, approval of the Essential items). The schedule depends on moving the project out of Claude Design before it closes on 14 December 2026. Stage 3 is on hold.

**Decision (creative direction):** soft combat chosen. Creatures are calmed, popped or befriended, never killed; Lumi has no fail state. Still open: Christmas as event plus permanent Winter world, approval of the Essential items (effects system, save versioning, moving out of Claude Design, Stage 3), and whether to save the image prompts as a separate file.

## Frostbound Festival, Stage F1 (Frozen Village), sent to Claude Design

**What happened:** defaults approved (December event plus a permanent Winter world; effects system and saves first; image prompts stay in the plan file) and the Christmas village was moved first. The prompt is saved in `design/lumi-festival-stage1-prompt.md` and was sent to the Claude Design project: a small FX helper and a versioned `lumiIsland` save, a second floating Frozen Village island with a Festival/Home button, four restore states (dark, lights on, friends home, wonderland), five no-fail quests (relight windows, 8 presents, 12 ornaments, warm the pond, greet 3 wisps), and debug buttons for the festival state. No enemies yet.

**How it was tested:** not yet. At the time of writing Claude Design was still generating (about 7 minutes in, status "Thinking hard"), so none of it has been seen or tried.

**Not checked:** everything in this stage. To do once it finishes: open the Festival button, step the debug states 0 to 3, finish each quest, check the old chips were migrated into the new save, snow performance, 390 px layout.

**Update (Festival F1 checked in Claude Design):** the Frozen Village was built in `Lumi-Island.html` (Claude Design reported its own check was still running; stages 1 and 2 unchanged). Checked by hand with the debug buttons: Festival state 0 shows a dark tree, dim windows, heavy snow and no wisps; state 3 shows the tree lit with coloured bulbs and a gold star, glowing houses, three glowing wisps, golden sparks and the star bridge; "Complete next quest" twice gave 2/5 and the label changed to "village lights on"; the Festival Quests drawer lists five quests with counts, bars and hints; the debug panel has Set state 0 to 3, Complete next quest and Reset festival; the dock wraps to two rows with Home and Festival.

**Not verified / issues:** tapping real windows, presents, ornaments, the pond (5 s) and wisps; state 1 and 2 visuals; the Festival crossing and star-bridge hop (the preview was already on the village); that old chips migrated into the new save; snow performance; 390 px. Layout: in a short window an open drawer covers most of the scene and scrolls; the village sits small and off-centre in the view, and Lumi was asleep (eyes closed) on the village at the time of the screenshots.

**Update (Festival F1 fixes sent):** a fix round was sent to Claude Design: drawers capped at about 45% of the viewport height with a pinned header and close button (one open at a time), the Frozen Village re-centred in the free space above the dock and drawers, and Lumi no longer dozing off right after crossing or a quest tap (she wakes with a hop). It also asks Claude Design to confirm that tapping a window, present, falling ornament, standing 5 s on the pond and tapping each wisp each count toward its quest. At the time of writing Claude Design was still working on it; nothing from this round has been seen yet.

**Update (Festival F1 fixes checked):** all three layout fixes are visible in the built-in browser. Crossing: Festival glides the camera, Lumi hops along the star bridge, the sky turns night-blue, the dock button reads "Crossing" then "Home". The village now arrives large and centred with Lumi awake. The Festival Quests drawer is capped at about half the scene with a pinned Close button, and the village re-centres above it. The quest list showed Relight windows and Find presents done, Warm the pond done, and Greet the wisps 2/3, and two wisps followed Lumi on the home island, so those quests do count in the code path.

**Not verified:** I could not attribute that quest progress to my own taps: the preview reloaded during my test and Stardust jumped from 43 to 77, most likely because Claude Design's own automatic check was playing the same page and saving to the same storage. My tap on a falling ornament did not visibly register before the reload. Still untested by hand: tapping a window, present, ornament, standing 5 s on the pond, state 2 visuals, 390 px, performance.

**Update (Festival F1 quest taps tested by hand):** after Reset festival and crossing to the village in the built-in browser: tapping at a dim window gave the toast "Window relit 1/5" and Stardust 77 to 78; tapping a sparkling present gave "Present found 1/8", Stardust 79, a star burst and a smiling Lumi; clicking the frozen pond walked Lumi onto it and after about 5 s the ice turned clear blue and Stardust went 79 to 84 (the +5 quest bonus). The village arrived large and centred, and Lumi stayed awake throughout.

**Not confirmed:** a falling ornament: two taps (the second after it had drifted down and stopped) did not register, so either the ornament was hard to hit at this pane size or a landed ornament is not tappable; needs a retry or a note from Claude Design. Greeting wisps was not tested (wisps only arrive after 3 quests; state 2 visuals still unseen by me). Not tested: the other 4 windows and 7 presents, the 390 px layout, snow performance, save migration.

**Update (ornament fix sent):** Claude Design confirmed an ornament only counted if tapped before landing. A fix was sent: slower fall (8 to 10 s), a tap target about twice the visible size (at least 44 px), landed ornaments stay tappable for about 20 s and fade quietly if ignored, a tap sends the ornament to a free spot on the tree with "Ornament hung n/12" and +1 stardust, 1 or 2 ornaments at a time, and a Debug "Drop ornament" button. Claude Design was still working at the time of writing, so it is not yet checked. Wisps still need a test via Debug "Set festival state 2".

**Update (ornament fix and wisps checked):** in the built-in browser, Debug now has "Drop ornament". Tapping a landed gold ornament on the ice showed "Ornament hung 2/12", Stardust 86 to 87, Lumi smiled with one hand out and the ornament appeared on the tree with sparkles, so landed ornaments are tappable. After Debug "Set festival state 2" three wisps (lilac, cyan, white) appeared near the houses; tapping the cyan one showed "New friend! 1/3 wisps", Stardust 93, and the wisp followed Lumi. With the earlier clean test (window, present, pond) all five quest types now count when tapped.

**Not verified / notes:** I did not tap a falling (not yet landed) ornament, the other two wisps, the remaining windows and presents, or the 12-ornament and 3-wisp completions. After "Set festival state 2" the pond quest toast "Warm the frozen pond (+5 stardust)" fired again and Stardust rose 87 to 92, so a debug state change may re-award a quest bonus (harmless in the demo, but worth a look). State 2 visuals look right (wisps, lit tree, warm windows). Still untested: 390 px, snow performance, save migration.

## Stage C1: creatures and soft combat, sent to Claude Design

**What was sent:** the prompt saved in `design/lumi-festival-stage2-creatures-prompt.md`: a small fix so debug state changes never re-award quest bonuses; a data-driven CREATURES and BEHAVIOURS table with three creatures (Ember Wisp that rushes, Frost Wisp that slides, Gift Mimic that waits); soft combat verbs Pop, Clap, Cool, Warm and Hold with a calm ring instead of health bars (right verb on the weakness gives a bigger spark and a star, wrong verb is harmless); creatures settle into lantern friends that follow Lumi (up to 6) with +3 stardust; a Journal drawer; spawn rules (1 to 2 at a time, not during Focus or with a drawer open); hit feedback through the existing FX helper (max 3 bursts); and debug buttons (Spawn Ember / Frost / Mimic, Settle all, Clear friends). The no-fail rule, drawer cap and versioned save are kept.

**How it was tested:** not yet. At the time of writing Claude Design was still working; its earlier ornament check was also still playing the preview (the screen showed "New friend! 2/3 wisps" without my input), so the preview may show leftover state until things settle.

**Not checked:** everything in this stage.

**Update (Stage C1 creatures checked in Claude Design):** built and checked by hand in the built-in browser. The drawer tabs are now Focus, Quests, Journal, Debug. In the village a Clap / Cool / Warm button column appears on the right. Seen working: an Ember Wisp (dark red with a flame tuft) and a Gift Mimic (pink box with a calm ring) spawn; tapping the Ember popped it; Clap makes Lumi clap with both hands and bursts gold stars, and the Mimic's ring fills; two creatures settled and floated to Lumi as small glowing orbs, Stardust 101 to 107 (+3 each); a rush bump showed "Oops! No harm done" and after repeated bumps the toast "The creatures take a calm breath" appeared (creatures calm for 10 s); the Journal lists "Ember Wisp, fire, settled 1 time, Cooled by a splash from the pond" and a "???" silhouette for creatures not yet met; wisp friends followed Lumi on the home island.

**Not verified:** the Frost Wisp, the Cool and Warm verbs and the weakness bonus (bigger spark and star), Hold, the 6-friend cap, the "Settle all" and "Clear friends" debug buttons, reduced motion, frame rate with several creatures, save compatibility, 390 px. The pane is small, so spark and trail detail was too small to judge. One layout note: in one frame Lumi sat partly hidden behind a house while creatures were around.

**Update (Stage C1 remaining checks):** in the built-in browser: Debug has a Creatures group with Spawn Ember, Spawn Frost, Spawn Mimic, Settle all and Clear friends. Spawn Frost put a pale-blue Frost Wisp in the village. The Warm button showed the toast "Warm: your next Pop on a Frost Wisp is stronger"; I then popped the Frost Wisp (faint "+1 calm" text and ice sparkles, no readable calm ring at this pane size). "Settle all" removed the creatures and Stardust rose 107 to 116 (+3 for each of three settles). The Journal then listed "Frost Wisp, ice, settled 1 time, Warm hands thaw it" and "Gift Mimic, gift, settled 3 times, A cheerful clap delights it", and earlier "Ember Wisp ... Cooled by a splash from the pond". After "Clear friends" a new Frost Wisp spawned and the quest wisps (cyan, white) stayed.

**Not verified:** the Cool verb (the pond scoop), Hold (my tools cannot press and hold), the bigger weakness spark and star (the pane is too small to read effects), the 6-friend cap, whether "Clear friends" removes the settled lantern friends (none were clearly visible beforehand), reduced motion, frame rate with several creatures, 390 px.

## Stage C2: the Frost King, sent to Claude Design

**What was sent:** the prompt saved in `design/lumi-festival-stage3-frost-king-prompt.md`: a locked "Frost King" dock button that opens at village state 2; a skippable entrance cinematic (camera tilt, bell, ice archway, title card); a three-phase boss driven by a data table (Throne: tap icicles before they land, Blizzard: Warm three crystals while snow gusts nudge Lumi, Heart: press and hold to warm a small sad King); the King is warmed, not killed, and becomes the Winter Guardian with a tree-lighting finale and the game's only golden star burst; rewards (+25 stardust once, Frost Crown accessory, Aurora trail, Journal entry; replays give +3); no-fail rules (no health, icicle rate slows after repeated landings, "The King takes a breath"); reduced motion, 44 px targets, 390 px; Debug buttons (Start Frost King, Skip to phase 2 and 3, Warm the King, Reset King); and save flags that award rewards once.

**How it was tested:** not yet. Claude Design was still working ("Working...") at the time of writing.

**Not checked:** everything in this stage. Note for testing: the Hold verb and effects are hard to verify in the small browser pane; use the Debug skip buttons and the Journal and Stardust as readouts.

**Update (Stage C2 Frost King checked in Claude Design):** built and checked by hand in the built-in browser. The dock gets a "Frost King" button (unlocked here because the village was at state 2+), which becomes "Leave" during the fight. Entering plays a title card "The Frost King", then a boss bar "Frost King" with a calm meter and a hint line ("1/3 Tap the icicles before they land", "2/3 Press Warm, then tap a crystal", "3/3 Press and hold on the King"). A large ice King with a spiky crown and a halo ring looms behind the village under an aurora; falling snow is heavier in phase 2; a Hold button appears in phase 3. Tapping an icicle's landing ring raised the calm meter. Debug has a Frost King group (Start Frost King, Skip to phase 2, Skip to phase 3, Warm the King, Reset King) and all the skips worked. "Warm the King" played the finale: a burst of gold stars, the title card "The Frost King is warm", the toast "The King is warm again (+3 stardust)" (Stardust 162 to 165), a big blue Winter Guardian orb at the village edge. The Menu now has toggles "Frost Crown" and "Aurora trail"; Frost Crown switched on and highlighted.

**Not verified:** thawing a crystal (the crystals were too small to tap in this pane); the Hold press on the King (my tools cannot press and hold); the first-time +25 stardust and Journal entry (the reward had already been paid, probably by Claude Design's own check, so I only saw the +3 replay); whether the Frost Crown is visible on Lumi or the Aurora trail renders (Lumi is too small in this pane); the "King takes a breath" slow-down; reduced motion; 390 px; frame rate with the King and snow. Claude Design itself said it had not checked how large the King reads; here he reads large but the village island looks small in front of him.

## Stage P1: bigger islands and polish, sent to Claude Design

**What was sent:** the prompt saved in `design/lumi-festival-stage4-bigger-island-polish-prompt.md`. Part A, exploration: home island about 1.8x wider and the Frozen Village about 1.6x wider with Lumi unchanged in size; a camera that follows Lumi with drag-to-pan, zoom and a Recentre button; tap-anywhere walking around obstacles; about 6 new points of interest per island with +1 stardust once each and a Discoveries line in the Journal; a 64 px minimap; creatures, quests, ornaments and the star bridge rescaled; instancing and a 60 fps target. Part B, fixes from the hands-on checks: Frost King framing, 44 px tap targets (crystals, icicles, creatures and more), fading props that hide Lumi, a clearer calm ring, a visible Frost Crown and Aurora trail, a visible Hold ring and a working Hold button, Clear friends removing lantern friends, a Settle all toast, 390 px layout, reduced motion, and sound off by default.

**Context:** before this prompt, Claude Design's own check had already fixed a bug that hid the King's face (an eyelid scale reset every frame), made the boss bar compact, tightened the boss camera, enlarged the phase 3 King and the Winter Guardian, and made the win cinematic save its rewards even if you leave mid-way.

**How it was tested:** not yet. Claude Design was still working at the time of writing.

**Not checked:** everything in this stage.

**Update (Stage P1 checked in Claude Design):** built and checked by hand in the built-in browser. Seen working: the Frozen Village is clearly bigger and has a footbridge, a lantern path of glowing orbs, and more props; the home island is much bigger (about 1.8x) with flower patches, a footbridge and a star at a lookout; a round minimap appears at the top right; a Hold button joins Clap, Cool and Warm; tapping ground makes Lumi walk there (an Ember bumped her on the way and showed "Oops! No harm done"); the Journal has a "Discoveries" line ("Home island 1/6, Frozen Village 4/6", earlier progress from the automatic check) and a "Frost King, ice, warmed 1 time" entry; the Menu has "Reset view" and "Recentre on Lumi"; mouse-wheel zoom-out worked this time without freezing and shows the whole home island; the Frost King fight now shows the King's blue eyes and crown halo under a compact boss bar and an aurora.

**Not verified / issues:** "Reset view" and the default home view still crop the home island at the left and bottom in this pane, so the default framing is too tight for the larger island (zooming out fixes it). In the boss view the King is bigger but the village island still looks small in front of him. Not tested: drag-to-pan, camera follow during a long walk, finding a point of interest by hand, 44 px tap targets (crystals), props fading when Lumi is hidden, the visible Frost Crown and Aurora trail on Lumi, the Hold ring, Clear friends removing lantern friends, the Settle all toast, 390 px layout, reduced motion and frame rate at the new scale.

**Update (Stage P1 framing fix sent):** after the preview tab closed I reopened the Claude Design project and sent a framing fix: the default view and "Reset view" must fit the whole home island and the whole Frozen Village above the dock, chips and any open drawer (re-fit on resize and on drawer open or close, with a glow ring under Lumi if she gets too small); "Recentre on Lumi" keeps the zoom and centres on her; the Frost King view is rebalanced so the whole village is about 55 percent of the width in the lower half and the King fills the upper half, with the boss bar, hint line and verb column never covering either; and Claude Design should check 390 px and say what it could not verify. Claude Design was still working at the time of writing, so nothing from this round is checked yet. Note: with the chat sidebar open the home island looked fully visible in the narrower preview, so the cropping I saw was in the wide preview with the sidebar hidden.

**Update (Stage P1 framing fix checked in Claude Design):** checked by hand in the built-in browser. Frozen Village: after crossing, the whole village island fits and is centred, in full colour, with the minimap and verb column clear of it. Frost King view: the whole village island is visible in the lower half and the ice King with his crown in the upper half, and the boss bar, hint line and verb column cover neither. Phone width (375 px emulated, reset to desktop afterwards): the whole home island fits, the four drawer tabs fit in one row, the dock wraps to two neat rows (Wave, Interact, Nap, Sound / Festival, Menu), the minimap sits top right and the chips wrap under the title.

**Issues found:** (1) the home island looks washed out and see-through at the new fit zoom (the checker ground and props look faded, in both the wide and phone views, at noon and in the morning), while the village is crisp; this looks like the distance fade being applied to the whole island when the camera is zoomed out; (2) at the fit zoom Lumi and the props are very small on the home island; (3) in the boss view the village is about 20 to 25 percent of the width, not the 55 percent I asked for, and the King is smaller than before, although everything is visible and nothing overlaps; (4) at 375 px the "Stardust" chip sits partly under the minimap and the toast.

**Not verified:** "Recentre on Lumi" keeping the zoom, re-fit after a drawer opens or closes, the glow ring under Lumi, the village and boss views at phone width, and frame rate.

**Update (Stage P1 fade and size fix sent):** a fix was sent to Claude Design: make the home island fully opaque and full colour at every zoom (only tiny props may fade, individually); fit the home island to about 85 percent of the visible width with Lumi at least 28 px tall and a glow ring; make the village about 40 to 45 percent of the width and the King about 1.3x taller in the boss view; and at 390 px keep the minimap off the Stardust chip and show toasts below the chips. Claude Design was still working at the time of writing.

**Notes from Claude Design's own replies:** it had meanwhile rewritten the framing into one shared fit (used by the default view, Reset view, village view and boss view), added a soft glow ring under Lumi when the camera is far out, made "Recentre on Lumi" keep the zoom, and raised the boss camera tilt. It said it could not verify wide short windows, the 0.35x zoom floor and 2.4x fit ceiling, or whether the glow ring looks soft. It also said its usage quota was nearly used up (91 percent) and that it was stopping, so further rounds may be limited. At the moment of this screenshot the home island ground looked almost invisible in the preview, which suggests the fade issue was still present (or worse) before this fix was applied.

**Update (Stage P1 fade and size fix checked in Claude Design):** checked by hand in the built-in browser. The "washed-out" home island was not a fade bug: the Nap feature dims the whole scene while Lumi is asleep (eyes closed). After waking her, the island is opaque and fully coloured (bright mint ground, peach sky at noon). The Frozen Village is crisp and fully visible, with the star bridge and trail from the home island. The Frost King view works: the arena, ice King with crown halo, aurora, compact boss bar ("Frost King, 1/3, Tap the icicles before they land"), minimap and verb column (Clap, Cool, Warm, Hold) are all visible and nothing overlaps.

**Issues still open:** (1) at the default fit the home island is still small, roughly a quarter to a third of the width, not the 85 percent requested, and it shrinks to a small disc when the Debug drawer is open; (2) in the boss view the village is still small, about 20 to 25 percent of the width, and the King is smaller than hoped; (3) the glow ring and the Lumi-height rule were not clearly visible; (4) the 390 px minimap and Stardust chip overlap was not re-checked after this fix.

**Not tested:** Cool and Hold verbs, crystal thawing and tap size, 6-friend cap, crown and aurora on Lumi, first-time +25 reward, drag-to-pan, camera follow on long walks, finding discoveries by hand, reduced motion, frame rate. Claude Design's quota is about 91 percent used, so no further fix has been sent. Reminder: the project must be moved out of Claude Design before 14 December 2026 (only you can click "Review and move").

**Update (Stage P1 fit fix sent):** sent a fit fix to Claude Design: default view and Reset view fit the home island to about 85 percent of the free area (raise the fit zoom ceiling if needed, Lumi at least 28 px tall); opening a drawer keeps the zoom and only shifts the camera so the island stays centred above the drawer; the boss view shows the village at about 40 percent of the width and the King about 1.3x taller (shrinking the boss bar and hint on short windows instead of the arena); at 390 px the minimap stays clear of the Stardust chip and toasts sit below the chips. Claude Design was working at the time of writing, so nothing from this round is checked yet. Its quota was about 91 percent used before this.

**Update (Stage P1 fit fix checked in Claude Design):** checked by hand in the built-in browser at the wide view (sidebar hidden). Home island: fully visible and centred above the dock, the whole island and the village on its cloud in one view, but it fills only about a third of the width (not 85 percent), because the height of the free area is the limit. Drawer open (Debug): the island no longer collapses to a tiny disc; it shrinks a little (about 260 px to 210 px wide), moves up and stays fully visible above the drawer, with the pinned Close button working. Frozen Village: about 35 percent of the width, fully visible, minimap and verb column clear. Frost King view: the King is clearly bigger and taller (crown, eyes and cloak readable), the boss bar is compact and covers nothing, but the village is still only about 24 percent of the width, not 40.

**Not verified:** the 390 px layout (minimap and Stardust chip), Lumi's size at the far-out zoom, the glow ring, Cool/Hold verbs, crystals, drag-to-pan, camera follow, reduced motion and frame rate. Claude Design also showed "Found issues, fixing" from its own check while I was testing, so the build may still have changed after this check.

**Update (Claude Design export saved to the repo):** exported the Claude Design project as a project archive and copied the two pages into `design/prototype/`: `Lumi-Island.html` (about 150 KB, the full island with the Frozen Village, creatures, Frost King, bigger islands and the fit fix) and `Lumi.html` (the earlier character page). Both load Three.js r128 from cdnjs, so they need internet to open. The archive's uploaded model-sheet images and design-system folder were not copied (the sheets already exist in `design/showcase/`). From here, edits to the prototype can be made locally, with no Claude Design quota. Not committed.

**Update (local prototype verified):** served `design/prototype/` over a local server (`.claude/launch.json`, config "lumi-prototype", port 8765) and opened `Lumi-Island.html` in the built-in browser. It runs: Three.js loads, the home island with Lumi, the minimap, the chips, the four drawer tabs, the dock and the Frozen Village on its cloud all render, and the Journal and Quests drawers show fresh-save text ("0/5 quests", "Home island 0/6 · Frozen Village 0/6"). Opening the file straight from disk (file://) does not work in the pane (Three.js is blocked there), so use the local server. The only console error is a 404 for the Claude Design design-system stylesheet (`_ds/.../styles.css`), which was not copied; the page keeps its own styling, so it is harmless. Not retested locally: the village, boss fight and drawers.

**Update (island fit fixed locally in `design/prototype/Lumi-Island.html`):** found why the home island filled only about 42 percent of the width: the fit was limited by height (the free area above the dock in a wide, short window), not width. Changed four things: the default camera tilt is lower (0.95 to 0.82 rad, also used by Menu "Reset view"), the top reserve for the fit is 64 px instead of 78 px, and the vertical allowance is 95 percent of the free area instead of 85 percent (home island and village). Measured by projecting the island ring through the live camera in the built-in browser (wide 791x473 stage, home island): the island now spans x 190 to 600 of 791 (about 52 percent, was about 42) and y 117 to 419 of 473, centred and above the dock. Further growth needs a lower tilt or a taller window. Not re-checked: village and boss view at the new tilt, drawer-open fit, and 390 px; the browser pane's screenshots were cropped in this tab (device pixel ratio 1.5), so the check is numeric, not visual. Not committed.

**Update (boss view tuned locally in `design/prototype/Lumi-Island.html`):** the village was about 33 percent of the width in the boss view because the fit was limited by height (King's crown to the village front), centred on one point. Changes: the boss camera tilt is lower (0.85 to 0.55 rad, in `finishEnter`, `quickStart` and Menu "Reset view"), the boss camera aims higher (target height 0.4 to 1.1) in both the fit and the camera, and the vertical allowance is 100 percent of the free area (was 95). Measured by projecting the village ring and the King's crown through a camera built from the final camera values (stage 528x421): the village is 40 percent of the width, centred, and the King's crown sits at y 80, below the boss bar (bottom at 46), with the village front at y 337 above the dock. Not checked visually (the pane stopped rendering and its screenshots were cropped), and not checked: phase 2 and 3 framing, Winter Guardian, drawer-open boss view, 390 px. The lower tilt shows less of the arena floor behind the King. Not committed.

## Combat and character interaction proposal (no code changed)

**What was done:** audited the local prototype (`design/prototype/Lumi-Island.html`, about 940 lines): hop-based movement with a few poses, five calm verbs (Pop, Clap, Cool, Warm, Hold) feeding one `addCalm` function, screen-space tap hit detection plus a circle bump, data tables for creatures, behaviours and elements, a three-phase Frost King made of tap puzzles, a small pooled burst FX system (max 3), and one audio context (off by default). Wrote `design/lumi-combat-proposal.md`: audit, movement and animation recommendations, combo and charge mechanics, nine abilities with distinct looks and jobs, enemy and boss exchange ideas (including a beam clash with the Frost King), progression and loadout, effects and audio, architecture (an `ABILITIES` table, ability runner, projectile system, one `applyCalm` entry, FX budget, splitting the file), the top five improvements and a nine-phase roadmap (A1 to A9).

**Decision kept:** soft combat. "Damage" is calm, "enemies" are settled not killed, Lumi cannot fail.

**Not done:** nothing implemented or tested. Waiting for your go-ahead on the roadmap and on whether to start with A1.

## Phase A1: file split, abilities table, single calm entry, FX budget (local prototype)

**What changed (`design/prototype/`):** the 940-line inline script in `Lumi-Island.html` is now nine ordered classic script files in `js/` (`core`, `stage2`, `festival-init`, `fx`, `festival`, `creatures`, `abilities`, `boss`, `explore`, `frame`), moved verbatim so behaviour is unchanged (they share one global scope, loaded in the original order). New `js/abilities.js`: an `ABILITIES` data table (Pop, Clap, Cool, Warm, Hold with input, range, calm, element, fx), a small `COMBAT` event bus (`calm`, `settled` events) and `applyCalm(creature, amount, opts)`, now the single entry point for adding calm; Pop, Clap and Hold call it, and the Clap radius reads `ABILITIES.clap.range`. `js/fx.js`: the burst pool grew from 3 to 6 slots and a cost budget (`FX_MAX = 3`, `FX_COST` per type) now decides how many play at once, so the on-screen limit is unchanged for now but can be raised per effect later.

**How it was tested:** reloaded in the built-in browser: all scripts load, the frame loop runs, no JavaScript errors (the only console message is the known 404 for the Claude Design stylesheet). From the console: `applyCalm` raised an Ember Wisp's calm 0 to 3 and fired two `calm` events (with verb and weakness); six rapid bursts left exactly 3 active; filling the calm settled the creature and fired `settled`; `quickStart(1)` (Frost King) ran without error. Not tested by hand: real taps on Pop, Clap and Hold, and the visuals (the pane's screenshots are cropped in this tab).

**Not done:** King hits still use their own code (planned for A6); nothing committed.

## Phase A2: game feel pass (local prototype)

**What changed (`design/prototype/`):** new `js/feel.js` (loaded after `abilities.js`, called once per frame beside the FX step). Wind-up: `windUp()` gives a short squash before Pop (0.15 s) and Clap (0.22 s), matching the existing delayed action. Follow-through: every `calm` event stretches Lumi (stronger on a weakness hit), leans her toward the target for about half a second, and adds a tiny camera nudge (spring, off with reduced motion); settling a creature gets a bigger stretch, nudge and happy face. Because these hang on the `calm` and `settled` events from A1, future abilities get the same feedback for free. Lean: a new `aimLean()` term in Lumi's lean spring. Idle life: when Lumi is awake and idle, her eyes follow the nearest active creature (or look up at the King during the fight), look around every 5 to 10 s, and yawn after 15 s of no input.

**How it was tested:** reloaded in the built-in browser, no JavaScript errors (only the known 404). From the console in the village: `clap()` set a 0.22 s wind-up; `applyCalm` with a weakness hit set the aim lean, and moved the camera nudge from 0 down to about -0.12 world units and back to rest (-0.003); with the pointer still, the eye target moved to the nearby Ember Wisp. Not tested: how it looks (the pane's screenshots are cropped and rendering stalls when the pane is hidden), real taps, reduced motion by hand.

**Not done from the A2 plan:** pose blending (the pose system still snaps), a distinct dash or roll (A4), and per-ability camera or hit-stop tuning. Nothing committed.

## Phase A3: charge, release and projectiles (local prototype)

**What changed (`design/prototype/`):** new `js/projectiles.js`. A fifth verb button, **Orb** (and the **F** key), at the bottom of the village verb column. Quick tap fires a **Glow Pop** (1 calm); press and hold charges the **Charged Orb**: a gold glow between Lumi's hands grows and pulses, passing level 1 at 0.55 s and level 2 at 1.3 s (a chime, a star burst and a small stretch at each), and fires 2 or 3 calm; holding past 2.2 s simply releases at full size (no penalty). The orb flies from Lumi toward the nearest active creature within 9 units (or straight up-screen if none), with light homing and a glow trail, and hits by a world-space circle test against creatures (radius grows with charge), then calls `applyCalm(..., {verb:'orb'})`, so the A2 feedback (lean, stretch, camera nudge) fires too. It fizzles softly against houses and trees (reads the obstacle list) and at the island edge or after 1.8 s, never causing damage. A pool of 8 projectiles, one shared charge sprite, reduced-motion aware (no pulse, fewer trail puffs). `ABILITIES` got `glow` and `orb` rows.

**How it was tested:** reloaded in the built-in browser, no JavaScript errors (only the known 404). From the console in the village: a quick tap fired 1 projectile that hit a Frost Wisp (+1 calm); holding 1.5 s reached level 2, the glow opacity rose to 0.83, the projectile was the biggest size and added +3 calm; a shot with no target fizzled and left 0 projectiles; synthetic pointer down and up on the Orb button, and the F key down and up, started and ended a charge (level 1 after 0.7 s). The Orb button is 76 x 44 px, and the five-button column spans y 88 to 340 of a 473 px stage, above the dock.

**Not tested:** how it looks on screen, real finger or mouse use, the 390 px layout with five buttons, sound, and the Frost King (icicles and crystals do not react to orbs yet; planned for A5 and A6). Nothing committed.

**Update (A3 reviewed, three fixes):** read through `js/projectiles.js` and tested edge cases from the console. Fixed: (1) taps made during the 0.35 to 0.6 s recovery were silently dropped (3 of 10 taps at 100 ms spacing fired); presses and taps during recovery are now buffered and fire the moment it ends (5 of 10, one buffered at a time); (2) the charge glow and orb origin ignored the extra size Lumi gets when the camera is zoomed out (`lbst`, 1.33 at the default fit, up to 3 when far out), so they sat too low and small; Lumi's boost is now stored in `S.lbst` and used for the glow; (3) removed a duplicate pop sound at the start of a charge (it still pops on release). Checked and fine: the shared particle pool (64) is not starved by trails (4 orbs in flight left 62 free), a held charge still reaches level 2 after the buffer change, no JavaScript errors. Known and left for later: orbs do nothing to the King, icicles or crystals (A5 and A6); orbs and the glow draw over houses even when behind them; the five-button verb column was not checked at 390 px; a press between 0.2 and 0.55 s fires a level 0 orb that is nearly the same as a Glow Pop. Nothing committed.

## Phase A4: dash-hop, tuck-roll, brace and counter, telegraph lanes (local prototype)

**What changed (`design/prototype/`):** new `js/moves.js`. **Telegraph:** a rush now winds up for 0.45 s (was 0.28 s) and shows a soft lane on the ground in the creature's element colour pointing at where it will dash, brightening as the wind-up ends. **Dash** button (and Shift): a **dash-hop** of about 2.6 units toward the nearest creature or up-screen, with a ribbon trail and a short safe window, giving +1 calm to any creature it passes through; if a rush is winding up or dashing within 3.4 units the same button does a **tuck-roll** instead: a 1.5 unit sideways slip out of the lane with a spin (off with reduced motion) and 0.5 s of safety, and a "Nice dodge!" +1 calm when the creature rushes past. **Brace** button (hold, or B): hands up for up to 1.2 s; a rush that reaches Lumi is bounced back and gives +1 calm, or +2 with a star for a perfect brace within 0.35 s of pressing ("Counter!" or "Perfect counter!"), and no bump. Cooldowns: dash and roll 0.9 s, brace 0.8 s. Moves reuse the existing knockback lerp so house, tree and island-edge blocking still apply. New `COMBAT` events: `dodge` and `counter`. The verb column is now two columns (Clap, Cool, Warm, Hold and Orb, Dash, Brace).

**How it was tested:** reloaded in the built-in browser, no JavaScript errors (only the known 404). From the console in the village: the telegraph lane appeared during the wind-up and pointed along the dash direction; rolling during a wind-up fired a `dodge` event and +1 calm; a brace against an incoming rush fired `counter` (not perfect in the test) and +1 calm with no bump; a dash-hop through a creature gave +1 calm and started the 0.9 s cooldown. The verb block is 160 x 200 px (x 619 to 779, y 88 to 288) on a 791 x 473 stage.

**Not tested:** how it looks on screen (spin, lane, trail), real taps and held buttons, the 390 px layout with two columns of buttons, the Frost King (rush moves do not interact with his icicles yet; planned for A6), Gift Mimics and Frost Wisps (no telegraph for them yet), and balance (how hard the perfect-brace window feels). Nothing committed.

## Phase A5: elements, Warm Beam, Frost Splash, Boing Wave, enemy reactions (local prototype)

**What changed (`design/prototype/`):** new `js/elements.js`, no new buttons. **Element synergy:** the existing Cool and Warm buffs now change the Orb. Tapped Orb becomes an icy or warm orb (+1 calm extra against its weakness, with a star); **holding** Orb releases a **Frost Splash** after Cool (a lobbed blue orb that bursts into a calming ring of 1.5 units, leaves frost patches, and gives Ember Wisps 2 calm and others 1) or a **Warm Beam** after Warm (a 1.2 s amber ribbon 5.5 units long that ticks calm every 0.3 s into everything in the lane: Frost Wisps every tick with a bonus, others every second tick). The buff is used up when fired. **Boing Wave:** a Clap within 0.45 s of a dash-hop becomes a ground-slam shockwave of 3.2 units that pushes creatures back, forces Gift Mimics open (they take weak calm), stops rushing Ember Wisps for 1.1 s, and gives +1 calm to all (the combo chain: Dash, then Clap). **Enemy reactions:** a closed Gift Mimic blocks the first orb ("Clink! The lid pops open", no calm) so you need a second hit; a Frost Wisp slides aside from its first incoming orb (cooldown 6 s), the orb flies past, and for 2.5 s it is "exposed" so the next hit gets a bonus; creatures also flare, glow or wobble briefly depending on element and weakness. Shared shockwave ring pool (3). New `COMBAT` events `splash` and `boing`. Beam and Splash hint text updated in the Cool and Warm toasts.

**How it was tested:** reloaded in the built-in browser, no JavaScript errors (only the known 404). From the console in the village: Warm then held Orb started the beam, a Frost Wisp in the lane gained 6 calm, the beam ended and the buff was used up; Cool then held Orb gave an Ember Wisp +2 and fired the `splash` event, buff used up; Dash then Clap pushed an Ember 0.91 units and gave +1 calm and fired `boing`; an orb at a closed Mimic opened it with 0 calm, a second orb gave +1; an orb at a Frost Wisp made it dodge (0 calm, exposed true), the next orb gave +2.

**Not tested:** how any of it looks on screen (beam ribbon, rings, reactions), real input, the Frost King (the beam does not thaw crystals and the splash does not pop icicles yet; planned for A6), balance, sound (reuses existing cues), and the 390 px layout. Nothing committed.

## Phase A6: Frost King exchange (local prototype)

**What changed (`design/prototype/`):** new `js/king.js`, plus small hooks. **Abilities now reach the boss:** an orb pops an icicle it touches (counts toward the 10 pops), Frost Splash and Boing Wave pop icicles in their area, a warm orb (tap after Warm) or the Warm Beam thaws crystals in phase 2 (a plain orb says "Warm first"), the beam also pops icicles and warms the King a little in phase 3, and orbs that hit the King's body in phases 1 and 2 just make him squash; in phase 3 each orb adds a little warmth. **Phase 1:** every fourth icicle brings extras (a volley, still capped at 3 on screen). **Phase 2:** two helper Frost Wisps arrive about 1.4 s after the blizzard starts; calming one to full warms the next crystal ("The helper warmed a crystal"); the helpers are removed when phase 3 starts or the fight ends. **Phase 3, the breath:** every 10 to 14 s the King draws a deep breath (a glow grows at his mouth for 2.2 s and a pale lane on the ground points at Lumi, locked 0.4 s before release), then breathes for 1.1 s. There is no health and nothing is lost; the way you answer decides what you gain: a **Warm Beam clash** (beam active in the window) gives the most warmth (0.20, "Clash! The warmth wins", ring and star burst), a **brace counter** 0.14, a **dash or tuck-roll dodge** 0.10, **slipping out of the lane** 0.06, and standing in it gives nothing but a harmless bump ("Oops! No harm done"). The hold-to-warm mechanic is unchanged. New `COMBAT` events `phase` and `breath`; `enterPhase` emits `phase`.

**How it was tested:** reloaded in the built-in browser, no JavaScript errors (only the known 404). From the console: an orb at an icicle and a splash area each popped one (p1 +1 each); a volley left 3 icicles at once; in phase 2 a plain orb did not thaw, a warm orb thawed one, a beam through another thawed it, two helper wisps appeared, and settling one thawed a crystal; in phase 3 each response produced the expected outcome (roll gave a dodge 0.10, brace a counter, beam a clash 0.20, moving out of the lane a sidestep, standing still no gain and a bump) and the natural cycle ran idle, charge (2.3 s), breath (1.1 s), idle with the next breath 11.5 s later. One test was wrong at first (I set the brace start time to 0, which cancelled it) and was re-run correctly.

**Not tested:** how any of it looks on screen (the breath lane, glow, clash flash), real input timing (the 2.2 s charge plus 0.25 s resolve window is untuned and the frame rate in this pane was low, so timing feel is unknown), the cinematic win with the new progress sources, the phone layout, and whether helper wisps crowd the arena. Nothing committed.

**Update (A6 bug: a pale strip that never goes away, fixed):** reported from a screenshot of the Frost King fight (a pale lane across the village between the tree and Lumi, who was asleep). Reproduced one real cause: the A4 telegraph lane for a rushing Ember Wisp was only hidden by its creature's own update, so when a creature was removed while winding up (starting the Frost King removes every creature) its lane stayed on the ground forever. Fix (`js/moves.js`): all lanes are hidden every frame and re-shown only for creatures still winding up. Also fixed: Lumi could fall asleep in the middle of the boss fight (and dim the whole scene); napping is now blocked while the fight or its cinematic is active (`js/frame.js`). Added `resetAbilityFx()` (`js/king.js`): when a fight starts, every leftover lane, orb, beam, splash, charge, brace and breath is cleared. Checked from the console: the lane disappeared after its creature was removed, starting the fight cleared a lane and a beam that were showing, and Lumi stayed awake for 60 s of no input during the fight. Checked and fine: the Warm Beam ends and hides after 1.2 s (also when Lumi naps mid-beam) and the King's breath lane hides after its 1.1 s. I could not confirm from the screenshot alone that this was the exact strip you saw. Nothing committed.

## Phase A7: Spark meter, Spark Chain, Lantern Swarm, Aurora Burst (local prototype)

**What changed (`design/prototype/`):** new `js/power.js`, a **Power** button (fourth slot of the second verb column, key Q) and a global time scale (`TS`, used by the frame loop). **Spark** is a soft meter (0 to 100, never drains or punishes) filled by good play: a calm hit +2 (+2 more on a weakness), dodge +6, counter +8 (perfect +12), settle +10, Boing, Splash and Dash +3, a breath clash +15; it fills the Power button from the bottom. **Spark Chain:** releasing a held Orb at level 1 with two or more targets in range (and no element buff) fires a zig-zag bolt of sparks hopping between up to three of the nearest creatures or icicles in turn (+1 calm each, +2 and opens a closed Gift Mimic); with fewer than two targets the Orb behaves as before. **Lantern Swarm** (Power at 40 Spark or more, needs settled friends): your friends fly out, orbit a target creature for 3.2 s and each give +1 calm per second (so more friends, more help); against the Frost King they pop icicles, warm him in phase 3 (+0.015 per friend per second) or thaw a crystal in phase 2; it says "Settle a friend first" or "Nothing to help right now" and costs nothing in those cases. **Aurora Burst** (Power at 100 Spark): the ultimate. A teal and violet shockwave, star burst and light curtain, a soft screen flash and 0.55 s of slow motion (0.4 speed); +2 calm to every creature within 9 units (opens Mimics), pops all icicles, thaws one crystal in phase 2, gives the King +0.25 warmth in phase 3 and counts as a clash if used during his breath. Reduced motion: no flash, no slow motion, fewer particles. The button label changes (Power, Swarm, Aurora!) and its aria-label states the Spark amount.

**How it was tested:** reloaded in the built-in browser, no JavaScript errors (only the known 404). From the console: a pop plus a dodge raised Spark to 8 and filled the button to 8 percent; a level-1 Orb with three targets chained all three (Ember +1, Frost Wisp +1, Mimic +2 and open); with four friends the Swarm ran, cost 40, and took an Ember from 0 to its 9 calm cap in under 3.2 s; Aurora gave two creatures +2 each, slowed time to 0.4 and back to 1, the flash faded, Spark was spent; in the fight the Swarm popped all 3 icicles, Aurora in phase 3 added 0.25 warmth and flagged an incoming breath as a clash.

**Not tested:** how any of it looks on screen (the bolt, orbiting lanterns, curtain, flash), real taps on the Power button, the Q key, balance (Spark gain rate, whether three friends is too strong), how the swarm interacts with friends' normal follow motion when it ends (they glide back from where they were), and the phone layout. Note that friends are saved in the browser, so a test page can start with friends already settled. Nothing committed.

## X1: Advent calendar and daily/weekly quests (Christmas plan, step 1)

**What changed:** new `design/prototype/js/advent.js` plus an "Advent" drawer (red dot on its tab when today's door is unopened). 24 doors in December (local date): today's door pulses, missed doors stay openable, future doors are locked. Rewards: 2 stardust, 8 on days 6/12/18, 20 on day 24. Three daily quests are chosen deterministically from a pool of 10 by date (settle, calm, dodge, counter, Boing, Chain, catch stars, find a present, hang ornaments, relight a window): +3 stardust each, +3 bonus for all three. One weekly goal (settle 10 creatures, +15). Progress is counted from COMBAT events and by watching festival totals (stars, presents, ornaments, windows), so no festival code was changed apart from adding `advStep` to the frame chain. Saved in `SV.adv/daily/weekly`; outside December only the calendar is hidden (dailies stay on). Debug drawer: Force December, Next day, Reset advent.

**How it was tested:** reloaded, no new console errors. From the console: doors open once only, future door refused, rewards paid; completing the three dailies paid 3+3+3+3 bonus; weekly paid at 10; moving the date forward rolled the daily list and kept the weekly count; saved state round-trips; watched-total polling and COMBAT events both advanced progress.

**Not tested:** how the drawer looks on screen and at 390 px, real play-through, a real new-day rollover at midnight with the page open (rolls on the next event/poll), timezone edge cases.

## X2: Wardrobe (Christmas plan, step 2)

**What changed:** new `design/prototype/js/wardrobe.js` and a "Wardrobe" drawer. Nine Christmas items in three slots, bought with stardust and saved in `SV.wd`: head (Santa Hat 10, Elf Hat 12, Reindeer Antlers 15, Star Topper 18, Holly Wreath 15), neck (Winter Scarf 8, Candy Scarf 12), body tint (Gingerbread 25, Frosty 20). Tap an item to try it on before buying (Buy and Cancel appear; the preview is dropped when the drawer closes); owned items toggle on and off; one item per slot; "Take everything off". Items are plain primitives parented to Lumi's body group so they squash and lean with her; body tints reuse the existing `PEACH` colour. A worn hat hides the Frost Crown. Cost, not unlock quests, gates items for now.

**Differences from the plan:** 9 items instead of 18, and a drawer instead of a cottage building on the island (a building needs pathing and framing work, so it is deferred).

**How tested:** reloaded, no new console errors (one name clash, `WD` already existed in festival.js, was found and renamed to `WDR`). From the console: trying, buying and equipping all nine items; purchase refused when stardust ran out (spent 90 of 135); one item per slot; tint applied and reverted; saved state round-trips; one screenshot showed the Santa Hat and Winter Scarf sitting on Lumi.

**Not tested:** how every item looks up close (only Santa Hat and scarf seen), real taps, the drawer at 390 px, interaction with the share card and sleep poses, reduced motion (nothing animated).

## X3: Santa's Workshop (Christmas plan, step 3)

**What changed:** new `design/prototype/js/workshop.js`. A lit red-roofed cottage (glowing windows, spinning star, chimney smoke, a few wrapped presents by the door) in the Frozen Village at local (-0.9, 2.9), with an obstacle so Lumi walks around it. Tap it, or press Interact nearby, and Lumi walks to the door and a "Santa's Workshop" dialog opens: wrap a batch of 5 presents by tapping Wrap when a sliding bow is over the green zone (wider and slower in reduced motion). Missing is never a failure (still wrapped, plain bow). Reward per batch 3 stardust plus 1 per perfect bow (3 to 8), three paid batches a day, then it is play-for-fun ("the elves are resting"). Saved in `SV.ws`. Each wrap counts as a `wrap` event: a new daily quest "Wrap 5 presents in the Workshop" joined the Advent pool, and a `wrapped` COMBAT event fires at the end of a batch. The dialog does not pause the game and Escape or Close dismisses it.

**Differences from the plan:** it is a mini-game dialog attached to one building, not a separate Workshop island or interior; no elves, no toy-making chain, no Christmas-specific unlocks yet.

**How tested:** reloaded, no new console errors. From the console: the tap target exists, Lumi travelled to the village and walked to the door, the dialog opened; a scripted batch (3 perfect, 2 missed) paid 6 stardust, the next two batches paid 8, the fourth paid 0 and showed the resting message; the dialog closed. One screenshot showed the cottage in the village.

**Not tested:** real taps and timing feel of the bow, balance of rewards, the dialog at 390 px, keyboard use, and the cottage's look and framing: in the screenshot it sits at the front edge of the village where the dock and drawer buttons partly cover it, so it may need moving or the village framing adjusted.

### X3 follow-up: cottage placement

The cottage sat at the front edge of the village (local 2.9 on z), which is where drawers and the dock cover the island. First tried moving it inward (z 2.4) and measured on screen: with a drawer open the whole front of the island below z 2 is under the drawer, so that still failed. Moved it to the right side at local (2.75, 1.05), scale 0.9, door distance 1.35. Measured projected position with the drawers closed and with Quests open: building at y 238..273 (drawers top 369) and 171..206 (drawers top 236), x 525 against the verb column starting at 619, so it is clear of drawers and the verb buttons in both states. Lumi still walks to the door and the dialog opens; a screenshot shows the cottage beside the pond. Not checked at 390 px width.

## X4: Winter Wood (Christmas plan, step 4)

**Scope decision:** the travel, camera, minimap, bridge and creature code assume exactly two places (home and village) and mention them in about 50 spots, so a third island would have been a large and risky change. The Winter Wood is instead a frosted grove on the east side of the home island, with the same "tap, Lumi walks there, something happens" pattern as the rest of the game. A real third location can still be done later if wanted.

**What changed:** new `design/prototype/js/wood.js`. A snow patch with 9 pines (gap on the west side for walking in, all pines are obstacles), light falling snow while Lumi is near (slower in reduced motion), and six secrets: Snow friend (a mound that stands up), Frost fox (tracks lead to a fox that pops out), Hollow log (a gift rises out), Frozen lantern (warms and glows), Sleepy owl (opens its eyes, sits in a pine), Silver bell (swings and rings). Each pays 2 stardust once and counts as a `wood` event; a daily quest "Find 2 Winter Wood secrets" joined the Advent pool. Finding all six wakes the Heart of the Wood: +10 stardust, the Fox Ears wardrobe item (hidden until earned, `secret` flag) and a glowing purple cracked lantern in the clearing, which is the placeholder gate for the Corrupted Santa fight (step 5, not built). Progress saved in `SV.wood`; the Journal shows "Winter Wood n/6". The footbridge discovery was moved from (3.0, -4.6) to (1.4, -5.4) because the grove overlapped it.

**How tested:** reloaded, no console errors (two name clashes, `WC` and `pineM`, found and renamed). From the console: six tap targets exist; Lumi really walked to and found the snow friend and the fox; the other four were triggered directly; stardust paid 12 + 10 as expected; the heart woke, Fox Ears were added to the wardrobe and could be worn, the gate lantern appeared; state persisted; Journal line shown. A screenshot shows the grove at the back-right of the island with Lumi wearing the ears. Test progress was reset afterwards.

**Not tested:** how the individual secrets look up close (the screenshot tool cannot zoom in), the reveal animations on screen, real taps, whether the grove crowds or blocks other paths, the minimap (no wood markers), the layout at 390 px, and the sound of the bell.

## X5: Corrupted Santa, the secret boss (Christmas plan, step 5)

**What changed:** new `design/prototype/js/santa.js`. Once the Heart of the Wood has woken (X4), tap the glowing cracked lantern in the Winter Wood: Lumi walks over, crosses to the Frozen Village and Corrupted Santa appears (a big plum-coloured blob with hat, beard and belt, a new `coal` element with purple crystals). He is a boss-rarity "rush" creature (36 calm), so every existing verb works on him: Pop, Clap, Orb, Beam, Splash, Boing, Chain, Swarm, Aurora, dash, roll, brace, hold. Three stages driven by his calm: 1 Coal storm (slow rushes, dodge or brace), 2 Grumble guard at 34 percent (two coal sprites spawn and a "Guarded" shield blocks all calm until both are settled, then he rushes faster), 3 Sad Santa at 67 percent (slow and slumped, hold to soothe). Win at full calm: first time 30 stardust from the settle plus 20 bonus and the Santa Coat wardrobe item (hidden until earned); repeats pay 5. The gate lantern turns warm gold. Santa then joins the lantern friends. Compact HUD (name, stage, calm bar, Leave button) top-left; Leave or going home ends the fight with no penalty. Soft rules kept: bumps only bounce, he cannot be failed. Small supporting edits: `rushSp` and `rushPause` row overrides in the rush behaviour, `boss` rarity weight 0 so he never spawns randomly, and the King's helper cleanup no longer deletes the coal sprites.

**Bug found and fixed (affects X1 to X5):** advent.js saved the game at load before the wardrobe, workshop, wood and Santa modules had registered their keys, so a reload wiped their saved progress (earlier "persistence" checks only looked inside one page session). Fix in stage2.js: a snapshot `RAW_SAVE` taken before any save, used by every later module to restore its data, and `save()` now merges the snapshot so a save can never drop keys. Verified across two real reloads: advent door, worn scarf, workshop count, wood secrets and Santa win count all came back.

**How tested:** reloaded, no console errors. From the console with stepped simulation: the real gate tap target walked Lumi to the village and started the fight; stage 1 rushes show telegraph lanes; calm 12.5 moved to stage 2 with shield and two sprites; calm was blocked while shielded; settling both sprites dropped the shield; stage 3 hint and slower rush; full calm ended the fight, paid the rewards, gave the coat, added Santa as a friend and turned the lantern gold. A screenshot shows Santa in the village with the compact HUD clear of the verb column.

**Not tested:** playing the fight by hand with real taps and keys (dodge timing, brace counter against his larger size, how long a fight takes, whether stage 2 is too chaotic with three rushers), balance of his speeds and 36 calm, sound, the look of the Santa Coat and other items, 390 px layout, reduced motion. The simulation tests used direct calm calls rather than real orbs and beams.

## A8: Spark Stand, unlocks and upgrades

**Decision:** lock only the big abilities (the open question from the proposal). Pop, Clap, Cool, Warm, Hold, the charged Orb, Dash, Roll and Brace stay free so Lumi is never stuck. The two-ability loadout from the proposal was dropped: with only six locked moves and fallbacks, a loadout would add menus without choices.

**What changed:** new `design/prototype/js/stand.js` and a "Spark Stand" drawer (plus Debug buttons Unlock everything and Reset stand). Unlocks with stardust: Warm Beam 20, Frost Splash 20, Boing Wave 15, Spark Chain 25, Lantern Swarm 30, Aurora Burst 40. Upgrades: Wider Beam 25 (needs Beam; +50% width, +0.4 s), Longer Chain 25 (needs Chain; 5 hops), Quick Feet 20 (dash and roll cooldown -35%), Steady Brace 20 (perfect window x1.55), Spark Flow 30 (+30% Spark). Locked moves fall back softly: a charged Warm or Cool orb fires a normal orb with a one-line hint; a would-be Chain is a normal orb; dash-then-clap is a plain clap (Boing window set to -1); a full Spark meter explains what to buy, and Aurora falls back to Swarm if only that is owned. Saved in `SV.stand`. Daily quests that need Boing or Chain are never picked while those are locked, and the day's three quests are now stored (`SV.daily.ids`) so unlocking mid-day cannot change them.

**How tested:** reloaded, no console errors. Console checks: with nothing owned, a Warm level-1 orb produced a normal orb and no beam (Warm buff kept), chain returned no points, a full Spark press did nothing; buying with too little stardust was refused; buying six items spent the right amounts; Boing window, chain and beam worked once owned; upgrades changed the numbers (beam 0.9 wide and 1.6 s, 5 hops, dash cooldown 0.59, perfect window 0.54, Spark +10 gave 13); the repeat purchase was a no-op; 200 simulated days never picked a locked quest and always gave three different ones; purchases survived a reload; the drawer renders.

**Not tested:** real play with locked moves (whether the fallbacks feel clear), prices and balance, whether the Power button label (still says Aurora or Swarm at full Spark) is confusing when locked, the drawer at 390 px, and existing saves (nothing is grandfathered: a player who already used Beam in earlier test builds now has to buy it). The drawer repeats its title three times (tab, heading, header line).

## A9: Polish pass (audio, reduced motion, leaks, Power label)

**What changed:** new `design/prototype/js/audio.js` adds sound cues for charge level-up, dodge, counter, Boing, Splash, Beam, Chain, Swarm, Aurora, Advent door, Santa's guard and a creak, all hooked to the existing COMBAT events (sound is still off by default). The Power button label and aria text now name the moves Lumi owns instead of always saying Aurora or Swarm. Reduced-motion guards were added in the Winter Wood, Workshop and Santa code. Memory leaks fixed: Santa's hat, beard and belt are now disposed when he leaves, and the generic `removeCreature` in `creatures.js` now frees each creature's ring track, shadow and rim geometry and materials (shared geometries are skipped).

**How tested:** reloaded, no console errors apart from one 404 for a resource that is not part of the game scripts. With stepped simulation, four Santa start/leave cycles left the renderer's geometry count unchanged (383 before and after); before the fix it grew by about 7 per cycle.

**Measured, not fixed:** idle village is about 11 draw calls and 20k triangles. A Santa fight is 277 to 335 calls and 70 to 81k triangles. Hiding Santa removed only about 19 calls, so most of the extra calls come from the other creatures, rims, decals, embers and particles. Aurora burst costs about 17 ms per simulated step in the hidden software-rendered pane. Real device frame rate is unknown.

**Not tested:** the sounds by ear, real taps and keys, 390 px layout, balance (prices, Santa speeds, Spark gain), frame rate on a phone. The Spark Stand drawer still repeats its title three times.

## T1: Tour stop map and script (draft)

**What changed:** only a document, `design/prototype/TOUR.md`. It maps all features from `video/showcase/FEATURES.md` to 20 stops in the world, with a spoken-style line for each (narrator Kokoro `af_heart`, same as the films). No game code, voice or video was made yet.

**How tested:** not applicable (text only). Feature facts were taken from the existing feature inventory, not re-checked against the app.

**Not done:** the stops have no code, camera moves, audio, captions or rendered video; several places (marked with a question mark) need a spot chosen in the world; the line wording is unreviewed.

## T2: Tour player (camera, captions, controls)

**What changed:** new `design/prototype/js/tour.js`, a "Tour" button in the dock and a tour panel. It plays the 20 stops from `TOUR.md` in a fixed order: the camera glides (about 2.4 s, using the existing glance override `GL`) to a landmark or to Lumi, Lumi acts a little (wave, cheer, moods, pet), then the line shows as a caption. Home stops come first, then the Frozen Village stops, then back home for Privacy and the finish; the player uses the normal travel to cross. Controls: Back, Pause or Resume, Next (Finish on the last stop), Try it (opens the matching drawer for Focus, Skins, Celebrations and Settings and pauses the tour), Voice on or off, Exit, Esc. Progress bar and "n/20", plus "Seen n/20" saved in `SV.tour` and a "Tour n/20 stops seen" line in the Journal. Voice is built but waits for audio: at open the player checks for `assets/tour/t01.wav`; if it exists a "Start with voice" button appears and files `t01.wav` to `t20.wav` play per stop, otherwise captions only, timed by word count. Sound only starts after the player taps that button. Reduced motion shortens the glide. Creatures stop spawning during the tour; it will not start during the Frost King, the Santa fight or a focus session. Each stop closes any open drawers first.

**How tested:** reloaded, no new console errors (one 404 for a missing resource that was already there). With stepped simulation: Tour button opens the intro; captions-only start; all 20 stops reached in order with the camera landing on each target (for example stop 4 at 1.4, 5.4 for a target of 1.5, 5.5), travel to the village and back worked, the Workshop stop is framed at its real position (23.8, 1.1); Try it opened the Spark Stand and paused the tour, pause froze the timer and resume restarted it; Back returned to the previous stop; Exit hid the panel and released the camera; letting the last stop run out ended the tour with "Seen 20/20"; the Journal line appeared. A screenshot at phone width (315 px) shows the panel readable above the dock.

**Not tested:** the voice path (no audio files exist yet, so playback, pause of audio and the voice toggle have not run), the look of each stop on screen (only the welcome shot and the panel were seen), real taps and keys, the panel height covering the scene on very small screens, reduced motion on a real setting, the Frost King/Santa gates, and the place choices marked with a question mark in `TOUR.md` (stops 3, 4 and 12 use open ground). The 3D view cannot be judged from the hidden preview pane.

## T3: Tour voice and on-screen context

**Feedback that triggered it:** the tour explained features (the island, the dashboard, the command bar) but the player could not see what was being described.

**What changed:** each stop now shows the real Lumi app next to the caption, labelled "On your PC: ..." (tap to enlarge). Pictures are the real recordings and screenshots made for the films, copied to `design/prototype/assets/tour/media` (10 short clips and 8 stills, 2.6 MB): island, dashboard, note, focus, command bar, agents, chat, music, menu and guide as clips; voice settings, Try a reaction, skins, dress-up for the season, colour, Settings and AI model as stills. Stops with nothing real to show (Welcome, Touch, Finish) show no picture instead of a made-up one. Clips are muted, loop, and stay paused on the first frame in reduced motion. On wide screens the picture sits beside the caption so the 3D world stays visible; on narrow screens it sits above it. Voice: `tools/gen_tour_voice.py` generated `assets/tour/t01.wav` to `t20.wav` with Kokoro Heart (`af_heart`, +5 dB with a limiter, the same voice as the films); the "Start with voice" button now appears because the files exist. A failing clip falls back to timed captions.

**How tested:** reloaded; the voice button appeared; with voice on, stops 1, 3, 6, 13, 15 and 18 each loaded their picture (clips decoded at 880 x 300, stills at their full size) and started their audio (9 to 10 s clips, playhead moving). Screenshots at 315 px wide and at 800 x 537 show the picture beside or above the caption; the first layout hid the world, so the wide layout was added; a label that covered the clip was moved below it.

**Not tested:** how the voice sounds against the camera moves (by ear), audio on real devices and browsers that block autoplay, how the pictures read at phone size (the tall stills are small until tapped), the Pause button pausing the audio mid-line, and the stops without pictures. The island clips are small inside their frame. Voice generation failed once at clip 13 (the tool exited with an error) and succeeded on a rerun.

### T3 follow-up: Lumi hidden behind the panel, clips starting on an empty frame

**Feedback (from the phone, with a screenshot):** Lumi was hidden behind the tour panel, on the phone and on the PC, and the Dashboard clip began on a black frame with only the closed island.

**What changed:** the tour now shifts the 3D view (the existing view offset `CAM.voT`) so the scene's centre sits in the free space between the top bar and the panel, re-measured four times a second as the panel's height changes, and released on exit. On narrow screens the picture is shorter (15 percent of the screen height), the caption text is slightly smaller and no space is reserved for it. Clips no longer begin on the closed island: each starts and loops from the moment the panel opens (dashboard 2.0 s, notes 2.7 s, focus 2.4 s, agents 3.0 s, chat 2.0 s, music 1.4 s, menu 1.3 s, guide 1.0 s; the start times are estimates from a fraction of each clip, not checked frame by frame).

**How tested:** at 390 x 780 in the preview, Lumi's screen position was 156 to 225 px from the top for the stops sampled, between the 78 px top bar and a panel top of 274 to 339 px; a screenshot shows Lumi above the panel and the Dashboard clip showing the memory, battery, network, Note, Focus and Agents tiles. Landscape was checked earlier.

**Not tested:** other stops and clips after the start-time change (only Dashboard was seen), other phone sizes and the PC's window sizes, tall stills at small size.

## B1: Book World (novels, genres and Lumi's genre expressions)

**What changed:** new `design/prototype/js/books.js`. A glowing storybook stands on the home island (west side, near the Mushroom ring); tapping it fades into the Book World, a round library island far to the west with a reading rug, a lamp, a wall of bookshelves and six genre shelves: Fantasy (castle), Action (rocket and bolt), Mystery (magnifier and lantern), Sci-fi (ringed planet), Romance (hearts) and Adventure (palm and treasure chest). Walking to a shelf (or tapping it) changes Lumi: a genre costume appears (wizard hat, red headband, detective cap with a magnifier, space helmet with antenna, a rose, explorer hat), her face switches to the genre's signature look, the sky takes the genre's colour, and romance spawns hearts. Each shelf holds two original short novels (12 in all, written for this game, gentle in tone), each three story beats. Reading shows each beat as a caption (auto-advance, Next, Stop) while Lumi acts it with a different expression and pose. Nine new face expressions were added to the existing face (awe, determined, thinking, sly, spooked, love, excited, curious, touched) next to the existing happy, surprised, shy and calm. First read of a novel pays 2 stardust, all 12 pay 10 more, saved in `SV.books`; a daily quest "Read a novel in the Book World" joined the pool; the Journal shows "Book World n/12 novels read". Leave button, Esc, travel and a short fade (instant in reduced motion; shelf floating stops too). Small edits elsewhere: `groundOK` in `festival.js` allows walking on the library island, `advent.js` got the new quest, the tour refuses to start inside the Book World. No voice: stories are captions only.

**How tested:** reloaded after fixing a name clash (`BR` already existed). In the preview: the gate tap target exists and entering works; all six shelves can be tapped, Lumi walks there and the zone, costume, expression, sky colour and novel list are correct each time (fantasy awe, action determined, mystery thinking, sci-fi curious, romance love, adventure excited); reading a novel moved through three beats with the expressions curious, determined and awe, finished, paid 2 stardust once and 0 on rereading, auto-advanced on time, saved to the save file, and showed in the Journal; Leave returned to the home island with the costume removed and the camera released; travelling away from the Book World leaves it first. Screenshots show the library, and the wizard hat, detective cap with magnifier, space helmet, headband, rose and explorer hat on Lumi.

**Not tested:** how the new face expressions read at normal size (the screenshots are small), the genre sky colours in the evening, the library at phone size (one 390 px check was inconclusive because the canvas had not resized), real taps on the shelves, the gate's placement among the trees and the Mushroom ring, the fantasy and romance dioramas up close, performance (extra meshes and draw calls were not measured), and whether the 12 stories read well. Travelling during the fade is ignored on purpose.

## UX research: first-time use and a busy screen (no code changed)

**Why:** feedback that a first-time user is not told what to do, and that the screen has too many buttons, on PC and phone.

**What I found in the game (audit of the home screen, 801 x 537 window):** 31 controls are on screen at once: 7 dock buttons (Wave, Interact, Nap, Sound, Festival, Tour, Menu), 7 drawer tabs (Focus, Quests, Advent, Spark Stand, Wardrobe, Journal, Debug), the minimap and the stat chips. There is no first-run welcome, nothing tells a new player what to do first, and the only instruction line (eight controls in one sentence) is hidden on any screen narrower than 900 px, so phones get none. The Debug drawer (a developer tool) is visible to players. Words like Festival, Advent and Spark Stand are not explained. The 12 Advent doors are smaller than 44 px. The tour exists but is only one button among seven.

**Research (sources in the reply):** Apple's game onboarding guidance (teach in small pieces at the moment they matter, let the player act early, hold non-essentials back, always allow skip, keep a reference); contextual tutorials that wait for the player to engage (Roblox docs); Fortnite and Unity mobile HUD guidance (contextual actions instead of more buttons, HUDs that expand and collapse, primary actions in the bottom thumb zone, less clutter); Nielsen Norman Group (fully hidden menus are used less and found less, so keep a few key items visible and group the rest); WCAG 2.2 (24 px minimum targets, 44 px recommended).

**Not done:** no changes; the plan below is awaiting a decision.

## U1/U2: first-time guidance and a calmer screen

**What changed:** new `design/prototype/js/guide.js` plus edits to `Lumi-Island.html` and `js/tour.js`. A skippable welcome card on the first visit ("Show me around" starts the tour, "I'll explore" dismisses it). Then one small hint at a time, each shown once at the moment it matters (move, pet, pond, Focus meadow, storybook gate, Frozen Village, Collection, Menu), never during the tour, a panel, a fight or the Book World. A Help and controls dialog in the Menu (touch or keyboard wording) with Replay hints. Fewer buttons: the dock is now Tour, Collection, Menu, plus Frozen Village once found and a contextual Interact that appears only near something; Wave, Nap and Sound moved into the Menu; all seven drawers sit behind the Collection button; the Debug drawer is hidden unless the address has ?debug. The dock tour button reads "Tour" on narrow screens.

**How tested:** fresh first run (cleared save) at 800 px: welcome card shows after ~2 s, only 3 dock buttons visible, Debug hidden, Interact hidden away from things, Collection opens and closes the tray, Help opens and closes, "I'll explore" saves the flag. At 390 px the dock fit but "Show me around" was truncated, so it is shortened to "Tour".

**Not tested:** the hint sequence timing over a full session, Interact near each target, every drawer opened from the tray at 390 px, 44 px target sizes on all controls (Advent doors not changed), keyboard-only use, real phone.

## M1: Music

**Why:** the world has short synthesised sound cues (A9) but no music, so it feels silent next to the tour voice and the Music Grove idea in the world brief.

**Proposed scope:** (1) a quiet looping ambient track per place (home island, Frozen Village, Winter Wood, Book World, Santa's Workshop), cross-fading when Lumi travels; (2) a calm theme during Focus sessions and a gentle lift in fights, with the Frost King and Corrupted Santa each getting their own short piece; (3) the Book World shifting tone with each genre shelf; (4) music ducks under the tour voice and Book World reading; (5) a separate Music toggle and volume in the Menu next to Sound, off by default, remembered in the save, silent in reduced-motion-style "quiet" settings, and paused when the tab is hidden; (6) tour stops 10 (Music) tie in by showing the Music Grove cue.

**Open choice:** original tracks made locally (generated or synthesised, saved as small OGG/MP3 files, about 6 loops of 60 to 90 s) versus pure Web Audio synthesis (no files, smaller, simpler sound). Recommended: synthesised loops first, files later if wanted. Licensed or borrowed music is not used.

**What was built:** `design/prototype/js/music.js` (original music synthesised live with Web Audio, no files). 13 themes: home, Frozen Village, Santa's Workshop, Focus, Book World library plus one per genre (fantasy, action, mystery, sci-fi, romance, adventure), the Frost King and Corrupted Santa. Each is a chord loop with a soft pad, bass, an arpeggio and (fights, action, sci-fi, adventure, workshop) a quiet drum tick, and they cross-fade over about two seconds when Lumi travels, starts a focus session, opens the Workshop or enters a fight. Menu got "Music: off/on" and a volume slider under Sound; volume is saved in `SV.music`, Music always starts off (browsers need a tap before sound). It ducks to 30 percent while a tour voice line plays or a novel is read, and suspends when the tab is hidden. Menu Help text mentions music.

**How tested:** fresh load, no new console errors. Music button turns on the audio context (running) and starts the home theme; all 13 themes start without errors; setting the Book World with the action zone switches to the action theme and back to home on return; master gain follows volume (0.25 at 50 percent); ducking drops to 0.3 with a novel open and returns to 1; turning Music off stops the theme.

**Not tested:** how it actually sounds (I cannot hear; levels, tempo and tunes are untuned guesses), the Frost King, Santa and Workshop themes in real play, the tour voice ducking with real audio, phone browsers (iOS needs the tap and may suspend on lock), battery and CPU use, the Music Grove tour stop tie-in (not built), and the slider at 44 px size.

**M1 retune (after listening: "its sad music"):** the first version was slow, minor and low. Now home, village, library, workshop, focus and the genre shelves use major or Lydian chords (I-V-vi-IV style), tempos 66 to 132 bpm (home 100, village 92, library 88, fantasy 104, action 132), higher registers, busier arpeggios, a quieter pad with a shorter attack and a brighter filter. Only the Frost King, Corrupted Santa and Mystery stay minor. Checked that all 13 themes still start; not re-listened by me (cannot hear).

## T4: tour landmarks and music cue

**What changed:** the three tour stops that had no real place now have one (in `js/tour.js`). Dashboard: a stone table with three slowly turning rings (memory, battery, network) at the Dashboard stop. Quick note: a wooden notice board with three pinned notes. Guides: a three-arrow signpost in the Frozen Village. The Music stop: three small floating music notes bobbing over the pond (home island only). All four are permanent parts of the world, small obstacles keep Lumi from walking through the table, board and signpost, and the motion stops in reduced motion. The Music stop also shows a one-line hint that the Menu has a Music button.

**How tested:** the page loads with no new errors; for the Dashboard, Quick note and Guides stops the tour glides there and the new prop sits in the middle of the free area above the panel with nothing in front of it (ray check from the camera). The preview window was hidden, so I drove the frame loop by hand and could not look at a live screenshot.

**Not tested:** how the props look (no screenshot of them was possible), the music notes, the hint line, phone size, Lumi walking around the new obstacles, and whether the table and board collide with nearby rocks or trees.

## B1 fix: Lumi walked through the bookshelf wall

**Problem (your screenshot):** in the Book World Lumi could cross the bookshelf wall at the back and stand among the shelves.

**Fix:** the five wall shelves are now obstacles (`js/books.js`), and the walkable ground behind the wall is closed: where the wall stands (the west side, about 54 degrees either side of due west) Lumi can only walk to 4.9 from the centre, elsewhere still to 6.3 (`groundOK` in `js/festival.js`).

**How tested:** `groundOK` returns true at 4.6 and false at 5.2 and 6.2 along the wall's whole arc, and true everywhere on the open side; shelf obstacles are present. Not tested: walking and tapping near the wall by hand, and a tap behind the wall (Lumi should stop in front of it).

**B1 fix, second part (still getting through):** the first fix only closed tap targets. Arrow-key moves, dashes and other hops do not use `groundOK`; they go through `blocked()` in `js/books.js`, which still allowed radius 6.1, and its obstacle push sends Lumi outward once she is past a shelf. `blocked()` now also stops Lumi at radius 4.9 along the wall's arc. Tested by driving the frame loop: repeated arrow-style hops toward the wall in five directions never passed radius 4.9 inside the wall arc (the rest of the island still reaches 6.1). Not tested by hand with a real keyboard, a dash into the wall, or the tour/Book World gate crossings.

## U3 check: tap target sizes (no code change)

Measured in the preview: at 390 px wide the 24 Advent doors are 51 x 44 px, and no dock button, drawer tab or drawer button in the tray is under 44 px in either direction (the "doors under 44 px" note in the UX research came from a measurement taken while the tray was still animating open). At 1024 px the doors are 74 px wide. No change made. Not checked: the tour panel buttons, the Help dialog and the Book World dialog at 390 px, and smaller phones (320 px).

## P2: Santa-fight speed (measured, then adaptive sharpness)

**What I found:** the earlier note that an idle village was about 11 draw calls was wrong. Measured again in the preview: home island about 340 calls and 84k triangles, village about 330 calls and 76k, and the Santa fight adds only about 10 calls. Hiding the home island's group drops the total to about 64, so nearly all of the cost is the island's many separate small props (about 250 meshes, one draw call each), not the fight. Merging them is risky because many animate (sway, bob, glow), so I did not.

**What changed:** new `js/perf.js`. The game watches its own frame time; if it stays above about 24 ms for 2.5 s it steps the canvas resolution down (100, 80, 65, then 50 percent of the device pixel ratio, never below 0.75), waits 4 s between steps, and never steps back up in the same session so it cannot flicker. Nothing in play changes; the picture is just a little softer on slow devices. `perfDebug.state()` and `perfDebug.force(n)` exist for testing.

**How tested:** forcing level 2 shrinks the canvas (805 to 523 px wide) and level 0 restores it; a simulated 4 s of 40 ms frames steps down exactly once to the next level; 10 s of simulated 60 fps afterwards changes nothing. No new console errors.

**Not tested:** real frame rates on a phone (the preview is software-rendered and hidden, so its frame timer is not representative), how soft the 65 and 50 percent levels look, and whether merging static props would be worth it later. The 60 fps target on real devices is still unverified.

## T5 check: tour clip start times (no code change)

Extracted frames at each clip's start offset and 1 s and 2 s later (ffmpeg contact sheet) for the eight clips that use offsets: Dashboard (2.0 s), Quick note (2.7), Focus (2.4), Agents (3.0), Chat (2.0), Music (1.4), Menu (1.3) and Guide (1.0). Every start frame already shows the feature's panel open (rings and buttons, note being typed, 45-minute focus picker, agents prompt, chat bar, music card, right-click menu, guide card), none begins on the closed island. No change made. Not checked: the Menu clip is only 3.6 s long so its loop is very short, and how the clips loop in the browser (only frames were checked, not playback).

## L1: launch-ready first visit and a draft LinkedIn post

**Why:** you are launching on LinkedIn and first-time visitors, mostly on phones, would not know what the world is or what to do.

**What changed:** the first visit now opens a centred welcome card over a dimmed world, right away (0.6 s): "Welcome to Lumi Island", what Lumi is (a companion on a Windows screen), that the island is a playable tour of about four minutes, a large "Start the tour" button (opens the tour with a voice or captions choice), "Explore on my own", and a small line "An experiment built with Claude Code". The Help dialog has an About line saying the same. The page title and link-preview tags (description, og:title, og:description) are set; there is no preview image yet. Draft caption in `design/launch/linkedin-post.md`, written honestly as a Claude Code experiment.

**How tested:** fresh first run at 390 px: the card shows centred, both buttons are large, "Start the tour" opens the tour's voice and captions choice, the card does not return afterwards (saved). **Not tested:** desktop width, a real phone, and the card with the browser's own address bar on small screens.

**Still to do before launch:** a hosting address (deployment is deferred), an `og:image` preview picture with a full web address once hosted, and checking the link on a phone outside your Wi-Fi.

## L2: Netlify upload folder

**What changed:** `design/prototype/tools/build_site.py` builds `design/netlify-site` (68 files, 10.9 MB): `index.html` (the game page), `js/`, `assets/` without the raw voice working files, and a `_headers` file (nosniff, short cache for scripts). It leaves out `Lumi.html`, `tools/`, `TOUR.md` and the Claude Design stylesheet link that only exists inside that tool. The page also got an inline favicon. The folder is generated, so it is git-ignored; run the script again after any change. Three.js still loads from the Cloudflare CDN.

**How tested:** served the built folder locally and loaded it: the welcome card shows, every script and the tour voice file return 200, and no missing files (the one 404 was the design-tool stylesheet, now removed from the build).

**Not done:** nothing is uploaded; the Netlify steps are yours. No preview image yet (needs the final web address).

## L3: first-time-user fixes (from the stranger walkthrough)

**What changed:** (1) every tour clip now has a poster frame (`assets/tour/media/*_poster.jpg`, 2 to 15 KB each) so the picture is never a black box while the video loads; (2) "Start the tour" on the welcome card goes straight into the tour with captions, and the tour's voice button now reads "Add voice" (it appears once the voice files are found, which now also refreshes the panel); (3) when the tour crosses between islands the caption says "Crossing the bridge to the Frozen Village. This snowy island holds the rest of the tour." or "Heading back to the home island."; (4) the Dashboard table and Quick note board are 35 percent bigger, stand on a coloured disc (orange and mint) with a small glow, the table is blue-grey instead of cream, and both moved to clear ground (table at -0.5,-2.5, board at -0.5,5.5, found by measuring the distance to trees, rocks, discoveries, pond, meadow, gate and workshop); the village signpost got a blue disc; (5) during the tour the dock shows only Menu, and the tour's buttons stay on one row (Back, Pause, Next, Add voice, Exit); (6) "Interact" is now "Use here". Welcome card small print says the tour has captions and you can add voice.

**How tested:** fresh save at 390 px: welcome card, Start the tour begins stop 1 immediately, dock is only Menu, all tour buttons on one row (same y), dashboard poster set, crossing captions appear for both directions, the board stands out on its mint disc in a screenshot, no console errors. The upload folder was rebuilt (`python tools/build_site.py`).

**Not done or not tested:** the empty sky above the island on tall phones (not changed), the moved table in a screenshot (the last view of it was before the move), the village signpost disc in a screenshot, desktop width after the changes, and a real phone.

## M2: Music World (a concert island)

**What was built:** new `design/prototype/js/musicworld.js` (a third place, like the Book World). A glowing speaker with a floating note stands on the home island (near the middle, at 2.25, -2.75, found by measuring clear ground); tapping it fades into Music World, a round violet island at x = -90 with: a stage with a lit front edge, truss, a big animated screen ("LUMI × THE TWINS", a bar equaliser and the song name), four sweeping light beams, two speaker stacks whose woofers pulse, a 5 by 4 dance floor of rainbow tiles that pulse in waves, a disco ball, 28 colour lights around the rim, seven balloons and a neon jukebox. On the stage are two twin DJs, Mix (green) and Match (charcoal with green), with headphones and decks. Six Lumi-like friends with different skins dance in their own styles: Mochi (cat, bounces), Clover (bunny, sways), Bruno (bear, jumps), Zip (alien, robot steps), Rosa (flower, spins), Goldie (star crown, waves). Lumi gets rainbow headphones whose colours follow the song, and dances on the floor on the beat. Tap a friend to meet them (+1 stardust each, +10 for all eight; saved in `SV.concert`, Journal line "Music World n/8 friends met"). A four-song setlist (Neon Pop, Bubble Beat, Sunset Funk, Starlight Slow Dance) changes the sky, beams, screen, headphones and, with Music on, the synthesised track (`cw1` to `cw4` added to `music.js`'s table). Panel: Cheer!, Music on/off, Leave, song chips. Daily quest "Join the concert in Music World", a one-time guide hint at the speaker, Esc leaves, the tour will not start inside, and the island can only be reached through the speaker. The show runs on a beat clock so it moves even with Music off; reduced motion shows a calm static concert. No outside brand, logo or recording is used. `groundOK` in `festival.js`, `guide.js` (no "Use here" inside) and `advent.js` got small edits; the upload folder was rebuilt.

**Interpretation to confirm:** "the Spotify twins" was read as a pair of twin DJs in green and black as a loose nod to a streaming-service look, with no real brand names, logos or characters. If you meant specific people or characters, tell me which.

**How tested:** page loads with no new errors; entering shows the whole show at both 800 x 536 and 390 x 800 (screenshots: colourful, readable, Lumi visible with headphones); song change updates sky and the "Now playing" toast; meeting a friend pays once and saves; the stage and island edge stop Lumi (stage clamp at z = -2.9, edge at 6.7); with Music on each song starts its own theme (cw2, cw3) and leaving returns to the home theme; the tour refuses to start inside; Leave returns Lumi home and hides the island; about 205 draw calls inside. A first attempt put the island at x = 44 inside the Frozen Village's night lighting, which made it dark; it now sits at x = -90.

**Not tested:** how the four tracks sound, tapping each friend by hand, walking the dance floor with real taps, the Cheer button's look, the speaker's look on the home island after the last size increase, a real phone, performance on a phone (about 205 calls here plus the other islands), the tall-screen framing (the island is fairly small at phone size), and the Book World and Music World gates both being on the home island together.

## M3: Music World, bigger (your own songs, more friends, sky effects)

**What changed:** `design/prototype/js/musicworld.js` rewritten. (1) Your songs: list real audio files in `design/prototype/assets/music/songs.json` (see `assets/music/README.md`) and they appear as "♪" chips ahead of the four built-in songs; tapping one makes the twin DJs play it. The stage screen equaliser, lights, speaker cones and DJ platters follow the real song's bass and spectrum (Web Audio analyser); there is a Pause/Play button; the next song starts when one ends; it pauses when Lumi leaves or the tab is hidden and the built-in music is muted while a song plays. (2) The island is bigger (radius 7.4 to 11): a 7 x 5 dance floor, a wider stage with a 7 x 3.5 screen, bigger speaker stacks, 8 beams, a laser fan, 10 balloons, 44 rim lights. (3) Twelve friends plus the twins (14 to meet, +10 stardust bonus): new Fern frog, Pip penguin, Rex dino, Luna moon, Mushi mushroom, Spark unicorn, each with its own dance style. (4) Sky variety: shooting stars every few seconds, gentle fireworks (one pooled point cloud, one rocket at a time, more on a song change and on Cheer), a waving aurora ribbon, drifting lanterns. Reduced motion shows a calm, still version; nothing strobes. Song chips are now one scrolling row so the panel stays short.

**How tested:** loaded at 800 x 536 and 390 x 800: whole island, stage and Lumi in view. With a generated test tone listed in songs.json, a real click on Play started it, the analyser returned live bass values and the pulse followed. The test file was removed; songs.json ships empty. No new console errors (only the known 404).

**Not done or not tested:** no real songs added yet (waiting for yours; only use music you have the right to publish, the folder goes online with the site). Draw calls inside the world are about 320 to 350, up from about 205, so slow phones will lean on the adaptive resolution. Fireworks were not captured in a still screenshot. Whether "twin DJs in green and black" matches what you meant by the Spotify twins is still open.

## M4: Jam, a tap-on-the-beat game in Music World

**What changed:** a "Jam" button in the Music World panel. It swaps the song chips for a big "Tap on the beat!" button that pulses with the beat. For 32 beats, a tap near the beat counts (Perfect or Good), makes Lumi dance with sparkles, and every 8 in a row launches a firework; a tap off the beat just gives a small sparkle. Nothing can fail and Stop ends it any time. Trying it (4+ taps) pays 2 stardust once, 16+ on the beat pays 3 more once; the best score is saved. Works with touch, mouse and keyboard (Space or Enter), with any song, and leaving the world ends it. Code in `js/musicworld.js`.

**How tested:** the preview pane was hidden so no frames ran; I stepped the show clock by hand and tapped on every beat: 32 of 32 counted, it ended itself, paid 5 stardust once, restored the song chips and saved the best. Found and fixed a score of 33 of 32.

**Not tested:** how the pulse and timing feel under a real finger on a phone, with a real song (the beat window follows the song's bpm, not its actual drums, so a song with a different tempo than listed will feel off), and the button's look on screen.

## L4: launch polish (tall phones, Help mentions the worlds)

**What changed:** (1) On tall, narrow screens (aspect under 0.7) the camera now starts at a steeper angle (`js/explore.js`, once per visit, so dragging still works), which makes the island rounder and fills more of the screen instead of a flat disc with empty sky. (2) The Help panel has a new "Worlds" line pointing to the glowing storybook (Book World) and the glowing speaker (Music World) on the home island (`js/guide.js`).

**How tested:** at 390 x 844 on a fresh save: tilt set to 1.15, island visibly taller and larger on screen, hints and dock unaffected.

**Not tested:** the village and tour views at the new angle on a phone, a real tall phone, the Help line on screen. The link-preview picture (og:image) still needs the final Netlify address.

## M5: your songs added

**What changed:** seven songs added to `design/prototype/assets/music/` and listed in `songs.json` (Comfort, Tonight, Pretty Girls, Suffer, Tout Donner guitar remix, Your Number, How Far; the two identical Bex files became one). They show as "♪" chips in Music World ahead of the four built-in songs. `tools/build_site.py` now leaves the music out of the Netlify folder (and writes an empty song list) unless you run it with `--with-music`, and the audio files are git-ignored, so the commercial recordings are neither committed nor published by accident.

**How tested:** all 11 chips load; tapping Comfort played it (146 s), the analyser read strong bass and the screen and lights followed. Not tried: the other six songs, Jam with each (bpm is the 110 default, not measured per song), auto-advance at the end of a song.

**Decision for you:** publishing these recordings on a public Netlify site and a LinkedIn post is a copyright risk (takedown, or worse for the account). Options: launch without the music chips (the built-in songs remain), use songs you have a licence for, or ask the artists. Nothing is published.

**Update (M5): you chose to include the songs.** `python tools/build_site.py --with-music` builds `design/netlify-site` with all seven recordings (about 58 MB, still fine for Netlify Drop). The plain build still leaves them out. The audio stays git-ignored. Risk acknowledged: takedown or account action if a rights holder objects.

## M6: Music World close-ups, crowd, dance circle and photo booth

**What changed (`js/musicworld.js`, small edits in `Lumi-Island.html` and `js/festival.js`):**
- **Camera views** (a "View" button cycles them): Wide (as before, still draggable), Follow (behind Lumi, close), Face to face (camera in front of Lumi with the dance floor behind), Close-up (Lumi with the nearest friend), Orbit (slow circle round the show) and Cinematic (auto cuts every two bars between orbit, a DJ close-up, a low crowd view, Lumi's face, a friend close-up and a top-down view of the floor).
- **Packed crowd:** about 166 little people (bodies, heads in different skin tones, arms) stand around the edge, bobbing and waving in time. They are three instanced meshes, so about 3 extra draw calls. Lumi's walking area is now a smaller circle (radius 9) so she never walks through them.
- **Chatter:** three speech bubbles pop up over random friends ("Love this one!", "Come to the circle!", "Photo time?" and so on).
- **Dance:** a "Dance" button runs a six-move routine on every beat (cheer, clap, wave, arms out, reach, spin) for Lumi. A "Circle" button walks Lumi to the middle and the twelve friends form a ring round her, turning slowly and jumping together (the Dance routine switches on with it).
- **Photo booth:** "Photo" does a close-up with the nearest friend, then shows the picture in four designed frames: Neon, Sunset (purple duotone with zigzag border), Comic (halftone dots and a speech bubble) and Polaroid. "Save picture" downloads a 840 x 1120 PNG. First photo pays 1 stardust once.
- The panel got shorter: Cheer, Jam, View, Dance, Circle, Photo and Music sit in one scrolling row; Pause and Leave are in the title row.

**How tested:** desktop 800 x 536 and phone 390 x 800: every view rendered (orbit, follow, close-up, cinematic cuts), the circle formed with Lumi in the middle, all four photo frames drew correctly from a live capture, no console errors beyond the known 404. About 315 to 330 draw calls inside.

**Not tested:** real taps on a phone, the Save download in the browser, long runs for speed on a slow phone, how the cinematic cuts feel in real time (they were stepped by hand), face-to-face and top-down views by screenshot. The friend in the caption is the nearest one, which in a circle may not be the one in the middle of the frame. The pictures are inspired by your references only in style (purple duotone, neon, comic), no characters or art are copied.

## L5: link-preview picture

**What changed:** `design/prototype/assets/og.jpg` (1200 x 630, 77 KB): a live capture of Music World facing the stage, with "Lumi Island" and "A playable tour of Lumi. Built with Claude Code." The page now has `og:image` and Twitter card tags pointing at it. Link previews need an absolute web address, so the build fills it in: `python tools/build_site.py --with-music --url https://YOUR-SITE.netlify.app` (run from `design/prototype`). Without `--url` the build leaves the image tags out, so nothing points at a broken link.

**How tested:** built with and without `--url`: the tag becomes `https://example.netlify.app/assets/og.jpg` when given, and is removed when not; the image is in the build.

**Not tested:** the real preview on LinkedIn (it only works after the site is live; LinkedIn caches previews, so use its Post Inspector to refresh if you change the picture). The picture shows the on-screen song title of whichever song was playing.

## R1: Instagram Reel (30 s, 1080 x 1920)

**What was made:** `design/launch/lumi-island-reel.mp4` (20 MB, silent, 30 fps, H.264) plus a draft caption in `design/launch/instagram-caption.md`. The video is real footage from the game, captured frame by frame at 540 x 960 CSS pixels (rendered at 2x) by stepping the game clock by hand, so it is smooth and not a screen recording. Shots: home island (5 s), the bridge crossing to the Frozen Village (5 s, sped up), Music World (15 s: wide, low stage view, orbit, DJ close-up, Lumi dancing, the dance circle from above, a crowd-level shot, fireworks), then an end card (5 s): "Play it on your phone, Link in bio", the honest line about the experiment, and a tip to turn Music on. Captions fade in and out over the shots.

**Audio:** none, on purpose. Add a track from Instagram's own music library when you post (that avoids copyright flags on the Reel); the shots are cut to roughly 124 bpm.

**Not done:** Book World and the tour clips are not in it; the video file is git-ignored (not in the repo); the Reel has not been watched on a phone.

**R1 update (Story version):** the end card is removed, since it will be an Instagram Story (a link sticker is added in the app instead of "link in bio"). The video is now 25 s (home, village, Music World), and the captions sit lower (about 17 percent down the frame) so the Story profile bar does not cover them.

## D1: Discover (guided exploring of everything in the world)

**What changed:** new `design/prototype/js/discover.js`, a script tag in `Lumi-Island.html`, small edits to `js/guide.js`.
- An **Explore n/14** button (top right, under the minimap, yellow and pulsing until first opened) opens "Discover Lumi Island": a checklist of 16 lines with a progress bar. Main lines (14): wave hello, walk around, catch a star at the pond, take the tour, visit the Book World, cross to the Frozen Village, open Santa's Workshop, relight a window, try the Focus meadow, join the concert, meet 5 friends, start a dance circle, take a photo, play Jam. Two bonus lines (Corrupted Santa, Frost King).
- Lines **tick themselves** when the player does the thing. Each line has a **Take me** button that walks Lumi there (it leaves the Book World or the concert first if needed) or opens the thing; the next suggested line is highlighted and has a **golden marker bobbing in the world** (home and village stops) while Lumi is not already there.
- A note appears on each discovery ("Discovered: ... (4/14)") and then "Next: ...". First time on each line pays 1 stardust, all 14 main lines pay 10 more once. Progress is saved.
- A new guide hint after about 28 s ("Tap Explore...") and an Explore line in Help.

**How tested:** 390 x 800 fresh save: chip shows, panel opens at the top and lists everything; Take me for the Book World walked Lumi to the storybook and entered it; Take me for Music World from inside the Book World left, crossed home and entered the concert; lines ticked on their own (4/14 after that); marker appears at the pond as the next stop.

**Not tested:** Take me for the village lines (workshop, window), the focus line, the two bonus lines, desktop layout of the panel, a full run to 14/14 and the 10 stardust bonus. The chip is hidden in the Book World and during the tour, so it cannot be opened from inside the Book World.

**D1 follow-up test:** Take me for the village crossing (walked the bridge and ticked), Santa's Workshop (opened it and ticked), relighting a window (ticked, 1 lit), and the Focus meadow (walked home across the bridge and stood on the meadow; it correctly does not tick until a focus session starts) all work. Bonus lines only show a hint. Finishing the 14 main lines paid the 10-stardust bonus once (stardust 20 to 31 with the last line's 1). Desktop panel layout is fine. After 14/14 the panel now says two optional bonus moments are left. Still untested: actually starting a focus session from the meadow, and the two bonus fights.

## H1: Instagram in-app-browser hardening

**What changed:** `design/prototype/Lumi-Island.html`, new `design/prototype/js/vendor/three.min.js` (Three r128, MIT, 603 KB).
- Three.js is now **self-hosted** (loaded from `js/vendor/`), with the old CDN as a fallback. The page no longer depends on a third-party CDN being reachable inside Instagram's in-app browser.
- If the device cannot start WebGL, a friendly overlay explains that Lumi Island needs 3D graphics and suggests opening the link in the phone's browser, instead of a blank page.
- Inside Instagram / Facebook in-app browsers a small dismissible tip bar says "tap the menu and choose Open in browser" for the smoothest play (shown once per session).

**How tested:** forced no-WebGL copy shows the overlay; forced Instagram user-agent copy shows the tip bar and OK dismisses it; the normal page loads with the local Three.js (r128), canvas present, no tip on desktop. Build rebuilt (91 files, 58.1 MB with music).

**Not tested:** on a real phone inside Instagram (no device available); the one 404 in the console is pre-existing and harmless.

## L6: Story text matches the Story format

`design/launch/instagram-caption.md` now says "tap the link sticker" instead of "link in bio", with a short posting note (Link sticker, music from Instagram's library, Open in browser tip). Checked that the songs only download when someone presses play, so the 58 MB build does not cost visitors on mobile data until they pick a song. Nothing is posted or uploaded.

## V1: Tablet and desktop layout check

**What changed:** nothing in the code; this was a test pass (earlier phases were only checked at phone size).
**How tested:** tablet 768 x 1024: home island fills the screen, buttons sit at the bottom, the Explore panel is centred and scrolls; Music World shows the stage, crowd and the tools panel fully (tools row scrolls sideways). Desktop 1280 x 800: Music World and tools panel centred, nothing overlaps or is cut off.
**Note:** the tools panel stays about 530 px wide on big screens, so the last tool (Music) is reached by scrolling the row. Fine, but it could be widened later.
**Not tested:** real devices, landscape phone.

## V2: Wider concert panel and landscape phone

**What changed:** `design/prototype/Lumi-Island.html` (CSS only).
- The Music World panel is now up to 720 px wide (was 560), so all seven tools show without sideways scrolling on tablet and desktop.
- On short screens (height under 450 px, a phone held sideways) the panel is slimmer: smaller padding and buttons, and the caption line is hidden.

**How tested:** 812 x 375 landscape: panel went from 178 px to 154 px tall and the stage is visible above it; all tools in one row. Build rebuilt (with music).
**Not tested:** real phone. In landscape the stage is still small because the panel takes about 40 percent of the height; a side-docked panel would be the next improvement.

## V3: Walk pad and Hide panel in Music World (found after going live)

**Problem (from the user, on the live site):** moving around in Music World was hard, especially going backwards. Lumi starts at the front edge of the dance floor, the tools panel covers the lower part of the screen, and a phone has no arrow keys, so there was no easy way to walk toward the camera.
**What changed:** `js/musicworld.js` (v14), `Lumi-Island.html` CSS.
- A **walk pad** (four arrows) floats just above the panel in Music World. Hold an arrow to keep walking; forward and back are relative to the camera. It uses the same movement as the keyboard arrows, so Music World's edge limits still apply. It hides during Jam and the photo booth.
- A **Hide / Show** button in the panel header collapses the panel to its title bar so the whole floor can be seen and tapped.
**How tested:** phone size: pad shows above the panel; holding down moved Lumi to the front edge (z 8.2 to 9, the limit), holding up walked her back across the floor (z 9 to 4); Hide shrank the panel to 64 px and the pad moved down with it. Build rebuilt.
**Not tested:** real touch on a phone; the user needs to re-upload the folder to Netlify to get this.

## V4: "Try this" prompts in Music World

**Problem (from the user):** people should be prompted to try the different features in Music World.
**What changed:** `js/musicworld.js` (v15), `Lumi-Island.html` CSS.
- A yellow **"Try this"** line at the top of the panel names the next feature not yet used and how to use it, with a count (for example 3/8). Order: Cheer, Dance, Circle, Photo, Jam, View, Music, meet a friend.
- The matching tool button **pulses** with a yellow outline (still, with reduced motion).
- **Tapping the line does it** (it presses that tool for you; for friends it points at the dance floor).
- It ticks off as each feature is used, hides during Jam, the photo booth and when the panel is hidden, and ends with "You have tried everything here" for a few seconds. It restarts on each visit.
**How tested:** phone size: first prompt appeared; using Cheer moved it to Dance; tapping the line turned Dance on and moved on to Circle; the button highlight followed. Build rebuilt.
**Not tested:** a full run to 8/8; real phone. Re-upload the folder to Netlify to publish.

## F1: More expressions (from the desktop app) and new ways to explore

**What changed:** new `design/prototype/js/feelings.js`; edits to `js/frame.js` (v2, per-eye wink), `js/discover.js` (v5), `Lumi-Island.html`.
- **Feelings chip** (top right, under Explore) opens a panel with **20 faces**: Happy, Wink, Giggle, Love, Excited, Proud, Wow, Surprised, Curious, Thinking, Sly, Shy, Nervous, Spooked, Sad, Touched, Grumpy, Dizzy, Sleepy, Determined (a tick shows the ones tried). Many match the desktop app's moods. Eleven already existed in the web version or in the stories; new this phase: Wink (one eye closes), Giggle (shaking mouth), Sad, Dizzy (eyes circle), Proud, Grumpy, Nervous (eyes dart), Sleepy. Some faces add a hand pose and a bounce.
- **Look around**: Wide, Close-up, From above, Left side, Right side camera angles (islands only; Music World keeps its own View button).
- **Wander**: Lumi strolls the island by herself with the odd happy face while you watch; she pauses when you tap or press a key.
- Explore checklist gains **Try 5 feelings** and **Watch Lumi wander** (now 16 main lines; people who had 14/14 see 14/16 and a new reason to come back).
**How tested:** phone size: the panel lists 20 feelings; wink shows one eye closed (checked on a close-up), giggle shows happy arcs with hands on cheeks, sad shows drooped small eyes; all five angles set the right camera; Wander moved Lumi and stayed on the island; the two new checklist lines tick (16/16 main). Bug found on the way: a name clash with an existing constant (renamed), and the browser had cached the old `frame.js` (added a version number so visitors get the new one). Build rebuilt.
**Not tested:** dizzy and nervous faces by eye, real phone, Wander in the village for long runs. Re-upload the folder to Netlify to publish.

## F2: Feelings in Music World

**What changed:** `Lumi-Island.html` (CSS), `js/musicworld.js` (v16), `js/feelings.js` (v2).
- The **Feelings** button now shows inside Music World (top right, under Explore), and the panel opens over the concert. Faces work there (wink checked).
- The "Try this" prompts in Music World gained a ninth step: **Feelings** (the button gets the yellow pulse).
- Look angles and Wander are not available inside Music World (it has its own View button); the panel says so.
**How tested:** phone size: button visible in the concert, panel opened, Wink applied while dancing floor was live, closed cleanly; prompt count now /9. Build rebuilt.
**Not tested:** real phone; re-upload to Netlify to publish.

## V5: Phone check of Book World and the Frozen Village

**What changed:** nothing in the code; a test pass after the Music World walking problem.
**How tested (phone size):** Book World: the whole round island is visible above a small panel (97 px tall), so every shelf can be tapped and Lumi can walk anywhere; no walk pad needed. Home island: the dock wraps to two rows when the "Use here" button appears (Menu drops to the second row), which is fine. The village walk could not be watched this time because the test browser pauses animation while its pane is hidden; the village crossing was tested earlier (D1 follow-up).
**Not tested:** the village on a real phone.

## B2: Book World expanded (library, readers, librarian)

**What changed:** new `design/prototype/js/books2.js`; `js/discover.js` (v6); `Lumi-Island.html` (script tag, Librarian dialog styles, Feelings button now also shows in the Book World).
- **Five readers** sit on cushions around the library island, each with a book, an accessory and a favourite genre: Ollie (Fantasy), Zip (Action), Marlow (Mystery), Nova (Sci-fi), Rosie (Romance). Walk up to one (or tap) to **meet them**: they look up, hop, say a speech bubble and a longer caption that recommends a book, and Lumi reacts with a face that suits them (awe, determined, sly, curious, shy) plus a hand pose and sparkles. Meeting again gives a different line each time. Wearing a reader's genre costume makes them cheer "A fellow fan!" (+1 stardust, once each). First meeting pays 1 stardust each, all five pay 5 more.
- **Audience reactions:** while Lumi reads a novel, the three nearest readers react to every story beat with a bubble that matches the beat ("Ooh!", "Gasp!", "Aww..."), the others hop, and everyone cheers "Bravo!" with stars at the end.
- **Librarian (Hazel)** at a desk at the back of the island, also one tap away from a new **Librarian** button in the panel: a 3-question **find my book quiz** (snack, weather, pocket item) that picks a genre and a novel she suggests, **"What should I read next?"**, a **Take me there** button that walks Lumi to the shelf, and a **library card** (stamps for each novel read, readers met, wall shelves browsed; levels New Reader, Page Turner, Bookworm, Head Librarian; completing it pays 5). The quiz pays 1 stardust once.
- **Wall shelves:** the five wall bookcases can be browsed; each pulls out funny titles ("The Cloud Who Forgot His Rain", "Dragons Do Not Do Dishes"...), Lumi reacts, first time on each shelf pays 1.
- Panel header now also shows readers met (n/5); the hint points at the new things. Explore checklist gains **Meet 3 readers in the Book World** and **Ask the librarian for a book**. Progress is saved.
**How tested:** phone size: readers and desk show with their books and bubbles; meeting a reader gave the right face and counts (header 2/5 met); a reader nearby is also met automatically when Lumi walks close (after a 2.5 s grace on entering); the librarian quiz ran through all three questions to a result, paid once, and Take me there closed the dialog; shelf browsing and the library card showed correct counts; reading "The Lantern Dragon" made the readers react per beat and cheer at the end. Two bugs found on the way: a name clash with an existing constant (renamed), and Lumi auto-meeting the reader right in front of her the moment she entered (now waits 2.5 s). No console errors. Build rebuilt.
**Not tested:** tapping each reader and the desk by finger on a real phone; the dialog on a small landscape phone; the 22-stamp card to completion.

## U1: Mobile navigation and clutter pass

**What changed:** `design/prototype/Lumi-Island.html` (CSS), new `js/ux2.js`.
- **Bottom dock stays one row on phones.** Before, the "Use here" button (and the Frost King button) made the dock wrap to two rows, which shrank the 3D stage and made the picture jump every time. Now those two float just above the dock as bigger buttons (bottom right and bottom left), and the stage height never changes.
- **"Frozen Village" shows as "Village"** on narrow screens, where it used to be cut off ("Frozen Vi...").
- **Dock buttons** are at least 44 px tall.
- **Top-right column** is tidier: the Explore and Feelings buttons are the same width and height (38 px), lined up under the map, instead of two different-sized pills.
- **Notch-safe:** top items now leave room for the phone's top safe area.
- **Music World:** when the "Try this" line is showing, the older grey hint under the songs is hidden, so the panel is shorter.
**How tested:** phone size: dock one row at 64 px with the stage unchanged at 748 px when "Use here" is forced on; "Use here" sits above the dock at the bottom right; chips and map align; Music World panel and walk pad do not overlap the dock or the chips. Build rebuilt.
**Not tested:** real phone (notch spacing), landscape phone with the floating buttons, the Frost King floating button.

## U2: Menu closes with a Close button and an x (no more "Resume")

**Problem (from the user):** "Resume" in the Menu was confusing.
**What changed:** `Lumi-Island.html`, `js/ux2.js` (v3).
- The "Resume" button is now **Close** and sits at the bottom of the Menu; there is also an **x** in the top-right corner of the Menu panel.
- The Menu also closes by tapping outside the panel, or Escape (as before).
- While the Menu is open the map, Explore and Feelings buttons are hidden so nothing sits on top of the x.
(The Tour's own Pause / Resume button is a different thing and is unchanged.)
**How tested:** phone size: the x, the Close button and a tap on the dark backdrop each close the menu; tapping inside the panel keeps it open; the corner buttons hide while it is open and come back after. Build rebuilt.
**Not tested:** real phone.

## U3: Close controls checked on every panel

**What I checked (phone size):** Menu (fixed in U2), Help (had a Close button only), Collection and its sections (each has a Close button), Tour (intro has "Not now", running tour has Exit), Santa's Workshop (Close), Explore, Feelings, Librarian (each has Close), photo booth (Close).
**What changed:** `js/ux2.js` (v4), `Lumi-Island.html` (CSS).
- Help, Explore, Feelings, Librarian, Santa's Workshop and the photo booth now also have the same round **x in the top-right corner** as the Menu (it presses that panel's own Close button, so nothing else changes).
- **Help also closes by tapping outside it.** Explore, Feelings and the Librarian already did; the Workshop (a mini-game) and photo booth deliberately do not, so a stray tap cannot lose progress.
- While any panel is open, the map, Explore and Feelings buttons are hidden so they never sit on top of a panel.
**How tested:** phone size: the x is present on all six and closes Help, Explore and Feelings; Help closes from the backdrop; the corner buttons hide and return. Build rebuilt.
**Not tested:** the x on the Workshop and photo booth by tapping (they exist; checked by script), real phone.
**Left alone:** the Tour's own Pause / Resume, Next, Back and Exit buttons.

## U4: Phone held sideways (landscape) check, and two real bugs fixed

**What I checked (812 x 375):** home island (dock, map, Explore and Feelings buttons), Menu, Feelings, Help.
**Bugs found and fixed** (`Lumi-Island.html`, `js/ux2.js` v5):
- **The Menu was taller than the screen** when the phone is sideways (561 px in a 375 px view), so its top half, including the x, Sound and Music, was cut off and could not be reached. The Menu now fits the screen and scrolls inside itself when it needs to.
- **The corner x scrolled away** with the content in the long panels (Feelings, Help, Explore, Menu), so after scrolling there was no x to tap. The x now stays pinned at the top of each panel while the content scrolls.
**How tested:** landscape: the Menu is 279 px tall and fits, its x does not move when the menu scrolls, the Close button can be scrolled into view; the Feelings and Help x stay at the top after scrolling the panel; each closes its panel. Portrait Menu looks the same as before. Build rebuilt.
**Not tested:** real phone, Workshop and photo booth sideways (the photo booth keeps its fixed x).
**Seen, not changed:** in landscape the island is small because the dock takes about 60 px of 375; acceptable.

## B3: Lost bookmarks in the Book World

**What changed:** `design/prototype/js/books2.js` (v2), `js/discover.js` (v7).
- **Six lost bookmarks** (coloured ribbons with a small pulsing glint) are hidden around the library island: by the rug, near the desk, out on the rim. Walk over one, or tap it, to pick it up: sparkles, an excited face, a note ("Found a lost bookmark! 2/6") and 1 stardust each; all six pay 5 more and the librarian cheers.
- Hazel the librarian mentions how many she has lost when you open her dialog; the **library card** now counts them (card is now out of 28 stamps) and shows "Lost bookmarks found n/6".
- Explore checklist gains **Find 3 lost bookmarks** (19 main lines now). Found bookmarks are saved and stay gone on later visits.
**How tested:** phone size: picked up bookmarks by script and by walking, count and stardust right (6/6, no double pay, picking one twice does nothing), after reloading the page only the unfound ones were still visible, library card showed 6/6 and 11/28 stamps, checklist ticked.
**Not tested:** finding them by eye on a real phone (the glints are small); tapping a ribbon by finger.

## A1: Your own Lumi (avatar)

**Request:** when people enter they should have their own Lumi avatar, and later interact with other people. Decision with the user: **avatar first**; shared rooms (seeing and interacting with other visitors) is a later step that needs a realtime service the user sets up (Supabase Realtime or PartyKit), preset emotes only, no free chat, no accounts. Not built yet.
**What changed:** new `design/prototype/js/avatar.js`; `Lumi-Island.html` (script, sheet styles, avatar sheet), `js/ux2.js` (v6, the sheet gets the same corner x), `js/discover.js` (v8).
- **"Make your Lumi" sheet** slides up from the bottom (Lumi stays visible above it, the camera shifts up like the other panels): a **name** (up to 12 characters, letters, numbers and a few marks only), **8 body colours** and **9 accessories** (none, cat ears, bunny ears, bear ears, flower, sprout, unicorn horn, halo, headphones), a **Surprise me** button and **Done**. Lumi changes live as you pick, and says hello by name when you finish.
- **Saved on the phone only** (nothing is sent anywhere). It first appears once the Welcome card has been answered and things are calm; **Menu > My Lumi** re-opens it any time; it closes with Done, the x, Escape or a tap outside.
- The colour sits under the wardrobe's body outfits (Frosty, Gingerbread...) and the focus colours. The accessory steps aside while a wardrobe hat, a Book World costume or the concert headphones are on, and returns afterwards.
- Name, colour and accessory are kept together (`AV`) ready for a shared-rooms version.
- Explore checklist gains **Make your own Lumi** (20 main lines now).
**How tested:** phone size, fresh save: the Welcome card showed first and the sheet did not appear on top of it; after "Explore on my own" it slid up about 6 s later; picking pink + bunny ears changed Lumi live above the sheet; the name box strips unsafe characters ("Ada<script>" became "Adascript"); Done saved it; after a reload the pink bunny Lumi and name were back and the sheet did not reappear; Menu > My Lumi opened it and closed the menu; the x closed it; the accessory hid in Music World and came back after. Cat ears, flower and headphones checked close up (cat ears and flower were small, so I made them bigger). Build rebuilt.
**Not tested:** the sheet with the on-screen keyboard open on a real phone (it may cover the buttons until the keyboard closes); how Lumi's name will appear to other visitors (no shared rooms yet).

## P0: Plan for shared rooms (no code)

Wrote `design/multiplayer-plan.md`: what visitors would see, a small message design (ids only, no free text), rooms of up to 8 per world, a recommendation to start with Supabase Realtime (free plan 200 connections, 100 messages/second, 2 million messages a month; roughly 80 person-hours a month at this design) with Cloudflare Durable Objects as the cheaper-at-scale alternative, privacy and child-safety decisions, build phases S0 to S4 and the five questions the owner must answer. Nothing is set up or published; creating the service project is the owner's step.

## S0: Robot visitors (shared rooms, local test only)

**Request:** start the shared-rooms plan with robot visitors, to test drawing, smoothing and interactions with no real service.
**What changed:** new `design/prototype/js/rooms.js`; `Lumi-Island.html` (script tag, visitor sheet styles), `js/ux2.js` (v7, the visitor sheet gets the corner x).
- **One message format** (join, leave, move, act) with ids and numbers only, never text, and **one transport object** (`send`, `close`, incoming `srRecv`), so the real service can replace the robots later without touching the rest.
- **Every incoming message is checked** before use: id shape, name/colour/accessory indices in range, positions clamped inside the dance floor and kept off the stage, per-sender rate limit, at most 8 visitors.
- **Visitors** are cheap blob Lumis in their own colour and accessory, with a name tag (generated nickname like "Sunny Pip"), smoothed between updates, with walk hops, dance bounce, waving and short speech bubbles. Reduced motion removes the bobbing.
- **Robots** (5 by default, up to 8) walk about, dance, wave, make faces, say preset phrases, leave and rejoin, and answer your wave, high-five and dance.
- **Tap a visitor** for a sheet: Wave, High-five, Dance together, six preset phrases, Mute, Close. A completed high-five pays 1 stardust once.
- **Off for everyone by default.** It runs only with `?robots=5` on the address, or `roomsDebug.start(n)`. The public build shows no fake people.
**How tested:** phone size with `?robots=5`: five visitors joined in Music World, the sheet opened and fitted above the dock, a high-five walked a robot over, burst stars and paid 1 stardust once; bad messages (empty, out-of-range indices, text where a number belongs, a bad id, an unknown type) were all rejected and a far-off position was pulled back inside the floor; leaving Music World removed every visitor; without `?robots` nothing appears. No console errors.
**Not tested:** frame rate with 8 visitors on a real phone; a real network (S1).

## F3: Look-around buttons in Music World

**Request:** the Look around buttons (Wide, Close-up, From above, Left side, Right side) did nothing in Music World.
**What changed:** `js/feelings.js` (v3). In Music World the buttons now drive the concert camera: Close-up uses the concert close view, the others use the wide view with a raised, left or right angle. On the islands they behave as before.
**How tested:** in Music World each button moved the camera to the expected angle and the "View:" label showed. Not tested on a real phone.

## V6: Spinning camera in the dance circle

**Request:** the screen was spiralling in Music World (Dance, Circle and the Close-up view all on).
**Cause:** Close-up aims between Lumi and the nearest crowd member; in the dance circle everyone orbits, so the camera angle kept turning with them.
**What changed:** `js/musicworld.js` (v17): with Circle on, Close-up holds a steady angle on Lumi instead.
**How tested:** Circle plus Close-up: camera angle stayed at 0.5 for 8 seconds. Not tested on a real phone.

## F4: Feelings sheet no longer covers Lumi

**Request:** the Feelings panel covered Lumi, so you could not see the face when you tapped a feeling.
**What changed:** `Lumi-Island.html` (panel styles), `js/feelings.js` (v4). Feelings is now a bottom sheet (up to 46% of the screen, lighter backdrop) and the camera lifts Lumi above it while it is open, like the avatar sheet.
**How tested:** in Music World the sheet opened at the bottom, Lumi stayed visible above it and the Wink face was applied. Not tested on a real phone.

## S1: Real shared room connection (built, waiting for Supabase keys)

**Request:** next phase of shared rooms. Decisions so far: Supabase, generated nicknames, Music World first.
**What changed:** new `design/prototype/js/rooms-config.js` (empty settings file), `js/rooms.js` (v2), `Lumi-Island.html` (script tags).
- **Supabase Realtime connection** written directly over a WebSocket (no extra library, nothing downloaded from a third party): joins one room channel and sends and receives the same small messages the robots use. Every incoming message still goes through the same checks.
- **Late joiners:** when someone new appears, everyone already there announces themselves and their position, so people see each other straight away. A quiet position message goes out every 8 seconds and anyone silent for 25 seconds is dropped, so a closed phone does not leave a ghost.
- **Opt-in:** a new **Others: off/on** button in the Music World panel, shown only once the settings file is filled in. Turning it on says what is shared (nickname, colour, position; nothing saved).
- **Solo fallback:** if the service is unreachable or the room closes, the visitors disappear, a note says "playing solo" and everything else keeps working.
- **Settings file** `rooms-config.js` holds only the public URL and publishable key. Empty today, so the public site behaves exactly as before.
**How tested (no real service yet):** with a small local stand-in server that speaks the same Realtime messages, two tabs saw each other join; one tab's walk (moved 3 steps), dance, feeling and phrase appeared in the other; leaving removed the person from the other tab; a wrong address fell back to solo with the note. Robots still work.
**Not tested:** the real Supabase service (key format, project settings, limits), a real phone, many people at once.
**Needs from the owner:** create the Supabase project and send the Project URL and publishable key; then I fill in `rooms-config.js`, test against it and rebuild.

## V7: Screen glitch when the Feelings sheet opens

**Request:** the screen glitches when the Feelings sheet opens.
**Cause:** two things were moving the camera at once. In Music World (and Book World) the lower panel tells the camera how far to lift Lumi, four times a second. The new Feelings sheet (and the My Lumi and visitor sheets) did the same with a different number. The two kept overwriting each other (76 then 116, over and over), so the picture jumped up and down.
**What changed:** `js/musicworld.js` (v18) and `js/books.js` (v4): while one of those sheets is open, the world panel stops setting the camera lift. The sheet owns it until it closes, then the panel takes over again.
**How tested:** phone size, Music World, Feelings open: the lift stayed at one steady value for 4 seconds (before the fix it flipped between two values every few frames), and returned to the normal value after closing. Book World uses the same one-line change but was not opened in the test.

## U5: Walk pad no longer covers Explore and Feelings in Music World

**Request:** the direction keys (walk pad) caused problems on screen in Music World.
**Cause:** the walk pad sits at the right above the panel, and on shorter screens it landed on top of the Explore and Feelings buttons, which also live at the right edge.
**What changed:** `Lumi-Island.html` only. In Music World Explore and Feelings move to the left, under the score chips. On short landscape screens there is no room beside the panel, so they hide while the panel is open and come back when you tap Hide.
**How tested:** normal and landscape sizes in Music World: no overlap with the walk pad; in landscape the buttons were hidden with the panel open and returned after Hide. Not tested on a real phone.

## D1: More dance moves and reactions to the music

**Request:** the characters need a variety of reactions to the music and different dance moves.
**What changed:** new `design/prototype/js/dancemoves.js`; `js/rooms.js` (v3, visitors use the same moves); `Lumi-Island.html` (script tag).
- **Ten extra moves** on top of each dancer's own style: shuffle, twirl, headbang, disco point, wiggle, clap, slide, kick, flex and cheer. Each dancer switches move every 8 beats and no two are on the same one, so the floor keeps changing; changes blend smoothly.
- **Everyone together:** every 4th phrase, the whole crowd does the same jump with hands up.
- **Reactions:** small hearts, stars and sparkles float up from dancers now and then on the bars; when you change song they all hop and cheer one after another; with real music playing, hard hits make some of them react.
- **Friends clap along** when Lumi dances close to them. The dance circle and reduced motion are left as they were.
- **Robot and real visitors** dance with the same moves (each person gets their own sequence).
**How tested:** over 20 seconds in Music World all ten moves plus the clap and the group cheer showed up on different dancers, the reaction hearts and stars appeared, positions stayed valid and there were no new console errors. Visitors' dances ran with 4 robots. Not tested: frame rate on a real phone, and how each move reads close up on the small screen.

## S2: Shared rooms switched on (Supabase project connected)

**Request:** set up Supabase with the owner's own account and connect it.
**What was done:** the Supabase connector was moved from the company account to the owner's own organization. A new project **lumi-island** (region eu-west-1, free plan, $0/month) was created there; the existing `aws-quiz` project was not touched. No tables or database changes are needed: only Realtime Broadcast is used.
**What changed:** `design/prototype/js/rooms-config.js` now holds the project's public URL and publishable key (public by design; the secret keys are never used).
**How tested:** a script with two clients joined a room on the real service and a message from one reached the other. In the game, two tabs with **Others: on** saw each other in Music World ("1 here" in the header), the dance state arrived, and leaving removed the visitor. Nothing was stored.
**Not tested:** a real phone, more than two people, long sessions, free-plan limits under load.
**Notes:** anyone with the site can join the room (that is the design), so every incoming message is checked by the game before use. Opt-in is per person through **Others: on**. Remember to add the short privacy note before sharing widely.

## P1: Things to do together in the shared room

**Request:** the shared room was not exciting. Chosen: group dance challenges, conga line and dance circle, group photo and song vote, shared star showers and goals (all four).
**What changed:** new `design/prototype/js/party.js`; `js/rooms.js` (v4: a small extension point for new message types and robot behaviour); `Lumi-Island.html` (script, banner and button styles). All of it appears only when someone else is in the room (friends or robots).
- **Dance challenge:** a new **Challenge** button. One person calls a move, everyone taps **Copy!** on a banner above the panel, friends visibly do the move, and the room combo grows with fireworks and cheers (5 rounds, nobody can fail; low turnout just resets the combo kindly). Stardust at combo 3 and 6.
- **Conga:** a **Conga** button starts a line; tap a friend's Lumi and choose **Join conga** to follow behind them (it snakes around as they walk; pressing a walk key leaves). Stardust for lines of 3 and 5. **Circle:** friends who turn Circle on form an outer ring around the crowd's ring.
- **Group photo and vote:** with friends in the room, **Photo** frames the whole floor and captions it "Lumi × 3 friends". Tapping a song becomes a **vote** (counts show on the song buttons); when more than half of the room agrees, everyone's song switches.
- **Star showers:** every so often, at the same moment for everyone (a shared clock), stars fall; walk into them to catch them. A room goal (a few stars, grows with the room size) sets off a light show for all, with a little stardust, a few times per visit.
- **New messages** (challenge, copy, conga, vote, star) go through the same checks as the rest; unknown ones are dropped.
- **Robots** join in: they copy challenges, vote, join your conga, run after the stars, and sometimes start a challenge or conga themselves, so a lone tester sees the invitations.
**Bug found while testing:** the first version forgot to label its messages, so every one was rejected; fixed and re-tested.
**How tested (robots, phone size):** a challenge with 5 of 5 copying gave combo x1 with fireworks; a conga of 4 robots followed in a chain, the button counted 5 and stardust was paid once; a song vote switched the song; a star shower spawned and robots caught stars with the banner counting; the group photo used the wide view with the "friends" caption. **Not tested:** two real phones, clock differences between phones for the star showers, frame rate with 8 people, the shared circle ring with real friends.

## W0: Sky Boat and World Map

**Request:** add four new worlds (dock island, stilt village, two little planets) with careful navigation. Chosen: start with the World Map and Dockside Cove, in Lumi's soft pastel clay style. The plan is in `design/worlds-plan.md` (original designs, not copies of the pictures).
**What changed:** new `design/prototype/js/worlds.js`; `js/ux2.js` (the map sheet closes like the other sheets); `Lumi-Island.html` (script and sheet styles).
- **Sky Boat:** a little sailboat with a balloon on the home island (it rocks gently; still with reduced motion). Tap it and Lumi walks over and the **World Map** sheet opens.
- **World Map:** a card per world (Music, Book, Dockside Cove, plus greyed "Soon" cards for Stilt Village, Little Planet and Pond Planet), a "visited" mark saved in the game, and a **Go** button that takes you straight there, even from inside another world (it leaves the current world first). Close with the button, outside tap or Escape.
- **Worlds** button added to the Music World, Book World and Cove panels, and **World Map** to the Menu. Two new Explore lines.
**How tested:** map opened with six cards; Go from the island to the cove worked, then Worlds to Music World from inside the cove worked, and both were ticked as visited. Not tested: tapping the boat on a real phone, landscape, screen readers.

## W1: Dockside Cove

**What changed:** new `design/prototype/js/cove.js`; `js/festival.js` (ground check knows the cove); `Lumi-Island.html` (script, panel and pad styles).
- A round sand islet with a campfire, a snack stall, a "Today's catch" board, hammock, umbrella, palms, lanterns, a flamingo float, three wooden piers with moored boats and a ferry, distant islets and a sailboat. Soft teal water with gentle shallows.
- **Walking:** Lumi walks only on sand and planks; tapping a far spot makes her follow the planks (including between piers). Pad and arrow keys work; the pad sits at the right above the panel.
- **Fishing = Focus:** stand at a pier end and pick 30 s (try), 5, 15 or 25 minutes. A bite is always caught; eight kinds of fish are collectable and counted on the board; stardust on first catches. **Stop fishing** any time.
- **Boats:** tap a boat to be rowed to the next mooring. The campfire button warms Lumi up. The lanterns glow more as your catch grows.
**How tested:** entered from the Sky Boat map; Lumi walked down a pier by herself to fish, a fish was caught and saved, the boat ride ran and Leave brought her home. The browser pane in my test setup ran at only a few frames a second (home island too, measured on the GPU/render side at about 6 ms, so not a regression), so the 60 fps goal was NOT measured on a real device. Not tested: real phone, landscape, reduced motion, shared-room walking on the piers (comes in W5).

## W2: Little Planet

**Request:** build the cartoon-globe world (second of the four new worlds).
**What changed:** new `design/prototype/js/planet.js`; `js/worlds.js` (the map card is live, Explore lines added); `js/festival.js` (tap ground check knows the planet); `Lumi-Island.html` (script and panel/pad styles).
- **The planet:** a small green ball (soft patches, white poles) with a winding cream road, a tiny town of five pastel houses, a red barn, two windmills that turn, four cows, 24 flowers in four colours, about 56 trees and a yellow toy bus that drives round the road by itself.
- **How walking works (the navigation mechanic):** Lumi stays at the top and the planet turns underneath her, so "up" is always away from the planet's middle and the camera, pad, arrow keys, taps and hops all behave exactly as in the other worlds. Houses, barn, mills and trees gently push back instead of blocking. Walking all the way round takes about 15 seconds.
- **Things to do:** walk over flowers to pick them (a tick per colour, a bonus for all 24); **Wave at the bus**; **Visit the cows** (hearts); **Outfits at the barn** opens the outfit sheet; **Globe view** zooms out and slowly turns the planet; the buttons walk Lumi there by herself (any key or tap cancels).
- **Weather (the "Around you" idea):** rain over one patch (Lumi opens an umbrella, raindrops fall) and snow near the two poles; a short message when it changes. Reduced motion keeps the bus, mills, cows, spin and weather still.
**How tested (browser, phone-ish size):** entered from the World Map; held forward and Lumi went round the planet picking flowers; barn, bus and cow buttons walked there and finished (outfit sheet opened, bus and cows paid once); rain, snow and the umbrella appeared; Globe view worked; Leave returned to the island. The test pane was throttled, so I stepped the game by hand; this also exposed a bug (walking sent Lumi towards the island edge), which is fixed. Not tested: real phone, 60 fps, landscape, reduced motion, tap-to-walk by finger, shared-room walking (W5).

## W3: Stilt Village

**Request:** build the water-village world (third of the four new worlds).
**What changed:** new `design/prototype/js/stilt.js`; `js/worlds.js` (map card live, two Explore lines); `js/festival.js` (tap ground check); `js/ux2.js` (house card closes like other sheets); `js/planet.js` (a first-frame error guard found while testing); `Lumi-Island.html` (script, panel, pad and card styles).
- **The village:** five stilt houses on round platforms over bright water, joined by a spider's web of walkways: a hub with a swaying crane, five plank spokes and a ring of lighter rope bridges between neighbours. Lanterns on every walkway, boats tied under the houses, crates and ripples. Warm teal sky tint.
- **Navigation mechanic:** Lumi walks only on platforms and planks. Tapping anywhere follows the web: a tiny shortest-path search over six junctions (hub plus the five doors) picks the way, so she crosses a rope bridge or goes back through the hub as needed. The panel has one chip per house that walks her to its door (a "map" of the village), and tapping a house does the same.
- **Each house is one feature of the real Lumi app** (text taken from Lumi's own guides): Post Office = reminders (a 15-second demo reminder), Harbour Office = the command bar with the real shortcut Win+Alt+Space (a typing demo), Music Cafe = music (a button to the Music World), Workshop = coding agents (three roof lamps light as a pretend agent thinks, reads, edits), Lighthouse = your PC at a glance (a lens card with example numbers, a turning beam).
- **To do:** deliver three parcels (pick up at a door, follow the arrow), and light the 10 lanterns by walking close to them. First visits to each house and each delivery pay a little stardust once.
**How tested (browser):** entered from the map; chips walked Lumi across spokes and ring bridges to three different houses and the cards opened; a parcel was picked up and delivered; lanterns lit as she passed; the command-bar demo typed and showed results; the agent demo ran; no new errors. Not tested: real phone, 60 fps (the pane was throttled, so the game was stepped by hand), landscape, reduced motion, boats you can ride, shared-room walking (W5).

## W4: Pond Planet

**Request:** build the quiet low-poly planet (last of the four new worlds).
**What changed:** new `design/prototype/js/pond.js`; `js/worlds.js` (map card live, two Explore lines); `js/festival.js` (tap ground check); `Lumi-Island.html` (script, panel, pad and bond-meter styles).
- **The planet:** a smaller ball in a faceted low-poly look: a wooden cabin with a glowing window at night, a round lily-pad pond with a line of stepping stones across it, a fenced pen with three sheep, about 70 pine trees all the way round (some hang underneath) and six rocks floating above the ground. Lilac-blue calm sky.
- **Navigation mechanic:** same "Lumi stays on top, the planet turns underneath her" walking as the Little Planet (pad, taps, hops, camera unchanged). New here: the **pond** gently pushes Lumi back like a soft wall, except on the **stepping stones**, which she can walk across; the fence and cabin push back softly too. **Globe view** zooms out and slowly turns the planet.
- **Friendship and play (the Lumi feature):** a **bond meter** in the panel that only ever grows. **Sit by the pond** (walks to the shore; standing still near the water slowly fills the bond with little hearts), **Feed the sheep** (walks to one, hearts), **Play with Lumi** (squish and giggle, the real petting animation), **Visit the cabin**. At 100% a "Best friends!" card and a one-time stardust bonus. Nothing ever goes down.
**How tested (browser):** entered from the map; Sit by the pond walked to the shore and the bond rose; Lumi crossed the pond along the stones to the far shore; Feed the sheep and Visit the cabin walked there and finished; Play squished and gave bond; Leave returned to the island. Not tested: reaching 100%, real phone, 60 fps, landscape, reduced motion, shared-room walking (W5). Floating rocks are decoration only (hopping onto them was left out to keep it simple).

## S1 (Lumi World review): every world names its Lumi feature

**Request:** after a by-hand review of the worlds (the `/ccgs` skills were not available), the shortlist starts with telling players which real Lumi feature each world shows and what to do first.
**What changed:** `design/prototype/js/worlds.js` (v5) and one style rule in `Lumi-Island.html`. No other files.
- **World Map cards** now have a "Teaches: …" line (Music, a quiet story break for Book World, Focus sessions, command bar and friends, weather and looks, playing together).
- **Panels** of Music World, Dockside Cove, Stilt Village, Little Planet and Pond Planet get a short "In the real Lumi app: …" strip under the title. The text follows Lumi's own guides (focus lengths, music, play gestures, weather, looks). Book World has no strip because it is an island extra, not a Lumi feature.
- **Arrival line:** about 2 seconds after entering a world a short "do this first" message appears (for example "Walk to a pier end and tap Fish: try 30 s").
**How tested (browser):** the map shows six "Teaches" lines; five panels carry the strip; entering the cove showed the arrival line; no new console errors. Not tested: phone width, the other worlds' arrival lines, reduced motion. Note: the cove strip describes the amber, quiet focus look that the cove itself does not show yet (that is S2). Nothing committed.

## S2 (Lumi World review): Dockside Cove shows Focus

**Request:** make the cove teach the real Focus feature, not just run a timer.
**What changed:** `design/prototype/js/cove.js` (v3), one condition in `js/stage2.js` (now v1 in the page) and the version numbers in `Lumi-Island.html`.
- While fishing, **Lumi turns amber** (the colour she uses in a real focus session) and goes back to her normal peach when fishing ends or stops.
- The panel title becomes a **countdown** ("Focus time · 4:32") that ticks every second, and the hint says Lumi turns amber and keeps quiet "like in a real focus session". The panel strip from S1 still lists the real lengths (15, 25, 45, 60).
- It does not start the home island's real focus mode, so nothing else locks while fishing.
**How tested (browser):** a 30-second try showed the countdown (title "Focus time · 0:12", then back to "Dockside Cove · 4/8 fish"), Lumi's body colour went to amber while fishing and returned to peach, no console errors. Not tested: the 5/15/25-minute sessions in real time, phone width. Nothing committed.

## S3 (Lumi World review): Stilt Village recap

**Request:** turn the five house demos into one takeaway the player can use in the real Lumi.
**What changed:** `design/prototype/js/stilt.js` (v4) and a few style rules in `Lumi-Island.html`.
- When the fifth house has been visited and its card is closed, a **"You have seen it all"** card opens once. It says "Press Win+Alt+Space from anywhere on your PC, then type one of these" and lists the five features with real phrases from Lumi's own guides: `remind 20m stretch`, the command bar (`focus 45`, `note call mum`), music (`next`, ask what is playing), coding agents (`claude fix the login bug`) and the island ("click the island"). A little sparkle burst and one-time +3 stardust.
- The Lighthouse "example numbers" label from W3 stays (it is already clearly marked as an example).
**How tested (browser):** with four houses already visited, opening and closing the fifth showed the recap with five rows, saved so it shows only once, no console errors (the recap uses the same sheet as the house cards, so it closes with Close or Escape). Not tested: opening the recap from a fresh save by visiting all five houses by walking, phone width. Nothing committed.

## S4 (Lumi World review): Little Planet teaches "Around you"

**Request:** make the weather and outfit parts of the Little Planet point at the real Lumi features.
**What changed:** `design/prototype/js/planet.js` (v7) and its version number in `Lumi-Island.html`. Text only, no new objects.
- **Rain zone:** the first time you walk into it the message says "Rain zone! In the real app, Lumi can show your local weather" (later visits keep the short "It starts to rain. Lumi opens an umbrella"). The panel hint names the zone too.
- **Snow zone:** the first time, "Snow zone! Lumi also has seasonal looks in the real app" (then the short line). The panel hint explains it.
- **Barn:** arriving says the barn is where Lumi picks a look and that the real app also has seasonal looks (a rain-specific line if it is raining there).
- Honest note: the barn's outfit sheet only has colours and accessories (ears, flower, halo...), nothing weather-specific, so I did not make it auto-pick a "rain outfit". The weather link is by wording.
**How tested (browser):** with the first-time flags reset, jumping to the rain zone and the snow zone showed the new messages and hints; no console errors. Not tested: the barn message in rain, phone width. Nothing committed.

## S5 (Lumi World review): World Map "what you've learned"

**Request:** make the Sky Boat map show which real Lumi features the player has actually tried.
**What changed:** `design/prototype/js/worlds.js` (v6) and a style rule in `Lumi-Island.html`.
- Each world card shows **"✓ Tried"** once its feature was done, or **"To try: …"** with one concrete action until then: Music = visit the concert; Cove (Focus) = catch a fish, for example with the 30-second fishing; Stilt Village = visit all five houses (with an "x/5 houses" count); Little Planet = walk into the rain or snow zone; Pond Planet = try Play with Lumi. Book World has none (it is an island extra).
- The map's top line now reads, for example, "Features tried: 2 of 5. Still to try: Music, Weather and looks." and "You have tried them all!" when done.
**How tested (browser):** with a save where everything was done, all five cards showed the tick and the summary said all tried; with the progress flags cleared in memory, the cards showed the "To try" lines, the 2/5 house count and the "Still to try" list; no console errors. Not tested: phone width, a fresh save played through by hand. Nothing committed.

## S6 (Lumi World review): early Sky Boat hint

**Request:** make sure a new player learns in the first minute that the Sky Boat opens the other worlds.
**What changed:** `design/prototype/js/worlds.js` (v7). It adds one entry to the existing first-minute hint list (placed right after the Frozen Village hint): after the player has walked around and about 50 seconds have passed, on the home island and with the map closed, one hint appears once: "See the little Sky Boat with the balloon? Tap it (Click on desktop) to open the World Map and visit new worlds." It uses the same hint box, timing and "shown once" saving as the other hints.
**How tested (browser):** with the other hints marked seen and the walking/time conditions set, the hint appeared with the right text and no console errors. Not tested: it appearing naturally in a fresh first minute, phone wording ("Tap" is chosen on touch devices by the existing check). Nothing committed.

## Lumi World review: summary of S1 to S6
Method: the `/ccgs` skills were not available here, so each review step was done by hand. Files changed (all uncommitted): `design/prototype/js/worlds.js`, `cove.js`, `stage2.js`, `stilt.js`, `planet.js`, `Lumi-Island.html`, `PHASES.md`. `lumi/*.py` and the settings UI were not touched.

## P1 fixes (Frozen Village audit): buttons, labels, King hint, ice glide
Method: the `/ccgs` skills were not used for these fixes; the audit and fixes were done by hand. Nothing committed. `lumi/*.py` and the settings UI were not touched.

**What changed (`design/prototype/`):**
- **HUD overlap:** at about 800x537 the Explore and Feelings chips covered the Cool and Dash buttons. When the ability grid is showing, both chips now sit on the left under the title card (CSS in `Lumi-Island.html`).
- **"Use here" says what it will do:** festival targets now carry a name (`nm`), so the button reads "Relight the window", "Pick up the present", "Catch the ornament", "Say hi to the wisp" or "Open Santa's Workshop". It stays "Use here" when nothing named is close (`festival.js` v9, `workshop.js` v2, `guide.js` v7). Travelling away from the village now also closes the Workshop panel.
- **Frost King idle hint:** new `js/kinghint.js`. After 10 seconds with no progress the current step is said again with more help (every 14 seconds after that). It never costs anything.
- **Soft ice glide:** new `js/icefx.js`. When a hop lands on the frozen pond Lumi slides a little further and slows to a stop, with a few sparkles. It stops at the pond edge or any solid, and is off with reduced motion.

**Not done here:** the village is still small (about 4.4 units); that is Part 3 (world scale).

**How tested (built-in browser, test pane at about 3 fps):** at 801x537 no HUD buttons overlap (checked all pairs); the button label changed to "Relight the window" near a dim window and "Open Santa's Workshop" near the workshop; the Workshop panel closed when travelling; in the King fight the idle hint appeared at 10 s; a hop onto the pond slid about 0.3 units further and stopped. No new console errors (the only entries are the old `_ds` stylesheet 404 and a stale crash from an older page load).

**Not tested:** real phone, 60 fps, reduced motion, King phases 2 and 3.

## C1 (Lumi World cast, item 1): Pip the courier and a simple memory
Method: built by hand from `design/worlds-cast.md` (the ccgs skills were not used). Nothing committed. `lumi/*.py` and the settings UI were not touched.

**What changed (`design/prototype/`):**
- New `js/cast.js`. Pip is a small orange frog built with the existing `mwChar`, holding a parcel. He stands in two of his three worlds each day (Home by the Sky Boat, Dockside Cove on the first pier, Stilt Village near the hub), turns toward Lumi when she is within 5 units, and bobs gently (still with reduced motion, and still during Focus or a boss fight).
- Tapping him, or pressing "Say hi to Pip", walks Lumi up and shows a speech bubble for 5 seconds. Lines teach each world's feature: the World Map at Home, Focus at the cove, the five houses at Stilt Village.
- Memory: `SV.npc` records who Lumi has met, how many times she has talked in each world, and where she last met each character. Lines: first meeting introduces him; later talks rotate; if Lumi last talked to him in another world he says so; every fourth talk he nudges toward a world Lumi has not visited. Saved values are validated on load.
- The "Use here" button now names the nearest target only if that target has a name; the Sky Boat is now "Open the World Map" (`guide.js` v8, `worlds.js` v8). This fixed a bug where the button said "Say hi to Pip" while the boat was actually nearer.

**Not done:** Pond Planet (it is a sphere, so placing a character needs separate work). Pip's other lines for Pond come with item 2.

**How tested (built-in browser, test pane):** Pip appeared and talked at Home, Dockside Cove and Stilt Village; the bubble followed him; the memory object saved and the lines rotated (introduction, teaching line, rotating lines, a "Book World" nudge); a placement check showed all three spots are on walkable ground. No new console errors.

**Not tested:** real phone, reduced motion, Pip's day rotation across real days, and how his bubble looks on a narrow portrait screen.

## C1 (Lumi World cast, item 2): Old Bram, Mira and Rook
Method: built by hand from `design/worlds-cast.md`. Nothing committed. `lumi/*.py` and the settings UI were not touched.

**What changed (`design/prototype/js/cast.js` v3):**
- Three more recurring characters, each with a look, a prop, a greeting and 2 to 3 lines per world, the first of which teaches something: **Old Bram** (brown bear with a lantern; Frozen Village: light up dim windows, Stilt Village: reminders), **Mira** (lilac cat with a backpack; Home: the World Map, Frozen Village: seasonal looks, Book World: stories), **Rook** (navy penguin; Dockside Cove: Focus keeps Lumi quiet, Frozen Village: a friendly race).
- A character with three worlds shows in two of them each day; Bram and Rook (two worlds) always show.
- Placement is checked against walkable ground and the existing obstacles (the cove spot is computed from the pier). Mira in the village was moved off the workshop.
- All cast members hide during the Frost King cinematic and fight.

**Not done:** Little Planet and Pond Planet (spheres, so placing a character needs separate work); Mira's planet weather line and Bram's pond line wait for that.

**How tested (built-in browser, test pane):** a placement check for all 10 spots (all walkable, none overlapping an obstacle by more than a hair); in the Frozen Village Bram, Mira and Rook all appeared, the button read "Say hi to Rook", and each gave an introduction plus a teaching line; in Book World Mira talked from a tap target; memory saved for all four characters. No new console errors.

**Not tested:** Rook at the cove and Mira at Home on screen (placement only), real phone, reduced motion. In Book World the "Use here" button stays hidden (existing behaviour), so Mira is reached by tapping her.

## C1 (Lumi World cast, item 3): Neighbours row in the World Map
Method: built by hand. Nothing committed. `lumi/*.py` and the settings UI were not touched.

**What changed (`design/prototype/js/cast.js` v4):** the World Map now ends with a "Neighbours: N of 4 met" section under the world cards. Each cast member has a coloured initial, their name, a "met" tag once Lumi has talked to them, where Lumi last talked to them, and the worlds they are often in ("Not met yet. Often in: ..." before that). It redraws every time the map opens. Built with `textContent` only.

**How tested (built-in browser):** the map showed all 6 world cards and 4 neighbours, with "met" tags and last-seen worlds; with the memory cleared it showed "Not met yet" for all four, then the memory was restored. No new console errors.

**Not tested:** a real phone (the list makes the map scroll longer on a short screen), and the layout on a narrow portrait screen.

## C1 (Lumi World cast, item 4): a bigger Frozen Village
Method: built by hand. Nothing committed. `lumi/*.py` and the settings UI were not touched.

**What changed (`design/prototype/`):**
- `js/core.js` v2: the village layout scale `VS` goes from 1.6 to 2.2. Houses, presents, wisps, the pond, creature spawns and the disc itself are all laid out from `VS`, so the village is now about 5.5 units in radius and its walkable area went from 61 to about 109, while objects keep their size (so it feels roomier, not zoomed in).
- `js/festival-init.js` v2: the village moves from x=21 to x=24, so the bridge from the home island stays a comfortable length.
- `js/cast.js` v5: a small **Snow Lookout** (a snowy rise, a bench and a lamp) on the north-west edge, where Old Bram now keeps watch.

**Cut:** the lantern path to the Workshop. The middle of the village is already busy (tree, pond, Workshop), so there was no clean line for it.

**How tested (built-in browser, test pane):** the village disc measured 6 units to its edge and 109 in area; all 5 windows relit by auto-walking in about 20 seconds; the Workshop opened; the ice glide still works on the pond; the home to village and back trip lands Lumi on walkable ground; the Frost King cinematic and phase 1 start with the King behind the island and the cast hidden; forced phases 2 and 3 placed crystals and the King without errors; all cast members were still reachable. No new console errors.

**Not tested:** the rest of the King fight (win), Santa's fight, ornaments and presents, the minimap and camera framing on a narrow phone, and real-phone frame rate.

## C1 (Lumi World cast, item 5): calm pips above creatures
Method: built by hand. Nothing committed. `lumi/*.py` and the settings UI were not touched.

**Note on the Part 2 finding:** creatures already had a calm ring on the ground that fills as they calm (I had not looked at it on screen when I wrote the audit). It is small and low contrast from the village camera, so pips are added above the creature rather than replacing it.

**What changed (`design/prototype/js/pips.js` v2, new):** each creature shows one small dot per calm point it needs, floating above it. Filled dots are warm gold, empty ones are faint white. They appear on the first calm, pop slightly when a point is added, and fade two seconds after the last change. They hide when the creature settles. With reduced motion they do not pop. Cosmetic only; nothing depends on them.

**How tested (built-in browser):** an Ember Wisp and a Frost Wisp were calmed step by step; the dots were created with the right count (4 and 5), the filled count tracked the calm value (3 of 5, and 3 of 4 before it settled), the group showed after a calm and hid after the creature settled, and a new calm showed it again. A zoomed screenshot showed the pips as a small gold smudge above the Frost Wisp. No new console errors.

**Not tested:** how readable the pips are on a real phone, and with several creatures at once (they are small at the village camera distance).

## W5: Shared rooms in Dockside Cove and Stilt Village (robots tested, real service not)
Method: built by hand. Nothing committed. `lumi/*.py` and the settings UI were not touched.

**What changed (`design/prototype/js/rooms.js` v6):**
- The room code that only worked in Music World now runs from a small world table (`SRW`): each world has its own group, x offset, ground check and "spokes" (the lines visitors are placed on). Music World keeps its original behaviour. Cove and Stilt Village are new.
- Visitors in the cove stand on the piers and in Stilt Village on the planks (incoming positions are moved toward the hub until they are on ground). Tapping a visitor, or "Use here" near one, opens the same sheet: wave, high-five, dance together (a little hop dance outside Music World), say a phrase, mute. The tap prompt reads "Say hi to <nickname>".
- Real sharing is a separate opt-in per world (`SV.sr.w`): an "Others: off" button now sits in the cove and Stilt panels (shown only when a service is configured). Turning it on in Music World never shares you in another world. Each world uses its own channel (`lumi-cove`, `lumi-stilt`).
- Robot visitors (`?robots=N`, up to 8) now work in all three worlds.
- Music World's party activities (challenge, copy the dance, song vote, star showers) stay in Music World.

**How tested (built-in browser, robots only):** Music World with 5 robots still works (5 visitors on the floor); the cove and Stilt Village each showed 5 visitors, all on valid ground, attached to the right world group, with tap targets; a high-five in the cove paid out; leaving a world removed its visitors; the new "Others: off" buttons appeared with the service configured and nothing connected. No console errors.

**Performance (8 robots, test pane, so only relative):** 8 visitors add about 87 draw calls and 35,000 triangles in the cove, 82 and 34,000 in Stilt Village, and about 98 and 41,000 in Music World (already the heaviest, at about 300,000 triangles). Each visitor costs about 4,400 triangles, mostly the smooth spheres in `mwChar`. Step times were too noisy to trust (the cove 6.7 to 7.7 ms, Stilt 9.8 to 14.9 ms, Music World 18 and 11 ms in two orders), so a real-phone check is still needed.

**Not tested:** the real service in the cove and Stilt Village (I did not switch it on, since that sends your nickname and position to the shared service), real phones, reduced motion, and Little Planet, Pond Planet and Book World (spheres and a different layout; not added).

**Suggested follow-up:** lower the sphere detail on visitors, which would cut about two thirds of their cost.

## Dragon World, Step 1: research (2026-12-06)

**What changed:** added `design/dragon-world-research.md` only. No code touched.

**Contents:** per-game notes (BotW/TotK, Fortnite, HTTYD, Skyrim/Elden Ring, Sky, Pokémon Arceus/Scarlet-Violet, Flight Rising, Journey, Monster Hunter Wilds) and mobile notes (Genshin, Fortnite Mobile, Alto/Subway Surfers, Pokémon GO, touch-control pitfalls), each with copy/avoid, ending in a 17-rule design list. Every claim is tagged as sourced from a search or as my own judgement.

**Gaps:** searches returned little for Skyrim dragon handling, Legends: Arceus, Flight Rising, the HTTYD game controls, and camera motion sickness; those parts are marked as my own knowledge. Nothing here is tested on a device.

## Dragon World, Step 2: design (2026-12-06)

**What changed:** added `design/dragon-world-design.md` only. No code touched.

**How:** `/ccgs:quick-design` ran but is meant for changes under a week and points whole systems to `/design-system`, which needs `.claude/docs` and `design/gdd/` (missing here). I wrote the design by hand following the brainstorm / systems / level / narrative / ux structure, then did a self-review (12 issues, fixes already in the text).

**Contents:** flight config table, flight rules (take-off, landing, dismount, energy, collisions, camera), Roost layout, ring course, sky routes, five dragons with bond, Keeper Juno plus recurring cast, picker and HUD, controls (portrait, landscape, one-thumb, tilt, movable buttons, keyboard, gamepad), performance, save shape, six checkpoints.

**Open:** all tuning numbers are untested guesses to be checked in play.

## Dragon World, checkpoint 1: the Dragon Roost (2026-12-06)

**What changed (nothing committed):**
- New `design/prototype/js/dragon-config.js`: `DRAGON_CFG` (every flight number from the design) and `DRAGONS` (Bloop, Sunny, Zip, Plum, Ember: colours, personality, voice line, handling multipliers). Data only.
- New `js/dragonworld.js` (v7): the Dragon Roost at `DWX=-340`, `S.loc='roost'`. A round island on a sea of clouds with a small volcano (lava glow, puffs), stream and waterfall off the rim, a tower, Juno's hut, a nest with five moss mounds and a sleeping dragon on each, a ring-course arch, the sky-route gate, four launch pads, lantern posts, bushes, far islets. Panel (Hide, Worlds, Leave, chips for Juno, each dragon, The view), walk pad, speech bubble, camera that follows Lumi, warm peach sky. Tapping a dragon walks Lumi up, wakes it (head lifts, eyes open, tail glows), shows its voice line and a heart burst; first time per dragon pays 1 stardust, all five pays a bonus. Saved in `SV.dw` (met list, chosen dragon).
- `worlds.js` (v9): "Dragon World" card in the World Map, `wmWhere`, feature line, arrival hint. `cast.js` (v6): Juno the keeper (new), Pip and Old Bram also appear at the Roost; scarf prop. `festival.js` (v10): `groundOK` knows the Roost. `Lumi-Island.html`: new script tags and version bumps.
- The sky gate and ring arch only show a one-line "opens once you can fly" note for now (flying is checkpoint 3).

**How tested (built-in browser, manual frame stepping):** enter and leave through the World Map; leave straight to Stilt Village from the Roost (the Roost hides, Stilt shows); walk to a dragon and see its line and the "Say hi to" prompt; Juno talks and is added to the Neighbours; saves persist across reload; no console errors from the current code (the pane's `_ds/styles.css` 404 is the test harness, not the game). Phone portrait 375x812 and landscape 812x375 checked: the island fits, the panel and walk pad stay inside the screen, and in landscape the panel starts minimised.
- Found and fixed while testing: a dragon property named `z` clashed with its z-position, which broke the frame loop (nothing rendered); a duplicate `let _cw` was avoided by renaming; camera zoom tuned (1.35 wide, 1.5 narrow screens).
- Draw cost in the Roost: about 85,000 triangles in the test pane (the home island is similar), so cheap, but real-phone speed is untested.

**Not tested:** real touch, real phone speed, reduced-motion by eye (code stops all idle motion), night look, the Roost inside the guided tour.

## Dragon World, art pass: five redesigned dragons (2026-12-06)

Redesigned the five Roost dragons using the six reference images as direction (anatomy, silhouette, heads, wings, scale and glow patterns), not as copies. Style decision: friendly-majestic, not aggressive, to match Lumi's soft clay world and a kid-safe tone. Everything is drawn in code.

**What changed (nothing committed):**
- New `design/prototype/js/dragonmodel.js` (v9): a procedural dragon rig. Canvas scale texture, vertex-colour gradients, segmented neck and tail chains, bone-and-membrane wings rebuilt from joint points, three poses (sleep, wake, fly), one recipe per dragon. Functions use the `dg*` prefix because `dancemoves.js` already owns `dm*`.
- Each dragon now has its own silhouette and identity: Bloop (leaf-green, big soft head, small rounded wings), Sunny (golden, sun-ray crest), Zip (sky-blue feather wings, fins, slim and fast), Plum (violet crystal-membrane wings, cloud-fluff tail tip), Ember (coral, tall spined crest, lava-glow marks).
- `dragonworld.js` (v12) builds the dragons through `dgBuild` and drives them with `dgStep`; sleeping dragons fit their moss mounds at the default camera.
- Review rounds: audit, redesign, detail, visual check at gameplay distance with a debug camera (`dragonDebug.shot/all/look`), final polish. Fixed along the way: folded wings sticking up like sticks, floating nostril dots, bead-like necks, tiny heads, near-invisible crystal membranes.
- Performance: first build was about 15,000 triangles and 100+ meshes per dragon. Dropping the shared sphere from 14x10 to 9x6 segments cut it to about 6,000 to 7,300 per dragon with no visible change at gameplay distance. Whole Roost frame is about 99,000 triangles in the test pane (was about 139,000). Still above the 3,000 target; merging neck and tail chains into single meshes is the next saving if phones struggle.

**How tested (built-in browser, manual frame stepping):** all five in sleep and wake poses at the default camera and with the debug camera, tap-to-wake flow, no console errors from current code.

**Not tested:** real phone frame rate, reduced-motion by eye, fly pose in actual flight (checkpoint 3), night look.

## Dragon World, checkpoint 2: the dragon picker (2026-12-06)

**What changed (nothing committed):** `dragonworld.js` (v17), `Lumi-Island.html` (version bump).
- A picker sheet with a swipe row of five cards (name, personality, three handling bars for Speed, Turn and Glide worked out from each dragon's multipliers, three bond hearts, a "your dragon" badge), arrow buttons, a big "Ride [name]" button (56 px) and Close. Swipe, tap a side card, the arrows, or Left/Right keys all move focus; Escape closes it; the arrow and WASD keys no longer walk Lumi while it is open.
- Instead of a mini 3D viewer (a second renderer would cost phones), the real dragon in the nest wakes, turns to face the camera and sways gently (still under reduced motion), with its voice line in a bubble. The camera frames it above the sheet. On short landscape screens the sheet becomes a right-hand panel and the dragon sits in the free left half.
- Ways in: the "Choose a dragon" chip, a new "Choose a dragon" board beside Juno's hut (tap target "Choose a dragon"), and talking to Juno (opens it once per visit). Browsing counts as meeting a dragon (same 1 stardust per first meeting).
- Ride saves the chosen dragon in `SV.dw.dragon` and shows a note that flying opens next. `SV.dw.bond` (0 to 3 per dragon, validated on load) is saved; hearts show 0 until flying exists because bond only grows from flight (checkpoints 3 and 4).

**How tested (built-in browser):** open from chip and from Juno; arrows and keyboard; Escape closes the picker without leaving the Roost; Ride saves (checked in localStorage); desktop 1280x800, phone portrait 375x812 and landscape 812x375 (sheet fits, dragon visible, nothing overlaps). No console errors. Found and fixed: pips drawn grey (bad markup), Explore and Feelings chips over the sheet, the sky gate blocking the camera for southern dragons (higher angle).

**Not tested:** real touch swiping and momentum, tablet size, screen readers, bond hearts filling (no bond source yet).

## Dragon World, checkpoint 3: take-off, flying, landing and the chase camera (2026-12-06)

**What changed (nothing committed):** new `design/prototype/js/dragonfly.js` (v4); `dragonworld.js` (v19: obstacle heights, riding hook, a few guards, the Ride button now starts a ride, `SV.dw.fl` flight count); `Lumi-Island.html` (new script tag, version bumps).
- **Ride flow:** Ride [name] in the picker makes Lumi walk to that dragon, hop on (0.7 s), and the dragon takes off from its own mound (1.7 s climb to about 9 units), then you fly. This differs from the design (take-off from the launch pads): it needs no extra walking and lets landing return to the same mound. The pads stay as decoration for now.
- **Steering:** floating stick (appears under the first touch on the left 60% of the screen; a faint ghost stick shows before the first touch), or arrows / WASD. Flap button or Space climbs, Dive button or C swoops, Land button or L lands. Banking into turns, no camera roll. Speed, turn rate, climb and sink come from `DRAGON_CFG` times each dragon's handling multipliers.
- **Landing:** a tap on Land starts an autopilot that flies back to the dragon's mound, slows and settles; tapping again ("Keep flying") cancels. Lumi hops off to the plaza and the panel returns. There is no way to land badly or in the wrong place.
- **Soft rules:** no energy, no fail. Tower, volcano, hut, arch and gate nudge you around them (they have heights now; fly above about 10 units and nothing is in the way). Past 100 units from the Roost the dragon is gently turned back. Ceiling 70 units, floor 2.2.
- **Camera:** third-person chase, smoothed (0.18 s; 0.35 s with reduced motion), 9 units back and 3.2 up, field of view 32 to 62 blended in over about 1.2 s and back out on landing. Soft shadow under the dragon to read height. Lumi sits on the dragon's back, scaled to a fixed size, and faces the camera.
- **Bond:** flying time now fills hearts (about 3, 8 and 15 minutes per heart, saved every 15 s and on landing, a card and hearts when one is earned).
- **Guards:** Leave and the World Map are refused while flying or walking to a dragon ("Land first"); Roost tap targets are off while flying; the keyboard walk keys are captured while flying.

**How tested (built-in browser, manual frame stepping with `flyDebug`/`dragonDebug`):** all phases (mount, take-off, fly, land, dismount) on Sunny, Zip and Ember; the Ride button path through the picker; right turn confirmed to turn right; pitch, flap and Dive change height; autopilot lands on the mound; a synthetic touch drag on the stick steers; desktop 1280x800, phone portrait 375x812 and landscape 812x375 (buttons fit, nothing overlaps); no console errors. Found and fixed: Lumi far too large on tall screens (scale now fixed in world units).

**Not tested:** real touch and multi-touch (stick plus buttons at once), real phone frame rate in flight, reduced motion by eye, tablet size, the far edge of the sky, flying with the menu open.
**Not built yet (later checkpoints):** boost and energy, trick roll, rings, wind streams and the ring course (checkpoint 4); sky routes to other worlds and the Fly-home rings (5); wing and trail particles, wind sound, one-thumb auto-fly and tilt, movable buttons (6). The sky and ring-course signs still say "opens once you can fly"; they will be updated in checkpoint 4/5.

## Dragon World, checkpoint 4: boost, energy, trick, rings, ring course and wind streams (2026-12-06)

**What changed (nothing committed):** `dragonfly.js` (v5), new `dragonrings.js` (v2), `dragonworld.js` (v20: saved `cd` courses done and `tips` skipped; Roost sign texts), `Lumi-Island.html`.
- **Energy:** a round glowing ring top-left (no number). Each dragon's maximum is 100 times its energy multiplier (Bloop 120, Zip 80). Flap costs 8 per second, boost 22 per second; gliding gives 2 per second back, landing 30 per second. When it runs out, boost and flap stop and the dragon glides down gently (about 1 unit per second, scaled by the dragon), the ring pulses, and near the ground (5 units) the dragon lands itself at the nest and refills. Never a fall, never a penalty.
- **Boost:** Boost button or Shift, speed 26 times the dragon's boost multiplier, camera pulls back a little and widens 62 to 68 degrees (neither under reduced motion; boost also 20% slower then).
- **Trick:** Trick button or F, a barrel roll (0.8 s, cooldown 1.2 s times the dragon's trick multiplier, so Ember rolls more often), sparkles, small bond gain. Under reduced motion it only sparkles and does not roll.
- **Rings:** twelve big soft rings around the Roost; the first is the golden arch. Only the next ring glows (strong orange with a halo); the others wait pale, passed ones turn green. Flying through the glowing ring gives +15 energy, sparkles and a small bond gain. Missing a ring is fine: a message says so and the next lights up. Finishing gives stardust once (3), a card, bond, and restarts the course for replay.
- **Tips:** one line per ring (high ring: Flap, low ring: Dive, long straight: Boost, ring in a wind stream, barrel roll ring, last ring), shown in a pill with a Skip tips button (remembered). Wording follows the input (Tap or Hold vs Space, C, Shift, F). An arrow chip points toward the next ring and says near or far, up or down.
- **Wind streams:** four visible swirls (two near the Roost, one beside ring 6, one at ring 10): scrolling streaks plus drifting rings. Inside, energy refills at 35 per second and you rise gently.
- **Controls cluster** now Boost (largest), Flap, Dive, Trick and Land, all 48 px or bigger, rearranged to fit the short landscape screen too.

**How tested (built-in browser, manual frame stepping with `flyDebug` and `ringDebug`):** boost speed (25.6 u/s), field of view 67.5, energy drain; trick roll starts; teleported through all twelve rings in order with one deliberate miss (ring skipped, next lit, course finished, `cd` saved); energy ring, arrow, tips pill; running out of energy then gliding then auto-landing and refilling; phone portrait 375x812 and landscape; no console errors. Made the lit ring stronger after seeing it was too faint against the pale sky.

**Not tested:** real flying through the whole course by hand with touch, real phone frame rate with the streams (about 35 extra transparent meshes), reduced motion by eye, wind streams by eye in a full flight (only seen from the side), sound.
**Still to come:** sky routes and Fly-home rings (checkpoint 5); wing and trail particles, wind sound, calls, streak counter, collectibles and photo mode, one-thumb auto-fly and tilt, movable buttons (checkpoint 6). The sky-route gate still only says routes open later.

## Dragon World, checkpoint 5: sky routes and Fly-home rings (2026-12-06)

**What changed (nothing committed):** new `dragonroutes.js` (v1, loaded after `cast.js`), `dragonfly.js` (v6: flight limit and input lock hooks, far plane 420 and fog 90/330 while flying), `dragonrings.js` (v3: the guide chip follows the chosen route), `dragonworld.js` (v21: bigger sea of clouds, new sign texts), `Lumi-Island.html`.
- **Six sky routes** leave the Roost: Stilt Village, Dockside Cove, Pond Planet, Little Planet, Music Stage, Book World. Each has eight thin rings (+10 energy, 8 s cooldown), a soft landing ring at 198 units, a simple low-poly silhouette of the destination and a floating name label.
- **Guide chip:** tap it (or press G) to cycle: ring course, then each route. It says "To <world> · about N s" with an arrow.
- **Fast travel:** flying through the landing ring fades out, lands the dragon quietly and drops Lumi in that world ("<dragon> dropped you off"). First visit of each world gives 1 stardust once; visited routes are saved.
- **Fly-home rings:** an orange ring (with label) in Home, Music, Book World, Dockside Cove and Stilt Village once you have flown; also a bottom-bar target "Fly home to the Dragon Roost".
- Flight is locked during the fade so nothing drifts; camera, field of view, far plane and fog reset on arrival.

**How tested (built-in browser, `routeDebug`):** route to the Cove (guide text, far plane, fog), landing-ring crossing triggers travel, Fly-home from the Cove returns to the Roost, then all six routes completed end to end (all saved in `SV.dw.rt`). Silhouette seen from 45 units on the Little Planet route: reads clearly with its label. No console errors.

**Not tested:** real touch, phone frame rate (about 75 extra meshes plus the longer fog), reduced motion by eye, phone portrait/landscape look of the route chip and labels, Fly-home rings by eye in Music, Book World and Stilt.
**Not built:** no Fly-home ring in Little Planet or Pond Planet (sphere worlds; use the World Map). The Roost gate only shows a tag, there is no on-ground Sky Routes card. Silhouettes are simple proxies.
**Still to come (checkpoint 6):** wing and trail particles, wind sound, calls, streak counter, collectibles and photo mode, one-thumb auto-fly and tilt, movable buttons.

## Dragon World, checkpoint 6: polish and comfort options (2026-12-06)

**What changed (nothing committed):** new `dragonpolish.js` (v3); small edits in `dragonfly.js` (v7: stick zone follows the chosen side, tip pill moved lower), `dragonworld.js` (v22: saved `sw` side, `bs` best streak, `st` best star count), `dragonroutes.js` (v2: route rings count toward the streak), `Lumi-Island.html`.
- **Trail sparkles:** soft sparkles stream from both wing tips (every 0.075 s, 0.035 s when boosting, warmer colour); under reduced motion fewer, smaller, no drift. One pool of 36 sprites.
- **Wind sound:** a quiet filtered-noise whoosh that follows speed. Only plays when Sound is on (off by default); fades out and is torn down after landing.
- **Call:** Tools > Call (or V): the dragon sings back, hearts, tiny bond gain, 1.6 s cooldown.
- **Sky stars:** 14 glowing stars scattered around the Roost, they come back every flight. Each gives +6 energy; all 14 gives a card and 2 stardust once. A counter pill shows "★ 3/14".
- **Streak:** rings, route rings and stars chain if each comes within 10 s of the last; "Streak ×N" pill, cards at 3, 5, 8, 12 and 20; best streak saved. A missed course ring resets it. Never punishing.
- **Photo mode:** Tools > Photo (or P) hides all controls and the dragon cruises straight, hands-off. Snap flashes and saves `lumi-dragon.png` through the browser; Done returns.
- **Auto-fly:** Tools > Auto-fly steers toward the guide target (ring course or chosen route) so one thumb on Boost is enough; any steering input takes over. Turns off on landing.
- **Tilt steering:** shown only on touch devices that have motion sensors; opt-in per flight, asks for motion access on iOS.
- **Swap sides:** mirrors the controls cluster and the stick zone for left-handed play; saved.
- **Tools** is one small button (bottom corner) that opens a panel; the panel hides the tip pill while open, and sits in a single row in landscape.

**How tested (built-in browser, `plDebug`):** trail and stars appear on take-off; call cooldown; teleported through 3 stars (counter, streak ×4, best saved); auto-fly turned the dragon about 2.5 rad toward the ring; side swap mirrors correctly (text not mirrored) and saves; photo mode hides controls and the dragon keeps a straight line; synthetic tilt events steer; wind source starts when Sound is on; landing cleans everything up (tools, stars, trail, pill); phone portrait 375x812 and landscape 812x375 (landscape overlap found and fixed). No console errors.

**Not tested / needs a real device:** real tilt (axis signs in landscape are a best guess, iOS permission prompt), hearing the wind and call sounds, touch with Tools and the stick together, the Snap download on phones, frame rate with trail plus stars, reduced motion by eye, photo save on iOS Safari.
**Not built:** movable buttons by dragging (only the left/right swap), a Sky Routes card at the gate, extra dragon animations beyond the call burst.

## Dragon World, QA pass (2026-12-06)

**Checked by hand in the built-in browser** (phone 375x812, 812x375, tablet 768x1024, desktop 1280-ish; flight, picker, rings, routes, Fly-home, polish tools, landing cleanup):
- **Performance found and fixed:** in the Roost the five dragons are about 100 to 140 meshes each, so a flight frame drew about 850 to 1,200 calls (12.5 ms per step+render on this desktop, which would be far worse on a phone). `dragonpolish.js` (v5) now hides the four resting dragons while the rider is more than 70 units away and shows them again on landing. Result: about 250 draw calls over the Roost, about 175 away from it, 5.7 ms per frame. Checked two flights back to back that all five dragons come back after each landing (an early version forgot to restore them on the second flight; fixed).
- **Layouts:** controls, Tools panel, guide chip, tip pill and streak pill fit on portrait, landscape, tablet and desktop; the landscape Tools panel overlap was fixed earlier. Swap sides mirrors correctly.
- **No console errors** beyond the pane's own `_ds/styles.css` 404.
- **Save data:** new fields `sw`, `bs`, `st` are validated as small integers on load, so a damaged save falls back to 0.
- **Rules kept:** nothing can fail or punish (running out of energy glides, a missed ring just resets a streak), sound is off by default and the wind only plays with Sound on, no network calls were added, nothing is committed.

**Still needs a real device (cannot be proven here):** frame rate on a mid-range phone with the longer fog and 14 stars plus trail sprites (the Roost group is still about 840 meshes; merging each dragon's parts would be the next saving if it is slow), multi-touch (stick plus buttons plus Tools), real tilt including landscape axis signs and the iOS motion prompt, how the wind and call sounds sound, the Snap download on iOS and Android, reduced motion by eye (the `RM` branches are in place but the preference could not be switched in this pane), flying with the menu open, long play sessions.
**Known gaps:** buttons can only swap sides (no dragging), no Sky Routes card at the gate, Little Planet and Pond Planet have no Fly-home ring (use the World Map), route silhouettes are simple proxies, dragon animation extras beyond the call are not built.

## Lumi's Nook, N0: the room, the door and a feet/outfit spike (2026-12-06)

**What changed (nothing committed):** new `design/prototype/js/nook.js` (v5), `festival.js` (v11: `groundOK` knows the Nook), `Lumi-Island.html`. Design: `design/lumi-nook-design.md`. Choices used where the plan had open questions: name "Lumi's Nook", entry by door and World Map card, feet only inside the Nook, mic and seasonal toggle left for later steps.
- **The room:** a cutaway cream wall arc with a round window (soft sky and sun glow), a round pink rug, and six corners built from simple clay shapes: Bed, Mirror (wardrobe and standing mirror), Kitchen (table, fruit bowl, treat jar, fridge), Bath (round tub with bubbles and a duck), Play (toy chest, ball, blocks), Window seat (bench, plant). About 110 draw calls, 42k triangles.
- **Getting in:** a round pink door in a green mound on the Home island (tap it or use the bottom-bar "Go into Lumi's Nook"), and a "Lumi's Nook" card at the top of the World Map. Leave, Worlds, Hide/Show and Escape work like the other worlds; leaving puts Lumi back outside the door.
- **Moving around:** tap the floor to walk (bounded by the room, pushed out of furniture), or tap a corner or its chip to walk there; each corner gives Lumi a small reaction and a one-line hint (placeholders until their steps arrive).
- **Lumi's small life (placeholder for N1):** every 7 to 14 s she picks one of five whims: yawn, look at a corner, happy hop, wave and wink, or stroll to a corner. Never repeats back to back.
- **Feet:** two small mitten-style feet (same body material and outline) appear only in the Nook and swing when she walks; the swing is softer with reduced motion.
- **Outfit shell spike:** a striped jumper built as a slightly larger copy of her own body surface, cut below the face, with a rib hem; it squashes, hops and leans with her. Try it from the Mirror chip ("Try jumper"); it is remembered (`SV.nk.jm`) and shown whenever she is in the Nook. This proves the shell approach for N3.
- **Save:** one new key `SV.nk` (`v` visits, `jm` jumper), validated as small values on load.

**How tested (built-in browser, `nookDebug`):** entry through the World Map and through the Home door tap target; walking to the Mirror and toggling the jumper (close-up check: shell sits on the belly, below the mouth, feet visible); leaving restores Home, hides feet and shell and clears the body class; all five whims run and the scheduler fires them on its own; desktop, phone portrait 375x812 and landscape 812x375 (landscape starts with the panel minimised); no console errors beyond the pane's own 404. Fixed along the way: camera was too far and Lumi hid behind the panel (target moved toward the front, closer zoom), the big room-light glow washed out the picture (much dimmer), jumper first covered the mouth (cut moved lower).

**Not tested / needs a real device:** tap and touch walking inside the room, a second reload with the jumper saved (checked once), tablet size, reduced motion by eye, frame rate on a phone.
**Not built yet:** everything interactive beyond walking (touch zones, mind, food, bath, bed, toys, wardrobe, Christmas, voice, diary). Lumi's feet and the jumper are not shown outside the Nook. The room has no walking pad yet (floor taps only).

## Lumi's Nook, N1: touch and personality (2026-12-06)

**What changed (nothing committed):** new `nook-mind.js` (v1) and `nook-touch.js` (v8); small edits in `nook.js` (v7: the whim scheduler now asks the mind, save fields `cl` and `fs`) and `Lumi-Island.html`. Built with phones as the main device.
- **Touch zones:** the body is read as head, cheek, belly, hands, feet and back. A touch within about 34 px of her middle counts as a hit, so a fat finger or a small Lumi is not a miss.
- **Gestures:** slow drag = stroke (each zone reacts differently; belly rub escalates), quick back-and-forth = tickle, quick tap = pat, boop, cheek poke, high five or toe tap by zone, press and hold = hug (hearts, a squeeze every 2.4 s, a hug back once closeness is 2+), drag her upward = pick her up (feet dangle) and drop her on a corner and she walks there. Three quick pokes make her a statue; many make a playful huff, and one gentle stroke melts it ("...fine. Mmm."). Nothing is punishing.
- **Cuddle view (the mobile part):** touching her glides the camera to a close-up, folds the panel to its minimal bar and shows four big buttons (Pat, Rub, Hug, Tickle) as a plain alternative to every gesture. It eases back after about 9 s of quiet. Touch handling takes over only on her body in the Nook; Home petting is untouched; `touch-action:none` on the canvas already stopped page scrolling.
- **Mind:** moods (joy, energy, curiosity, affection, calm) become a label (happy, excited, playful, affectionate, curious, sleepy, calm, huffy); wants (peckish, drowsy, playful, cuddly) rise slowly to a ceiling and never punish; a memory of the last 12 events. 19 reaction pools with 2 to 4 faces/poses each, never repeating the last two and leaning toward ones that match her mood, plus a phrase pool per event.
- **Whims on her own** (every 5 to 14 s, weighted by mood and wants, never the same twice in a row): yawn, stretch, look around, wave, ask for a belly rub (closeness 1+), hum, peek at a corner, wiggle dance, sneeze, bring a gift (closeness 3+), doze off when very drowsy.
- **Closeness:** first-time moments ("First time: a hug") give xp, capped at 70 per session so it cannot be ground; levels at 20, 50, 100, 180, 300 xp (0 to 5), never decays; level-up gives a card and hearts. Saved in `SV.nk.cl` and `SV.nk.fs` (first-time list).
- **Speech bubble and babble:** short phrases in a bubble that follows her (text only, never stored), plus synthesised chirps per mood (hm, happy, giggle, aww, boop, wow, yawn, huff, hum), silent until Sound is on. Optional vibration on a hug, tickle or lift where the device has it and reduced motion is off.

**How tested (built-in browser, phone 375x812 and 812x375, real mouse tap plus synthetic touch pointer events):** a real tap on Lumi gave "First time: a pat", a bubble and the cuddle view; scripted stroke, tickle, hold-hug (800 ms), lift and drop (she went to the Kitchen), seven quick taps (huff) then melt, closeness level-up card, the four buttons; every reaction pool and every whim ran without errors (40 random whims, 19 pools); camera close-up, bubble and buttons in portrait and landscape. Found and fixed: lift never started during an upward drag (now vertical-dominant over 100 px), cuddle view was not close enough on phones, the action buttons were hidden inside the minimised panel (now their own bar), and in landscape Lumi sat behind the panel (camera target shifted). Test data was reset from the saved game afterwards.

**Not tested / needs a real device:** real multi-touch use (a second finger on the screen while stroking), how strokes feel under a thumb (thresholds: 64 px per stroke step, 100 px to lift, 450 ms to hug are first guesses), vibration, sound, reduced motion by eye, frame rate on a phone, tablet size, and the mood balance over a long session.
**Known gaps:** only the head, belly, cheek, hands and feet are distinguished (no tail or ears), strokes are not yet linked to the outfit she wears, the "askBelly" whim only asks (it does not wait for the rub), and the camera ease is a little slow in the test pane.

## Lumi's Nook, N2: feeding (2026-12-06)

**What changed (nothing committed):** new `design/prototype/js/nook-food.js` (v2); small edits in `nook-touch.js` (v9: in landscape the camera shifts further up while the food tray is open), `Lumi-Island.html`. Built phone-first.
- **Kitchen tray:** walking to the Kitchen (or its chip) opens a bottom tray with big food buttons (68 px), a tummy bar, a Back button and a one-line hint. The row scrolls sideways only (`touch-action:pan-x`), so dragging a food never scrolls the page. The camera glides to the cuddle close-up and the panel and action bar fold away.
- **Two ways to feed, both plain:** tap a food (it flies to her) or drag it up onto Lumi (a ghost follows the finger; she gets excited as it nears her mouth). Release anywhere else and nothing happens.
- **Foods (15, all drawn in code):** start with apple, berries, toast, soup, cookie, milk, lemon (sour), mint (cool). Unlocked by closeness: honey (2), pie (3); by play: fish (after a Cove catch), starfruit (after a Dragon World star); December only: ginger biscuit, cocoa, candy cane. An unlock gives a "New food" card.
- **Taste:** each save gets a random favourite and a food she dislikes (kept in `SV.nk.fav/dis`). Outcomes: love, yuck, sour, cool, warm, like, each with its own face and phrase chain (e.g. lemon: surprised, spooked, chew, giggle). A heart marks the favourite once she has tried it.
- **Eating:** food flies to her mouth, three chews (mouth animation), then the reaction. She is gently "full" above 85% tummy or straight after a big meal and politely says no ("Full! Maybe a game?"). Tummy empties slowly; the peckish want drops as she eats. First time for a food or a favourite gives closeness xp (shared 70/session cap).
- **Mind link:** feeding raises joy and calm, lowers peckish, and a new whim "rumble" (tummy) appears when she is hungry.
- **Save:** `SV.nk.fd` (tried counts), `fu` (unlocked), `fav`, `dis`, `fr` (favourite found), validated on load.

**How tested (built-in browser, `foodDebug`, phone 375x812 and landscape 812x375):** tray opens from the Kitchen; tap-feed; sequences for lemon, mint and toast (love); full-tummy decline; unlock card (Pumpkin pie, Candy cane since today is in December); favourite heart reveal; drag-to-feed with synthetic touch pointer events (ghost shows, Lumi gets excited when near, release on her feeds the cookie, ghost disappears). Landscape: the tray hid her lower half, so the camera now shifts further up (her face stays above the tray, tight but workable). No new console errors (old pane 404 only). Test data (closeness, foods, Dragon stars) reset from the saved game.

**Not tested / needs a real device:** how the drag feels under a thumb (14 px start threshold, 120 px "near" radius are first guesses), a real horizontal swipe on the food row, chew look at 60 fps, sound (muted by default), vibration, reduced motion by eye, frame rate on a phone, December unlock on a real date change (only today's date checked), tablet size.
**Known gaps:** the focus-snack link is not built; honey and pie stay hidden until closeness 2 and 3; no food spills or crumbs yet; fullness is not saved between visits.

## Lumi's Nook, N3: wardrobe and mirror (2026-12-06)

**What changed (nothing committed):** new `design/prototype/js/nook-wardrobe.js` (v6). Small edits: `wardrobe.js` (v2: six slots head, face, neck, body, back, feet; Nook-only items hidden from the Home panel), `avatar.js` (v4: body colour no longer breaks when the worn body item has no tint), `nook.js` (v8: outfit shell UVs wrap around her so patterns can have dots), `nook-touch.js` (v13: landscape camera for the Mirror tray), `Lumi-Island.html`. Same save key `SV.wd` as the Home wardrobe (additive only); the old jumper (`SV.nk.jm`) is migrated into an owned, worn "Striped Jumper".
- **Mirror tray:** walking to the Mirror opens a tray: six slot tabs (Head, Face, Neck, Outfit, Back, Shoes) with Back at the right, one scrolling row of 72 px item buttons (emoji icon, name, state). Tap an unowned piece to try it on (shown on Lumi at once, "Trying X, N stardust", Buy / Cancel); tap an owned piece to wear or take off. No timers, no real money; stardust only.
- **25 pieces total (23 new, all code-drawn):** Head: bunny ears, cat ears, big bow, flower crown, party hat, halo (plus the existing Christmas hats). Face: round specs, sunnies, heart specs, moustache. Neck: bow tie, bell collar, bandana. Back: fairy wings, backpack, hero cape. Shoes (Nook only, on her feet): sneakers, rain boots, slippers. Outfits as shells that squash and lean with her (Nook only): striped jumper (free), polka dress, blue hoodie, star pyjamas. Head, face, neck and back pieces also show on Home.
- **Reactions:** wearing something gives hearts, a hop, a "look at me" pose and a line per slot ("Is it straight?", "Jingle jingle!"); three or more slots worn gives "Fancy! Look at me!". First time wearing each piece is a closeness moment (shares the 70 xp/session cap). Hats still hide the Frost Crown.
- **Phone layout:** portrait: tray at the bottom as in the Kitchen; landscape: tray on the right 56%, camera shifted so Lumi stands whole on the left; the try bar overlays the tab row so the tray never grows.

**How tested (built-in browser, 375x812 and 812x375):** tray opens at the Mirror; try then buy bunny ears; bought and wore hearts, bow tie, wings, sneakers, dress together and reloaded (everything restored, Home panel shows only Home pieces); second set (halo, sunnies, bell, cape, boots, pyjamas) checked in close-up; landscape layout checked three times (tray first hid her, now side-by-side). Fixed along the way: avatar colour went black when a tint-less outfit was worn (two files set the body colour from `tint`), pieces did not appear after a reload (wardrobe was re-read before the new items existed), sunglasses sat behind her eyes. No new console errors. Test purchases and test closeness were reset from the saved game.

**Not tested / needs a real device:** tapping tabs and items with a thumb, horizontal swipe on the item row, how the wings and cape look when she turns, shoes during walking, frame rate with many pieces, reduced motion by eye, tablet size, sound.
**Known gaps:** the shell patterns are only visible on her lower half (the jumper's cut is low), no "found in other worlds" rare pieces and no colour/tint picker in the tray yet, no photo snap (diary comes in N8), Christmas pieces are listed all year (no seasonal gating), she does not yet have favourite colours or reacts to her reflection beyond the cheer.

## Lumi's Nook, N4: bath and sleep (2026-12-06)

**What changed (nothing committed):** new `design/prototype/js/nook-care.js` (v3); `nook-touch.js` (v14: landscape camera shift also for the care tray), `Lumi-Island.html`. No save changes (a bath and a nap are "first times" in the existing `SV.nk.fs`).
- **Bath (Bath corner opens a tray):** Hop in (she arcs into the tub), Scrub (rub her with a finger, or tap or hold Scrub; foam grows from 14 bubbles over her body, hat and beard, never over her face), Shower (tap or hold; a shower head on the wall, falling drops, foam shrinks, she sings), Towel (tap, hold or rub; sparkles), then Fresh and fluffy (hearts, joy and calm up, "First time: a bubble bath"), she hops out by herself. A thin progress bar shows each stage. Back at any time lets her climb out; "Wash again" is offered at the end. There is no way to fail or get it wrong; the stages can be done by gestures or by plain buttons.
- **Sleep (Bed corner opens a tray):** "Tuck in for a nap" hops her onto the bed, eyes closed, slow breathing and floating Zs (the existing nap), the room dims with a soft blue vignette, the camera turns to a side view, soft lullaby notes if Sound is on, a dream bubble every 10 to 14 s ("zzz... berries..."). Energy rises and drowsiness falls while she sleeps. She wakes by touching her (tap, stroke, tickle, hug), "Wake gently", leaving the Nook, or on her own after 75 s (50 s with reduced motion). A real nap (6 s or more) gives a "First time: a nap" moment, a little energy and calm and "Mmm... that was nice!"; a short one gives "Mm? Okay, I'm up." No bedtime, no timer, no guilt.
- **Accessibility and comfort:** reduced motion removes the jump arcs, foam wobble and halves the drops; sound is silent unless Sound is on; every action also has a plain button.

**How tested (built-in browser, 375x812 and 812x375):** a full bath through all four stages with gestures simulated by calls and the Shower held with real pointer events (hold progresses, she ends up back at her spot, y reset, "bath" recorded); sleep: nap, dimming, dream, wake by touch (tap), wake with the button, leave the Nook while asleep (she wakes at Home, dim and nap lock cleared); landscape for both trays (Lumi visible above the tray). Fixed along the way: leaving while asleep left her napping at Home with auto-nap locked off, the bed camera showed a wall edge (now a side angle), the dim was too heavy. No new console errors. Test closeness data reset.

**Not tested / needs a real device:** how rubbing her with a finger feels (the stroke steps feed the scrub), holding the buttons with a thumb, the lullaby by ear, the dim on a bright phone screen, reduced motion by eye, frame rate (about 14 foam spheres and 26 drops, small), tablet.
**Not built:** the "style" step (brush, bow), a real-clock daily rhythm (night drowsiness, morning stretch), a blanket that pulls up, sleeping on the rug when left alone, a lamp that dims the window sky, bath toys. Outfits and shoes stay on in the tub.

## Lumi's Nook, N5: toys and games (2026-12-06)

**What changed (nothing committed):** new `design/prototype/js/nook-play.js` (v3); `nook-touch.js` (v15, tray camera shift), `Lumi-Island.html`. New save field `SV.nk.pl` = `{rb, sb}` (best ball bumps, best star count), validated as small integers.
- **Play corner tray** (walk to Play or its chip): five big buttons: Ball, Catch stars, Duck, Blocks, Music box. Blocks unlock at closeness 1 and the Music box at 2 (shown locked with a lock; tapping says "Unlocks at closeness N").
- **Ball:** a red ball with a shadow bounces round a circle of floor (clear of the furniture). Tap anywhere on the floor to kick it that way; Lumi chases it with little hops and bumps it back (towards your last tap), "Boing!" "Got it!". "Kick it" button = plain alternative. Title shows the bump count; best is saved. No end, no score pressure; Stop leaves.
- **Catch the stars (30 s):** drag left and right anywhere on the scene to slide Lumi under falling gold stars; silly pink socks fall too (a "Boing!" and a surprised face, never a penalty). Sparkles and a tone on each catch, a result line at the end ("No stars, but that was fun!" or "N stars! A new best!"), hearts and a cheer.
- **Toys:** Duck (each Squeak! squashes it, giggles, a squeak tone; the sixth makes it her best friend), Blocks (stack five, then she pushes them over with a boing; they reset), Music box (wind it up: 12 soft notes, sparkles and little dance hops, lid opens). All three are "first time" closeness moments.
- **Behaviour:** the Nook whims pause during games; touch gestures on the scene are taken over only for Ball and Stars; Leaving the Nook or Stop clears everything. Sounds are silent unless Sound is on; reduced motion drops the hops and slows her chase.
- **Phone layout:** menu and toys use the same bottom tray as the Kitchen; in landscape the Ball and Stars tray moves to the right and the camera shifts so the scene is on the left.

**How tested (built-in browser, 375x812 and 812x375):** the page ran at only 1 to 2 fps this session (the pane was throttled), so the games were stepped with fixed 1/30 s calls to the per-frame code: ball (7 bumps in 8 s, stays in bounds, best saved), full 30 s star round (20 stars with a following hand, result and best saved, round ends), duck, blocks (stack, knock over, reset), music box (melody finishes); real clicks on the menu and Ball buttons and a synthetic floor tap (ball kicked); screenshots of stars (portrait), ball (landscape), duck. Found and fixed: the default Nook camera is too far for games (now a closer play camera), and in landscape the tray hid her (now a right-hand column). No new console errors. Test data reset.

**Not tested / needs a real device:** real-time feel and frame rate, dragging to move her with a thumb, whether tap-to-kick or flick feels better, star speed, sound, reduced motion by eye, tablet.
**Not built:** Hide and Seek, Memory pairs (socks), Dance challenge, Drawing wall, the other toys (kite, plush dragon, telescope), stickers for the diary (N8), toys unlocked by other worlds. The bundled ball and blocks in the corner are still just decoration.

## Lumi's Nook, N6: the Christmas nook (2026-12-06)

**What changed (nothing committed):** new `design/prototype/js/nook-xmas.js` (v3), `Lumi-Island.html`. New save field `SV.nk.xm` = `{o: 12 ornament slots (0 empty, 1 to 6 type), l: lights mode 0 to 2, gd: date of the last present, gn: presents opened}`, all validated on load.
- **When it shows:** December by the real date, or `?xmas=1` on the address (for testing out of season). Outside December the Window corner is the plain window seat and its hint says the tree comes back in December. No toggle yet (the plan's "Dress up for the season" link is not built).
- **The corner:** a small three-tier tree beside the window seat with a star on top that sways, 18 string lights that twinkle (steady with reduced motion), three wrapped presents, a red stocking hung on the bed headboard, and snow falling inside the round window (40 points kept inside the circle).
- **Tree tray** (Window corner): six ornaments (red, gold, blue, pink ball, star, bell), "Lumi helps" (she hangs one herself), Lights (twinkle, steady, off) and Present. Tapping an ornament puts it on a free slot with a pop and a line from Lumi; ornaments stay saved between visits; when the tree is full (12) she says so, hearts and "First time: a full tree". When full, more taps swap one at random.
- **Present:** one a day (by the device date). Lumi guesses, shakes the box, opens it: +3 stardust, stars and hearts, "First time: a Christmas present". The button then says Tomorrow.
- **Already in place from earlier steps:** gingerbread, cocoa and candy cane in the Kitchen (N2) and the Christmas hats, scarves and coats in the Mirror (N3), all December-gated or always available as before.
- **Phone layout:** portrait: the usual bottom tray, camera frames the tree and Lumi together. Landscape: the tray moves to the right and the camera shifts so the tree sits on the left.

**How tested (built-in browser, 375x812 and 812x375, about 47 fps this time):** tray opens from the Window corner; five ornaments hung, reload keeps all five and re-places them; Lumi-helps adds one; lights mode cycles; the present gives +3 stardust once, saves today's date and then reads Tomorrow; non-December simulated by faking the month (no tree, no stocking, tray does not open, hint changed); portrait and landscape screenshots; no new console errors. Test data (ornaments, stardust, closeness) reset.

**Not tested / needs a real device:** how the tree and Lumi frame on other phones (the camera is a fixed guess), the snow and lights by eye on a phone, sound, reduced motion by eye, a real day change for the present, tablet.
**Not built:** dragging ornaments from a box (tap only), tying the lights to the radio, a snow globe and jingle bells, a Santa's Workshop gift, a stocking you can open, daily gift reuse of the Advent calendar's own state, a season toggle. Presents under the tree do not change after you open one.

**Decision (2026-12-06):** N7 (voice, "say something to Lumi", optional mic level) is skipped for now at the user's request. Babble chirps from N1 stay as they are. Revisit later if wanted; the mic mode stays deferred.

## Island signs: floating place names on the home island (2026-12-06)

**Why:** on the home island it was not obvious where to go to reach each world; only a Sky Boat and a few unlabelled landmarks existed.
**What changed (nothing committed):** new `design/prototype/js/signs.js` (v2), `Lumi-Island.html`.
- Four small floating name pills over the places you can go: Book World (its gate), Music World (its gate), Lumi's Nook (the round door) and the Sky Boat with "All other worlds" (the boat opens the World Map, which reaches Cove, Stilt Village, Little Planet, Pond Planet and Dragon World). A little tail points at the place.
- Tapping or clicking a pill does exactly what tapping the place does (Lumi walks there and goes in, or the map opens). They are real buttons: keyboard focus and screen-reader names ("Go to Book World").
- They follow the 3D spot every frame and bob a little (no bob with reduced motion). They hide when Lumi is in another world or the Nook, when the Menu, World Map, tour, focus session or a boss fight is on screen, when a place is behind the camera or off-screen, and fade back afterwards.
**How tested (built-in browser):** phone 375x812 and desktop: pills appear in the right places; a real click on the Sky Boat pill opened the World Map, pills hid while the map was open and came back when it closed. No new console errors.
**Not tested / needs a real device:** how crowded they look on small phones when the camera is zoomed far out (they sit close to the island in the overview), tapping a pill with a thumb while Lumi walks, tablet size.
**Known gaps:** Frozen Village is still reached by its existing bottom-bar button, not a label; a sign cannot be turned off (it would need a setting); the other five worlds are not labelled on the island because they all go through the boat.

## Island bridges and cleaner place tags (2026-12-06)

**Why:** the first set of floating name pills (above) looked crowded, and the five worlds behind the Sky Boat had no visible way in. The user asked for cleaner labels and for bridges like the Frozen Village's.
**What changed (nothing committed):** new `design/prototype/js/bridges.js` (v1), rewritten `design/prototype/js/signs.js` (v3), `Lumi-Island.html`.
- Five short glowing bridges leave the rim of the home island, each ending at a small floating islet with a prop for its world: Dockside Cove (boat), Stilt Village (stilt house), Pond Planet (pond and sheep), Dragon World (volcano), Little Planet (tiny planet). Each bridge uses its own stones (shells, planks, lily pads, ember rocks, leaves) that pulse softly; islets bob (not with reduced motion).
- Tapping an islet (or its tag) makes Lumi hop along the stones and step into that world through the world's normal gate. From inside a world the same call just goes there. If a gate refuses (focus session, boss fight), a watchdog walks her back to the island instead of leaving her on the islet.
- Tags are now small, flat and translucent with no tail or subtitle: Books, Music, Nook, World map, plus one per islet. An islet whose position is off-screen keeps its tag at the screen edge with a small arrow. Tags still hide when another screen, the tour, focus mode, a boss fight or the Nook is up. The boat is renamed "World map".
**How tested (built-in browser, 375x812):** islets, stones and tags render and no longer collide; Little Planet and Stilt Village crossed by the real route and entered; Pond Planet entered by a real tap on its islet; exits from Little Planet, Stilt Village and Pond Planet returned to Home; 5 islet tap targets registered. No new console errors (the one 404 predates this).
**Not tested / needs a real device:** the focus/boss refusal path by eye, edge-arrow tags on other phone sizes, thumb accuracy on small islets, tablet, reduced motion by eye. Frozen Village keeps its own existing bridge.
**Known gaps:** leaving a world still drops Lumi at the island's south side rather than at her bridge; islets sit near the camera's edge on tall phones.

## N8: Lumi's diary, keepsakes and closeness decor (2026-12-06)

**What changed (nothing committed):** new `design/prototype/js/nook-diary.js` (v3); `nook-mind.js` (v2: the saved "firsts" list now allows ids up to 31 characters; before, `food-gingerbread` and similar were dropped on reload); `nook-touch.js` (v17: camera makes room for the diary tray); `Lumi-Island.html`.
- **Diary button** in the Nook header opens a tray with three tabs. **Pages:** each first-time moment written in her words, newest first, plus the closeness hearts. **Keepsakes:** one small souvenir per world visited (fish from Dockside Cove, lantern from Stilt Village, clover from Little Planet, wool tuft from Pond Planet, dragon scale, song note, bookmark, snowflake). **Notes:** 24 warm milestones, ticked when done, no streaks, no timers.
- **Keepsake shelves:** two wall shelves beside the round window. Worlds already visited (`SV.wm.seen`) are brought home one at a time when Lumi steps into the Nook ("I brought a wool tuft from Pond Planet!"), with a pop-in, a first-time diary line and a little closeness gain. Several waiting keepsakes arrive a few seconds apart.
- **Closeness decor:** bunting across the wall from level 2, a glowing star lamp from level 4.
- Opening any other tray closes the diary and the other way round; leaving the Nook closes it.
**How tested (built-in browser, 375x812 and 812x375):** keepsakes arrived on entering the Nook (4 delivered in turn), shelves and bunting visible, three tabs render, closeness 4 showed the lamp flag, Back returns to the Nook bar, portrait and landscape screenshots show Lumi clear of the tray. No new errors. Test data (closeness, keepsakes, diary, visited worlds) reset.
**Not tested / needs a real device:** how the shelves read on other phones, the Frozen Village keepsake (the home page never records that visit, so the snowflake stays locked for now), real milestone progress over days.
**Not built:** the photo-snap button (would need to store images), placing keepsakes anywhere other than their shelf slot, wallpaper and rug choices.

## N9: QA and polish pass over the Nook, bridges and tags (2026-12-06)

**What was checked:** syntax of every Nook, bridge and sign file; duplicate global names across the Nook files (none); every tray (Kitchen, Wardrobe, Bath/Bed, Toys, Tree, Diary) opened, closed, and checked for "only one open at a time"; leaving the Nook with a tray open; entering a world through a bridge, exiting, and coming back to the Nook; save size; frame rate; accessible names.
**Bugs found and fixed (nothing committed):**
- Only some trays closed the others when opened, so two could be open at once. Now opening any tray closes every other one (`nook-diary.js` v7).
- Escape: the page-wide Escape opens the Menu, so with a tray open Escape did nothing useful (and the Nook's own Escape-to-leave has never fired because of this). Now Escape closes the open tray and keeps the Menu shut; with no tray open it still opens the Menu as before.
- The Bath/Bed tray had no accessible name (`nook-care.js` v4).
- On a wide, short window the edge-clamped island tags piled on top of each other. `signs.js` v5 now spreads tags that land in the same row (they can wrap to a second row).
**Measured (built-in browser, 375x812 and a wide desktop pane):** about 61 fps inside the Nook and on the home island with all five bridges; saved progress about 2 KB; no unnamed buttons, no touch targets under 36 px in the Nook trays; no new console errors (the one 404 is the preview pane's own stylesheet).
**Not tested / needs a real device:** frame rate on a real phone, reduced motion by eye, screen-reader pass, Escape with a physical keyboard, tablet, a day-long play session for the whims and milestones.
**Known gaps:** when tags are spread they can sit a little away from their door and, on wide short windows, near the Feelings button; leaving a world still lands Lumi on the island's south side; the Frozen Village keepsake cannot unlock yet; N7 (voice) stays skipped.

## Final usability pass before publishing (2026-12-06)

**How it was done:** a first-time visitor on a fresh save (375x812), a returning visitor, a wide desktop pane, keyboard-only (Tab, Enter), every world's exit buttons listed, the map, Menu and bridges walked. Nothing committed.
**Friction found and fixed**
- *High:* the bottom-bar button read just "Village" on phones, easy to mistake for Stilt Village. It now reads "❄ Frozen" (screen readers: "Go to the Frozen Village"). (`ux3.js`)
- *High:* the Frozen Village was the one place missing from the World Map, and a world's "Worlds" button could not reach it. It is now a map card, ticks "visited", and unlocks the snowflake keepsake. First arrival shows one line explaining the move buttons. (`ux3.js`)
- *High:* the home camera ignored the islets, so on phones the top ones sat under the title and the labels crowded the island. The home view now fits the bridges and islets, with room for the title and bottom bar. (`explore.js` v5)
- *High:* labels on the home island overlapped each other. Door labels now stack downward, islet labels spread sideways. (`signs.js` v6)
- *Medium:* brief messages ("Next: Catch a falling star...") were cut off by the Explore and Feelings buttons; they now sit above. (`ux3.js`)
- *Medium:* coming back from a world you entered by its bridge dropped Lumi at the island's south edge. She now steps out at that bridge. Entering from the map still returns her to the south spot. (`bridges.js` v3)
- *Medium:* desktop mouse gave no sign what was tappable. Hovering an islet, the boat, a door or any object now shows a pointer cursor and its name. (`ux3.js`)
- Earlier in the day: trays close each other, Escape closes a tray, the Bath/Bed tray got a name (N9).
**Checked and fine:** every world has a "Worlds" button and a "Leave/Home" button; Menu has Recentre and Reset view for anyone lost; keyboard Tab reaches the place labels with a visible outline and Enter walks Lumi in; Frozen Village round trip from the map works; the first-visit welcome and Make-your-Lumi sheet can be skipped.
**Remaining limits (not fixed)**
- On wide, short windows (about 800x540) the two bottom islets (Cove, Stilt Village) sit behind the bottom bar; their labels still show with an arrow and work. Taller windows are fine.
- Esc in the worlds opens the Menu (it never left a world). It is consistent, so left alone.
- The first-visit "Make your Lumi" sheet opens straight after the welcome; it can be skipped but is a lot for a first minute.
- Not tested on real devices: thumb comfort of the small islet labels, other phone sizes, tablet, screen readers, reduced motion by eye, performance on a mid-range phone.

### Follow-up to the usability pass: the remaining limits (2026-12-06)
- **Bottom islets hidden on wide, short windows: fixed.** The home view was being fitted before the bridges existed, so the new framing never applied on load. `ux3.js` v5 now re-fits once everything is loaded, and `explore.js` v9 fits a ring just inside the islets (a little further out on tall phones). Checked at 800x540 and 375x812: all five islets and their labels are on screen and clear of the bottom bar. Cost: the island is a bit smaller in the first view; pinch or scroll to zoom.
- **"Make your Lumi" sheet no longer pops up by itself** after the welcome (`avatar.js` v5). A short tip points to Menu, then My Lumi; the sheet still opens from there, from the Explore list and from the barn.
- **Esc in a world left as is:** it opens the Menu everywhere, which is consistent, and every world has a visible Leave button.
- Fresh-save first run at 800x540 checked after the change; test data reset; no console errors.

### Icons instead of names on the island (2026-12-07)
After the first real-phone look (screenshot from the deployed site) the name tags made the home island too busy. `signs.js` v7: every place tag is now a small round icon (book, music note, sofa, sailboat, rod, house, sheep, dragon, globe). The name stays as the screen-reader label and the desktop hover tooltip; edge arrows still show for off-screen islets. Checked at 375x812: the island reads clearly. Not checked: whether the icons alone are clear enough to first-time visitors (the World Map and the contextual "Cross to ..." button still carry full names).

### Quieter island: names only when needed (2026-12-07)
The all-icons version was still too busy on a real phone and a wide window. A short search (map-label and game-UI declutter guidance: hide by default, reveal on proximity, hover or zoom, minimal markers for secondary items, nudge colliding labels) led to `signs.js` v10:
- The four island doors (Books, Music, Nook, World map) show nothing until Lumi walks close or the mouse is over them; the 3D landmarks already say what they are.
- The five bridge islets keep one small round icon each. Names show for about 8 s at the start of a visit, then only for the islet Lumi is near, the one under the mouse, or one with keyboard focus.
- Off-screen islets stick to the screen edge with an arrow. The old limits were wrong (they counted the bottom bar twice), which pinned tags inside the island; fixed.
- Hidden tags stay reachable by keyboard and appear on focus. Checked at 375x812 (names show first, then calm). Not checked: whether first-time visitors work out the icons, real phone, tablet.

## World guides and zoom fix (prototype)
- **Zoom glitch:** place tags that are off-screen are now hidden instead of pinned to the screen edge, so zooming in no longer leaves floating icons (`signs.js` v11).
- **World guides:** new `wguide.js` (v3). The first time Lumi enters a world (Music, Books, Cove, Stilt, Pond Planet, Dragon Roost, Nook, Frozen Village) a small "How this place works" card with three steps appears after about 2 seconds, with a "Got it" button. Seen guides are saved in `SV.wm.gd`. It replaces the old arrival toast, waits for the welcome screen, tour and Menu, closes with Escape, and sits above the HUD chips.
- **Menu:** "Guide for this place" reopens the guide for the current world (or the home island) at any time.
- **Testing:** checked on phone-portrait emulation (card shows, "Got it" and Escape close it, Menu not left open, no overlap with chips; zoomed out, no stray tags). Not yet tested on a real phone or in landscape.

## Support note (prototype)
- New `support.js` (v1): every 2 minutes of on-screen play a card asks the player to support the maker by mobile money (Kenya from 50 KES, Uganda from 3,000 UGX), with a Copy button per number and "Maybe later" (or Escape). No payment happens in the page.
- It waits while a menu, map, guide card, welcome screen, focus/break timer, tour, fight, flight or bridge crossing is active.
- Tested on phone-portrait emulation: appears, closes, stays closed until the next interval, holds while the Menu is open. Copy buttons and a real phone not yet tested.

## Layout fixes for phone and PC (prototype)
- **Sideways slide (real phone, Music World):** a panel header was wider than the screen, and focusing one of its buttons scrolled the scene sideways. Panel headers now wrap, the stage is clipped and stray scroll is reset (`layout.js`).
- **Also fixed:** smaller "Fly home" ring; Explore/Feelings chips clear the star counters; on phones the short message shows as a top banner; shorter Music World panel on sideways phones (arrow pad was off-screen) and short PC windows; action button sits above an open world panel; support card stays above the dock in landscape.
- **Testing:** emulated 360x680, 800x360, about 801x537 and 1280x720 (not every world re-run at every size after the last edits); popups checked at 360x680 and 800x360. Not yet tested on a real phone.

## Release 1.1.0 (7 Dec 2026)
- `VERSION` in `lumi/config.py` and `AppVersion` in `installer/LumiIsland.iss` set to 1.1.0. The README's hash example names the new file.
- Built with PyInstaller 6.22.3 (185 MB folder) and Inno Setup: `LumiIsland-Setup-1.1.0.exe`, SHA-256 `eefde72b645e1ba0008c8f15db156169932200a649958c455cea992fb4ee910e`. Published as GitHub release v1.1.0 (marked latest), tagged on this branch.
- Includes everything since 1.0: AI setup, focus beside agents, the companion features, reminders, and the island flash fixes.
- **Tested:** the built `LumiIsland.exe` launched 20 times while the top of the screen was recorded: no light frames, and it was still running each time. The island and Lumi drew correctly over a bright background.
- **Not tested:** running the Setup.exe itself (it would upgrade the copy of Lumi already installed and running on this PC), a clean PC, and Windows 10.

## Support Lumi: mobile money (8 Dec 2026)
- **GitHub:** `.github/FUNDING.yml` adds a Sponsor button (custom link only, since GitHub takes links, not numbers). It points to a new **Support Lumi** section in the README, which gives the Kenya (M-Pesa, from 50 KES) and Uganda (Mobile Money, from 3,000 UGX) numbers, each in its own code block so GitHub shows a copy button. A line under the download link points to it.
- **Release notes:** v1.1.0 on GitHub now ends with the same Support section.
- **App:** Settings > About has a Support Lumi card with both numbers and a Copy button each. Copying goes through `SettingsAPI.copy_support_number(country)`, which only copies one of the two fixed numbers in `SUPPORT_NUMBERS` (`lumi/api.py`). The clipboard code is shared with `copy_agent_resume` through `_copy_to_clipboard`.
- **Why not the browser clipboard:** `navigator.clipboard` refused in the browser test, so the copy goes through Python instead.
- **Tested:** the About page in a browser (layout, both rows). The method from Python (right number copied, unknown country refused). In the real app from source: the Settings window opened, Copy was clicked through the page, it showed "Copied +254707582239", and the Windows clipboard held that number.
- **Not yet in an installer:** the Settings card ships with the next release; 1.1.0's installer doesn't have it. The Sponsor button and README section show once this branch is merged to `main`.
- The numbers are public on GitHub, so they may attract spam or scam calls. An M-Pesa Till number would avoid that.

## Licence owner and brand note (8 Dec 2026)
- `LICENSE`: the copyright holder is now "Jeremy Kasule" instead of "Lumi Island contributors". The licence stays MIT.
- `README.md`: a new **License** section. The code is MIT. The name Lumi Island, the Lumi character and its artwork (logo, icon, skins, images in `design/`) are excluded, with all rights reserved, and forks are asked to use a different name and look.
- **Limit:** copies of 1.0 and 1.1 already published had no such exclusion. The note applies from this commit on.

## Release 1.1.1 (8 Dec 2026)
- Adds the Support Lumi card in Settings > About to the installer, and includes the LICENSE update. `VERSION` and `AppVersion` set to 1.1.1, and the README's hash example names the new file.
- `LumiIsland-Setup-1.1.1.exe`, SHA-256 `f32b9c5b5a89d850f02c9e011b1025e38f8c4628d298c5e1cdc80d86cad95221`. Published as GitHub release v1.1.1 (latest); 1.1.0 stays up as the previous release.
- **Tested:** the bundled code was read back from the built exe: `lumi.api` has `copy_support_number` and the numbers, `lumi.config` has 1.1.1, and `lumi.window` has both flash fixes. The bundled `settings.js` calls the copy method. The built `LumiIsland.exe` launched 10 times while the screen was recorded: no light frames, and it was still running each time.
- **Not tested:** clicking Copy inside the built exe itself (it was tested in the app run from source), and running the Setup.exe (it would upgrade the copy installed on this PC).

## Backlog item 1: Claude Code permission requests (8 Dec 2026)
- **Feature:** an off-by-default Settings switch previews the exact `~/.claude/settings.json` change. Enabling backs up the prior file, then adds a `PermissionRequest` command hook while preserving other settings and hooks. A changed settings file requires a fresh preview.
- **Island:** pending requests show the tool name, working folder, and full JSON input with Allow once and Deny buttons. The prompt stays open until answered or expired; Esc denies. Several requests queue in arrival order.
- **Bridge:** `lumi/permissions.py` hosts an authenticated loopback endpoint only while enabled. The hook process exits without a decision if Lumi is closed or disabled, so Claude Code resumes its own permission flow. A pending request expires after 110 seconds; the configured hook timeout is 120 seconds. The bridge releases waiters when Lumi quits.
- **Tested:** Python compilation; `node --check` on both changed UI scripts; `git diff --check`; four Python tests covering settings preservation and backup, stale preview, allow/deny hook JSON, closed/disabled/shutdown behavior, and stdin/stdout pipes in a Windows GUI subsystem process.
- **Not tested:** a live Claude Code permission request or the real pywebview window. The source Python environment lacks `webview`. The user's `~/.claude/settings.json` has not been changed and the feature remains off on this PC.


## Agent usage meter (8 Dec 2026)
- User selected item 8 from Claude’s added ideas. Settings > General now has Refresh usage: remaining percentages, reset times, snapshot timestamps, and an older-snapshot label after five minutes. At 10% remaining or less it suggests updating HANDOFF.md before switching agents. It never edits the handoff automatically.
- Codex: reads at most 512 KB from each of the 20 most recently modified session logs and chooses the newest token_count rate-limit event. It does not query an API or read credentials. Percentages are reported allowance, never inferred from token counts.
- Claude Code: optional `island7.py --claude-usage-statusline` receives the documented status-line JSON and saves only the five-hour and seven-day allowance fields to claude-usage.json. Settings offers a setup snippet; users must back up and merge it into their Claude settings. Existing status-line commands are not changed automatically.
- Missing, malformed and expired windows show as unavailable. No background polling; refresh is explicit. Times render in the user’s local timezone. Snapshots can lag actual account usage or refer to an earlier login.
- Tested: seven Python tests pass (usage validation, zero usage, newest event, privacy, low allowance, and existing permission tests); JS syntax and Python compilation checks. Real local Codex snapshot read in 0.311 seconds and contained both windows.
- Not tested: real pywebview Settings UI (webview missing), Claude collector during a live Claude session, installer build. No external settings changed. Smoothness investigation found no running Lumi/Python process to measure; CPU/paint/scaling checks remain pending.
- References checked: https://code.claude.com/docs/en/statusline and https://github.com/openai/codex/blob/main/codex-rs/app-server/README.md .


## Lumi 2.0: preserve the cute look (8 Dec 2026)
- User found the new face weird. Restored full dark rounded neutral eyes and softer neutral body shading; removed everyday eyebrows and the neutral mouth. Shrunk expression mouths and removed the curved smile while the mouth is open.
- Character behavior and animation timing remain in the existing app. No new rendering dependency.
- Tested: JavaScript syntax, three character behavior tests and git diff whitespace check. Full visual acceptance and broader 2.0 QA remain pending.


## Lumi 2.0: expression and transition polish (8 Dec 2026)
- Corrected a conflict between the original sleepy style and the new rig: sleepy now has half-lidded open eyes; actual sleep keeps closed lids. Affectionate uses the original happy eye arcs. Smiles and open mouths no longer draw over each other. No permanent eyebrows or stronger grey/plastic shading were reintroduced.
- Waking yields to new chat activity, and listening can interrupt a reaction. Existing gestures, skins, voice mouth, preferences and friendship progression remain integrated with the current app. No new production dependencies.
- Native hit paint now stays inside a conservative common area while the island resizes. It includes an 8% safety margin around the existing spring’s 7% overshoot/undershoot. Lumi’s moving hit paint waits until it arrives. Full clickable bounds return on settling; controls outside the common area are briefly unavailable during the resize.
- Resolved the failed resize test: normal pointer-leave handling started collapsing the dashboard while the assertion ran. The QA test now holds the panel open and waits on transition state, then verifies full width/height. This does not change production auto-close behavior.
- Tested: six Node tests; seven Python tests; Python compilation and four JS syntax checks; git diff whitespace check. Real native WebView checks cover 23 poses, corrected sleepy/smile/affectionate styles, waking interruption, voice handoff, reduced motion, five skins at 60px, CSS zoom 100/125/150%, and restored full hit bounds after resizing. The current runtime reported devicePixelRatio 1.5.
- Remaining: CSS zoom checks do not verify moving between physical monitors, OS scaling changes, a top taskbar or system sleep/wake. Live music access is denied in the QA sandbox. No installer build or release. Actual-screenshot review of all final poses is still limited; the user’s cute-look direction remains the acceptance baseline.
- QA tools: tests/run_character.py runs the actual app with disposable local preferences and avoids registering a global shortcut. tests/verify_character_native.py checks its live WebView. tests/profile_character.py samples the QA process tree’s CPU, RSS and native paint durations; data stays in .runtime/character-qa.
- Performance evidence: native expansion paint count was 20 in both optimized 3-second samples, versus 52 initially. CPU varied about 62–132% of one core and paint p95 49–161 ms; final sample idle CPU 27%, dancing 13%, hidden 0%, process-tree RSS about 468–514 MiB. These short instrumented samples establish fewer paint requests, not stable CPU or latency improvement. Sustained performance QA remains open.


## Local release 1.2.0 build (started 9 Dec, completed 10 Dec 2026)
- User requested a release file and selected version 1.2.0. Updated lumi/config.py, installer version and README hash example. Latest published release remains 1.1.1; this request does not publish or install anything.
- Added installer/build_release.py to use local .runtime dependencies and keep PyInstaller caches/build output inside the repo. App output is dist/release-1.2.0/LumiIsland; Inno Setup reads this versioned folder.
- Pre-build checks: 20 Python tests and six character Node tests pass; Python compilation, JS syntax and whitespace checks pass. PyInstaller 6.22.3 and Inno Setup 6 are being used.
- Completed: `installer/Output/LumiIsland-Setup-1.2.0.exe`, 64,362,777 bytes. SHA-256 `4e9f50ddcef1ee94bc97b5974a5e0a37f24347bb6cc02fed79f26f82f7a90a65`. Notes and checksum are in the same folder. PyInstaller and Inno Setup builds succeeded; installer ProductVersion is 1.2.0.
- Packaged validation: required modules/version present, all bundled UI files match source, actual frozen permission hook exits promptly when Lumi is closed and returns a live Deny decision, usage collector prints remaining allowance and saves its snapshot. These used disposable repository-local APPDATA; normal user settings were untouched.
- Build isolation: the first analysis picked up optional ML libraries from the developer's global Python environment. The builder now uses the local .runtime dependency set and excludes unused Torch/TensorFlow/Transformers integrations. No production ML feature was removed.
- Not tested: running the Setup.exe, normal bundled GUI startup or a clean PC. The existing installed app was not upgraded, and no commit, release publication or signing occurred. Live-device acceptance limits from the preceding sections remain.

## Review of Codex's 1.2.0 work: non-English text in the Claude hook (10 Dec 2026)
- **Bug:** the packaged hook (and source runs on Python 3.13) read Claude Code's UTF-8 in the Windows ANSI code page. Accents and symbols showed garbled on the island, and answers to a question went back garbled. Reproduced with the built 1.2.0 exe.
- **Fix:** `read_utf8` in `lumi/permissions.py` reads the bytes and decodes them; the usage collector (`lumi/usage.py`) uses it too.
- **Tested:** new test in `tests/test_permissions.py`; 21 Python tests pass. A non-ASCII question and answer round-tripped through source (3.13) and the rebuilt exe. `tests/verify_packaged_release.py` passes. No live Claude Code request yet.
- **Still open:** turning Allow/Deny off leaves Lumi's hook in `~/.claude/settings.json`, and uninstalling leaves it pointing at a missing exe. There is no "remove" action yet.

## Allow/Deny removal and feature tests (10 Dec 2026)
- **Removal:** turning the setting off offers to take Lumi's entry out of Claude Code's settings (same preview and backup as enabling); a Remove button stays if you keep it. The uninstaller runs `--remove-claude-hook`, which removes only that copy's entries (and its usage status line).
- **Fixes:** CRLF settings files were always refused as "changed since the preview"; ticked answers were cleared when another request arrived; weekly Codex usage showed as "168 hours".
- **Tested:** see the HANDOFF.md log of the same date. Real Claude Code requests, AI, microphone, capture, selection, Outlook and launch actions are still untested, and the installer has not been run.

## Island quick actions and Tools panel redesign (10 Dec 2026)
- **Island:** one action card (`ui/island-actions.js`) for selected text (Ctrl+Alt+L), dictation (Ctrl+Alt+D), a dropped file, agent limits (`usage` in the command bar) and the next Outlook meeting (`meeting`). It waits until closed or Esc; an agent permission request takes priority. The page reaches only a fixed list of Tools methods (`IslandAPI.quick`).
- **Panel:** `ui/toolbox.html` and `toolbox.css` rebuilt in the island's style: Ask, Plan, Launch, Agents; shorter explanations.
- **Tested (native window, throwaway data):** each card's buttons are reachable, card stays until Esc, dictation insert with no target explains why, usage meters, dropped file, panel tabs; existing character, Tools and permission checks; 23 Python and 6 Node tests. AI answers and meetings used stand-in data.
- **Not tested:** real hotkeys, microphone, AI reply, Outlook, inserting into another app.

## Fewer first-run pop-ups (10 Dec 2026)
- **Why:** a student-style walkthrough found a new offer on nearly every panel.
- **Changed:** removed the per-panel guide offers, the "play with me" offer and the sounds question. The four-step welcome and the one-time AI setup offer (only when no AI is set up) remain; guides and sounds are found under Guides and Settings. Settings rows now wrap, fixing the API key explanation squeezed to one word per line.
- **Tested:** fresh throwaway profile: no offer after the welcome on dashboard, menu, command bar, chat, focus, or 65 s idle; AI and General settings screenshots. 23 Python and 6 Node tests. The AI offer itself was not seen (a key is saved on this PC).
- **Not released:** published 1.2.0 does not include this.

## Deadline countdown for students (10 Dec 2026)
- **Added:** `lumi/deadlines.py` (saved in `deadlines.json`), `due ...` in the command bar, a Deadlines page in Tools, a countdown on the resting island (only when nothing live is showing) and a card with Mark done. Overdue ones stay up to 7 days.
- **Tested (real window, throwaway data):** add by command and in Tools, nearest first, mark done, dashboard still opens on click, countdown clears and survives a page reload. 4 new unit tests for day wording, saving and a damaged file; existing Python, Node and native checks.
- **Not done:** no notification on the day, no time of day. Not released.

## Quiz me from notes (10 Dec 2026)
- **Added:** `lumi/quiz.py` (asks for and checks the AI's questions, shuffles answers) and a quiz card in the island, from the quick note, the `quiz` command, a dropped file, or pasted text in Tools. Nothing is sent before Start. Scores are not saved.
- **Tested:** one live Gemini request on a made-up note gave 5 questions; answered through to the score; try again, short note, command, file card, Tools button, long answers. 2 new unit tests.
- **Not tested:** Claude, OpenAI or local models; non-English notes; PDFs of real lecture notes. Not released.

## Offline recall cards and a card after Focus (10 Dec 2026)
- **Why:** an API key confuses students, and Gemini's API terms require users to be 18 or over.
- **Added:** `lumi/cards.py` (cards from definitions, headings and sentences; saved in `cards.json`; missed ones due next day, known ones after 1, 3, 7, 14, 30 days; Remove hides a card). Quiz me now offers Recall cards first; AI questions appear only when AI is set up. A finished Focus session asks one due card before the break offer.
- **Tested (real window, throwaway data):** a session with knew, missed, remove and retry; saved cards with an empty note; a real 1-minute Focus, Skip, Esc, and no cards. 6 new unit tests.
- **Not tested:** real lecture notes and PDFs (card quality depends on how they are laid out). No setting to turn the after-Focus card off. Not released.

## One Lumi window with picture pages (10 Dec 2026)
- **Why:** the user asked for Tools and Settings combined, with a better look and pictures of Lumi in different scenes.
- **Added:** one window with a page list (Home; Study and plan; Ask Lumi; Get going; Your Lumi; Settings), a Home page with picture tiles, a scene at the top of every page, light and dark themes. 17 SVG scenes in `ui/art/`, all original Lumi artwork generated by `design/make_scenes.py`; the user's reference images guided the style only. The island menu's Tools opens Home, Settings opens General.
- **Tested (real window, throwaway data):** every page and its picture; no sideways scroll, also at a narrow width; Home tile; a switch saves; island opens AI, General, Deadlines, Home and Text; close and reopen on a page; no page errors; native Tools check; 35 unit tests.
- **Not tested:** the packaged installer; file picker, screenshot capture and microphone from the new window; light theme in the real window. Not released.

## Spacing fixes, Google Meet and unread Gmail (10 Dec 2026)
- **Why:** the user reported wasted space (the skin picker) and asked for Google Meet and email.
- **Fixed:** skin picker rows stretched far too tall; large empty margins in a maximised window (pages now up to 1120px, pictures drawn wider); short fields stretched across the window; gaps on Home; guide text touching its card edge.
- **Added:** Meetings reads the Google Calendar "Secret address in iCal format" (repeating events, Meet/Zoom/Teams links; used instead of classic Outlook once connected). Email page, `email` command and island card show sender and subject of unread Gmail, read only, with an app password. Secrets in Windows Credential Manager; nothing goes to AI.
- **Tested:** made-up calendar and inbox (6 unit tests; real window: refuse wrong input, connect, list, join buttons, island cards, disconnect); every page at narrow, default and maximised sizes; native Tools check.
- **Not tested:** a real Google account; installer. App passwords do not work for school or work accounts. Not released.

## Snacks and daily check-in (11 Dec 2026)
- **Snacks:** a finished focus session of 15+ minutes leaves a strawberry (45+: cake) beside Lumi. Click it or drag it onto Lumi. One waits at a time; Lumi never gets hungry.
- **Check-in:** once a day, in a quiet moment, "How's today going?" with three faces. Not during focus, full screen, tours or on the first day. Only the date asked is saved. "Rough" stops Lumi's antics for two hours.
- Both have a switch in Settings. Files: `ui/lumi-care.js`, small additions to the island, config, API and Settings; `tests/test_care.py`.
- **Tested:** native window checks of both (clicks, drag, once a day, quiet rules, switches), a real one-minute session earning nothing, 43 Python and 6 Node tests. A finished 15-minute session was tested in Python only; dragging was simulated.

## Island redesign (11 Dec 2026)
- Small island: a little Lumi on the left, big coloured figure on the right; outline in the activity's colour (focus amber, break green, music violet, agent blue).
- Running focus: Lumi, large countdown, bar, new **Pause/Resume** and Stop. Paused time is not counted or logged.
- Dashboard: today's focus time (or time left) and round Focus, Note, Agents buttons; memory, battery and network moved behind the battery button. Guide text updated.
- **Tested:** native checks of dashboard, focus pause/resume/stop, music outline, plus the earlier character, Tools and approval checks; 44 Python tests. Agent pill not pictured. The approval run failed once because the previous test window was still closing; it passed on retry.

## Lumi's room as the home page (11 Dec 2026)
- The window's home is now the world's 3D room, Lumi's Nook, copied into `ui/room/` by `python design/make_room.py` (run it again after changing the prototype). The page forbids all network connections; the online music room settings, recordings and tour videos are left out.
- Around it: today's energy (3 focus rounds), Focus 25 min, Ask, Plan, Wardrobe, and "Everything else" for the page list; the old tiles are below the room.
- Progress (food, wardrobe, diary, stars) is saved in `room.json` beside the settings, because the window's own storage is cleared on closing. Each finished focus session earns 5 stars.
- **Tested:** native window: room opens, five corners open their menus, no outside requests and a fetch is blocked, progress and stars survive leaving the page and restarting; Tools checks; 46 Python tests. Not tested: the packaged installer, a weak graphics card, touching/dragging in the room.


## Launch prep for 1.3.0 (11 Dec 2026)

- **Changes:** version 1.3.0; PRIVACY.md, TERMS.md, SECURITY.md, SUPPORT.md, CONTRIBUTING.md; About page data note rewritten to list every outside service; policy buttons on About and Support (`SettingsAPI.open_doc`, fixed addresses); gift wording on Support; README links; duplicate CSP `frame-src` removed; `design/FUNDING-PLAN.md` template; `design/LAUNCH-AUDIT.md`.
- **Testing:** unit tests incl. new `tests/test_docs.py` pass; Node tests pass; native character, Tools, About links and room checks pass with throwaway data. Installer build: see LAUNCH-AUDIT.md.

## Launch campaign videos (11 Dec 2026)

- **Changes:** new `video/launch13/` project: 60 s 16:9, 15 s 16:9, 60 s 9:16, captioned silent copies of each, three thumbnails. No app code changed.
- **Testing:** still frames of every scene in all three layouts were looked at; `hyperframes check` reports only the flip card's two faces overlapping (only one shows) and short-reading-time warnings. Final file checks: see HANDOFF.md.
- **Voice-over added** to the three films with sound; speech recognition read back the lines from the finished audio. Not listened to by a person yet.

## Room experience and visual upgrade (22 Dec 2026, not released)

**Issues found**
- Try-on: the tray's lift was a fixed guess and a second close-up camera worked against it, so Lumi or her shoes could end up behind the tray.
- The Home page's Wardrobe button opened the skins page, not the room's wardrobe.
- Two buttons were both called "Back" in the wardrobe (close, and the Back clothing slot).
- "Discovered:" and "Next:" notes pointed to the Explore and World Map parts of the island world, which the app does not have.
- The room was flat: one light following a 6-minute clock, no shadows, plain surfaces.
- Not fixed: `worlds.js` logs a content-security (eval) error in the room. It is from before this work and nothing visible depends on it.

**Changes** (prototype first, copied into `ui/room` by `design/make_room.py`)
- `js/nook-frame.js`: camera framed from the real tray size; wardrobe docked at the side in wide windows; Wearing / Trying on / locked states; Take off, Turn, three saved looks; small pop when something is put on; Lumi steps to a clear spot.
- `js/nook-light.js`: Auto (by the PC's clock, calm during focus), Morning glow, Afternoon, Sunset, Cozy night, Moonlight, Focus, Rainy day; painted window view; soft shadows; wood, cloth, plush and plaster textures; lavender lower wall.
- `js/nook-home.js`: floor lamp, a plant and a bookshelf that fill with finished focus rounds, fairy lights, dust motes, tap targets for lamp, window, plant and books.
- `ui/app-home.js`, `ui/app.html`, `ui/room/app-room.js`: Wardrobe opens the room tray; focus state reaches the room; wider-world notes hidden.

**Testing**
- Browser preview: every wardrobe slot, six items worn together, try-on and cancel with too few stars, save and wear a look, restore after reload, kitchen, bath, play, bed, all lights, 1100x620, 1680x750 and 420x640.
- Real window, throwaway data: Wardrobe button, docked tray, unlock, outfit and look kept after restart; native Tools check; 49 Python and 6 Node tests.
- Frame time in the real window on this PC was about 18-26 ms, no worse than the released room in the same test (17-42 ms). Readings are noisy. Shadows switch off when the room runs slowly, which happened here after about ten seconds.
- Not tested: installer build, other display scalings, reduced-motion setting, touch, hover tooltips with a real mouse, the Christmas tree tray.

**Roadmap**
- Quick wins: room wallpaper and rug colours; a short turn-around when picking back items; keep shoes visible while bathing; let the room's look match the island skin.
- Medium: seasonal themes; a study board showing this week's focus time; upcoming deadlines on a noticeboard; ambient sound (rain, fire) with its own switch.
- Later: arranging furniture; collections unlocked by streak-free milestones; several rooms.

## Worlds grid on Home (22 Dec 2026, not released)

The user chose layout B of three mockups.

**Changes**
- Home has two tabs, "My room" and "Worlds". The grid: Dockside Cove large, Dragon World and Stilt Village medium, then Little Planet, Pond Planet, Music, Book and the Nook. Covers in `ui/art/worlds/`. Below 760 px it becomes two columns.
- `ui/room/app-room.js`: `lumiWorld(id)` jumps between worlds; a world's Leave returns to the Nook (the home island is never shown); in-world "Worlds" buttons and "Fly home" rings use the app.
- Wardrobe returns to the Nook first. Nook trays close when leaving it (found in testing).
- `design/prototype/js/worlds.js`: removed `eval`, which the app's policy blocked, so the rest of the file (arrival tips) now runs.

**Tested**
- 49 Python and 6 Node tests pass.
- Browser, 1040x740 and 600x700: every world entered, each Leave and Worlds button, a pick made before the room was ready, Wardrobe from a world. No room script errors apart from the expected blocked song list (offline).
- A real pywebview window with stand-in data: all eight worlds opened from the grid, and the bottom buttons stay on screen.

**Not done**
- Playing inside each world (fishing, parcels, dragons, concert) not tried in the app. Installer not rebuilt, version still 1.3.2.
- The room keeps drawing behind the grid (CPU not measured). Cove fishing still has its own timer, not the app's focus session.
- The "support me" card from the island can still appear after two minutes on Home (from the code, not seen).

## Lumi Battle Realm, phases 1 and 2 (22 Dec 2026, not released)

**Changes**
- Plan and combat design: `design/battle-realm.md`.
- New, separate world in `ui/battle/`, opened from a "Battle Realm" card under Worlds. The room is removed while it runs.
- Ember Colosseum (Jolt physics: ledges, pillars, moving platform, breakable crates, jump pad, lava ring-out), Ember Lumi and Frost Lumi, light chain, charged heavy, air, ranged, signature, special, ultimate with close-up, block and perfect block, dodge, grab, ground recovery, lock-on, rival AI (easy, normal, hard), training, HUD with minimap, rebindable keys, gamepad mapping, sound and music (off by default), shake, flash, motion, contrast and graphics settings.
- Settings and wins are kept in `battle.json`. `lumi/window.py` sets the `.js` type for module loading.
- Added `jolt-physics` 1.1.2 (MIT, `ui/battle/vendor/`), downloaded with the user's approval.

**Testing**
- `node --test tests/battle.test.mjs`: 8 tests with real Jolt, including every special move of both fighters and two rivals playing to a knock out. 51 Python and 6 character tests pass.
- Browser preview: fight, training, ultimate close-up, moving and jumping by keyboard events, pause, rebinding, narrow width, no console errors.
- Real pywebview window with stand-in data: Worlds card, one 3D frame at a time, a match to a knock out, Leave, room and grid return, settings saved. About 49 fps on Intel Iris Xe after automatic quality dropped two steps (885x571): the 60 fps target is not met there.

**Not done**
- Not played by a person: feel and balance are untuned. Sound not listened to. Gamepad, installer build and other PCs untried.
- Phase 3 onwards: animated selection and signature reactions, wardrobe and 3D skins, four more fighters, Effekseer, open world, NPCs, power-ups, bosses, progression.

## Lumi Battle Realm, phase 3 (22 Dec 2026, not released)

**Changes**
- Four new fighters: Volt (blink through, chain zaps, overdrive; electricity is stronger on ice), Nova (gravity pull, three falling stars, supernova), Verdant (vine snare, healing shield, grove) and Shadow (blink behind, rift, eclipse).
- Looks: all 19 island skins rebuilt in 3D (`js/skins.js`), and "My Lumi" now wears your Nook colour, accessory and wardrobe. Wardrobe shapes are generated from the room's files by `design/make_battle_wardrobe.py`; run it after changing the wardrobe.
- Selection: six animated cards, drag to turn and zoom, a signature reaction per fighter, stats compared with the chosen rival, rival and look pickers, and move demos that run the real combat rules against a practice partner.
- Each fighter has its own stance, entrance, victory pose and ultimate camera shots. Entrances and close-ups can be skipped, and are off with "Ultimate cutscenes" off or reduced motion.
- Effects for the new elements (lightning arcs, falling stars, leaves and trees, void sparks) and a sound per element. Built in code: the user chose this over Effekseer, so nothing new was downloaded.
- Balance: health 100 to 140, and a per-fighter `power` number tuned from rival-v-rival matches.
- Fixed: every new match leaked physics memory and would eventually have run out.

**Testing**
- `node --test tests/battle.test.mjs tests/character.test.js`: 17 pass. They cover every ranged, signature, special and ultimate move, the new tricks, every pairing of fighters, and memory over 200 restarts. 53 Python tests pass.
- Browser preview: all skins and wardrobe items rendered side by side, stances, reactions and victory poses, the six ultimates through the demos, an entrance, a fight to victory, 375 px width.
- Real pywebview window with stand-in data: demo, entrance, match, Leave, settings saved. About 56 fps at 1042x672 on Intel Iris Xe (match partly over during the measurement): 60 fps not confirmed.

**Not done**
- Not played by a person. Balance comes from computer rivals only, which says little about how fighters feel; they win between about 40% and 60% over many matches.
- Sound not listened to. Gamepad, installer build and other PCs untried.
- No photo mode, no accessory preview separate from the Nook (change it there), no Effekseer.
- Phase 4 onwards: open region, NPCs, power-ups, bosses, progression.

## Battle Realm on a phone (22 Dec 2026, not released, not committed)

**Changes**
- "Play on phone" in the Battle Realm shows a QR code for a web copy, https://lumi-battle-realm.netlify.app. A first version served it over home Wi-Fi; the user asked for Netlify instead, and that server is gone.
- `design/make_phone_site.py` builds `design/netlify-battle` (game files only). Deployed to a new Netlify project `lumi-battle-realm` with the user's approval. Redeploy after changing the game.
- Your Nook colour, accessory and wardrobe travel after the `#` in the QR address, which is not sent to the server.
- Touch controls (`ui/battle/js/touch.js`): stick under the left thumb (push past it to sprint), action and ability buttons on the right, drag to turn the camera, button size, strength, left-handed swap and vibration settings.
- On a phone: compact selection screen when sideways, fight pauses when held upright, low graphics by default, 30 fps option.
- Added `segno` 1.6.6 (BSD, QR codes) to `requirements.txt`, with the user's approval.
- Plan: `design/battle-mobile.md`.

**Testing**
- 55 Python tests (2 new: the address carries only your look, the web copy holds only the game) and 17 Node tests pass.
- Live site in the browser pane at 740x360 with touch emulation: loads, wears the look from the address, fight with touch controls, no console errors; non-game paths give 404.
- Before the move to Netlify, same size: stick, every button except Grab and Block, pause, settings, left-handed layout, upright pause (clicked with a mouse).
- Real pywebview window with stand-in data: QR screen opens and closes.

**Not done**
- Not tried on a real phone: real fingers (two thumbs at once), frame rate, sound, vibration and full screen are untested. Installer build untried.

**First real phone try (iPhone Safari, sideways)**
- Reported: the page zoomed in while playing; the screenshots also showed the top buttons hidden behind the health bars.
- Fixed: the page now refuses double-tap and pinch zoom; the ability buttons sit lower (nothing above 206 px) and shrink if the screen is shorter still; the health bars are slim on short screens.
- Checked in the browser pane at 740x285 with touch emulation. Safari's zoom itself can only be confirmed on the phone. Not yet redeployed.

## Battle Realm: combos, hit effects and sound (22 Dec 2026, not released, not committed)

**Changes**
- Combos: Light, Heavy = launcher (then Jump to follow); Light, Light, Heavy = smash; Heavy in the air = slam; two more air hits; a landed hit cancels into signature, special or ultimate; swings step into a rival just out of reach. Stun and lift shrink as a combo grows, so it always ends. The rival uses launchers and smashes too.
- Effects: impact star, ring and directional streaks; swing arcs; slam shockwave; squash and shiver on the struck fighter; a small camera push on big hits; slow motion on a knock out.
- Sound: layered hits, swings, slam, parry, knock out and menu taps, still synthesised in code. Sound is now on by default (it was off); "Sound effects" in Settings turns it off.
- Fighter `power` retuned by rival-v-rival simulation (about 45 to 57% wins in the last pass).
- Research used: hit-stop, hit flash and knockback together, sparks sized to attack strength and placed at contact, combo scaling, and punch sounds layered as click, body and low thump.

**Testing**
- 55 Python and 19 Node tests pass (2 new: the combo routes, and that combos end).
- Browser pane: a launcher landed with its effects, a hard match ran to a knock out with no console errors, and each sound was rendered offline to confirm it produces a signal.

**Not done**
- Nobody has listened to the sounds or felt the combos by hand. Smash, slam and the air chain were tested in the rules, not watched.
- The site on Netlify is still the older build.

## Aqua Adventures, phases 1 and 2: plan and swimming prototype (22 Dec 2026, not released, not committed)

Plan, architecture and the verdict on each idea in the brief: `design/aqua-adventures.md`.

**Changes**
- New world `ui/aqua/`, opened from a new "Aqua Adventures" card in Worlds. Its save is `aqua.json`, apart from the room and Battle Realm.
- Movement: walk, wade, swim, dive, hover, surface, burst, leap out of the water, plunge off the jetty. Strokes, kicks, rolls and small swim fins are posed on the same Lumi model, so all looks work.
- Water: waves shared by physics and drawing, refraction, sky and sun reflection, shore foam, rings, light on the sand, colour lost with depth, light shafts, a round window to the sky from below.
- Physics: Jolt, with its own buoyancy call. Ball, crates, barrel, coconuts and rafts float, stones sink; Lumi can carry and throw them and stand on a raft.
- A small lagoon to swim in: beach, jetty, corals, seagrass, kelp, a rock arch, a grotto, three schools of fish that gather round a calm Lumi and scatter from a fast one, and 12 shells to find.
- Flight in over the sea, hints that go away once learned, pause, settings, four graphics levels plus Auto (which remembers where this PC settled).
- `ui/app-home.js`: the Battle Realm opening code now serves both places. `ui/battle/js/lumi-model.js`: only returns its body parts as well.

**Testing**
- 59 Python tests (4 new), 13 aqua, 13 battle and 6 character Node tests pass.
- Real Lumi window with stand-in data: open from Worlds, save, leave, reopen; Battle Realm and Cove still open.
- Browser pane, with sent key presses: walk, swim, dive, burst, leap, a shell, pick up and throw, pause, settings, change of look, narrow window. No console errors.
- Speed in the real window (1002x655 at 150%, Intel Iris Xe): Low 60 fps, Medium 45 to 54, High 21 to 22. Auto settles on Medium: 50 to 58 fps. The first open takes about 8 s, the next about 3 s.

**Not done**
- Nobody has played it by hand: how it feels is unjudged. Mouse look, gamepad and all sound are untested.
- 60 fps only on Low on this PC. The first seconds after a first visit run slower until Auto settles.
- Reflections show the sky and sun, not palms or the jetty. It is not a fluid simulation.
- Effekseer is not used: its effects must be made in its editor. Splashes and bubbles are built in.
- No quests, characters, boats, other regions, journal, fishing or photo mode: phases 3 to 8. Installer build untried.

## Aqua Adventures, phase 3: Coral Kingdom (23 Dec 2026, not released, not committed)

**Changes**
- A second place past the lagoon, reached by swimming (no loading): a stone gate, a village of six shell houses round the Heart coral, a flower garden, a bent tunnel, and a hidden round room with a chest. Two currents carry Lumi there and back. Eight more shells; the counter shows the place you are in.
- Life: three turtles (the two larger can be ridden with E), jellyfish, two mantas, a whale that passes every 95 s, six shy neighbours who wave at a calm Lumi, four more fish schools, flowers that open for a slow visitor.
- Coral restoration: a spin (Q) over each of five pale patches brings its colour back. All five light the Heart. The chest gives a glowing pearl that follows Lumi. Both are saved.
- Arrival title, "Coral Kingdom" in the pause menu once visited, its own music scale, a crackling reef, whale and turtle sounds.
- New files: `js/life.js` (behaviour, no browser), `js/kingdom.js` (drawing). The layout is in `js/world.js`.

**Fixed**
- Water haze on rock, sand and plants was measured from the middle of the map, not from the camera (Three.js r128 gives `cameraPosition` only to some materials). Shaders now use our own `uEye`. The lagoon looks clearer too.
- Auto graphics fell to Low because of short hitches at the start. It now ignores the first seconds, steps down only when most frames are slow, and tries one step up after steady play.
- Drawing is nearest first with the sky last, distant plants thin out, and shadows update less often. In the village on Medium this went from about 28 to 60 fps.
- `aqua.json*` is now ignored by git.

**Testing**
- 59 Python, 24 aqua (11 new), 13 battle and 6 character tests pass. The new ones swim the gate, tunnel and hidden room with real physics and check shells, currents, turtle rounds, riding, waking and the whale's path.
- Browser pane, with helper calls and one sent W key: waking all five patches, riding and letting go, the chest, arrival, pause shortcut, and a save from before this phase.
- Real window (1002x655 at 150%, Intel Iris Xe, on battery), across several short runs: Medium mostly 50 to 60 fps with dips to 42, Low 50 to 60, High 26 to 55. Auto stayed on Medium.

**Not done**
- Not played by hand, sound never heard, gamepad untried, installer build untried. Leaving and reopening from Worlds was not repeated after this phase.
- The neighbours wave but do not talk; no quests, journal or puzzles (phase 4).
- Light patterns on the sand also show inside the tunnel and the hidden room.

## Aqua Adventures, phase 4: discovery (23 Dec 2026, not released, not committed)

**Changes**
- Ten people to talk to with E: Pinch the crab on the beach, Old Marlow the turtle by the Heart, Fern the seahorse in the garden, Oona the octopus by an old door, and the six shell-house neighbours. Speech bubbles sit over their heads; a gold sign marks who has something new. They turn, wave, talk, jump for joy and flinch when Lumi rushes.
- Six errands: deliver a letter, wake the pale coral, show six shells, find three hiding seahorses (they follow Lumi home), open the humming door, bring back four treasures. Things done before being asked still count. Nothing can be failed.
- Treasure: three people give written map clues; spin over a ring of pebbles to dig. The fourth is in the vault. All four go on stands round the Heart.
- Puzzle: four stones light up and sound in an order; spin beside each in that order to open the vault. Works without sound. A mistake only starts it again.
- Reward: Oona's whistle (R under water) calls the nearest big turtle.
- Journal (J, or from the pause menu): errands and friends, 12 creatures added by swimming close, treasures, map clues, shells, six badges, and a map that clears as eight places are found.
- On screen: the current errand under the shell counter, a yellow marker towards it when pointing would not spoil a search, and short news top right.
- New files: `js/story.js` (people, errands, finds, rules; data only), `js/people.js` (drawing), `js/journal.js`. The save has two new fields, `log` and `follow`; old saves still load.
- One pale coral patch moved, so a spin at the singing stones does nothing else. A spin now counts all the way through, not only where it began.

**Testing**
- 59 Python, 32 aqua (8 new), 13 battle and 6 character tests pass. New ones: every errand finished in order, things done early, the door puzzle, swimming into and out of the vault with real physics, the whistle, save cleaning, and every sound starting without an error (with a stand-in audio system, not heard).
- Browser pane, mostly with helper calls that move Lumi: five of the six errands to the end, the puzzle, three digs, the seahorses, all four journal pages, a narrow window; J and E with sent key presses. Errand "Six shells for Pinch" was only finished in the Node test.
- Real window (1002x655 at 150%, Intel Iris Xe), two short runs: Low 60 fps; Medium mostly 49 to 60, with one reading of 38 at the vault that was 60 the second time; High 25 to 49. Auto stayed on its Medium level. Leaving and reopening from Worlds kept the progress.

**Not done**
- Not played by hand: whether the clues are clear and the puzzle is fair is unjudged. Sound never heard, gamepad untried (Y talks, Back opens the journal, LB whistles), installer build untried.
- No moving platforms, water levels or light-beam puzzles; one puzzle only. The neighbours have small talk but no errands of their own.
- Light patterns on the sand also show inside the tunnel, the hidden room and the vault.

## Aqua Adventures, phase 5: boat, submarine and tools (23 Dec 2026, not released, not committed)

**Changes**
- Little boat at the jetty (E to board): speeds up, steers, leans, rides the waves, leaves a wake, ties itself up at a berth. In the shallows the sand turns it aside.
- Lighthouse island, reached only by boat. Pip the puffin keeps it, and asks for the lamp pearl; bringing it back lights the lighthouse.
- Bubble, Oona's small submarine: find three parts to mend it. It moves in all directions, with a headlight, a depth readout, an outside view and a window view with wheel and dials (V). It carries what it picks up. Safe to 33 m, or 58 m with the strong hull (three lumps of sea iron).
- The Long Dark, a trench too deep to swim: glowing plants, a new school (Midnight glowfish), the sea iron and the lamp pearl.
- Tools, both from Pinch: a finder that blinks faster near buried coins, and a sea scooter (F) that is about half as fast again. Neither is needed for ordinary swimming.
- Boat and Bubble go back to their places by themselves when Lumi is far away. Climbing out is refused, with a note, where Lumi could not swim home.
- Journal: things to use, a larger map with the island, the trench, B for the boat and S for the submarine. Four more errands, two places, one creature, one badge.
- New files: `js/craft.js` (how the boat and submarine move; no browser), `js/harbour.js` (drawing them, the island and the trench). No new save fields; old saves still load.

**Found and fixed while testing**
- The boat could drive straight over the island.
- The fifth coin lay in water too shallow to dive, and digging only worked under water, so its errand could not be finished. It now lies in 3 m of water, and a spin at the surface digs too when the water is shallow.
- One coin sat close enough to a coral patch for one spin to do both. The submarine readout could not be read against the pale dashboard.

**Testing**
- 59 Python, 40 aqua (8 new), 13 battle and 6 character tests pass. New ones use real physics: sailing, turning, beaching, jetty to lighthouse, no swimming to the island or trench, the scooter, Bubble's depth limits and routes, and digging every coin.
- Browser pane, mostly with helper calls that move Lumi: boarding, docking, the trench, the window view, the lamp errand, every coin, both vehicles returning, all journal pages, a narrow window. E, V and F with sent key presses.
- Real window (Intel Iris Xe), Medium: sailing 48 to 57 fps, island 57 to 60, trench 54 to 60, window view 53, village 46 to 50 with one first reading of 32. Low and High were not measured. Leaving and reopening kept the progress.

**Not done**
- Not played by hand: how the boat and Bubble feel to steer is unjudged. The errands were finished in order only in the Node test. Sound never heard, gamepad untried, installer build untried.
- One boat, one submarine and one hull upgrade. The Long Dark is a single trench; the full Abyss is phase 6.

## Dragon Realms, phases 1 and 2: plan and one living dragon (2026-12-23)

**Brief:** the user's "Lumi World: Dragon Realms" master prompt. It asks for phased, polished delivery, so only its Phase 1 (discovery, plan) and Phase 2 (first dragon) are built. Plan: `design/dragon-realms.md`. Nothing committed.

**What changed**
- New world `ui/dragons/`, opened from a "Dragon Realms" card on Worlds. The older Dragon World (Roost) is unchanged.
- The Ember Glade: old tree, pond and waterfall, ruins, berry bushes, far floating islands, fireflies.
- Kindle, a young Emberwing: skinned body and neck, jointed head with blinking lids, jaw and ears, wings, legs that step on the ground. Looks around, sniffs, scratches, stretches, sits, chases a butterfly, sleeps, reacts to Lumi.
- Meeting: it hides; running at it startles it, walking up quietly wins it over. Then pet, offer sunberries, play fetch, ask it to follow or wait.
- Trust in three stages (Newly discovered, Familiar, Trusting). Repeating one thing counts for less each time. At Familiar it follows and can be petted; at Trusting it brings the seed right back and shows a small flame.
- Your Lumi and skins (reused from the Battle Realm), sound made in code (off until ticked), Reduce motion, automatic sharpness. Saved in `dragons.json` (`dragons_load` / `dragons_save`).
- `ui/app.css`: Battle Realm card now spans 2 columns so the new card fits.

**Choices**
- Walking does not use Jolt (height function and round obstacles); Jolt is planned for flight.
- Effekseer not used: its effects must be authored in the Effekseer editor. Effects are built-in sprites.

**Tested**
- `node --test tests/dragons.test.mjs` (9) and `python -m unittest tests.test_dragons_app` (4); all 68 Node and 63 Python tests pass.
- Browser: meeting, poses (look, greet, sleep, celebrate), Worlds grid at 1040x740, open from the card, start, leave, save call, with stand-in app calls. No console errors.
- Real pywebview window, 640x440, Intel Iris Xe: about 54 fps (sharpness stepped down to 1), W key walks, meeting saves. `ui/art/worlds/dragons.jpg` was captured from it.

**Not done**
- Not played by hand, sound never heard, touch and gamepad untried (no gamepad support here), full-screen speed unmeasured, installer not rebuilt, progress after closing and reopening the app not checked.
- No eggs, hatching, riding, flight, quests, other species or regions yet (phases 3 onward).
- Limbs still read as separate rounded parts close up.

## Living room, phases 1 to 3: interaction framework and core furniture (2026-12-23)

**Brief:** the user's "Lumi World: Living Room Experience" master prompt (nine phases). Built: phase 1 (audit, `design/room-interaction-audit.md`), phase 2 (framework) and phase 3 (core furniture). Committed 24 Dec 2026, not released.

**What changed**
- `design/prototype/js/nook-act.js`: one framework for every object. Tap or click it, pick from a small menu, Lumi walks there and does it, with a close camera view. Hover ring and name, "Look around" button, keys `,` `.` (cycle), `E` (nearest), `1` to `9`, `Escape`. Walking, touching Lumi, opening a tray or Escape cancels.
- `nook-things.js`: bed (sit, bounce, lie, sleep, hide, bunny, pillow, peek under), wardrobe with opening doors, mirror with a real reflection and poses, outfit reactions, curtains that dim the room, fridge, aquarium (new), and actions for the table, bath, toys, window seat, tree, shelves, lamp, plant, bookshelf and rug. Lumi sometimes uses nearby things by herself.
- `nook-desk.js` (new desk corner): computer with a small screen (type, draw, fish), notebook, headphones, speaker, desk lamp.
- The floor lamp moved slightly (it covered Lumi at the aquarium) and the mirror moved to face the room. The old tap spots are replaced by the action menus.
- Curtain, desk lamp, computer and the under-bed find are saved with the room.

**Choices**
- No Jolt yet: nothing here needs real physics. Planned for toys (phase 4).
- The reflection is small, updated every other frame and only when Lumi is near.

**Fixed while testing:** Escape on an action menu also opened the pause menu and could leave the room.

**Tested**
- Browser: every action run in a stepped sweep with no errors and no stuck position; real click on an object; real keys (`.`, `1`, `Escape`); walking away and opening another tray cancel an action; 25 rapid requests in a row; unprompted use; saved state after reload; 375px wide menu.
- All 68 Node and 63 Python tests pass.
- Real pywebview window 1040x740, Intel Iris Xe: about 54.6 fps at rest, at the mirror and at the desk, the same as the released room. Measured on a throwaway copy with the CSP removed.

**Not done**
- Not played by hand, sound never heard, touch not tried on a real device, full-screen speed unmeasured, installer not rebuilt. Night lighting and the close views of the fridge, drawing and headphones were not looked at.
- At the desk and aquarium Lumi's face is only partly visible.
- Phases 4 to 9: physics toys, richer behaviour and emotions, themes and placement, more secrets, separate sound levels, full QA.

## Dragon Realms: Kindle's new design (2026-12-23)

Asked for a much more realistic dragon, taking inspiration from Elden Ring. The design is original; nothing is copied from the game.

**What changed** (behaviour is the same)
- Body, neck, tail and legs are now one seamless skinned surface (`js/sculpt.js`), so shoulders and haunches grow out of the body.
- Scales, belly plates and ember light in the cracks are drawn by the shader (`js/hide.js`).
- Sculpted skull and jaw with sockets, teeth, tongue, ridged horns and frills; slit amber eyes under heavy brows.
- Longer neck and legs, jagged spine ridge, bladed tail, torn veined wings with knuckled, clawed bones.
- Colours darkened to weathered red-brown. New card picture.

**Tested**
- `tests/dragons.test.mjs` (9) and `tests.test_dragons_app` (4) pass. No console errors.
- Looked at standing, greeting, sleeping and close up in the browser.
- Real window, 640x440, Iris Xe: 57 fps, then 50 settled at sharpness 1 (was about 54). About 0.5 s extra to build the model at load.

**Not done:** walking, running and petting not looked at with the new body; not played by hand; full-screen speed unmeasured; the glade is still in the soft cartoon style.

## Living room, phase 4: loose toys and the desk drawer (2026-12-23)

Committed 24 Dec 2026, not released.

**What changed**
- New `design/prototype/js/nook-toys.js`: a beach ball, two floor cushions, a pile of books and a block tower. Press and drag to move them, let go while moving to throw.
- Toys bounce off the wall, furniture, each other and Lumi. Walking into one pushes it, a ball thrown at her is batted back, and she cheers when the tower falls.
- Tap a toy for its menu (kick, bowl at the tower, flop on a cushion, tidy up), so the keyboard reaches all of it. "Tidy up" is also on the toy chest.
- A desk drawer that slides open, with a glass marble to find that then stays in the room.

**Choices**
- Own small physics instead of Jolt: Jolt would need the room's security policy loosened (`wasm-unsafe-eval`) and a large library, for a few soft toys. Toys are round footprints, so a cube corner can overlap slightly and piles do not restack by themselves.
- Toys stay out of the front strip, which the room's panel covers.
- Toy positions are not saved: the room starts tidy each visit. The found marble is saved.

**Tested**
- Browser: real drag throws the ball and knocks the tower over; real tap opens its menu; bowl, flop, bump, drawer, marble, tidy, pushing by walking, stacks staying put, toys coming to rest, marble kept after reload. No errors.
- All Node (68) and Python tests pass.
- Real window, Intel Iris Xe: frame rate varied from 38 to 60 fps between runs, for the released room too; all toys flying was no slower than rest within a run.

**Not done**
- Not played by hand, so throw strength and push feel are unjudged. Sound never heard. Touch not tried on a real device.

## Living room, phase 5: moods and things she does herself (2026-12-23)

Committed 24 Dec 2026, not released.

**What changed**
- New `design/prototype/js/nook-feel.js`, on top of the existing mind in `nook-mind.js`.
- Moods show: the panel says how Lumi feels, and her posture and face follow (droop when sleepy, little hops when playful, head tilts when curious, turning her back when huffy). She watches toys that fly past.
- What happens to her changes her mood (sleeping restores energy, dancing and toys cheer her, the aquarium calms her). She winds down at night and is brisk in the morning.
- Contextual behaviour, each with a rest period: switches a lamp on at dusk, opens curtains in the morning, puts scattered books and blocks back, offers the ball, dances to the speaker, lies down when tired, looks for stars, says she is there after a long quiet, greets you, comments on light changes.
- The player comes first: nothing starts while you are busy or in the first seconds after input, and a tap or key takes back whatever she started. Quiet during focus.

**Fixed:** the older "peek" wander could open a corner's menu (kitchen, bath, play, Christmas tree) on its own. She now only walks over and looks. This is also in the released room.

**Tested**
- Browser: each new behaviour triggered directly; a key press stops her walk and a tap stops her action; 11 unattended minutes ran 14 kinds of behaviour with no menus opened and no errors; night view checked.
- All Node (68) and Python (63) tests pass.
- Real window, Intel Iris Xe: 53 to 57 fps, and she acted on her own during the run.

**Not done**
- Not watched by hand at normal pace, so how often she acts and how strong the postures look are unjudged. Sound never heard.
- Moods are not saved between visits. No new body parts or facial art: moods use the existing faces.

## Living room, phase 6: themes, decorations and weather (2026-12-23)

Committed 24 Dec 2026, not released.

**What changed**
- New `design/prototype/js/nook-decor.js`, opened by a **Decorate** button in the room panel.
- Colours: six themes change wall, lower wall, floor, rug and curtains together.
- Things: cactus, teddy, beanbag, globe, desk fan, star light, star rug and wall clock. Put out, drag, turn, put away (mouse, or arrow keys, R and Delete). Each has its own small action; the clock shows the real time.
- Layouts: three slots that keep the colours and the things put out.
- Weather: clear, rain, snow or "Surprise me" (changes by day; snow only in December), seen in the window, with softer light and rain drips when Sound is on.
- Saved in the room's existing save file under `nkd`.

**Decision:** the built-in furniture cannot be moved. Its actions, walk spots and camera views are tied to where it stands. Only the added things move.

**Fixed (from phase 4):** the pile of loose books and the bookshelf had the same id `books`, so the bookshelf's Read action was lost. The pile is now `pile`.

**Tested**
- Browser: a real mouse drag, arrow keys, R and Escape; every thing's action; layout save and load; choices kept after reload; toys and walking with everything out; opening another tray closes Decorate; 375px wide; no errors.
- All Node (68) and Python (63) tests pass.
- Real window, Intel Iris Xe: 54 fps both with nothing out and with all eight things out in the rain.

**Not done**
- Not played by hand. Rain sound never heard.
- Lumi does not yet react to weather or decorations on their own.
- Things can overlap furniture slightly at the edges, and cannot go in the front strip.

## Dragon Realms: the glade at dusk (2026-12-23)

**What changed** (`ui/dragons/js/scenery.js` only; layout and play the same)
- Heavy dusk sky with a gold horizon, closer haze, warm low sun and cool rim light.
- Dry golden grass, dark foliage, weathered stone, dark water, fewer and paler flowers.
- Added broken towers in the far haze, bare dead trees beyond the play area, drifting embers. New card picture.

**Tested**
- `tests/dragons.test.mjs` passes; looked at in the browser, no console errors.
- Speed, 640x440 window: 35-55 fps over three runs, sharpness 0.75. The old bright glade also ran at 28-39 in the same spell, so the PC was slower than earlier and the two look comparable. Re-measure on a quiet PC.

**Not done:** full-screen speed unmeasured; not played by hand. The bright glade is not kept in the project.

## Living room, phase 7: secrets and combinations (2026-12-23)

Committed 24 Dec 2026, not released.

**What changed**
- New `design/prototype/js/nook-secret.js`: nine secrets, listed with clues in a **Secrets** card. Found ones are saved (`nks`) and play again when set up again.
- Secrets: the lost sock (under the bed), a shooting star, rain lullaby, living room disco, fish choir, teddy beside the beanbag, stars on the walls, a ball floating on the fan's breeze, and the marble knocking the tower.
- Hints: a faint twinkle over an unsolved spot every so often; the bookshelf and notebook read out a clue. All nine found puts a golden star on the wall.
- Lumi now goes to the window when it rains or snows and visits things you put out. Her own actions never solve a secret.

**Tested**
- Browser: all nine triggered and counted; none solved by 400 seconds of Lumi on her own; bookshelf clue; Escape and switching with Decorate; no errors.
- All Node (68) and Python (63) tests pass.
- Real window, Intel Iris Xe: results swung from 31 to 52 fps both with and without the new file, so no difference could be measured. Earlier phases measured 54; the frame rate should be checked again on a quiet machine in phase 9.

**Not done**
- Not played by hand, so whether the clues are fair is unjudged. Sound never heard.

## Battle Realm: new selection screen (23 Dec 2026, not released, not committed)

- Fighters are a column on the left, the chosen one stands in the open middle, and name, stats and "See a move" are on the right. Fight is the one large button; Settings, Play on phone and Leave moved to the top right.
- The screen takes the chosen fighter's colour, shows your win count, and the turn and zoom buttons use drawn icons. The "Lumi World" line above the title is gone.
- Checked in the browser pane at 1280x760, 960x600, 420x800 and 740x340, including picking a fighter, starting Training and returning, with no console errors. Not yet seen in the Lumi app window or on a real phone.

## Phone play moved to a new Netlify account (23 Dec 2026)

- Deployed the current build (combos, sound, new selection screen) to https://lumi-battle-arena.netlify.app (team `mrjayhub`, project id a1ae2c6b-35b9-4d1e-b8f0-b264c43a36f1). `lumi/phone.py` now points the QR code there.
- The old lumi-battle-realm site is still up on the previous account with the older build.

## Aqua Adventures, phase 6: Sunken Atlantis (2026-12-23, not released, not committed)

The first of the "other regions". The other five are not started.

**Changes**
- A drowned city east of the Coral Kingdom, reached by an old road and a gate: a plaza with a giant stone Lumi, a palace with a dome, a library with a hidden reading room, an open temple and a broken water bridge. It has its own water colour, light, slow music and fish.
- Three people: Bram (stone guardian), Orin (nautilus librarian), Sela (sea angel in the palace), with three errands.
- Things to do: turn four watchers until all look at the palace (turning one also turns the next), read five stone pages, spin beside three tide wheels to start them and light the lamps, find the star behind the library shelf and bring it to the great globe. Reward: the Tide ribbon, for longer bursts under water.
- Six shells, five places on the map, two journal creatures (Mirror sprat, Ribbon dragon), a badge, two streams, and a pause-menu button to the city once you have been there.
- New files: `ui/aqua/js/city.js` (the city as data) and `ui/aqua/js/atlantis.js` (its drawing). No new save fields; old saves load.
- The evening whale now rises over the city's roofs.

**Testing**
- 45 Aqua tests (5 new, and the errand test now covers the city), 19 battle and character tests and 63 Python tests pass.
- Browser pane: all three errands played from start to finish with the debug tools, then reloaded with progress kept; journal, map, pause button and submarine looked at; no console errors.
- Real window, Medium graphics, temporary save: 44 to 60 fps in the city, 60 in the village. Auto had only reached 36 fps in its first seconds, before it had settled. Closing and reopening kept the progress. The user's own save files were unchanged.

**Not done**
- Not played by hand at normal pace. Sound never heard.
- Old saves were not opened one by one; a test covers the cleaning of old and broken entries.
- Tropical Paradise, Crystal Caves, Abyss, Skywater, Forgotten Ocean.

## Living room, phase 8: sound levels and polish (2026-12-23)

Committed 24 Dec 2026, not released.

**Found:** the app hides the game's top bar, so there was no visible way to turn sound on in the room.

**What changed**
- New `design/prototype/js/nook-sound.js`: a **Sound** button in the room panel. Sound and music on or off, and separate levels for effects, Lumi's voice, room sounds and music. Sound on/off and the three new levels are saved (`snd`).
- Room sounds: rain and fan hum, birds by day, crickets at night, the wall clock ticking. Sound pauses when the window is hidden.
- `core.js`: `tone()` now scales by a channel level (`MIX`, `mixAs`). This is shared by the whole game, and unchanged at full level.
- New `design/prototype/js/nook-polish.js`: window light on the floor, soft shade under decorations, Lumi showing faintly through anything in front of her, and **Centre view** (button or key 0) once the view has been moved.

**Tested**
- Browser: sound on, a slider, levels kept after reload, rain and fan sounds running, Lumi behind the floor lamp, Centre view, no errors.
- Node (73) and Python (63) tests pass. One Python run had a single error that did not recur on the next run; another session was editing the repo at the time.
- Real window, Intel Iris Xe, two runs: 57 and 55 fps as opened; 54 and 51 with all decorations, rain, fan and sound on.

**Not done**
- Nothing has been listened to: levels and the character of each sound are unjudged.
- No new micro-animations or material changes beyond the light and shade above.
- Music on/off is not remembered between visits, as before.

## Aqua Adventures, phase 6, second region: Crystal Caves (2026-12-23)

Nothing committed.

**What was built**
- **The place:** a hollow hill in the west of the lagoon with real caves in it: an entrance hall, a winding way, a lake with air above it and a small dry beach, a hall of mirrors, a hidden amber nook, a river that carries Lumi out to sea, and a treasure room. Also a waterfall and a hole in the roof to fall in through.
- **Light puzzles:** turn old mirrors to send a beam on. Two mirrors melt a wall of crystal; five wake the great crystal and open the treasure room. Each has one answer, and turning the furthest mirror the light touches always solves it.
- **People and errands:** Wick (an axolotl who draws maps) and Vesper (a bat who hangs over the beach), three errands. Gifts: a glow stone that lights dark water, and a prism that colours Lumi's bubbles.
- **Finds:** five rare crystals, six shells, two creatures (glass tetra, garden snail of the deep), six places, two badges, all in the journal. The hill is on the map, and a Crystal Caves button appears in the pause menu after the first visit.
- **Light and sound:** its own violet water, no daylight inside, and the six nearest crystals colour the rock and the lake. Its own music, drips and waterfall.
- New files: `ui/aqua/js/caves.js` (data), `ui/aqua/js/crystals.js` (drawing).

**Changed for the whole world**
- The camera rises above Lumi when a wall is close behind, and hides Lumi if there is no room at all.

**Testing**
- 50 Aqua tests (5 new; the errand, shell and people tests now cover the caves), 19 battle and character tests and 69 Python tests pass.
- Browser pane: the three errands, both puzzles, the gems and the treasure played from start to finish with the debug tools; journal, map and the Crystal Caves button checked; the new camera also tried at 36 places round the kingdom's houses and in the palace.
- Real window, Medium graphics, temporary save: 49 to 60 fps in the caves, 57 in the village, 55 in Atlantis. Auto reached 51 in its first seconds. Closing and reopening kept the progress. The user's own save files were unchanged.

**Not done**
- Not played by hand at normal pace. Sound never heard.
- Close to a wall in the Coral Kingdom the new camera looks down on sunlit sand, which is very bright.
- Tropical Paradise, Abyss, Skywater, Forgotten Ocean.

## Winterlight Realms, phases 1 and 2: Evergreen Village (2026-12-23)

Nothing committed. The user's Christmas brief has 8 phases and asks for one polished part before the rest. This is phase 1 (audit and plan), phase 2 (the village), and the parts of phases 3 and 4 the village needed.

**What was built**
- **The place:** `ui/winter/`, a separate page with its own save (`winter.json`), opened from Worlds. A square with a great tree, houses, market stalls, frozen fountain, campfire, bell, pond, cabin, pines and mountains. Time runs from sunset to night, aurora and morning, or can be fixed.
- **Story:** two quests. Follow the fox's tracks to a buried ornament, show Tove, find five baubles, hang the ornament, and the tree and village light up in a short film. Four villagers with their own lines at each step. Films can be skipped.
- **Things to do:** decorate the tree (40 places, 6 ornaments, 3 light patterns), light lamps, ring the bell, warm up at the fire, drink cocoa, sit on benches, build a snowman, glide on the pond, throw snowballs, pet the fox, find hidden things. A journal keeps track.
- **Settings:** four quality levels and Auto, separate volumes, camera sensitivity, snowfall, brightness, time of day, reduced motion. Touch stick for phones.
- **Materials:** object by object in `design/winterlight-materials.md`, including what was not built.
- **Shared files changed:** `ui/app.html`, `ui/app.css`, `ui/app-home.js` (card and page), `lumi/app_api.py` (load and save), `.gitignore`. Other worlds' own files were not touched.

**Fixed while testing**
- The fox stopped just too far from the buried ornament for anyone following it to dig.
- The journal counted "6 of 5" baubles, and opened scrolled to the bottom.
- Pines behind the camera were still being drawn. (The first fix did not work; see the speed pass below.)

**Tested**
- New tests: 9 Node (`tests/winter.test.mjs`: the story from start to finish, following the fox, snowballs at the tin cups, collisions, damaged saves) and 6 Python (`tests/test_winter_app.py`). All 81 Node tests and all Python tests pass. In one earlier run three Aqua tests failed; `tests/aqua.test.mjs` had been changed minutes before by other work, and they pass since.
- Browser: both quests and every activity above except the fox walk and tin cups (both covered by Node tests), using debug helpers to move about. Keys W, F, J and Esc. Opened from the Worlds card, left again, and the save reached a stand-in for Python. Menu, journal and decorating at phone size, before the last journal and camera changes. No errors from this page.
- Real window, Intel Iris Xe, 660 x 480. Speeds varied a lot between runs:

| | Slowest to fastest reading |
|---|---|
| Medium, square at night | 31 to 60 fps |
| Medium, on the pond | 27 to 48 fps |
| High, square | 39 to 44 fps |
| Low, square | 51 to 57 fps |
| Ultra, square | 16 fps (one reading) |
| Auto, various places | 31 to 60 fps |

**Not done**
- Not played by hand at normal pace. Sound never heard. Touch not tried on a real phone.
- 60 fps is not held at Medium on this PC, and the pond is the slowest place. Auto's gentler step-down was changed after the last measurement.
- Saving through the real app has not been watched; the Python side is covered by tests.
- Missing from the brief: a map, changing the keys, sleigh, storms, light shafts, the other seven regions, the wider story and the finale. The forest path says it is still snowed in.

## Winterlight Realms: speed pass (2026-12-23)

Nothing committed.

**Found**
- The pine needles, not only the pond mirror, were the main cost: over half of the main picture, plus much of the reflection and the shadows.
- Pines behind the camera were still drawn. Three.js r128 turns culling off for instanced meshes, so slicing the woods had done nothing.
- On battery the first start took about 12 seconds, 8 of them building shaders one by one with the page frozen.

**What changed** (all in `ui/winter/js/`)
- `tree.js`, `materials.js`: needles use a matt material lit at each card's corners. Colours matched to the old look at four times of day.
- `tree.js`: culling switched on for the pines.
- `main.js`: below Ultra, shadows are redrawn every second frame and the mirror on the frames between.
- New `warm.js`: all shaders are requested at once and built side by side, while the page stays awake. Browsers that cannot do this start as before.

**Measured** (Intel Iris Xe, 660 x 480, Medium, night, PC on battery with other apps open, so lower than the first table)

| | Before | After |
|---|---|---|
| Graphics time per frame, square | about 47 ms | 28 ms |
| Graphics time per frame, pond | about 54 ms | 37 ms |
| Real window, square | 18 to 20 fps | 22 to 27 fps |
| Real window, pond | 16 to 17 fps | 18 to 21 fps |
| First start | 12 to 13 s | 7.5 s |

**Tested:** all 81 Node and 69 Python tests pass. Every quality setting drawn in the browser with no errors, compared by eye with the old pictures.

**Not done**
- Not measured on mains power, where the PC is about twice as fast. 60 fps there is likely in the square but not confirmed.
- About 4 seconds of the start still freeze the page, mostly drawing the textures and the ground map.
- Shadows are still the largest single cost. Simpler shadow shapes for the pines would be the next step.

## Winterlight Realms, phase 4: the sleigh (2026-12-23)

Nothing committed.

**What it is**
- Ansgar's red sleigh waits by the village gate. Press E to climb on. W pulls, S brakes and backs up, A and D steer, Space slides, R goes to the top of the hill, E gets off. On a touch screen: the left stick, plus buttons.
- A banked track of about 205 m runs from a new hill in the north-east, round the outside of the village, to the gate. It drops 11.6 m and has two small ramps. Lumi can also walk it.
- **Lantern run:** seven pairs of lanterns between two arches. The clock starts by itself at the top arch. Best time and most lanterns are saved and shown in the journal. Nothing is lost by missing one.
- Soft by design: it slows down among the houses, people wave when bumped, it is set upright if it tips, and it is turned back gently at the edge.

**How it is built** (all in `ui/winter/js/`)
- `run.js`: the line of the track, its height, banks, ramps and gates. No drawing, no physics.
- `sleigh.js`: the Jolt body. The ground, trunks, posts, walls and people are real obstacles. The physics is only fetched when Lumi comes within 5.5 m of the sleigh.
- `track.js`: the sleigh, lantern posts (they lean when brushed) and arches.
- `sim.js`: getting on and off, the run, the clock. `main.js`: keys, buttons, chase camera, Lumi's riding pose, snow spray. `audio.js`: runners, bells, bump, lantern notes.
- `world.js`: the hill is cut into `heightAt`, some outer pines moved off the track, and the walking limit includes it. `index.html` now allows WebAssembly, as Battle Realm and Aqua do.

**Tested**
- New `tests/winter-sleigh.test.mjs`, 10 tests with the real physics: getting on and off, pulling, braking, reversing, steering, sliding, the town speed limit, climbing the hill, all seven lanterns, best time kept, about 90 seconds of random driving, getting out of a snow bank, bumping people, memory. All pass, with the 9 village tests and all Python tests.
- In the browser: looked at from several sides, by day, dusk and night, and at phone size. No console errors.
- In a real window with simulated key presses: rode the whole run.

**Measured** (Intel Iris Xe, 660 x 480, Medium, night, on battery, one run each)

| | Before the sleigh | With it |
|---|---|---|
| Square | 26 to 27 fps | 26 fps |
| Pond | 21 to 24 fps | 21 to 22 fps |
| First start | 8.1 s | 7.7 s |
| Riding down | | 29 fps |
| E to riding | | 0.7 s, longest pause 0.14 s |

**Not done**
- The user says the sleigh feels good (23 Dec 2026), so speed, grip and lantern spacing stay as they are. Sounds not confirmed. No real phone.
- Four Aqua tests failed in the last full run (`tests/aqua.test.mjs`). The sleigh does not touch Aqua, and its files had been changed by other work minutes earlier.
- From the brief: racing against others, sleigh designs to choose, and the flying sleigh (planned with Aurora Skylands).

## Dragon Realms, phase 3: eggs, hatching and fuller bonding (2026-12-23)

**What changed** (nothing committed)
- Once Kindle is Familiar, an egg appears in the ruin. Carry it to the stone nest by the pond.
- It warms from your mittens, from Kindle (who goes to it and breathes a small flame) and slowly by itself. It never cools. It cracks at 35% and 70% and hatches at 100%.
- The hatchling is a young Emberwing: it follows you, naps and plays, can be stroked and fed, and grows with care. Name chosen in the pause menu (Pip, Cinder, Sorrel, Nib, Ash).
- Two new bond stages: Bonded (Kindle runs to greet you, stronger egg flame) and Best companion (it curls up beside you when you stand still).
- The camera now stays out of the ruin pillars.
- New: `js/nest.js`. Saved: `egg`, `warmth`, `baby`, `care`.

**Tested**
- `tests/dragons.test.mjs` 16 pass; `tests.test_dragons_app` passes.
- In the browser: took the egg, laid and warmed it, hatched it (warmth set high by hand), stroked the hatchling, saw Kindle curl up, pause menu with the name. No console errors.
- Real window, 640x440, both dragons: 35-49 fps at sharpness 0.75 (two runs).

**Not done**
- Not played by hand at real speed (from nest to hatch with no help is about 4 minutes); sound not heard; feeding the hatchling and Kindle's run to greet you checked by tests only; hatchling is a small copy of the adult rig; only one egg.
- Speed with two dragons should be measured on a quiet PC.

## Aqua Adventures, phase 6, third region: Tropical Paradise (2026-12-23)

**What changed** (nothing committed)
- Islands north of the first beach: a village with a dock, a hill with a waterfall and pool, a sandbar, a lagoon, two small islands, and a hidden lagoon inside a ring of rocks (the way in is under water).
- Three people: Juno the otter, Bo the capybara, Kelo the gecko. Four errands: roll three stones out of the brook so the waterfall runs, bring back six lanterns, meet six fish, find three islands.
- Fishing with a ribbon and no hook, at four places, nine fish. Nothing is hurt and nothing is lost by pulling late.
- Gifts: a bell, a painted sail (faster boat) and a flower garland (petals when you leap).
- New animals: Sunstripe angelfish, dolphins, hermit crabs, gulls. Own light, water colour, music and sounds. Seven map places, six shells, two badges, a third boat landing, and a pause menu button to go there.
- New files: `js/tropics.js` (data and fishing rules), `js/islands.js` (drawing).
- Fixed while looking: over-bright shallow water, reef corals on dry rock, the float hidden behind Lumi while fishing, a palm in front of the camera, crowded map names.

**Tested**
- 57 Aqua, 19 battle and character, and 70 Python tests pass.
- In the browser, with debug jumps between places: the stones, lanterns and islands errands from start to finish, fishing at all four places (4 of 9 fish), the boat, journal and map. No console errors.
- Real window, 1060x720, Medium: dock, waterfall and hidden lagoon 58 to 60 fps, underwater 54, lagoon 47 to 51, hilltop 40 to 43. The save came back after reopening.
- Older places, same day, new version against the version before the islands (one run each): first beach 47 to 50 against 49 to 56, coral village 40 to 44 against 43 to 48.

**Not done**
- Not played by hand. Sound not heard.
- The six-fish errand and its bell are checked by tests only. The swim under the ring's door is checked by a test, not looked at.
- The older places may have lost a few fps. The runs overlap, so it needs alternating runs on a quiet PC. The hilltop is the slowest new spot.

## Dragon Realms, phase 4: riding and flight (2026-12-23)

**What changed** (nothing committed)
- At Trusting, press R beside Kindle to climb on. Ride on foot, Space to take off.
- In the air: A and D steer, W and S set speed, Space flaps to climb, Shift dives, R lands. A dive's speed lifts you when you pull out. Buttons for Flap, Dive and Land for mouse and touch.
- Never-fail: it pulls up near the ground, the edge of the sky turns you home, and landing always finds open ground.
- Eight sky embers to fly through; they come back once all are collected.
- `js/flight.js` is the flight model; `js/sky.js` is Jolt (the Battle Realm's bundled copy): a ground mesh, trees, rocks, pillars and towers, and Kindle as a sliding round body. The page's CSP now allows WebAssembly.
- The ground reaches further, and shadows follow you up.

**Tested**
- `tests/dragons.test.mjs` 22 pass, including flight with real Jolt.
- Browser: climbed on, took off, turned, collected an ember, landed, narrow layout. No console errors.
- Real window, 640x440: Jolt loads; flew and landed. 29 fps in the first seconds, 44 fps after, at sharpness 0.75.

**Not done**
- Flight feel not tried by a person; sound not heard; touch not tried on a touch screen; no gamepad.
- Speed while flying is the lowest so far; measure on a quiet PC and full screen.
- The floating islands are out of reach (scenery only). Kindle does not grow to carry you; Lumi looks large on its back.

## Living room, phase 9: saves and QA of the whole (2026-12-23)

Committed 24 Dec 2026, not released.

**Checked**
- All 75 actions on all 37 things, one at a time: no errors, no stuck states.
- 850 random rapid actions (walking, trays, keys, tosses, lighting, leaving and re-entering): no errors, no two trays open, no lost panel.
- Switching to three other worlds with each tray, menu, nap or music running (24 cases): all closed and came back cleanly.
- Saves: none, not JSON, an old save, wrong types, an array, a string and nulls all load. Old values are kept and the new keys are added. The room save is about 3 KB against the 200 KB limit.

**Fixed:** leaving the room while a secret's sparkles were playing left them in the scene for good. Object count now stays level over repeated cycles.

**Tests:** Node 111 and Python 70 pass (some of these belong to other work in the repo).

**Outstanding**
- Frame rate could not be judged: the same build read anywhere from 11 to 60 fps in a real window today, and the released room 14 to 44. The new room does issue more draw calls (about 325 a frame against 80 to 190), so merging the small meshes is the thing to try if it feels slow.
- Nothing has been played by hand and no sound has been listened to.
- The real app's save-to-file step was not exercised end to end; only the room page and the app's Python tests.

## Dragon Realms, phase 5: Emberfall, the first kingdom (2026-12-23)

**What changed** (nothing committed)
- A volcanic land reached by flying through the orange ring past the old tree; a green ring leads home.
- Basalt, lava pools (you cannot walk into them), obsidian spires, a smoking mountain, steam vents that lift you in flight, ember newts.
- Ashka, the keeper, asks you to relight three braziers: two on foot with Kindle close, one from the air. That wakes the Elder, a much larger dragon.
- Reward: Kindle breathes flame whenever you press G.
- New `js/emberfall.js`; the land sits far to the east in the same world (`js/world.js`), so one rule set and one Jolt system serve both. Saved: `kindled`, `keeper`, `elder`.

**Tested**
- `tests/dragons.test.mjs` 25 pass (travel both ways, landing, braziers, Elder, flame, hatchling stays home).
- Browser: flew through the ring, landed, lit a brazier, saw Ashka and the awake Elder. No console errors after fixing a crash on first arrival (the keeper had no animation stance).
- Real window, 640x440: 24 fps in the first seconds over Emberfall, 39 after. The slowest reading so far; cause not investigated.

**Not done**
- Not played through by a person; sound not heard; talking to Ashka, the return ring and the flame button checked by tests or not at all in the browser.
- One small quest, no journal or map. You always start in the glade. The Elder reuses Kindle's model, larger and darker.

## Dragon Realms, phase 6: abilities (2026-12-23)

**What changed** (nothing committed)
- Wing gust (H), learned at "Trusting": clears three leaf drifts in the glade, each hiding an old stone with a line of story.
- Flame (G), the Elder's gift: now also lights three lanterns in the glade.
- An optional wisp dance in a ring of small stones: answer blue with a gust, orange with a flame (blue only before the flame). No timer, no failing, walking off ends it.
- A journal (J): abilities and discoveries, worked out from the save.
- Hints show in the goal line when something is within reach. Buttons wrap on narrow screens.
- New `js/powers.js`, `js/powers-view.js`, `js/journal.js`. Saved: `leaves`, `lanterns`, `dances`, `visited`.

**Tested**
- `tests/dragons.test.mjs` 29 pass; `tests/test_dragons_app.py` passes.
- Browser: gust cleared a drift, flame lit a lantern, dance started, journal opened, 390px width. No console errors.

**Not done**
- Not played by a person; sound not heard. The dance was finished in tests only. Speed not re-measured.
- No combat. Abilities are used by Kindle only, not the hatchling.
- Someone who reached Emberfall before this change shows it as undiscovered in the journal until they pass a ring again.

## Aqua Adventures: visual evolution of the whole world (2026-12-23)

Same places, controls, errands and saves; new surfaces, light, animals and behaviour. Nothing committed. Before and after pictures: `design/aqua-evolution/`.

**Audit found:** flat single-colour surfaces, wide ribbon kelp, one fish body in eleven colours, a coarse caustic net, a blank underside to the water, and animals that did not notice each other.

**Changed**
- Surfaces (`js/surface.js`): sand ripples, sediment and pebbles; layered, cracked, algae-grown rock; coral polyps and brain mazes; worn marble; turtle, manta, whale and jellyfish skin. All worked out in the shader from one small texture made at start.
- Plants and litter (`js/flora.js`): fourteen coral forms, leafy kelp lit through, grass, anemones, starfish, urchins, shells, stones and fossils.
- Light (`js/sea.js`): fine moving caustics, a bright rippled underside, broken coloured shafts, stronger colour loss with depth, distant mountains in haze, dithering against bands.
- Fish (`js/fishes.js`): each of the eleven schools and nine ribbon fish has its own outline, fins, scales, pattern and way of swimming.
- Ecosystem (`js/reeflife.js`, `js/creatures.js`): clownfish that hide in anemones, butterflyfish, parrotfish and lionfish at the coral, rays that lie in the sand, crabs, shrimps, eels and fry. Schools open up for mantas and the whale; one fish at a time strays and returns.
- Particles (`js/fx.js`): sand stirred by low swimming, drifting motes pushed by the swimmer, plankton that blinks only in the dark.

**Tested**
- 61 Aqua (4 new), 19 battle and character and 70 Python tests pass.
- Pictures compared at the same places, on High and Low; all twenty journal portraits and nine ribbon fish looked at.
- Real window, 1060x720, Medium, frames per second, old then new: village 46, 36; first beach 48, 42 to 46; under the isles 52, 44 to 45; lagoon 48, 47 to 49; hilltop 40, 36 to 43. Auto, just after opening: 44 to 49, 34. Opening takes about 12 seconds, was about 8.

**Not done**
- It costs speed: about a fifth in the village and about 4 seconds at opening. Other work was running on this PC; measure again on a quiet one.
- Not played by hand; no sound was added for the new animals or listened to.
- The new small animals are not in the journal. The palace, houses and people keep their simpler look. The eels' eyes sit slightly high.

## Aqua Adventures: speed check (2026-12-23)

Three versions in the same real window at Medium (836x546 drawn): A before Tropical Paradise, B with it, C with the new look.

| Place | A | B | C |
|---|---|---|---|
| Coral village: draws / thousand triangles per frame | 149 / 462 | 148 / 460 | 162 / 545 |
| First beach: same | 199 / 357 | 200 / 359 | 219 / 407 |
| Reef: same | 138 / 341 | 138 / 341 | 141 / 383 |
| Speed on battery, village / beach / reef | 26 / 31 / 35 fps | 28 / 29 / 29 fps | 22 / 24 / 26 fps, with battery saver on |

- Tropical Paradise adds no drawing work to the older places.
- The new look draws 12 to 18% more triangles there, with costlier surfaces.
- **Not settled:** one run per version, on battery (21% falling to 19%). C ran after battery saver came on, so its fps cannot be compared with A and B. Repeat on mains power, alternating the versions.

## Dragon Realms, phase 7: the Sanctuary (2026-12-23)

**What changed** (nothing committed)
- A new home, reached on foot through a stone arch near where you first step out, once you have met Kindle. Kindle and the hatchling come with you.
- A dragon hall with a wing monument, a warm roost, a pool, a feeding trough, and Bramble, a caretaker.
- Six circles to furnish from seven pieces; most unlock from discoveries already made.
- A mirror stone changes Kindle's scales: Ember and Ash at first, then Moss, Gold, Frost and Dusk.
- A resting Kindle strolls between favourite places. The journal counts the furnished circles.
- Speed: the dragon's teeth, spines, horns and claws are joined per bone (431 to 236 draw calls in the Sanctuary); on a PC that steps sharpness down to the lowest, shadows redraw every other frame.
- New `js/sanctuary.js`, `js/sanctuary-view.js`. Saved: `decor`, `scales`, `homed`.

**Tested**
- `tests/dragons.test.mjs` 35 pass; `tests/test_dragons_app.py` passes.
- Browser: arch, scenery, furnished circles, a scale change. No console errors.
- Real window, 640x440: Sanctuary 38 to 53 fps (22 to 26 before the speed work), Emberfall 51 to 54 (24 to 39 before). Readings on this PC vary a lot.

**Not done**
- Not played by a person; sound not heard. No riding or flight in the Sanctuary.
- One species, so the residents are Kindle and the hatchling. No separate habitats per species, training ground, or saddle and horn designs yet.
- Scales are cycled at the mirror with E; there is no menu with a preview of each.

## Dragon Realms, phase 8 (first part): Frostfang and a Frostscale (2026-12-23)

**What changed** (nothing committed)
- A second kingdom: fly through the blue ring west of the glade. Snow, a frozen lake, ice spires, pines, mountains, an aurora and falling snow.
- Neve watches over Rime, a Frostscale asleep in ice. Three ice seals melt to Kindle's flame (so the Elder comes first).
- Rime: a long neck, a crown of ice, narrow clear wings, no ember light. The dragon rig now takes these from `species.js`.
- Once awake you can say hello to Rime (E). When you next go home it moves to a cold pool in the Sanctuary.
- New `js/frost-view.js`. Saved: `frosted`, `seals`, `rime`, `rimeHome`, `greetings`.

**Tested**
- `tests/dragons.test.mjs` 38 pass; `tests/test_dragons_app.py` passes.
- Browser: flew through the blue ring, the seals and sleeping Rime, awake Rime there and in the Sanctuary. Seals were set directly, not melted by hand. No console errors.
- Real window, 640x440: Frostfang 53 to 55 fps.

**Not done**
- Not played by a person; sound not heard. The cold pool fix was not looked at again in the browser.
- Rime is a friend to greet, not a second companion: no trust stages, following or riding.
- Phase 8 still has Stormreach, Wildlands, Crystalheart, Shadowveil, Celestial, eight species, creatures, dungeons and legendary encounters.

## Dragon Realms, phase 8 (second part): the Verdant Wildlands (2026-12-23)

**What changed** (nothing committed)
- A third kingdom: fly through the gold ring east of the glade. Great trees, a clear pool, glowing caps and drifting motes.
- Bracken watches over Fern, asleep under the roots. A wing gust opens three great buds (Kindle's trust, no Elder needed).
- Fern, a Verdant: short neck, heavy shoulders, antlers, a ruff of leaves. Say hello with E. It moves to the Sanctuary when you next go home.
- New `js/wild-view.js` and `js/friends-view.js` (draws Rime and Fern; taken out of `frost-view.js`). Abilities in `powers.js` are now a table of what each one changes.
- Saved: `wilded`, `blooms`, `fern`, `fernHome`, `fernGreetings`.

**Tested**
- `tests/dragons.test.mjs` 40 pass; `tests/test_dragons_app.py` passes.
- Browser: flew through the gold ring, gusted one bud, saw Fern asleep, awake and at home. No console errors. Waking and moving home were set directly there; the tests cover them.
- Real window, 640x440: Wildlands 51 to 60 fps.

**Not done**
- Not played by a person; sound not heard.
- Fern is a friend to greet, like Rime: no trust stages, following or riding.
- Still to come: Stormreach, Crystalheart, Shadowveil, Celestial, seven species, creatures, dungeons, legendary encounters.

## Dragon Realms: visual evolution (2026-12-23)

An enhancement pass over every land and dragon, layout and rules unchanged. Details and before/after pictures in
`design/dragon-evolution/`. New: `js/surface.js`, `js/flora.js`, `js/atmosphere.js`, `js/history.js`. Fixed: flame and
carried seed now come from Kindle's mouth. 40 dragon tests and the app test pass; speed in the real window matches the
old version within its run-to-run swing. Not played by hand. Nothing committed.

## Dragon Realms, phase 8 (third part): Stormreach and a Stormcrest (2026-12-24)

**What changed** (nothing committed)
- A fourth new land: fly through the violet ring south of the glade. Bare rock above cloud, rain, distant lightning, floating stones.
- Gale tends three beacon rings on tall stacks of rock. Flying through each lights it; all three wake Volt. No flame or gust needed.
- Volt, a Stormcrest: slim, long swept wings, forked lightning horns, spark breath. Say hello with E. It moves to the Sanctuary when you next go home.
- New `js/storm-view.js`, wired into the visual pass (surfaces, ridges, light pools, rim light). Rain and lightning stop with reduced motion.
- Saved: `stormed`, `beacons`, `volt`, `voltHome`, `voltGreetings`.

**Tested**
- `tests/dragons.test.mjs` 42 pass; `tests/test_dragons_app.py` passed after the rules went in.
- Browser: flew through the violet ring and all three beacons; saw Volt awake there and, set directly, at home. No console errors.
- Real window, 640x440: Stormreach 47 to 49 fps, with the resolution stepped down to 1.

**Not done**
- Not played by a person; sound not heard. The thinner beacon beam was not looked at again in flight.
- Volt is a friend to greet: no trust stages, following or riding.
- Still to come: Crystalheart, Shadowveil, Celestial, six species, creatures, dungeons, legendary encounters.

## Battle Realm VFX, stage 1: Ember and impact frames (2026-12-24)

Waiting for the user to approve the look before it is repeated for other fighters. Not committed, not deployed.

**Built**
- `ui/battle/js/paint.js`: Ember's shapes (curling tongues, molten splashes, crescent cuts, small sun, blade of fire) painted once into frame sheets.
- `ui/battle/js/ember.js`: every Ember move drawn with those shapes from a fixed pool. Area shapes end at the real hit radius.
- Solar Burst: small sun overhead, cracked rock lifting and orbiting, sun shrinking to a white point, blade of fire crashing down, molten splash to the edge of the hit area.
- `impact.js` + `impact-rules.js`: impact frames traced from the fighters' real poses; the match waits while one shows.
- Setting "Impact frames": Full, Soft (one gentler drawing), Off. Reduce motion switches it to Soft. The flash setting lowers contrast. At most three drawings in any second.
- New synthesised sounds for Ember and for impact frames.
- Old fighter models are now freed between matches (geometry count used to climb every match; this predates this work).

**Tested**
- `node --test tests/battle.test.mjs`: 15 pass, including the two new rule tests.
- Every move captured frame by frame in a real window with no script errors. Stills in `design/impact-frames/`.
- Speed, Medium, Intel Iris Xe, alternating old and new code: idle 60 fps in both; Solar Burst runs 50 to 60 fps in both (this PC dips in the old version too, so 60 is not guaranteed).

**Not checked / known gaps**
- The first Solar Burst of a session sometimes has a 100 to 150 ms hitch (old code: 50 to 167 ms). Not traced to a cause.
- Sounds not listened to. Low quality and phone not looked at. Not played by hand at normal speed by a person.
- Stills were made with a throwaway test rig outside the repo.
- The top of the pasted brief (the definition of impact frames and effect style) was missing; the look follows the three reference images.

**Later on 24 Dec:** the user found the impact frames overwhelming, so they are removed (code, setting, sound, two tests; 13 battle tests pass). The stills in `design/impact-frames/` are old. The painted flame sheets (`ember.js`, `paint.js`) are to be replaced with Effekseer effects, waiting on approval to download the official 1.80.8 release files.

### Effekseer trial: Solar Burst (24 Dec)

- Official 1.80.8 web player (MIT) in `ui/battle/vendor/`, two CC0 sample effects in `ui/battle/effects/` (credits there), loaded by the new `js/efx.js`.
- Solar Burst now uses them: a fireball kindles over Ember, rock lifts and orbits, then a flame burst reaches the hit range (6.5 m). The painted sword of flame and splashes are gone from this move only. All other Ember moves still use the painted art.
- The battle page policy changed from `connect-src 'none'` to `'self'` so it can read its own effect files.
- `design/make_phone_site.py` now copies `.wasm`, `.efk`, `.png`, `.txt`. The phone site has not been rebuilt or redeployed.
- Checked: frame capture in a real window with no script errors; effects load through the app server with the page policy on; 13 battle tests pass. Not checked: frame rate, Low quality, phone, hand play.

### All Ember moves on Effekseer (24 Dec)

- Four CC0 sample effects (sun, burst, flame, hit). Swings are flame tongues laid along the arc of the hand; hits use the toon burst; the orb is a glowing 3D ball with a flame trail; slam and the ultimate use the flame burst and a ring of tongues.
- `paint.js` (painted sheets) is deleted and `ember.js` rewritten. The sun's point light is gone, to save frame time.
- Speed: nothing is drawn by Effekseer while nothing plays. It does not save and restore graphics state (three.js is reset instead).
- Measured on the Iris Xe at Medium, after a pause on the menu; readings varied a lot with other apps open. The one clean back-to-back pair: idle 54 fps (last commit 56), Solar Burst 46-51 fps (last commit 51-54).
- Checked: each move captured in a real window, no script errors; all four effects load through the app server with the page policy on; 13 battle tests pass. Not checked: Low quality, phone, hand play, sounds by ear.

### Frost moves (24 Dec)

- New `ui/battle/js/frost.js`: solid six-sided crystals and flying shards in the arena's own flat-shaded style, plus three CC0 Effekseer effects (water splash, spray, falling snow crystals). Frost no longer uses the glow dots.
- Swings raise crystals along the hand's arc, the launcher builds a rising stair, the slam throws two rings, Frost Slide lays crystals either side, Ice Shard is a faceted cluster, Crystal Prison shows low points as its warning and then closes, Frozen Horizon sends a ring of crystals out to 14 units (kept off the lava) and raises spires on the far side.
- Readable: the floor warning ring stays; tall spires leave the viewer's side open and drop low if they would cover a fighter.
- Checked: moves captured in a real window, no script errors; the new files load through the app server with the page policy on; 13 battle tests pass.
- Speed (Iris Xe, Medium, three back-to-back pairs against the last commit): idle 60 both; during Frozen Horizon both ranged about 47-60 fps. Worst single frame was 133 ms twice in one Frost run, against 100 ms at most for the last commit.
- Not checked: Low quality, phone, hand play, sounds (Frost's are unchanged), a 20-match soak.

### Volt moves (24 Dec)

- New `ui/battle/js/volt.js`: solid three-sided forks with hard corners (amber, white heart, some blue), faceted after-images, and Effekseer "MagicThunder" (CC0) for bolts from the sky. Volt no longer uses the glow dots.
- Swings are one zigzag along the hand's arc, the launcher sends forks upward, the slam runs forks over the floor to the edge of its range, Lightning Step leaves a fork and after-images, Static Bolt is a zigzag, Thunder Chain strikes from Volt and the sky, Electric Overdrive is a thunder pillar followed by a crackling mantle (with after-images while running) for as long as the boost lasts.
- The hit light is weaker for Volt, so the floor does not wash out under the forks.
- Checked: moves captured in a real window, no script errors; the new files load through the app server with the page policy on; 13 battle tests pass.
- Speed (Iris Xe, Medium, three back-to-back pairs against the last commit): idle 58-60 both; during Electric Overdrive both ranged about 49-60 fps, no clear difference.
- Not checked: Low quality, phone, hand play, sounds (Volt's are unchanged), a 20-match soak.

### Nova moves (24 Dec)

- New `ui/battle/js/nova.js`: solid four-point stars, thin lensing rings, faceted rocks and comets, and Effekseer "SonicBoom" (CC0) for detonations. Nova no longer uses the glow dots.
- Swings light stars along the hand's arc, the launcher spirals them upward, hits flare and ring, the slam sends rings to the edge of its range, Comet is a ringed rock, Gravity Pulse pulls rings and stars inward with a white ring at its reach, Starfall shows ringed targets and meteors falling, Supernova drags stars and rocks into a collapsing star and then detonates.
- Checked: moves captured in a real window, no script errors; the new files load through the app server with the page policy on; 13 battle tests pass.
- Speed (Iris Xe, Medium, three back-to-back pairs against the last commit): during Supernova, average 55.6 fps against 57.1; idle 60.
- Not checked: Low quality, phone, hand play, sounds (Nova's are unchanged), a 20-match soak.

### Verdant moves (24 Dec)

- New `ui/battle/js/verdant.js`: ribbons that draw themselves, leaves, ripples, plus signs, a lotus and little trees, with Effekseer "MagicHeal2" (CC0, tinted green; `efx.play` gained a `tint` option). Verdant no longer uses the glow dots or the old zone disc.
- Swings are ribbons shedding leaves, the launcher winds two ribbons upward, hits ripple and flower, Seed Toss is a seed with two leaves, Vine Snare shows sprouts and a ring as its warning then winds vines round the spot, Bloom Shield opens petals and lifts plus signs, Ancient Grove opens a lotus, spirals ribbons out and raises a ring of trees (saplings on the viewer's side) that stands while the zone lasts.
- Changed after capture: petals lowered and made see-through, light shafts smaller, gathering ribbons moved below the face.
- Checked: moves captured in a real window, no script errors; the new files load through the app server with the page policy on; 13 battle tests pass.
- Speed (Iris Xe, Medium, three back-to-back pairs against the last commit): about 60 fps both; worst frame 34 ms against 18.
- Not checked: Low quality, phone, hand play, sounds (Verdant's are unchanged), a 20-match soak.

### Shadow moves (24 Dec)

- New `ui/battle/js/shadow.js`: ink strokes with a violet edge, torn holes and droplets; no new effect files (the Effekseer "nova" burst, tinted violet, marks Eclipse).
- Swings are brush strokes, the launcher three claw marks, Dusk Orb a black ball in a violet shell, Shadow Blink ink where Shadow left and arrived, Rift Strike a tear that creeps open as its warning and then throws up blades. Eclipse darkens the arena (not the fighters), opens a black sun and lays slashes one by one.
- Fixed a game bug found on the way: Eclipse, being a "wave" move, also laid Frost's ice patch with no end time, so the whole arena stayed ice for the rest of the match. A new test covers it.
- Changed after capture: the dark now lasts as long as the move does (it ended early when the game slowed for the close-up), a smaller sun, swing strokes drawn over the bodies (the rival hid them) and thinned so they do not cover the fighters.
- Checked: moves captured in a real window, no script errors; files load through the app server; 14 battle tests pass.
- Speed (Iris Xe, Medium, three back-to-back pairs against the last commit): level (39-47 fps new, 35-49 old). The PC was slower than in earlier runs, when both gave about 60.
- Not checked: Low quality, phone, hand play, sounds (Shadow's are unchanged), a 20-match soak.

### Lumen Lumi, the seventh fighter (24 Dec)

- New `light` element, gold. Sword of light for the basic attacks, Light Lance (a thrown sword), Comet Dash, Dome of Light (pushes the rival away and leaves a small shield for 3 s) and Daybreak (wings open and rings of swords sweep out to 5.2 m).
- New `ui/battle/js/lumen.js` for the effects; the model has a held sword, a halo and a ring of five swords; own stance, selection-screen flourish, win pose and sounds. Selection cards go four across on narrow screens. `sim.js`: a burst may now grant a shield.
- Balance: `power` 1.1. Rival v rival, 96 matches each: ember 50%, frost 51%, volt 58%, nova 48%, verdant 48%, shadow 51%, lumen 44%.
- Checked: moves captured in a real window, no script errors; selection screen looked at in three window sizes; 16 battle tests pass. Speed level with Ember on the same build (about 45 fps each on a PC that was slow that day).
- Not checked: the sounds by ear, Low quality, a real phone, hand play, a 20-match soak.

### Battle Realm stage 3: power combos (24 Dec)

- Two named power combos per fighter, made of existing moves; every step must land. A finisher adds damage, its own camera shot, the name on screen, a burst of the fighter's shapes and a sound. A guarded or parried hit drops the combo.
- Overdrive: the ultimate pressed within 50 ticks of a finisher holds and pulls the rival in, hits harder and strikes twice more.
- Reactions: shatter (fire or any heavy blow on a frozen rival; fire alone could not happen one-on-one), uproot (the same on a rooted rival), overload (electricity pops a shield), nightfall (void hits a slowed rival harder). Conduct unchanged.
- Pause menu lists the combos; Training has a strip that lights each step and switches between the two. The Hard rival uses them.
- No impact frames (removed earlier at the owner's request). Slam reaches 2.4 m up (was 1.8). Cutscene cameras stop short of walls and platforms. `power`: ember 1.3, volt 0.68.
- Balance, Hard rival v Hard rival, 144 matches each: 44% to 57%. Longest combo seen: 10 hits.
- Checked: 19 battle tests; all 14 combos played by key press in a real window (finisher and overdrive each); practice strip and pause list on desktop and a phone-sized screen; speed 55 to 60 fps, in line with a plain ultimate; no memory growth (scene shapes identical on repeat matches, nothing left outside the scene).
- One earlier capture run saved black frames for two combos. It did not recur in full reruns (no black frame, no lost graphics context); it ran while the browser pane was also drawing, which is the likely but unproven cause.
- Not checked: the new sounds by ear, Low quality, a real phone, playing by hand (how forgiving the timing feels).

### Battle Realm stage 4: selection screen, skins, signature animations (25 Dec)

- Selection: the roster sits under a "Lumis" heading (a "Creatures" group appears with stage 5), the chosen fighter stands on a floor circle of its element with drifting pieces and tinted light, arrow keys move within the roster and the looks, and a controller can move and press in the menus.
- Signature performance on pick, about 2.9 s: the small character moment, a burst of the fighter's own effects, a final pose, then the idle. Each part has a sound. Picking another cuts it short.
- Skins: three battle skins per fighter (everyday, armoured, legendary), 21 in all, in `js/battle-skins.js`. The older skins stay. A picture strip replaces the Look list. Legendaries recolour that fighter's effects. No purchases; skins change no numbers.
- Large back pieces (wings, rings, discs) are drawn at 62% during fights so they do not cover the fighter.
- Versus screen for a first fight: both fighters posed, split by colour, a progress bar over the real work (physics, models, effects, shaders). Any key or tap goes on once loaded. It replaces the old one-by-one entrance; rematches and Training go straight in.
- Materials are no longer disposed between fighters, so shaders are built once (picking used to stall).
- Checked: 21 battle tests (every skin changes the outline and leaves both eyes visible); in a real window, all seven performances and legendaries, 22 fights with memory level, loads about 0.5 s, ultimates 53-57 fps with the processor free (35-45 fps when other programs held it at 100%, stage 3's build likewise); desktop, phone portrait and landscape layouts; arrow keys; key skip.
- Not checked: the sounds by ear, a real controller, a real phone, Low quality, screen reader, the reduced-motion screen by eye.

### Battle Realm stage 5: creatures (25 Dec)

- Three creature fighters, also rivals, under a "Creatures" heading: Gargoyle (Wing Gust, Dive Slam, Stone Skin, Cathedral of Spires), Dragon (tail sweep, Cinder Spit, Wing Leap, Long Breath, Skyfire) and Abyss Beast (Devouring Orb, Grasping Deep, Burrow, The Maw). Each has two power combos.
- Body size is now fighter data (`BODY` in `js/data.js`) and is used by physics, melee, shots, traps, pushing apart, blinks, the rival, camera and health markers. The Lumis' numbers are unchanged.
- New move kinds in `sim.js`: `leap`, `line`, `burrow`.
- Bodies in `js/creatures.js` behind `buildFighter`, the same interface as a Lumi. The Dragon is the Dragon Realms rig, copied into `js/dragon/` by `design/make_battle_dragon.py` (run it again after changing the rig). Effects in `js/creature-fx.js`; a synthesised voice each.
- Creatures have no battle skins or wardrobe looks: the strip is hidden for them.
- Fixed on the way: finished fighter bodies now free their textures and skeletons (the Dragon leaked about 4 textures a match); the first pick of the Dragon froze the screen for 2 s (now warmed while the screen loads, worst frame 67 ms); the ten-card list overlapped the title.
- Balance, Hard rival v Hard rival, 450 matches each: 46% to 54%. `power`: ember 1.28, frost 1.21, volt 0.58, nova 1.17, verdant 0.86, shadow 0.78, lumen 1.11, gargoyle 1.21, dragon 1.6, abyss 0.92.
- Checked: 25 battle tests; all 18 creature moves (light, heavy and four others each) in a real window with pictures (`design/effekseer/stage5-*.jpg`), no script errors; ultimates 60 fps at Medium; scene shapes and textures level over 20 matches.
- Not checked: sounds by ear, hand play, Low quality, a real phone, hit reaction, dizzy and victory poses by eye, air moves and the slam, the move demos on the selection screen, the 20-match run was not repeated after the last small changes (crack brightness, portrait distance, Dragon power). Two window captures stalled once each and did not on rerun; cause not proven (the window losing focus is the likely one).

### Battle Realm: creature redesign and four arenas (25 Dec)

- **Gargoyle** is now a dark plated golem: gold light in the cracks and joints, carved signs, heavy fists, moss, stone wings and horns. **Dragon** has elder colours, two great horns, a glow that swells before it breathes. **Abyss Beast** is rebuilt: hooded mantle, one great eye with lesser ones, two rings of teeth, eight tentacles with suckers, crown of spines. Moves and numbers unchanged.
- **Arenas**, picked beside Rival and Difficulty and remembered: Ember Colosseum (lava), Mossgate Ruins (jungle, water), Frostpeak Summit (snow, aurora, cloud sea), Astral Sanctum (runes, floating stones, nebula). One shared layout, so rules and balance do not change. Each has its own painted floor and sky, lighting, drifting particles and colour grade (grade off on Low and high contrast). Reduced motion holds the scenery still.
- Everything is painted and shaped in code (`js/textures.js`, `js/arena-themes.js`, `js/arena.js`). No downloads.
- Fixed on the way: the selection screen showed a creature far off (its camera measured a strip that creatures do not have).
- For speed: still pieces are welded (`weld` in `textures.js`), teeth and suckers are drawn as batches, small parts cast no shadow, only play surfaces catch shadows, the arena uses a lighter material and shadows use the harder-edged kind.
- **Speed, on this PC's Intel graphics, real window:** frame work for Ember v Frost 19 ms against 17 ms before this change; creature v creature 25 to 26 ms. On Auto, Ember v Frost held 55 fps (same as before) at 85% resolution (before: full), and Dragon v Abyss Beast 47 fps at 65% with shadows off. Fixed at Medium, the last run over all four arenas gave 25 to 34 fps with two creatures and 39 to 42 fps for Ember v Frost in Astral Sanctum. **The 60 fps Medium target is not met.** Visiting an arena for the first time pauses the selection screen for about 1.2 to 1.9 s while it is painted. No script errors; shapes and textures did not grow over 20 matches. Figures on this PC swung widely between runs.
- Checked: 25 battle tests; the four arenas and three bodies by eye in stills and window captures.
- Not checked: hand play, every creature move since the redesign by eye, hit, dizzy and victory poses, Low quality, a real phone, arena picker by keyboard or controller.

### Battle Realm next evolution, stage 0: speed and footing (25 Dec)

Plan: `design/lumi-next-evolution-plan.md` (approved 25 Dec). Not committed.

Changed:
- Floor, rock and wood are painted on a background thread (`ui/battle/js/arena-painter.js`). All four places are
  painted one after another after the screen opens; a fight waits if its place is not ready.
- A place already visited is kept built, so going back to it is instant.
- Only big creature parts cast shadows: about 50 fewer draws in a creature fight (299 to 248 in one measured pair).
- `design/measure_battle.py` measures the arena-switch freeze and three match-ups in a real window at Medium.

Speed on this PC (Intel Iris Xe, mains power, 1266 wide):
- Switching arena: the screen stood still about 1.6 to 2 s before (painting alone, timed in Node); now 0.25 to
  0.9 s on first build and under 0.1 s going back.
- Fights: **60 fps is not shown yet.** Quietest run, before the shadow change: Ember v Frost 46, Dragon v Abyss 29,
  Gargoyle v Dragon 33 fps. Last run, with the processor busy at the start: 29, 26, 39 fps. The graphics card's
  work per frame was 9 to 15 ms and the game's code 8 to 10 ms, both under the 16.7 ms of a 60 fps frame.
- The pre-change copy did not finish a clean run, so there is no like-for-like fps comparison.
- Readings swing widely: other programs (tests from another project, Chrome, headless Edge) kept loading the PC.

Tests: 25/25 battle tests. Browser check: every arena switches, Low and back to Medium, no script errors.

Not done or not checked: simpler creature bodies at a distance (not built); a run with other programs closed;
the background painting in the packaged app and on a phone; playing by hand.

### Battle Realm next evolution, stage 1: flight and the Sky arena (26 Dec)

Not committed.

Flight and air combat (all arenas):
- Hold Jump after the double jump to fly: about 3 s of stamina (a fourth bar), refills on the ground. A hit ends
  the flight until Jump is pressed again.
- The air dodge goes further and stays level.
- Juggled, press Dodge after the third hit to break away: once per time in the air, costs stamina.

Sky arena (Frostpeak Summit):
- Deck of radius 8 (was 13), four moving platforms, the launch pad. No ledges, pillars or crates.
- A gust every 11 s, warned 1.4 s ahead, pushing harder in the air. Streaks, map arrow and sound show it.
- Three lives: each fall takes one and no health. The other arenas are unchanged.

Under it:
- Each arena now has its own layout in `data.js` (`ARENAS`), used by physics, rules, rival, camera, map and scenery.
- The rival recovers from over the drop, chases upward, stays off platform edges and sometimes breaks juggles.
- The camera frames height. Sliders for effects, music, and wind and place volume. New sounds for flying, escape,
  gusts, falls, and air, launcher and slam hits.

Tests: 31/31 battle tests, including flight, escape, lives, wind, platforms and a rival v rival match in the sky.
Browser check: flying by key, a Hard rival fight with a gust and falls, back to Ember, the three sliders; no script
errors (the 404s are sound files the particle effects name but were never shipped).

Not checked: playing by hand, the sounds by ear, touch and controller, the move demo in the sky, speed, the web
copy. Balance (`power`) not retuned for the smaller deck or flight.

### Battle Realm next evolution, stage 2: water (26 Dec)

Not committed. Mossgate Ruins is now flooded.

- Layout: a middle island, four side blocks, two ledges and a floating platform in a pool 3.6 m deep.
- Tide: every 26 s the water rises 2.2 m over 4 s (warned 2 s ahead), stays 8 s and falls. At high tide the islands
  are under 0.9 m: you wade.
- Swimming: in deep water you float. Jump at the surface to leap out (with the air jumps back), hold Jump to
  swim up, hold Block to dive, Heavy bursts upward. Falling in is not a knock-out.
- Elements: water weakens fire (x0.65) and puts fire shots out; lightning does x1.35 and a volt special loosed in
  the water reaches a rival in it within 7 m; frost shots and specials leave ice rafts (4 at most, 7 s).
- The rival swims, dives after you and leaps out.
- Picture and sound: water surface and ice rafts, splashes, map, camera follows below the surface; sounds for
  splashes, tide, fizzle, ice and spread; everything is muffled while you are under.

Tests: 37/37 battle tests (6 new: tide, swim and leap, fire and lightning, rafts, burst, rival v rival).
Browser check: swimming, a frost raft holding the rival, the tide warning, switching the three arenas; no script
errors.

Not checked: playing by hand, the sounds by ear (underwater muffle included), diving on screen, lightning spread
on screen, touch and controller, speed (the water is new transparent drawing), the web copy. The camera can sit
close when a pillar is in the way. Fighters were not rebalanced; fire is weaker here.

### Battle Realm next evolution, stage 3: changing ground (26 Dec)

Not committed. The Ember Colosseum now gives way as the fight goes.

- The outer floor drops off in two steps (radius 13 to 10.6 to 8.2). A step comes when either fighter is down to
  two thirds, then one third, of health, or after 35 s and 70 s. Warned 3 s ahead: the ring about to fall
  pulses, with a banner and cracking sound.
- The three pillars break under attacks and shots (45 damage each) and leave rubble. The far one falls with the
  second step, as do crates, lamps and the launch pad.
- The rival walks off a ring that is about to go and keeps to the floor that is left.
- Each match starts whole again.

Tests: 41/41 battle tests (4 new: two-step fall, early fall on low health, breaking cover, rival v rival).
Browser check: warning, both falls, rubble, a rematch starting whole; no script errors.

Not checked: playing by hand, the sounds by ear, the fall animation frame by frame, touch and controller, speed,
the web copy. The warning tint is soft against the lava. Rubble has no collision. Elements have no new effect
here.

### Battle Realm next evolution, stage 4: open air (26 Dec)

Not committed. The Astral Sanctum has no floor.

- You hang in the air. Hold Jump to rise, Block to sink (it still guards). Rising costs stamina; with none you
  drift down. Six drifting crystals give back 60 and return after 8 s.
- Three lives: falling below costs one. The edge (radius 12) pushes you back; the ceiling stops you at 11.
- Hovering counts as standing for attacks. After a launcher, Jump follows up; air hits work, and the slam dives
  onto the rival and spikes them downward.
- The rival flies to meet you, guards, dodges and goes for crystals when spent.
- To read height: hoops mark the edge, rings lie far below, and a line drops from each fighter. Crystals show on
  the map. The camera pulls back further when the two are far apart in height (all arenas).

Tests: 46/46 battle tests (5 new: hover, stamina/crystal/fall, edge, launcher-to-slam, two rival v rival).
Browser check: rising by key, a Hard rival fight, both fighters in view 10 m apart, about 59 fps in training on
Medium with the pane shown; no script errors.

Not checked: playing by hand, the sounds by ear, touch and controller, speed in a real fight, the web copy.
Power combos and leap or burrow moves were not each tried in open air. No floor ice from Frost's wave here.

### Battle Realm next evolution, stage 5: the first boss, the Gate Warden (26 Dec, Claude Code)

**Play it:** choose a fighter, then "Boss: Gate Warden" on the selection screen. Difficulty changes how hard it hits (Easy 0.65, Normal 1, Hard 1.3).

- **The boss:** a new body (tall stone guardian in verdigris armour, door-shaped shield, long hammer) on a moonlit court, "The Old Gate". 360 health; yours is 140. It never flinches.
- **Two warnings:** gold with a solid rim can be blocked or perfect-blocked; red with a hatched fill and toothed rim must be dodged. Each has its own sound. The marked shape is the one the rules test.
- **Attacks:** Shield Sweep, Gate Hammer, Wall Charge (phase 1); Ground Break, Homing Shield (thrown out and back) and falling stones (phase 2); Falling Gate leap (phase 3, about 15% faster). Ground Break and Falling Gate miss you if you are high enough.
- **Balance bar:** hits and perfect blocks fill it. Full, the Warden kneels; the first heavy, launcher or slam is the Gatebreaker finisher.
- **Phases:** at 240 and 120 health, with a short cutscene any press skips; you get 25 health back. Phase 3 breaks away the outer floor. Losing restarts at the phase reached; "Start over" goes back to phase 1.
- **Sound:** synthesised in code: warnings, blows, falling stones, stagger, phase change and its own march that gathers pace.
- **Code:** `js/boss.js` (rules), `js/boss-view.js` (marks, shield, gate, cracks); small changes to `sim.js`, `data.js`, `creatures.js`, `arena-themes.js`, `audio.js`, `hud.js`, `main.js`, `index.html`, `battle.css`.

**Checked:** 52/52 battle tests, six of them new (each attack hurts inside its mark and not outside; blocking; balance and finisher; checkpoints; a scripted player who reads the marks wins in 45 s with 61 health; one who stands still loses in 14 s). In the browser pane: gold, red and line marks, falling stones, thrown shield, phases 2 and 3, kneeling, the retry screen, back to a normal fight, an 844x390 view (57 fps on Medium, one five-second reading).

**Not checked:** played by hand; whether the difficulty feels fair; the sounds and music by ear; touch and controller; the web copy; frame rate through a whole fight; the cutscene camera as it moves; the finisher shot; other fighters than in the tests (the scripted player used Ember).

### Battle Realm next evolution, stage 6: the Stone Colossus (26 Dec, Claude Code)

**Play it:** choose a fighter, then "Boss: Stone Colossus" on the selection screen. Difficulty changes how hard it hits.

- **The boss:** a giant filling the far edge of a new dusk court, "The Sleeping Mountain". It is hurt only at glowing weak points; a white ring marks the one you are aimed at.
- **Phase 1:** it slams its fists (red circle). A fist stays stuck in the floor for about 4.5 s: break both.
- **Phase 2:** stone ledges climb its arms. Break the core on each shoulder. Double jump or fly; each step is 1.7 m. Earthshake shakes the whole floor, so be on a ledge or in the air. Stones fall, and Rune Glare (gold) finds you at any height.
- **Phase 3:** the chest plate falls away. Ledges lead up the middle to the heart.
- **Also:** Arm Sweep (gold strip, can be blocked or jumped), balance bar and finisher, checkpoints, skippable cutscenes, camera kept on the near side.
- **Code:** `js/colossus.js` (rules), `js/colossus-view.js` (giant, ledges, weak points); `physics.js` gained `addBlock`/`removeBlock`.

**Checked:** 57/57 battle tests, five new (hurt only at a weak point in reach; blows hit inside their marks and not outside; Earthshake misses those on ledges; every ledge route climbed by double jumps; a scripted player breaks every point, one who stands still loses). That winning script could not be hurt, so it shows the points can be broken, not that the fight is fair. In the browser pane: all three phases, the slam, a mark on a ledge, the versus picture, the victory screen and the return to the menu.

**Not checked:** played by hand; difficulty; sounds by ear (it reuses the Warden's warnings and march); touch and controller; frame rate (the session was not on screen, so the pane was throttled); cutscene camera in motion; the finisher; a narrow window during the fight.

### Battle Realm next evolution, stage 7: the Tide Serpent (26 Dec, Claude Code)

**Play it:** choose a fighter, then "Boss: Tide Serpent" on the selection screen.

- **The arena:** "The Deep Lagoon", a round stone island under a night sky. The water stands higher each phase: dry, awash, then deep under.
- **The boss:** a sea serpent rising at the far side, hurt only at its glowing scales.
- **Phase 1:** its head lunges onto the island (red circle) and stays stuck a few seconds. Strike the scale on its brow.
- **Phase 2:** coils surface as ledges. Climb them and break the two coil scales. Tidal Wave sweeps everything low, so be up on a coil.
- **Phase 3:** jump out of the water from coil to coil up to the scale on its throat.
- **Also:** Tail Lash (gold strip), Water Spout (gold circle), falling water, balance bar and finisher, checkpoints.
- **Code:** `js/serpent.js` (what is different), `js/serpent-view.js`. `js/colossus.js` now runs both giants from a spec; boss fights hold the water level in place of the arena's tide.

**Checked:** 61/61 battle tests, four new (water per phase and checkpoints; blows hit inside their marks only, dry or afloat; coils climbed out of the water and clear of the wave; a scripted player breaks every scale in 53 s, one standing still loses). That player could not be hurt, so this does not show the fight is fair. In the browser pane: all three phases, the win screen, the return to the menu, the versus picture, and the Colossus still drawing as before.

**Not checked:** played by hand; difficulty; sounds by ear (it reuses the other bosses' warnings and music; neither giant has its own yet, which the plan asks for); touch and controller; frame rate; cutscene camera in motion; ice floes and lightning-through-water during this fight.

**Redesign (27 Dec), from two reference pictures the user sent:** the Serpent is now one smooth body with pale belly plates, rows of blade scales, glowing crystals and runes, a sigil on its brow, fangs and a forked tongue, rising from its own coils with a ring of runes behind. The art is our own, built in code; nothing from the pictures is used. Also fixed: a hit in this fight raised an error (its effect colours were missing), now covered by a test. 62/62 battle tests. Seen in the browser pane: the three phases and the versus picture. Frame rate unchecked.

**Second pass (27 Dec), at the user's "keep refining":** leaf-shaped layered scales, a dark inked edge, more and brighter runes, slanted glowing eyes, a larger brow sign, a flicking tongue, armour fringes on the coil ledges, falling water that looks like water, and a scaled (not pale) heap of coils. Seen in the browser pane, close up and in all three phases. Not judged in motion at full speed.

### Battle Realm next evolution, stage 8: polish (26 Dec, Claude Code)

Changed:
- The Stone Colossus and the Tide Serpent have their own synthesised music, warnings, blows, falls and
  phase changes (`audio.js`); the two boss arenas have their own moving air. The Warden is unchanged.
- The Serpent's small fixed pieces are welded into one mesh per material (`serpent-view.js`). In the browser
  pane at 1280x720, phase 3 drew 146 calls after; the real window showed 343 to 415 before. The two were not
  measured the same way, and the after figure is **not** confirmed in the real window.
- `design/measure_battle.py` also measures the three bosses.
- Fixed during this stage: the new sounds broke the selection screen (no match there) and stopped fights
  starting. The test now covers it.

Speed (Intel Iris Xe, real window, 1266 wide, **on battery**, so not the 60 fps target's conditions):
- Ember v Frost 20 fps, Dragon v Abyss 12, Gargoyle v Dragon 13 to 14; Warden 19, Colossus 22, Serpent 10.
- The last commit before this plan (5ee88d6) ran Ember v Frost at 29 to 32 fps on the same day. A plain fight
  is **slower than before the plan** (code per frame about 9.5 to 12.5 ms, graphics 17 to 19.5 ms). The cause
  is not found. Colour grade and panel blur account for only about 4 fps (training-mode A/B).
- 60 fps is not met.
- **Full run on mains (28 Dec), this replaces the battery figures above:** two clean runs of the new version
  and one of 5ee88d6, real window at Medium.
  | Scene | before plan | now, run 1 | now, run 2 |
  |---|---|---|---|
  | Ember v Frost | 41 | 47 | 49 |
  | Dragon v Abyss | | 45 | 42 |
  | Gargoyle v Dragon | | 32 | 29 |
  | Gate Warden | | 44 | 32 |
  | Stone Colossus | | 46 | 32 |
  | Tide Serpent | | 45 | 38 |
- The "slower than before the plan" finding was wrong: it came from running on battery. The Serpent's draw
  calls are confirmed down in the real window (179 to 180).
- A training scene (rival idle) held 57 to 60 fps with the processor quiet; removing the colour grade and
  blur made no difference. **60 fps is not met in real fights** (29 to 49), and readings swing between runs.

Balance (computer against computer, normal, every pairing, 540 matches per arena):
- No arena favours a side or runs long: median 19 to 23 s, 3 of 2160 unfinished after 3 minutes.
- Fighters are uneven: Volt wins 6 to 25%, Dragon 71 to 81%. Volt was already weak before the plan (15%).
  No numbers were changed. Computer play is a rough guide to how people would do.

Phone: selection screen at 390x844 and 844x390, and a boss fight with touch controls at 844x390, have no
overlaps (browser pane, not a real phone).

Tests: 63/63 battle tests.

Not checked: any hand play, the sounds by ear, boss difficulty, a controller, the web copy.
 So the plan's "done means" items are not yet confirmed.

### Winterlight Realms: the whole world, phone controls and a web link (25 Dec, Claude Code)

- **Eight new regions** in `ui/winter/js/realm/`: Frostpine Forest, Snowfall Harbor, Gingerbread Hollow, Crystal Frost Kingdom, Northstar Mountains, Hidden Workshop, Aurora Skylands, Forgotten Winter Kingdom. Each has its own story steps, people, a hidden ten-note song and things to find. `lands.js` is data, `sim.js` the rules, `phys.js` Jolt (walking, carrying, throwing, boat, flying sleigh), `view.js` and `models.js` the drawing, `trip.js` the travelling.
- **Story to the end:** seven Star Fragments, the Heart, and an ending where the star returns to the tree and everyone Lumi met comes to the square.
- **To share:** postcards (saved, or sent with the phone's share sheet; inside the app they go to Pictures through `winter_photo`), and gift links. A gift's words are in the part of the link after `#`, which is not sent to any server.
- **Phone screen, after the owner's reference pictures:** a resting ring joystick with four arrows, icon buttons fanned round one big one, a round minimap, a compass strip with a star on the goal, a badge with seven fragment stars, and an objective card. `touch.js`, `radar.js`. Desktop is unchanged.
- **Fixed on the way:** rock looked speckled; the boat started facing the shore; a tree filled the camera beside the flying sleigh; villagers walked in front of conversations; photos were as coarse as the game's lowered resolution; ending could be hidden behind a "Talk to" prompt.
- **Web link:** https://lumi-winterlight.netlify.app (Netlify team mrjayhub, its own project). `python design/make_winter_site.py` builds `design/netlify-winter` (ignored by git): 49 files, 4.7 MB, game files only. Deploy from a copy outside the repo.
- Checked: 37 Winterlight Node tests, 98 Python tests (one fails, see below). All regions looked at. In an emulated phone, upright and sideways, with real touch events: walking, talking, map, journal, photo, gift opening and wrapping, boat, flying. The live link: page, gift, one region, physics file.
- Speed: not settled. The PC was on battery with the processor at 100% from other programs: 12 to 20 fps at Medium. In the same minutes the last commit's village gave the same (67 ms a frame; now 67 to 83), and no region was slower than the village. Measure again on mains power.
- Not checked: a real phone or iPhone, sound by ear, playing the whole story by hand in one sitting (tests play each region), Low and Ultra by eye in the regions, the in-app postcard save in the real window.
- Known: `tests/test_battle_app.py` `test_realm_cannot_go_online...` fails because the committed Battle Realm page says `connect-src 'self'`. Not from this work, left alone.

### Winterlight Realms: showing newcomers the way (25 Dec, Claude Code)

- **First tips** (`js/guide.js`): walk, look, follow the light, use, map and journal. One at a time, each goes when it is done; "Skip tips" ends them and settings can bring them back. Separate words for keyboard and touch. People with an older save see none.
- **The way:** a gold light goes ahead of Lumi in the village as well (before, only in the regions), a column of light stands over the next step, and the objective card has an arrow and a distance. After about 40 seconds without getting nearer a line says which way to turn; in the bauble hunt the light then shows the nearest one. "Show the way" in settings turns it all off.
- **Map:** one place is marked "Go here next". A finished region points at its signpost. Compass and round map now also on PC.
- **Fixed on the way:** hints that named keys on phones; the light stood inside the great tree's trunk; a failed start left "Waiting for the snow" up for ever (`js/boot.js` now says what to do).
- **Loading:** a progress bar, and the web copy asks for all scripts at once. Automatic picture quality steps down faster on slow devices.
- Checked: 44 Winterlight Node tests, among them a bot that wakes the great tree by only following the light and pressing the offered button. In an emulated phone a run by touch alone, following the arrow, reached Tove and got the next task. Python: 99 tests, only the known Battle Realm one fails.
- **Not live:** Netlify refused the deploy because the account's credits are used up.
- Not checked: a real phone, sound by ear, frame rate on mains power, the whole story in one sitting.

### Winterlight Realms: credits and support (25 Dec, Claude Code)

- A "Credits and support" screen (`js/thanks.js`): made by Jeremy Kasule, the two mobile money numbers with Copy buttons, and Three.js and Jolt Physics named. Opened from the title screen, the pause menu and the end of the story; it never appears by itself, and giving unlocks nothing.
- Name from `LICENSE`, numbers from `SUPPORT.md`. A test fails if they ever differ from `lumi/api.py`.
- Checked: opening, copying, Back and Escape on an emulated phone and a desktop size. No money was sent to either number as a test.
- **Smallest amounts raised (25 Dec):** now 500 KES and 10,000 UGX in Winterlight, Lumi's Settings, the room's support card, README, SUPPORT.md and the funding plan. "Any amount" wording removed, since it clashed with a minimum. A test checks that the amounts agree. Older entries above keep the old amounts as history.
- **Kenya number changed (25 Dec):** M-Pesa is now +254115915556 everywhere (Winterlight, Settings, `lumi/api.py`, the room card, README, SUPPORT.md). Uganda is unchanged.

### Winterlight Realms: moved to Cloudflare Pages (25 Dec, Claude Code)

- Netlify kept refusing uploads over credits, so the user chose Cloudflare Pages on their personal account: https://lumi-winterlight.pages.dev. Gift links, postcards and the share preview now use that address (`js/gift.js`, `design/make_winter_site.py`).
- `wrangler pages project create` hands over to Workers unless given `--force`. The sign-in was limited to `account:read user:read pages:write`.
- The Netlify copy stays up with the earlier version. Progress is saved per address, so it does not carry over.
- First upload had a broken front page: Cloudflare ignores a redirect to `/winter/index.html`, so `/` gave 404. It now points to `/winter/`, and is published.
- Checked live: every file matches the build, gift link, first tips, travel to the forest, Copy on the support screen; no script errors.
- **Open problem:** the address resolves to 104.21.16.1 and 104.21.32.1, and neither answers from the user's network, while the same site answers on 104.21.48.1 to 104.21.112.1. The live checks were run through 104.21.64.1. Needs a try from other networks (mobile data) before sharing.
- **Solved by a new address:** the first link did not open for the user either, so a second Pages project was made: **https://winterlight-realms.pages.dev**. It was given other network addresses (172.66.x) and opens normally. Game links, postcards and the share preview use it. All 50 files match the build; gift link, tips, map, forest and Copy passed on the live link with no detour and no script errors. 44 Node tests pass. Not yet tried on a real phone.

### Winterlight Realms: full screen (25 Dec, Claude Code)

- "Walk in" now fills the whole screen, on phones and computers (`js/full.js`). A "Full screen" switch is on the title screen and in settings, and is remembered. Leaving with Esc or the phone's back gesture pauses the game and is not undone by going on. Inside Lumi the switch is hidden.
- iPhones do not allow it for a web page, so they get a line about Add to Home Screen. The web copy has a manifest and icons (`design/winterlight-icon-*.png`), so that from the home screen it should open without the browser's bars.
- Checked in a real Chrome window: the game goes from the window's size to the whole screen, pauses on leaving, and the switch works both ways. `tests/winter-full.test.mjs` (4 tests). Not checked: a real Android phone or iPhone. For anyone testing: a browser refuses full screen unless the test tab is in front (`Page.bringToFront`).
- Published to https://winterlight-realms.pages.dev on 25 Dec with the user's go-ahead.
- The user looked at it on their phone and says it looks good (25 Dec).

### Island live views (26 Dec, Claude Code)

The user sent Dynamic Island references and asked for a more premium look, features and UX, guided by research. Rules and sources: `design/island-live-views.md`. New file `ui/island-live.js`.

- **Compact:** picture left, number right, no coloured outlines. Focus is a ring that empties; "Paused" and "Break" keep their words.
- **Second activity:** a small bubble to the right of the island (focus, stopwatch, reminder or music) that opens its panel.
- **Music:** place in the song, seeking where the app allows it, and a colour taken from the cover.
- **Focus:** the last seven days as bars, streak, one tick per minute while running, and when it ends.
- **Reminders:** count down on the island in their last hour.
- **Dashboard:** today as one line with focus sessions, reminders and now.
- **Power:** plugged in, unplugged, and low at 20% and 10%. Shown for a few seconds.
- **Controls** have full-size sliders, **stopwatch** has lap bars, **listening** has a waveform from the real microphone level. Smallest buttons are now 24 px.
- **Tested:** the real app with a throwaway profile, every view looked at; song position and seeking against a real (silent) Windows player. 12 new Python tests, 5 new Node tests.
- **Known:** Windows can report a jump in a song several seconds late; the panel holds the new place meanwhile.
- **Not tested:** real music apps, a real charger or low battery, real speech, other display scales, the installer.

### Island live views: new look (26 Dec, Claude Code)

- The user found the first version boring and cheap and allowed copying the references. Every main card and pill was rebuilt from one of them; the list is in `design/island-live-views.md`.
- Focus is a burning-down ruler while it runs, and a seven-day heat chart with one bar of lengths before it. The dashboard's day is a strip of sky. Music is lit by the cover. Controls has thick sliders and gauges. Stopwatch is a lap sheet. The toolbox is coloured by row.
- Looked at in the real app with a throwaway profile.

### Tide Serpent movement (28 Dec, Claude Code)

Changed (`serpent-view.js` only; attacks and hit areas are the same), after the user played it and asked for more
fluid, snake-like movement:
- S-bends travel up the neck; the tail's wave grows toward its tip; the coil heap slides and swells; the loops
  under the ledges writhe while the ledges stay put.
- The head has weight and settles instead of gliding, weaves in a slow figure of eight, banks into its own
  movement, and rears back before the Lunging Jaws. The tail flows into and out of the lash.
- Waves stop with reduced motion.

Checked: browser pane at 1280x720, frames compared in phases 1 and 3, a lunge lands on its mark, no errors.
63/63 battle tests. Not checked: full-speed motion by eye, frame rate.

### Battle Realm finishing pass (28 Dec, Claude Code)

- **Camera in the leaves:** the jungle trees in Mossgate Ruins and the lagoon now stand 36 to 60 units out (were
  26 to 52), past the camera's furthest reach. Limiting the camera instead was tried and dropped: it pushed a
  fighter at the near edge off the screen.
- **Balance:** damage multipliers: Volt 0.58 to 0.88, Dragon 1.6 to 1.3, Shadow 0.78 to 0.92, Abyss 0.92 to
  1.02, Nova 1.17 to 1.09. In computer matches (8 rounds of every pairing per arena) every fighter now wins
  36 to 64% in every arena (was 6 to 81%). Not judged by hand play.
- **Speed: not improved.** In a Gargoyle v Dragon training scene (54 fps) neither shadows nor 85% resolution
  changed the figure, so the processor is the limit, not the graphics chip, and creature bodies are already
  merged. A last full run was spoilt (processor at 90%, window minimised) and is not used.
- **Checked in the browser pane:** the Tail Lash draws; with reduced motion the Serpent holds still.

63/63 battle tests. Not checked: hand play, sounds by ear, a real phone, a controller.

## Lumi on mobile: concept (27 Dec 2026)

- Added `design/mobile/` (concept page, clickable phone and PC mock-up, four AI-made pictures). Nothing in the app changed.
- Tested in the browser pane at 1200 and 390 px wide, light and dark: hop, note, focus on both screens and answering an agent work in the mock-up. No real phone tried.
- Next: the user's three decisions listed in HANDOFF.md.

### Second round of concepts (27 Dec 2026)

- Added `design/mobile/concepts.html` and five AI-made pictures; corrected `index.html`, which had called answering agents the main reason for a phone app.
- Checked in the browser pane at 1200 px light and 390 px dark: all four moments in all three styles, pictures, no sideways scroll. Not tried on a real phone. Nothing in the app changed.

## Looping video (28 Dec 2026, Claude Code)

- `design/loop-video/`: a 14-second film of the island morphing through music, volume, focus, the command bar and an agent asking permission. `index.html` and `film.js` work everything out from time, `render.mjs` films it, `sound.py` makes the soundtrack. No app code changed.
- **Checked:** `seek(14)` and `seek(0)` screenshots are identical; the island and cursor stay inside the frame at all 3,360 moments; 840 frames, 14.0 s; one still per beat looked at; song kicks within 6 ms of the beat grid; -13.8 LUFS.
- **Not checked:** listening to the mix by ear, and playback on phones or after a social site re-compresses it.
- **Second version, same day:** 28 seconds. Adds voice, note, dashboard, stopwatch, reminder, a second activity beside the island, charging, recall card, deadline, break, cat, bunny, bear and robot outfits, and the toolbox. **Checked:** seek(28) and seek(0) screenshots are identical; the island and cursor stay in frame at all 6,720 moments; 1,680 frames, 28.0 s; one frame per beat looked at; -13.8 LUFS. The song's clap starts about 23 ms early from 16 s; its kicks stay on the beat. **Not checked:** the mix by ear, and phones.

### All Lumi prototype (28 Dec 2026)

- The user chose the All Lumi look. Added `design/mobile/all-lumi.html`, a self-contained phone prototype.
- Fixed while testing: the smile after a finished session carried over into the next mood.
- Checked in the browser pane at 390 x 844 and 844 x 390: tap, stroke, hold, a full 30 second session with pause and carry on, the shelf, colours, every sample mood, and a session that ended while the page was closed. Not tried on a real phone, and keeping the screen on is untested.

### Lumi for Android 0.1.0 (28 Dec 2026)

- Added `mobile/android/`: the All Lumi page as a full-screen Android app (Android 8 or newer, no internet permission). It saves Lumi's state, rings when focus ends, stays awake while focusing or charging, and dims at bedtime.
- `all-lumi.html` now talks to the phone when it runs in the app, and the time buttons no longer wrap.
- Checked on an Android 14 emulator: install, update over the top with the shelf kept, focus end alert with the phone asleep and the app process gone, alarm cancelled on pause and set again on carry on, Back closing the menu, bedtime dimming, sideways layout, icon.
- The user installed it on their own Android phone and says it works (28 Dec 2026).
- Not checked: the notification permission prompt being tapped (it was granted by command), sound, Android versions other than 14. The emulator was too slow to judge smoothness or battery use.
- An alert is lost if the phone restarts mid-session, until Lumi is opened again.

### Aqua Adventures: the rest of the water world (28 Dec 2026, Claude Code)

Not committed. All in `ui/aqua/`.

- **New regions:** the Abyss, the Skywater Islands and the Forgotten Ocean (`abyss.js`, `skyland.js`, `skywater.js`, `oldsea.js`, `deepsea.js`, `skyview.js`, `folk.js`, `regions.js`).
- **Things to do:** companions, powers (sense, pulse, tide door), a sanctuary with stands, races against Zip, a photo mode with an album (`play.js`, `company.js`, `kit.js`, `extras.js`).
- **Look:** hours of the day, weather, layered sky with piled clouds, far headlands, stars, moon and rainbow, colour grading, livelier water, rain, lamp jellies at night (`heavens.js`, `weatherview.js`, `nightlife.js`, `sea.js`).
- **Phone controls:** joystick, one big button that changes with the moment, small ones fanned round it, icon row, compass, round map, clock (`touch.js`, `guide.js`). Left-handed, size and on/off options in Settings.
- **Speed work:** shaders are compiled side by side while physics loads (`warm.js`); things hidden by the water are not drawn (`hideFar` in `main.js`); hidden objects are not placed; the compass and map no longer force page layouts; cheaper cloud reflections.
- **Tests:** 73 Aqua tests pass after the last code change. Before the speed work: 63 battle and 6 character tests passed, and Python ran 112 with 1 failure, the Battle Realm "cannot go online" test that has failed since 25 Dec.
- **Speed, real window, Medium, on battery, other programs busy:** before this work 38 to 44 fps on the beach and 31 to 38 in the village; now 31 to 37 and 26 to 31. So it is still slower. Opening took 11 to 12 s against 12 to 14 s before, but 21 to 25 s in some runs (after shader changes, and with the processor busy).
- **To do:** measure old against new again on a quiet, plugged-in laptop. The last comparisons are not reliable: the processor was at 100% from other programs. No single feature stood out as the cause.
- **Not checked:** played by hand, a real phone, sound heard, a falling star seen on screen.

### Lumi on PC and phone connected, Android 0.2.0 (28 Dec 2026, Claude Code)

Not committed.

- **PC:** `lumi/phone_link.py` pairs one phone by a QR code that works once for two minutes, then talks to it over the home network, encrypted. The certificate is in Windows Credential Manager; `config.json` keeps only a hash of the phone's key. New Phone page in Lumi's window, and a tray item. It listens only while a phone is paired or being paired.
- **Phone:** scans the code, follows and controls the PC's focus timer, shows the music's title and when Claude Code waits, and calls Lumi over. Lumi leaves the PC while on the phone and comes back 20 seconds after the phone app closes.
- **Bugs found by testing the built app and fixed:** the shrinker removed what lets the page reach the app (nothing saved, no hops) and something the QR reader needs (crash on scanning); the "code has expired" message never showed; removing a phone just as it joined left it connected.
- **Checked on an Android 14 emulator against the real link code:** update over 0.1.0 with the shelf kept, pairing by camera and by link, an expired code, start, pause, carry on and finish from either side, a session finishing while the phone app is closed, the PC dropping out and coming back with a pause made meanwhile, music, waiting agent, hopping both ways, removal. 11 new Python tests.
- **Test results:** every Python and JavaScript test passes except the Battle Realm "cannot go online" test, which has failed since 25 Dec.
- The user paired their own phone with the PC (28 Dec 2026). Timer, hopping and music on that phone are not reported yet.
- **Not checked:** finding the PC again after its address changes (only the PC's half is tested), the packaged Windows app, the island's hop in the real window (checked in a browser).
- **Limits:** if you pause on the PC while the phone app is closed, the phone still rings at the old time. Guest or office Wi-Fi often stops devices from seeing each other.

### Lumi in the pill, a layout choice (28 Dec 2026, Claude Code)

Not committed. Asked for because the hanging Lumi covered the page and showed two faces while an agent worked.

- **Setting:** "Where Lumi sits" (`lumi_layout`): `under` (as before, the default) or `pill`. Files: `ui/island-pill.js`, `ui/island-pill.css`, hooks in `ui/island.js` through `inPill()`.
- **In the pill:** one Lumi, half size, inside the island. Quiet, the island is 44 px wide. The pointer brings out the mic, and a dashboard button when nothing is on. Answers and cards grow the island downwards. An agent shows a steady "Claude working" instead of each step.
- **Panels:** Lumi sits in the header of chat, agents and permission, and is hidden in the others. Flower, crown, mug and umbrella are not drawn in this layout.
- **Bug found in the real window and fixed:** the clickable area missed the pointer at the pill's edges while the buttons slid out.
- **Checked:** `tests/island-pill.test.mjs`, `tests/test_layout.py`; positions and click areas in the real window with throwaway settings; looks in a browser. All tests pass except the Battle Realm "cannot go online" one, failing since 25 Dec.
- **Not checked:** used by hand with a real mouse, talking through the new mic button, other skins, two screens, the packaged app.
- **Not built:** creating pictures (needs an AI service that makes them).

### Volume and brightness (28 Dec 2026, Claude Code)

Not committed. The user reported that neither worked.

- **Brightness never changed:** pywin32 read `WmiSetBrightness` as a property and Windows refused it; the error was swallowed. Fixed in `lumi/system.py`, which now also tries a refused call once more instead of hiding the control for good.
- **Volume:** the slider worked, but in the pill layout scrolling over Lumi's face did nothing. It now changes the volume.
- New `tests/test_system_controls.py`. External monitors still have no brightness control.

### Clock and what's next on the dashboard (28 Dec 2026, Claude Code)

Not committed. The user found the coloured day bar unattractive and picked this from three mock-ups.

- The bar is gone. The top now shows the time, the date and the next thing coming: a reminder today, otherwise the sooner of a later reminder and a deadline. Click it to open reminders or deadlines. With neither, only the clock shows.
- The figure at the bottom left is always focus now; a reminder there would repeat the top.
- `comingUp()` and `renderDay()` in `ui/island-live.js`, three new tests in `tests/island-live.test.mjs`. Python still sends the day's focus sessions (`day`), which nothing draws now.
- **Checked** in the real window: soon, long text, deadline, nothing, focus running, and both clicks. Not checked with a 24-hour Windows clock.

### Dark blocks during transitions (28 Dec 2026, Claude Code)

Not committed. The user saw a black blur during transitions. Filming the real window over white showed three causes:

- **The click area behind the page (#0c0c0c) stuck out.** In the pill it was tied to the left edge while a panel closed. In both layouts it could also shrink later than the island. Now the island holds still until `set_hit_areas(..., wait=True)` says the smaller area is on screen (`holdShrink()` in `ui/island.js`), about 0.1 s.
- **Lumi's answer faded as a grey slab** in the pill. It now grows out of the pill and back, always solid.
- **A card's click area could arrive before the card.** It is now painted 0.1 s after.
- As a panel closes, the pill's text now waits until Lumi is back in place (`pill-closing`).

**Result:** no dark block in the last 735 filmed frames over both layouts (18 transitions each), nor in 660 more of the pill after the final changes.
**Open:** Lumi's face went blank for one frame three times in the pill. It did not come back in about 1,500 frames of trying, so the cause isn't known.
`tests.test_phone_link` (hop home when the phone leaves) fails now and then on its own; not touched here.

### Lumi in the pill: overlaps and Dynamic Island check (28 Dec 2026, Claude Code)

Not committed. The user said Lumi covers some things.

- **Found by scanning every state in the real window:** Lumi came back on top of a closing panel (eight panels), nine skins poked up to 3 px out of the top, and twirls and snow spilled over the page.
- **Fixed** in `ui/island-pill.css`: no overlaps left in 11 compact views (with and without the pointer), a bubble, a card and 11 panels opening, open and closing; all 19 skins stay inside. The agent pill lost its icon while working and is 26 px narrower.
- New `tests/verify_pill_native.py` repeats the scan. The assessment is in `design/island-live-views.md`.
- **Limits:** while a snack waits, big moves can still spill out. The pill still covers whatever window is under it.

### A mic in the command bar (28 Dec 2026, Claude Code)

Not committed.

- A mic at the right end of the bar does what typing `talk` does. While Lumi is busy it is a Stop button. `syncCmdMic()` in `ui/island.js`.
- The bar's hint now reads "Ask Lumi, open an app or start focus…", and the command bar guide has a step about the mic.
- **Checked:** in the real window with throwaway settings and the calls to Python stubbed: place, both layouts, keyboard focus, what it sends, Stop. Test results as above.
- **Not checked:** speaking through it.

### Release 1.4.0 (28 Dec 2026, Claude Code)

- **Version** 1.4.0 in `lumi/config.py`, `installer/LumiIsland.iss` and the README. The user chose to publish Lumi for Android 0.2.0 with it, so the Phone page now says where to get it.
- **Bug fixed, phone link:** the PC read and wrote the encrypted connection at the same moment, which sometimes failed with `BlockingIOError` and dropped the phone (about 3 of 32 test runs). They now take turns. New test: 1,500 messages both ways; the old code fails it at once.
- **Bug fixed, packaging:** `segno` was missing from `.runtime`, so the installed app could not have shown a pairing code or the Battle Realm's phone code.
- **Tests corrected:** the Battle Realm "cannot go online" test expected `connect-src 'none'`; the page has used `'self'` since Effekseer came in on 24 Dec. The phone link tests pick a port Windows allows for both TCP and UDP.
- **Checked:** every Python and JavaScript test file, Python ones on 3.15 and on 3.13 with `.runtime`; `tests/verify_packaged_release.py`; the packaged app started with a throwaway profile; the APK's signature.
- **Not checked:** running the installer itself, pairing a real phone with the packaged app, the phone link fix on a real phone, the worlds played inside the packaged app.

### Feature film, section 1 of 7 (28 Dec 2026, Claude Code)

Not committed. In `design/feature-film/`; the brief is `design/lumi-every-feature-video-prompt.md`. The user approved the beat table, "Electro Dreams" and the small feature names.

- **Built:** the 64-second engine (`engine.js`, `film.js`), bars 1 to 7 as data (`s1-island.js`), the renderer (`render.mjs`) and the soundtrack (`sound.py`, song cut from 32.28 s). Bars 8 to 32 are empty: the island waits on Recent copies.
- **To see:** `preview-1-on-the-island.mp4` (14 s, 960 px, 30 fps, no motion blur) and `sheet-1-on-the-island.png`; `index.html#play` plays it without sound.
- **Checked:** `seek(64)` equals `seek(0)`, no state left between frames, nothing leaves the frame in bars 1 to 7, a still per beat, ten morphs frame by frame; song on the 120 BPM grid (median 0 ms, spread -8 to 1). Every result row's wording was read from the app's code.
- **Facts to keep in later sections:** Tuesday 8 December, 14:15; 30 minutes focused before the session; battery 82%; songs "Slow Orbit" and "Night Ferry"; essay due Friday, 3 days.
- **Not checked:** the full-quality 60 fps render, and the sound by ear.

### Feature film, section 2 of 7: Study (28 Dec 2026, Claude Code)

Not committed. Bars 8 to 10 are in `design/feature-film/s2-study.js`, joined to section 1. Bars 11 to 32 are still empty: the island waits on the quiz.

- **To see:** `preview-bars-1-to-10.mp4` (20 s, this section starts at 14 s) and `sheet-2-study.png`.
- **Checked:** the loop, no state left between frames and the framing for 0 to 20 s; stills for each beat; nine changes frame by frame. Lumi in focus is half-lidded and faded, as in the app; glasses are only for coding agents (`GLASSES` in `engine.js`, for section 4).
- **Facts to keep:** last week 5 h 35 min over 9 sessions; the session was 45 minutes, so today is now 75.
- **Differs from the app:** the finished-session pill turns into the break with one click (the app asks on a card); the recap is shortened to its figures; "Did you know it?" leaves out "Remove card"; the strawberry keeps its own red and green.
- **Not checked:** the full-quality render, and the sound by ear.

### Feature film, section 3 of 7: Ask Lumi (28 Dec 2026, Claude Code)

Not committed. Bars 11 to 16 are in `design/feature-film/s3-ask.js`. Bars 17 to 32 are still empty: the island waits on Saved notes.

- **To see:** `preview-bars-1-to-16.mp4` (32 s, this section starts at 20 s) and `sheet-3-ask-lumi.png`.
- **Engine:** `SHAPES` lets a section draw the island as a dragged rectangle (the screenshot). `render.mjs check` now compares 24 moments forwards and backwards. It found Lumi's mouth staying open after the voice scenes; fixed.
- **Checked:** the loop, leftovers between frames and the framing for 0 to 32 s; two stills for each beat; 18 changes frame by frame. One edge pixel at 1.827 s differs by 8/255 between passes: browser rounding, no element differs.
- **Corrected in section 2:** the strawberry now waits at Lumi's upper left, as in the app.
- **Facts to keep:** "Night Ferry" is paused from 21.5 s; the file is `cell-notes.pdf`; the workspace is "Study mode"; 50 USD to EUR is 43.00 at a made-up rate of 0.86.
- **Differs from the app:** answering the check-in opens chat; what you say to Lumi is written out under it; Summarise and Translate happen on one card, with its buttons kept (the app shows a new card with Copy and Open in Tools); screenshot help, workspaces, the calculator and saved notes are pages in the app window, not the island; the calculator has Copy, not Save; Saved notes shows saved items before you search.
- **Not checked:** the full-quality render, and the sound by ear.

### Feature film, section 4 of 7: Coding agents (28 Dec 2026, Claude Code)

Not committed. Bars 17 to 19 are in `design/feature-film/s4-agents.js`. Bars 20 to 32 are still empty: the island waits on the quiet pill.

- **To see:** `preview-bars-1-to-19.mp4` (38 s, this section starts at 32 s) and `sheet-4-coding-agents.png`.
- **Renderer:** it now stops with the message when the page has an error. Two names reused from section 2 had kept the new file from loading, and it had said nothing.
- **Checked:** the loop, leftovers between frames and the framing for 0 to 38 s; three stills for each beat; 13 changes frame by frame. Lumi wears its glasses until both agents have finished.
- **Facts to keep:** about 15:30; project "shop-site"; Claude Code has 62% of its 5 hours left, Codex 45% of its session; quiet is on for an hour from 37.5 s.
- **Differs from the app:** the Agents panel shows one agent at a time, the film lists Claude Code and Codex together; the question's options sit side by side; limits leave out the reset times; a notification has its Snooze button beside the text and leaves out Dismiss; "Every day at 15:30" is the film's wording for a daily reminder; Quiet 1 hour in Notifications keeps the panel open, the "Quiet for an hour" pill comes from the toolbox and the command bar.
- **Not checked:** the full-quality render, and the sound by ear.

### Feature film, section 5 of 7: Your Lumi (28 Dec 2026, Claude Code)

Not committed. Bars 20 to 23 are in `design/feature-film/s5-lumi.js`. Bars 24 to 32 are still empty: Lumi waits under the island.

- **To see:** `preview-bars-1-to-23.mp4` (46 s, this section starts at 38 s) and `sheet-5-your-lumi.png`.
- **Drawings:** skins, headphones, umbrella and crown come straight from `ui/lumi-skins.js`, `ui/lumi-extras.js` and `ui/lumi-bond.js`, which `index.html` now loads (`ui/` itself is unchanged). Skins flow into each other: colour and corners are blended.
- **New lists in `engine.js`:** `BIG` (Lumi nearer), `SEATS` (Lumi somewhere else, as in the pill), `INSIDE` (camera leaves no room below), `POSES`, `ALWAYS`. The cheeks are drawn over the skin now, as in the app.
- **Checked:** the loop, leftovers between frames and the framing for 0 to 46 s; three stills for each beat; all 16 changes frame by frame; bars 1 to 19 against their earlier preview.
- **Facts to keep:** Lumi's name is Lumi, personality Cheeky, level 4 Best friends; 5 day streak, 2h 5m this week, 31h 20m and 46 sessions in all; "Night Ferry" plays again from 42 s.
- **Differs from the app:** six of the 19 skins are shown, in one row; the password box is drawn as the island, in the app it is any password box on the PC; personality is a menu, not three buttons; the share card is laid out narrower and its streak is orange; "In the pill" is a choice in Settings, Lumi doesn't hop there by itself; the hovered mic is orange, blue in the app; Lumi is drawn bigger while you play with it.
- **Not checked:** the full-quality render, and the sound by ear.

### Feature film, section 6 of 7: Room and worlds, stills only (28 Dec 2026, Claude Code)

Not committed. The user approved these stills; filming and building are in the next entry.

- **To see:** `design/feature-film/sheet-6-worlds-for-approval.png`: 22 stills of the real scenes. The two Worlds grid beats (25.3, 25.4) are a rough layout.
- **`worlds.mjs`:** serves `ui/` on this PC, opens it in a browser with an empty throwaway profile and drives the page's clock: every frame is 1/60 s later. `node worlds.mjs stills <folder> [name ...]` takes the pictures, four browsers at a time, about 2 minutes for all.
- **`shots.mjs`:** one shot per beat: the save, the pose and the camera. The HUD is hidden, and so are the room's speech bubbles and Lumi's mood tint, which turned it yellow while fishing.
- **Set up for the film:** the fight's rival is the training dummy; the dragon egg starts at 99% warmth; the village starts with its tree already lit; the Nook is set to night.
- **For the grid:** Battle Realm has no cover picture in `ui/art/worlds/`, so the layout uses the fight still.
- **Not checked:** the motion of each shot, frame by frame. That comes with filming.

### Feature film, section 6 of 7: Room and worlds, filmed and built (28 Dec 2026, Claude Code)

Not committed. Bars 24 to 29 are in `design/feature-film/s6-worlds.js`. Bars 30 to 32 are still empty: Lumi waits under the island.

- **Footage**: `node worlds.mjs film <folder>` saves each of the 22 approved shots as 52 numbered pictures, stepped 1/60 s each, 1440 x 1080. The folder must stay outside the project; pass it as `FOOTAGE` to `render.mjs`. Filming everything takes about 2 minutes. `seek(t)` picks a picture by number; call `footage(t)` first and wait for it, so the picture is decoded.
- **Film shortcuts**: a slow push-in was added to the room and small-world shots. The hat, scarf, theme and weather are changed on cue. Little Planet is walked by moving Lumi a fixed step per frame. The Worlds grid is laid out 4 x 3 with the app's own covers; Battle Realm has no cover in the app, so its own shot stands in.
- **Changed**: `engine.js` has `FADES` (hides the drawn Lumi while the 3D scenes have their own), and the hatching and boss shots start earlier so the egg opens and the Serpent's head stays in view.
- **Tested**: motion measured on all 22 shots, no frozen frames and no jumps. `seek(64)` equals `seek(0)`; no state left between frames, 0 to 58.6 s; everything inside the frame; no names shared between files; sound peak -3.2 dBFS, median beat offset 0 ms. Preview: `preview-bars-1-to-29.mp4`; contact sheet: `sheet-6-room-and-worlds.png`.
- **Not tested**: the full-quality 60 fps render, and the sound by ear.
- **Known**: as Lumi hops into the room, the drawn Lumi and the 3D one overlap for about 0.07 s.

### Feature film, section 7 of 7: Everywhere (28 Dec 2026, Claude Code)

Not committed. Bars 30 to 32 are in `design/feature-film/s7-everywhere.js`, so all 32 bars are built. The full-quality render is not done.

- **On your phone**: the window narrows into a phone and scans the code; Lumi hops onto it; Focus is started there and the island splits off with the same time; Lumi hops home. The code holds only the word "Lumi", so it pairs nothing.
- **Settings**: the Phone page, then AI and voice; its Provider row opens into the picker (Gemini, Claude, OpenAI, Other); two switches; the guides.
- **Always there**: a full-screen app hides the island, Esc brings it back, it is dragged to a second screen, let go, and snaps to the centre as the music pill of bar 1.
- **Film shortcuts**: the phone's layout is simplified; the island comes out of the phone and goes back into Settings; the provider list is a row of choices (a drop-down in the app); two plain screens are drawn on the canvas.
- **Changed**: `engine.js` has `MOVES` (moves the camera while the island crosses a screen). In a section file, a track's reset must come after its last change; use `T + 3` for the last bars.
- **Tested**: `seek(64)` equals `seek(0)`; at 256 moments across the film, every element's style is the same whichever frame came before; everything inside the frame, 0 to 64 s; no names shared between files; sound peak -3.2 dBFS, median beat offset 0 ms. One moment (3.089 s) differs by 72 faint pixels between passes, from the browser's drawing. Preview: `preview-all-32-bars.mp4`; contact sheet: `sheet-7-everywhere.png`.
- **Not tested**: the full-quality 60 fps render, and the sound by ear.

### Feature film: timing the full-quality render (28 Dec 2026, Claude Code)

Not committed. Nothing is rendered in full yet; it waits for the user's go.

- **Added** to `design/feature-film/render.mjs`: `time` (60 frames, 6 at each of 10 places) and `video` (3,840 frames in 60 pieces; run it again after a stop and it keeps the finished ones). Both need `FOOTAGE`.
- **Measured** on this PC: 60 frames took 11.1 s with 4 browsers, 10.0 s with 5 and 8.9 s with 6, so 9.5 to 12 minutes for all of them. The final encode adds about 3.5 minutes and gives a file of roughly 55 MB.
- **Tested**: three blended frames match the mean of their own 4 moments; pieces are 1440 x 1440 at 60 fps with the right number of frames; a run with one piece missing and one half-made file made only that piece.

### Feature film: the full-quality render (29 Dec 2026, Claude Code)

Not committed. The film is `design/feature-film/lumi-every-feature.mp4` (1440 x 1440, 60 fps, 64 s, 36 MB). One cut per section, bar line to bar line, is in `design/feature-film/cuts/`.

- **Made with** `node render.mjs video <folder> 5`, then `sound.py` for the film and each cut, then `build.sh film` and `build.sh cuts`.
- **Fixed on the way**: the first build ran 0.017 s long (the pieces' times are rounded to milliseconds, so frames are now numbered again), its colours were about 3 levels dark (`zscale` does the conversion now), and the cuts failed on a badly written fade.
- **Tested**: 3,840 frames and exactly 64.000 s of picture and sound; no jump at the loop point or at the 59 joins; every cut holds the same frames as the film; the canvas colour is within 1 level of the page; sound peaks between -4.2 and -2.7 dBFS.
- **Not tested**: the sound by ear, and playback on a phone or after Instagram's own compression.

### Feature film: a slower version (29 Dec 2026, Claude Code)

Not committed. The user asked for the film to be slowed down a bit. `design/feature-film/lumi-every-feature-slower.mp4` runs 15% longer (73.6 s, 104 beats a minute); its cuts are in `design/feature-film/cuts-slower/`. The first version is kept.

- **Changed**: `SLOW=1.15` in front of `render.mjs video`, `sound.py` and `build.sh` makes it. The frames are rendered again, not stretched. The song keeps its pitch, and the UI sounds move with the picture. The 3D footage has 60 pictures a second, so when slowed the next picture fades in over the one on show (`window.BLEND`); without that some frames stood still.
- **Tested**: 4,416 frames and exactly 73.600 s of picture and sound; no jump at the loop point or the joins; 192 moments match the first film; every cut matches the film; sound peaks between -3.4 and -1.5 dBFS; the sound at the first speed is unchanged, byte for byte.
- **Not tested**: the slowed song by ear.

## Battle Realm phone controls, second pass (31 Dec 2026, Claude Code)

From two phone-game references the user sent, to make it easier to use:

- Buttons now sit on two arcs round a larger Light button, with a line drawing on each.
- New **Lock** button: phones had no way to switch lock-on before.
- The stick is always faintly visible, comes to the thumb and follows it.
- A thumb landing just outside a button presses it.
- A small map is on the phone screen, under your health bar; the boss health bar is slimmer on short screens.

Code: `ui/battle/js/touch.js`, `battle.css`, one line in `input.js`. Layout table in `design/battle-mobile.md`.

Checked in the browser pane at 750x360 and 667x320: fight, training, a boss fight and left-handed, no buttons
overlapping each other or the boss bar; stick follow and sprint, near-miss press and the Lock tap. 63/63 battle
tests. Not checked: a real phone, real thumbs, two fingers at once, a tablet. Web copy not updated.

## Phone island: Lumi around the camera (31 Dec 2026, Android app 0.3.0, not committed)

Asked for by the user for a Samsung A54: a Dynamic Island on the phone, with Lumi inside the pill as in the PC's "in the pill" layout.

- `Island.java` (an accessibility service, the only way to draw over the status bar; it asks for no events and reads no screen content), `IslandView.java` (all drawing and touch), `Media.java` (notification access, needed to see what is playing), `IslandSetup.java` (a second launcher icon, "Lumi Island", that leads to the two switches).
- Pill around the camera with Lumi on the left; bars while music plays; charging percentage; focus countdown (`FocusDone.java` now saves the end time). Tap to open the player: art, title, artist, draggable progress, previous, play/pause, next, output. Swipe down on the closed pill for notifications. Hidden on the lock screen and in landscape.
- **Tested** on an Android 14 emulator at 1080x2340, with a throwaway fake music player: pill and open player drawn, play, pause, next, previous and seek reach the player, setup ticks, charging readout, a centred notch is detected.
- **On the user's A54 (31 Dec):** installed over USB with adb; the user confirmed the island appears and the music controls work. Play Protect blocked the same APK opened from Drive (accessibility and notification access), with no way past it, so people downloading it from the releases page may be blocked too.
- **Not tested on a real phone:** focus countdown, lock screen, landscape, the output button, battery use.
- Before a release: add the two permissions to PRIVACY.md.

## Phone island: live cards and quick controls (31 Dec 2026, not committed)

Asked for by the user with pictures of iPhone Live Activities.

- Open island shows one card at a time, swipe for the others (`Card.java`, `IslandView.java`): incoming and ongoing calls, timers and stopwatches, directions, music, downloads and other progress, and a last card of quick controls (clock, battery, 1/5/10/25 min timer, torch, camera, screenshot, lock, quick settings, open Lumi).
- Passing news: new messages (switch in Lumi Island setup, on by default), charging bar with time to full, low battery, silent/vibrate, Do Not Disturb, headphones connected.
- `Media.java` now reads notifications (kept in memory only). PRIVACY.md must say so before a release.
- **Tested** on the emulator with made-up notifications: quick controls, own timer (start, cancel), message, directions, download, call (Answer reached the app), charging, Do Not Disturb, swipe, music play/next/seek.
- **Not tested:** real calls, clock, Maps or downloads on the A54, torch, camera, screenshot, lock, headphones, silent mode, low battery, a timer running out.
- Left out: bank, sport, health, delivery-map style cards in the pictures need each service's own data.

## Phone: Lumi's Nook offline, and phones as gamepads (31 Dec 2026, Android app 0.4.0, Claude Code, not committed)

Asked for by the user: the PC app's own room on the phone, playable offline, only Lumi's Nook and none of the other worlds; and phones as gamepads for the PC games, with multiplayer.

- **Room:** the Room button opens the PC's 3D Nook from inside the app (675 KB in all). Clothes opens the wardrobe, finished focus sessions earn stars, the panel folds when the phone is sideways, and Android's Back closes an open tray before it leaves. The diary's Keepsakes page is hidden, because it needs the other worlds.
- **Gamepad:** the Play button turns your phone into a gamepad (`ui/pad/`, `lumi/pads.py`, `ui/app-pads.js`). Up to four players: friends scan a code and play in their browser. New on the PC: Lumi Party (`ui/party/`), five short games. Battle Realm has a two-player mode.
- **Phone extras:** breathing with Lumi, flick up to send Lumi to the PC, shake to make Lumi dizzy, face down to start focus (off by default).
- **Fixed:** a tap shorter than a frame was lost; every press now lasts at least 50 ms on the PC.
- **Tested** on an Android 14 emulator in airplane mode: the Nook, diary, kitchen, wardrobe, Back, turning sideways, and progress kept after closing the app and after an update. With the network on: the phone app as player 1 in a Lumi Party round, against a test copy of Lumi. Simulated friends' phones in Battle Realm (a full two-player match, hits buzz the phone that was hit), Dragon Realms and Winterlight. A press takes about 11 ms on the PC itself.
- **Not tested:** a real phone (speed of the 3D room, delay over Wi-Fi, vibration, shake and tilt), a friend scanning the code, walking in Aqua Adventures with a phone, the packaged Windows app (its `.runtime` needs `websockets` before a release).

## Phone island: Lumi reacts to the phone (1 Jan 2027, not committed)

- `Face.java`: Lumi pops out under the camera for about two seconds. Charging and unplugging, low battery, a new message, a call, a timer ending (confetti), a finished download, shaking (dizzy), torch, screenshot (wink), Do Not Disturb, silent or vibrate, headphones, very loud music, unlocking (hello). Hold the closed pill for a cuddle; its eyes follow your finger; sleepy from 23:00 to 06:00.
- The accelerometer is read only while the screen is on.
- **Tested** on the emulator: cuddle, shake, Do Not Disturb on and off, charging, unplug, low battery.
- **Not tested:** call, party, download, torch, wink, headphones, loud, hello, silent reactions, and battery use.
- Installed on the A54 as 0.4.0, which also carries the Nook and gamepad work below.

## Phone island: more emotions (1 Jan 2027, not committed, installed on the A54)

- New faces: laugh, grumpy, sad, yawn, peek, sneeze, cool, sing, confused, stars.
- Lumi fidgets on its own every 40 to 90 seconds. Rub the pill to tickle it; three quick taps make it grumpy.
- Also reacts to music starting, first unlock of the morning, battery full, airplane mode, internet lost and back (new ACCESS_NETWORK_STATE permission), missed calls, and hearts, jokes, sad or happy words in a new message (only with message pop-ups on).
- **Tested** on the emulator: tickle, grumpy, a joke message, airplane mode, a night-time fidget. **Not tested:** the other triggers, and battery use.

## Phone island: skins (1 Jan 2027, installed on the A54)

- A Skins button on the quick controls shows all 19 skins in the island. Tap one to wear it; the phone remembers it. It is the phone's own choice, not copied from the PC.
- The drawings and colours are the PC's: `build.py` packs `ui/lumi-skins.js` and `SKINS` from `lumi/config.py` into the app, and `Skins.java` draws them with the body shapes from `ui/lumi-skins.css`.
- Seasonal dress-up is not on the phone.
- **Tested** on the emulator: the picker, Bunny and Star in the closed pill and open card, a grumpy Star, and the choice surviving a reinstall. **Not tested:** the A54, and most skins with each mood.

## Phone island: goals and crypto (1 Jan 2027, installed on the A54)

- **Goals:** written on a "My goals" screen (from the island or Lumi Island's setup), with an optional date. A goal pops up every 45 minutes to 2 hours of screen use, and the nearest one due within a week once a day; ones coming up are picked more often. Not during calls, timers-and-live-cards or Do Not Disturb. A switch turns pop-ups off. Stored in the app's preferences.
- The goal card shows a week strip for dates under 7 days away, or dots for the share of time gone, with Done, Next and My goals.
- **Crypto:** a card for Bitcoin, Ethereum, Solana and Worldcoin in US dollars (24-hour change, 7-day line), a detail view, and one coin can sit in the closed pill. Prices come from CoinGecko's free service, only while looked at or pinned.
- **Tested** on the emulator: writing dated goals and their pop-ups, the goal card, live prices, the detail view and pinning. **Not tested:** the random and once-a-day pop-ups, Done and Next, no internet, and battery use.
