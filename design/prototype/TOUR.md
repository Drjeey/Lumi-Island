# Lumi Island world tour: stop map and script (draft for review)

Narrator: Kokoro "Heart" (`af_heart`), the same voice as the films in `video/`. Every line is also the caption. Lines are short and written to be heard. Facts come from `video/showcase/FEATURES.md` (read from the app's own code), so nothing here is invented. The `Feature` column uses its ids (A1 to A15, B1 to B9, C1 to C9).

How a stop works (to be built next): the camera glides to the place, Lumi acts the feature out, the line plays with captions, and a "Try it" button opens the matching panel in the world. Skip, Replay and "Tour progress n/N" are always there. Sound stays off until the player taps play. Captions are always on.

Places marked (?) need a final choice of spot when the stops are built, because the world has no landmark for them yet.

| # | Stop | Place in the world | Feature | Narration |
|---|---|---|---|---|
| 1 | Welcome | Lumi on the home island, wide shot | A1, B1 | Welcome to Lumi Island. This little world is a tour of Lumi, the companion that lives at the top of your Windows screen. Follow me, and tap anything you like. |
| 2 | The island | Sky view, then Lumi tucked under a floating pill (?) | A1, B1 | At the top of your screen sits the island, a small black pill. Lumi tucks under it until there is something to say, and peeks out when you come near. |
| 3 | Dashboard | A stone table with three rings (?) | A2 | Click the island and you see your PC at a glance: memory, battery and network, with quick buttons for your note, focus sessions and coding agents. |
| 4 | Quick note | A notice board near the cottage (?) | A3 | Your quick note saves as you type, and it stays on your PC. |
| 5 | Focus | Focus meadow | A4 | Pick fifteen, twenty-five, forty-five or sixty minutes. The countdown stays on the island, and Lumi turns amber and keeps quiet while you work. |
| 6 | Command bar | The lantern path | A9 | Press Windows, Alt and Space anywhere to open the command bar. Open apps, start a focus session, add to your note, or type guide to find every tour. |
| 7 | Agents | The footbridge | A10 | The Agents panel hands a task to Claude Code or Codex. Choose the folder, run it read only or with edits, and follow every step on the island. |
| 8 | Chat | The mushroom ring | A7 | Click Lumi to chat. Ask a question, or ask Lumi to do something on your PC. You choose which AI provider answers, in Settings. |
| 9 | Voice | The wind chime | A8 | Hover Lumi and press the microphone to talk. Standard mode listens and replies out loud. Live mode, a preview that needs Gemini, lets you interrupt. |
| 10 | Music and volume | The pond | A5, A6 | When something is playing, it shows on the island with simple controls, and Lumi dances. Scroll over the island to change the volume. |
| 11 | Menu and hiding | The lookout rock | A11, A13 | Right-click the island for Settings, Guides, Hide for an hour, or Quit. It also steps out of the way of videos, games and slideshows. |
| 12 | Guides | The village signpost (?) | A12 | Lumi has ten short guides, from getting started to coding agents. Open one and the island opens the panel, rings the control and explains it. |
| 13 | Moods | Lumi in the village square | B2, B3 | Lumi has moods. Settings has a Try a reaction panel with more than thirty: happy, shy, dizzy, thinking, listening, even dancing. |
| 14 | Touch | Lumi, close-up | B4 | Pet Lumi, double-click, press and hold, or shake the island, and Lumi reacts. |
| 15 | Skins | The Wardrobe | B5, B6 | Nineteen skins: animals, tech, nature, and a whole seasonal wardrobe. Pick one and Lumi changes at once. The classic skin has six colours. |
| 16 | Seasons and sounds | Santa's Workshop cottage | B7, B8 | Dress up for the season is off until you turn it on: a pumpkin for Halloween, a different Christmas look each day, a party hat for New Year. Sounds are off until you say yes. |
| 17 | Celebrations | The Advent calendar | B9 | Lumi spins and sparkles when you finish five focus sessions in a day. A weekly recap offers a short summary of your focus time. |
| 18 | Settings | The Spark Stand | C1 to C9 | Behind it all is Settings: General, Lumi and voice, Guides, and About. Here you choose the AI model, Lumi's voice, the shortcut, and where the island lives. |
| 19 | Privacy | The Winter Wood clearing | C6, C9 | Your keys are kept in Windows Credential Manager, not in a file. Nothing leaves your PC except when you talk to Lumi. |
| 20 | Finish | Home island, evening | all | That is Lumi. Discover Lumi: a different kind of desktop experience. |

## Not shown live, only explained (as in the films)

Real AI answers, recorded speech, live music, a real full-screen app, a drag between monitors. These stops explain them in words and show the control, nothing more.

## Decisions to confirm before building

1. Twenty stops is about four minutes of voice. Shorter is possible by merging 4 into 3, 14 into 13 and 19 into 18.
2. Whether the tour is a path Lumi walks you along (recommended), or a menu where you pick any stop.
3. Whether the Christmas content (Santa, Advent, Wood) stays in the tour as places, or the tour should work outside December too. The places stay and the lines above do not depend on the date.
