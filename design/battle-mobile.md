# Battle Realm on a phone

Built 22 Dec 2026 as planned below. Tried only in a desktop browser at phone size; not yet on a real phone.
Code: `lumi/phone.py`, `design/make_phone_site.py`, `ui/battle/js/touch.js`.

## How the phone gets the game

The QR code opens a web copy of the game: https://lumi-battle-arena.netlify.app (changed from serving it over the
home Wi-Fi, at your request, 22 Dec 2026).

- **Play on phone** in the Battle Realm shows the code. The phone needs internet, not the PC's Wi-Fi.
- Your Nook colour, accessory and wardrobe sit after the `#` in the address, which is never sent to the server. The
  phone keeps them. Wins and settings stay on the phone.
- The site is public: anyone with the address can play. It holds only the game's files.
- After changing the game: `python design/make_phone_site.py`, then upload `design/netlify-battle` to the Netlify
  project `lumi-battle-arena`. It does not update by itself.
- QR code: the `segno` package (pure Python, BSD licence), pinned in `requirements.txt`.

## Touch controls

Landscape. Left thumb moves, right thumb fights. Ideas taken from the inspiration: a soft glowing ring stick, a
diamond of round action buttons, and glossy element-coloured ability buttons. All drawn in our own style.

| Where | Control | Touch |
|---|---|---|
| Left 40% of screen | Stick, appears under the thumb | Push past the ring to sprint |
| Right corner, largest | Light | Tap; repeat for the chain |
| Around it | Heavy, Jump, Dodge | Hold Heavy to charge; tap Jump twice |
| Beside the cluster | Block | Hold |
| Column and row beside them | Signature, Special, Ranged | Cooldown sweeps round the button |
| Top of the column | Ultimate | Glows when full |
| Left of the cluster, only when useful | Grab | Shows when a blocking rival is in reach |
| Empty space on the right | Camera | Drag |
| Top middle | Pause | Tap |

- Lock-on starts on, so the camera needs little attention.
- Settings: button size, see-through amount, left-handed swap, vibration on hits.
- Smallest button 48 px, Light 76 px, clear of notches and the home bar.
- Upright phone: the fight pauses and asks you to turn the phone. The selection screen works either way.
- The radial menu from the inspiration is too slow for fighting. It could suit emotes later.

## Also on the phone

- Low graphics by default and a 30 fps option (Settings). Frame rate on phones is unknown until tried on yours.
- Sound starts after the first tap (browser rule). No "Leave" button; closing the tab leaves.
- iPhone Safari cannot go full screen from a web page; "Add to Home Screen" gets close.

## Still to do

Try it on your phone; tune button places, size and graphics.
