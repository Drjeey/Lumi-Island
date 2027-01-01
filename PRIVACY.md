# Lumi Island privacy policy

*Last updated 1 January 2027*

**The short version:** Lumi has no account, no ads and no tracking. Your stuff stays on your PC, and I (Jeremy Kasule, who makes Lumi) never see it.

## What stays on your PC

Your settings, notes, reminders, deadlines, recall cards, focus history and room progress are saved in files on your PC (`%APPDATA%\Lumi Island`). Your AI keys and Gmail app password are kept safely in Windows Credential Manager.

Two things are off until you turn them on, and are only ever kept in memory until Lumi closes:

- **Windows notifications:** Lumi reads the notifications Windows gives you, so it can show them on the island.
- **Recent copies:** the last 25 pieces of text you copied. Copies that password managers mark as private are skipped.

Neither is saved to a file or sent anywhere.

## Lumi on your phone, only if you pair one

Your PC and phone talk directly over your own network, encrypted, and nothing goes through the internet or to me. The phone gets your focus timer, the title of the music playing and whether Claude Code is waiting for you. It can start, pause and stop focus, and call Lumi over. While a phone is paired, Lumi listens for it on your network. Remove the phone on Lumi's Phone page at any time.

Your paired phone can also be a gamepad for Lumi's games: it can open a game and press gamepad buttons, and it gets the game's name, your score and a buzz back. Friends can join by scanning a code Lumi shows. Their phone's browser opens a page from your PC, over your own network and not encrypted, and can only press gamepad buttons. It sends the name they type. That code stops working when you end the invitation or close Lumi's window.

Lumi's room on the phone works without any connection, and what you do there is saved on the phone.

The phone app uses the camera only to read the pairing code. No pictures are saved.

**Goals** you write for the phone island are saved on the phone, and may be included in Android's own backup of your phone. Lumi sends them nowhere.

**The island on the phone** is off until you turn it on in Android's settings. Accessibility access is used only to draw over the status bar and for the screenshot, lock and quick settings buttons: it doesn't read your screen. Notification access is used to show the music playing, calls, timers, directions, downloads and new messages. These are kept in memory only, never saved or sent anywhere.

## What goes online, only when you use it

| When you… | This is sent | To |
|---|---|---|
| Chat with Lumi, or use quiz, explain, summarize or rewrite | Your message, or the text or file you chose | The AI you picked (Gemini, Claude, OpenAI or Ollama) |
| Talk to Lumi or dictate | Your voice | Google |
| Turn on natural voices | What Lumi is about to say | Microsoft |
| Set your town for the umbrella reminder | Your town's name | open-meteo.com |
| Convert currency | The two currency codes | frankfurter.dev |
| Open the phone island's Crypto card, or show a coin in the pill | A request for four coins' prices, with nothing about you | coingecko.com |
| Connect Gmail or Google Calendar | Your login, to read unread mail and events | Google |

Those services have their own privacy policies. Nothing is ever sent to me.

## If you send support money

Mobile money shows me your name and number. I only use it to say thank you.

## Deleting your data

Uninstalling Lumi **keeps** your data in case you come back. To remove everything, delete the `%APPDATA%\Lumi Island` folder and the `LumiIsland` entries in Windows Credential Manager.

## Questions

Open an issue on [GitHub](https://github.com/Drjeey/Lumi-Island/issues). Don't post private details there.
