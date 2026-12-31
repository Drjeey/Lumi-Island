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

Reworked 31 Dec 2026 from two new references (an open-world action game's phone layout and a cartoon adventure's
screen). Landscape. Left thumb moves, right thumb fights.

| Where | Control | Touch |
|---|---|---|
| Bottom left | Stick, always faintly shown | Comes to the thumb and follows it; push past the ring to sprint |
| Right corner, largest | Light | Tap; repeat for the chain |
| Inner arc round it | Dodge, Heavy, Jump | Hold Heavy to charge; tap Jump twice |
| Outer arc | Block, Shot, Signature, Special, Ultimate | Hold Block; cooldown sweeps round the button; Ultimate glows when full |
| Low, left of the arcs | Lock | Tap to switch between locked on and free aim; yellow when locked |
| Above Lock, only when useful | Grab | Shows when a blocking rival is in reach |
| Empty space on the right | Camera | Drag |
| Under your health bar | Small map | Look only |
| Top middle | Pause | Tap |

- Each button has a line drawing and its name. A thumb that lands just outside a button still presses it.
- Settings: button size, see-through amount, left-handed swap (the map moves to the other side), vibration on hits.
- Smallest button 46 px, Light 100 px at full size; the whole set shrinks to fit under the health bars.
- Upright phone: the fight pauses and asks you to turn the phone. The selection screen works either way.

## Also on the phone

- Low graphics by default and a 30 fps option (Settings). Frame rate on phones is unknown until tried on yours.
- Sound starts after the first tap (browser rule). No "Leave" button; closing the tab leaves.
- iPhone Safari cannot go full screen from a web page; "Add to Home Screen" gets close.

## Still to do

Try it on your phone; tune button places, size and graphics.
