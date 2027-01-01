# Lumi for Android

The All Lumi face as an Android app. The page is `design/mobile/all-lumi.html`; the Java here saves its state, keeps the screen on, rings when focus ends, and links it to Lumi on the PC.

- `Link.java`: the encrypted link to `lumi/phone_link.py`, open only while the app is on screen. It trusts one certificate, the one named in the pairing code. INTERNET is Android's permission for any network; the app contacts nothing but the paired PC.
- `Scan.java`: reads the pairing code with the camera, using ZXing (Apache 2.0).
- `keep.pro`: what the shrinker must not remove. After changing Java, test the built APK, not just the page: twice the shrinker broke things that looked fine in the source.

Build: `python mobile/android/build.py`. It writes `dist/Lumi-Android-<version>.apk` (not in git).

- Needs JDK 17 and the Android SDK (platform 35, build-tools 35.0.0) in `~/android-tools`, or set `LUMI_JDK` and `LUMI_SDK`. ZXing goes in `~/android-tools/lib/core-3.5.3.jar` (Maven Central, SHA-1 `ca1349214a356cd7958651b2d5a0e1f3811a9c4b`).
- The signing key is in `~/lumi-android-key`. Back it up and never commit it. Without it, a new version can't update an installed Lumi.
- For each new version raise both `VERSION` and `CODE` in `build.py`.

## Lumi's room and the gamepad

- **Room:** `build.py` copies the PC app's `ui/room/` into the app, so there is one source. The phone opens only Lumi's Nook, by the user's choice: `design/mobile/room.html` hosts it and `design/mobile/room-phone.js` (phone only) blocks the other worlds and fits the panel. The other worlds' scripts are still inside because the room's scripts lean on each other. The save is the WebView's own `localStorage`.
- **Gamepad:** `ui/pad/index.html`, the same page friends' browsers get from the PC (`lumi/pads.py`).

## The island

`Island.java` and `IslandView.java` draw Lumi's pill around the camera; `IslandSetup.java` is the "Lumi Island" launcher icon that turns it on. It needs accessibility access (to draw over the status bar) and notification access (to see what is playing). Keep it asking for no events and no screen content.

The island also has your goals (`Goals.java`, `GoalsActivity.java`), crypto prices from CoinGecko (`Coins.java`) and Lumi's skins (`Skins.java`, packed from the PC's drawings by `build.py`).
