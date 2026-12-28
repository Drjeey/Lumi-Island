<p align="center"><img src="design/brand/hero.png" alt="Meet Lumi: a tiny AI pet that lives in your Dynamic Island" width="100%"></p>

<p align="center"><a href="https://github.com/Drjeey/Lumi-Island/releases/latest"><b>&#11015; Download the latest installer for Windows</b></a><br><sub>Open the link, then click the <code>.exe</code> file under Assets. Windows 10 or later.</sub></p>

<p align="center">&#128155; Enjoying Lumi? <a href="#support-lumi">Support my work</a> by mobile money.</p>

# Lumi Island

A Windows desktop "Dynamic Island" overlay with Lumi, a small AI pet you can talk to.

## Install

Download `LumiIsland-Setup-<version>-Windows.exe` from the [latest release](https://github.com/Drjeey/Lumi-Island/releases/latest) (under **Assets**, not "Source code") and run it (Windows 10 or 11 only, not Mac or Linux; no admin rights needed). Your settings are kept in `%APPDATA%\Lumi Island`.

The installer isn't code-signed yet, so Windows SmartScreen may say the publisher is unknown. Only download it from the releases page above, and check that the file's SHA-256 matches the one listed in the release notes:

```powershell
Get-FileHash .\LumiIsland-Setup-1.4.0-Windows.exe -Algorithm SHA256
```

If Microsoft Defender reports a threat (not just an unknown publisher), don't run the file. [Open an issue](https://github.com/Drjeey/Lumi-Island/issues) with the warning text instead.

## Run from source

```bash
pip install -r requirements.txt
```

Then run:

```bash
python island7.py
```

To chat with Lumi, open **Settings → AI and voice** and follow the "Set up AI" banner: paste a Gemini key (it's stored in Windows Credential Manager, not in a file), or use a model on your PC such as Ollama. Lumi also offers this on first run. Or set the key as an environment variable (which takes priority):

```bash
setx GEMINI_API_KEY "your-key-here"
```

## Using it

- **Glance** at the island: while something is live it shows the focus or break countdown, what's playing, a reminder in its last hour, Lumi listening, thinking or speaking, or a short confirmation. A second activity gets a small bubble beside the island; click it to open it. Plugging in, unplugging and a low battery show for a few seconds.
- **Click** the island (or focus it and press Enter) to open the dashboard: your day, and up to four tools you choose. **More** opens the toolbox with all twenty. The line at the top is your day: focus sessions, reminders to come and now. While music plays, clicking opens the player, where you can also move through the song if the app allows it; while a timer runs, it opens the focus panel.
- **Focus:** pick 15, 25, 45 or 60 minutes (or a 5-minute break). When a session ends Lumi offers a break, and the panel shows today's total and your last seven days.
- **Click Lumi** to chat by typing. Ask questions, or ask Lumi to do things: "focus for 45 minutes", "add milk to my note", "pause the music", "open Calculator", "how's my battery?".
- **Press Win+Alt+Space** anywhere to open the command bar: search and open apps, ask Lumi a question, `focus 45`, `break`, `note buy milk`, `chat`, `play`, `next`, `settings`, or search the web. Press the mic at its right end to speak instead.
- **Agents:** open **Agents** from the dashboard to give Claude Code or Codex a task in a folder (or type `claude <task>` / `codex <task>` in the command bar). Each step shows as a node: thinking, reading, editing, running a command, then done. Sessions you run yourself show up too, and Lumi puts on its reading glasses while any of them works.
- **Notifications:** reminders and finished agents are kept under **Alerts** in the toolbox, with snooze, dismiss and quiet for an hour. Turn on Windows notifications there and other apps show up too (off by default; read on this PC only).
- **Controls, Copies, Stopwatch and Remind me** are in the toolbox: volume, microphone and brightness; the last 25 pieces of text you copied (off by default, never saved); laps; and quick reminders.
- **Talk with a key:** set a shortcut in Settings, then press it and speak, or hold it while you speak.
- **Icon by the clock:** brings the island back when it's hidden.
- **Right-click** the island for Settings, Hide for 1 hour, and Quit.
- **Scroll** on the island to change the volume; the level shows in the island.
- **Choose where Lumi sits** in Settings: under the island, or in the pill, where it stays inside the island and the mic appears when you hover.
- **Hover** over Lumi and click the mic at its lower right to talk (or type `talk` in the command bar). Lumi answers in a natural online voice; choose another, or the offline Windows voice, in Settings. The first click explains where your voice is sent; click again to start. In Settings you can switch to **Live (preview)** voice, a flowing conversation you can interrupt (headphones recommended).
- **Drag** the island to another display; it snaps to the top centre. Choose "Free" in Settings to leave it where you drop it.
- **Deadlines:** type `due Friday biology essay` or `due 20 Dec maths exam` in the command bar, or add them in **Tools > Deadlines**. The nearest one counts down on the resting island; type `due` to see them all and mark one done. They stay on this PC.
- **Quiz me:** press **Quiz me** in your quick note, type `quiz`, drop a file of notes on the island, or use **Quiz me on this** in Tools. **Recall cards** work offline with no AI: lines like `Osmosis = movement of water`, headings with points under them, and sentences to finish. Mark each one Knew it or Missed it; missed ones come back the next day, and one is asked when a Focus session ends. If you have set up AI, **AI questions** gives up to 5 multiple-choice questions instead; your notes are sent only when you choose it, and the AI can be wrong.
- **Reminders:** in the command bar type `remind 20m stretch`, `remind at 15:30 call mum` or `remind tomorrow at 9 report`, or ask Lumi in chat or by voice. A due reminder shows under Lumi until you press Done or Snooze, and comes back after a restart or when the PC wakes. Type `reminders` to see or cancel them. Reminders need Lumi to be running.
- **Make it yours:** in **Settings → Lumi**, give your Lumi a name and pick a personality (playful, calm or cheeky).
- **Play:** rub the pointer over Lumi to pet it, double-click for a giggle, press and hold to squish it, or shake the island. The **Play with Lumi** guide shows each one.
- **Around you** (Settings → Lumi): turn on reactions to downloads and password boxes (off by default), choose outfits, and type your town for an umbrella in the rain (the name is sent to open-meteo.com).
- **Share:** Settings → Lumi saves a card of your Lumi and focus streak to your Pictures folder.
- **Snacks and check-in:** finish a focus session to get a strawberry or cake to give Lumi, and Lumi asks once a day how it is going. Turn either off in Settings → Lumi.
- **Lumi's room:** the Lumi window opens on a 3D room where you can feed, bathe, dress and play with Lumi. It works offline, and finishing focus sessions earns stars for the wardrobe.
- **Friendship:** playing, chatting, focusing and starting your day together build a bond that never goes down. It unlocks moves and things to wear.
- **Dress Lumi up** in Settings → Lumi → Skin: cat, bunny, bear, robot, pixel, hologram, cloud, slime, sprout, pumpkin, party, or for Christmas a star, Santa hat, reindeer, snowman, gingerbread, elf or jumper. Turn on **Dress up for the season** to have Lumi change by itself for Halloween, Christmas (a different skin each day, plus snowfall, presents and a few other festive moments) and New Year.
- **Sounds** are off until you turn them on. Do that, or set the volume, in Settings → Lumi. Lumi stays quiet while it's listening or speaking, and while a full-screen app is in front.
- Panels close when the mouse leaves them, or with **Esc**. Use **Tab** to move between buttons.
- The island hides itself while a full-screen app (video, game, slideshow) is in front.

The microphone uses `sounddevice`, which installs on any Python version. If `PyAudio` is installed, SpeechRecognition's own microphone is used instead.

### Practical tools (1.2.0)

Quick actions happen in the island itself: selected text (**Ctrl+Alt+L**), dictation (**Ctrl+Alt+D**), a dropped file, and `usage`, `meeting` or `email` in the command bar. For everything else, open **Tools** from the island menu or type `tools` in the command bar. Tools and Settings share one window, with the pages listed on the left:

- **Text:** preview/edit selected text and ask the configured AI to explain, summarize, translate or rewrite it. Optional **Ctrl+Alt+L** reads selections from apps that support Windows UI Automation; paste text when selection capture is unavailable.
- **Screenshot:** capture a local preview, select a region, then explicitly send that region and a question to an image-capable AI model. Nothing is uploaded by capturing alone.
- **Dictation:** Start/Stop or optional hold **Ctrl+Alt+D**, then review the transcript and choose Insert or Copy. Audio goes to Google's speech service when transcribing; recording is capped at 60 seconds. Insertion targets the original app and may be unavailable in protected/elevated apps.
- **Meetings:** explicitly refresh the next seven days from a configured **classic Outlook for Windows** calendar, with countdowns and supported Teams/Zoom/Meet Join links. New Outlook and Google Calendar account connections are not implemented.
- **Google Meet:** on the Meetings page, paste your calendar's "Secret address in iCal format" (Google Calendar settings > Integrate calendar). Meetings then come from Google Calendar instead of Outlook.
- **Email:** shows who sent your unread Gmail and the subject, without marking anything read. Needs a Google app password (personal accounts with 2-Step Verification; school and work accounts cannot). An app password can open the whole mailbox; Lumi keeps it in Windows Credential Manager.
- **Files:** drop a text/code file, PDF, PNG or JPEG, or use the picker (10 MB limit). Preview locally before asking AI. PDF extraction handles text, not scanned-page OCR. To rename a file, select it with the picker, review the proposed path and confirm; dropped files cannot be renamed.
- **Workspaces:** save named lists of apps, folders and HTTPS pages; review the exact targets before launching them together.
- **Calculate:** arithmetic, percentages, units and timezones run locally. The command bar also copies calculation results. Currency conversion uses an explicit online lookup and shows dated [Frankfurter reference rates](https://frankfurter.dev/).
- **Agents:** review waiting approvals and supported Claude multiple-choice questions on the island, or resume a session in a new terminal. Question answers require the updated opt-in Claude hook preview; Codex questions are not supported.
- **Saved:** save text snippets and search them together with your local note and reminders.
- **Reminders:** add daily, weekday or weekly schedules, pause/resume, skip an occurrence and choose snooze minutes. Lumi must be running to notify you; missed recurring dates advance without a backlog.

Enable the two additional global shortcuts explicitly in Tools after reading the microphone notice. AI content goes only to the provider configured in Settings when you choose an AI action. Saved snippets/workspaces stay in the local `practical.json` beside Lumi's other user data. These additions have automated and native bridge checks; live AI, microphone/insertion and Outlook checks remain outstanding. See [implementation and validation notes](design/PRACTICAL-TOOLS.md).

## Support Lumi

Lumi is free and made by one developer. If it helps you, you can send a gift by mobile money. It unlocks nothing, and Lumi stays free either way. It keeps me building, and helps pay for code-signing so Windows stops warning about the installer. Thank you! See [SUPPORT.md](SUPPORT.md) for other ways to help.

**Kenya** · M-Pesa, from 500 KES

```
+254115915556
```

**Uganda** · Mobile Money, from 10,000 UGX

```
+256752634420
```

## Code layout

| Path | What it holds |
|---|---|
| `island7.py` | Starts the app |
| `lumi/window.py` | The windows, transparency, click areas, position, watchers and focus timer |
| `lumi/api.py` | What the island and Settings pages can ask Python to do, including the command bar |
| `lumi/config.py` | Paths, defaults and `config.json` |
| `lumi/system.py` | Memory, battery, network, volume and displays |
| `lumi/notifications.py` | Notification history, quiet time, and Windows' own notifications (opt-in) |
| `lumi/clipboard.py` | Recent copies (opt-in, in memory only) |
| `lumi/microphone.py`, `lumi/tray.py` | Which microphone to use and why it isn't working; the icon by the clock |
| `lumi/media.py` | What's playing, from Windows' media controls |
| `lumi/apps.py` | Installed apps and their icons, for the command bar |
| `lumi/hotkey.py` | The global shortcut |
| `lumi/chat.py` | Lumi's conversation with Gemini (typed and standard voice) |
| `lumi/live.py` | Live voice through Gemini Live |
| `lumi/tools.py` | What Lumi can do on the island when asked |
| `lumi/focus.py` | Focus sessions, breaks and the focus log |
| `lumi/agents.py` | Claude Code and Codex: running them, following your own sessions, and their steps as nodes |
| `lumi/permissions.py` | Optional Claude Code permission hook, local bridge, and settings preview/backup |
| `lumi/usage.py` | Reported Codex/Claude allowance snapshots and optional Claude status-line collector |
| `lumi/credentials.py` | The Gemini key in Windows Credential Manager |
| `ui/` | The island and the Lumi window (HTML, CSS, JavaScript); `ui/art/` holds the page pictures, drawn by `design/make_scenes.py` |

## config.json

Created next to `island7.py` when you run from source, and in `%APPDATA%\Lumi Island` for an installed copy. Everything here can also be changed in Settings. Focus history is kept in `focus_log.json` and your note in `notes.txt`; the Gemini key is not stored in any file.

| Key | Meaning |
|---|---|
| `anchor` | `top_center` (snap to the top centre of `monitor`) or `free` |
| `monitor` | Which display, `0` being the main one |
| `geometry` | Window position, used when `anchor` is `free` |
| `auto_start` | `true` to start with Windows (current user only) |
| `hide_in_fullscreen` | `false` to keep the island visible over full-screen apps |
| `scroll_volume` | `false` to stop scrolling on the island from changing the volume |
| `motion` | `system` (follow Windows), `full` or `reduced` |
| `lumi_visible` | `false` to show just the island |
| `hotkey` | The command bar shortcut, default `Win+Alt+Space` |
| `voice_hotkey`, `mic_device` | The shortcut for talking to Lumi (empty: none) and the microphone (empty: Windows' default) |
| `dash_tools` | Up to four tools kept on the dashboard |
| `tray_icon` | `false` to hide the icon by the clock |
| `notify_windows`, `notify_muted` | Show Windows notifications (off by default), and the apps you muted |
| `quiet_in_focus`, `quiet_hours`, `quiet_from`, `quiet_to` | When notifications are held back |
| `clipboard_history` | `true` to keep recent copies in memory (off by default) |
| `gemini_model` | Chat model, default `gemini-2.5-flash` |
| `voice_mode` | `standard` (listen, then reply) or `live` (Gemini Live, preview) |
| `live_model` | Gemini Live model used in live mode |
| `pet_name`, `personality` | What your Lumi is called, and `playful`, `calm` or `cheeky` |
| `bond_points`, `bond_today`, `accessory` | Your friendship with Lumi, today's counted moments, and what Lumi wears |
| `react_to_pc` | `true` to react to downloads and password boxes (off by default) |
| `outfits`, `weather_city` | Outfits on or off, and your town for the umbrella (empty: no weather check) |
| `lumi_layout` | `under` (Lumi sits under the island) or `pill` (inside it) |
| `island_priority` | `focus` (the timer stays on the island, with a small agent badge) or `agent` (the agent's steps) while both run |
| `agent_watch` | `true` to show Claude Code and Codex sessions you run yourself (off by default; it reads their local logs) |
| `claude_permissions` | `true` after enabling Claude Code permission prompts in Settings; off by default. Settings shows the exact hook change and backs up `~/.claude/settings.json` before writing. |
| `agent_kind`, `agent_mode`, `agent_cwd` | The agent, permission (`edit` or `read`) and folder used last in the Agents panel |
| `voice_notice_seen`, `live_notice_seen` | Set after the first mic click in each voice mode shows the privacy notice |
| `onboarding_done` | Set after the getting-started tour |

## Privacy, terms and security

Lumi has no account and no analytics, and keeps your data on your PC. It goes online only for features you turn on. Read the [privacy policy](PRIVACY.md) and [terms of use](TERMS.md). Report security problems privately as described in [SECURITY.md](SECURITY.md). To contribute, see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

The code is released under the [MIT License](LICENSE), © 2026 Jeremy Kasule. You may use, copy, change and share it under those terms.

The name **Lumi Island**, the **Lumi** character and its artwork (the logo, icon, skins and images in `design/`) are not covered by the MIT License. All rights to them are reserved. If you build on this code, please give your app a different name and look, and don't present it as Lumi or as made by me.
