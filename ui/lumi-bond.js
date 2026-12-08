/* Who your Lumi is: how each personality reacts and what it says, and the drawings for the accessories the
 * friendship unlocks. The points, levels and chat tone are in lumi/bond.py.
 *
 * Reactions are names from lumi-state.js. `pet`, `tickle` (double-click) and `squish` (press and hold) pick one at
 * random; a move you've unlocked joins its list (LUMI_MOVE_FOR). Lines are plain text; {name} is Lumi's name. */
window.LUMI_PERSONALITIES = {
    playful: {
        pet: ['happy'], tickle: ['giggle'], squish: ['success', 'happy'],
        shyAfter: 2500, contextGap: 20000, startles: true, stoppedEarly: 'nod',
        lines: {
            pet: ['Again, again!', 'That tickles!', 'Hehe.'], chance: 0.35,
            stoppedEarly: 'That still counts. Ready when you are!',
            levelUp: 'We’re {level} now!'
        }
    },
    calm: {
        pet: ['happy'], tickle: ['nod', 'happy'], squish: ['nod'],
        shyAfter: 4500, contextGap: 90000, startles: false, stoppedEarly: 'nod',
        lines: {
            pet: ['That’s nice.', 'Mm. Thank you.'], chance: 0.2,
            stoppedEarly: 'That’s fine. Every bit counts.',
            levelUp: 'We’re {level} now. I’m glad.'
        }
    },
    cheeky: {
        pet: ['giggle', 'shy', 'happy'], tickle: ['surprised', 'giggle'], squish: ['surprised'],
        shyAfter: 2000, contextGap: 15000, startles: true, stoppedEarly: 'puzzled',
        lines: {
            pet: ['Hands off! …Okay, one more.', 'You’re supposed to be working.', 'I felt that.'], chance: 0.5,
            stoppedEarly: 'Done already? I won’t tell.',
            levelUp: '{level}? Look at us.'
        }
    }
};
// The unlocked move that each kind of play can bring out
window.LUMI_MOVE_FOR = { pet: 'love', tickle: 'wink', squish: 'twirl' };
// Drawn in Lumi's own 60×50 view box, over any skin
window.LUMI_ACCESSORY_ART = {
    none: '',
    bow: '<g transform="translate(30 45)" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round" paint-order="stroke"><path fill="#E0453A" d="M-2 0-11-5.5v11zM2 0l9-5.5v11z"/><circle fill="#B93329" r="3"/></g>',  // white edge: it shows on red outfits
    flower: '<g transform="translate(10 9)"><g fill="#FF9EC4"><circle cy="-4.6" r="3.4"/><circle cx="4.4" cy="-1.4" r="3.4"/><circle cx="2.7" cy="3.7" r="3.4"/><circle cx="-2.7" cy="3.7" r="3.4"/><circle cx="-4.4" cy="-1.4" r="3.4"/></g><circle fill="#F5B83D" r="2.8"/></g>',
    crown: '<g><path fill="#F5B83D" stroke="#C9952B" stroke-width="1" stroke-linejoin="round" d="M19 7 17-5l7 6 6-9 6 9 7-6-2 12z"/><circle fill="#E0453A" cx="30" cy="2.5" r="1.7"/></g>'
};
// Skins with something on top of the head. There's no room above them (the island is there), so on these the crown
// sits small and tilted at the side
window.LUMI_HEADWEAR = ['santa', 'party', 'elf', 'snowman', 'pumpkin', 'sprout', 'robot', 'star', 'bunny', 'reindeer'];
window.lumiAccessoryArt = function (name, skin) {
    const art = LUMI_ACCESSORY_ART[name] || '';
    return name === 'crown' && LUMI_HEADWEAR.includes(skin)
        ? `<g transform="translate(8 6) rotate(-26) scale(0.6) translate(-30 -2)">${art}</g>` : art;
};
// "Lumi" on its own is the character, who goes by the name you chose; "Lumi Island" is the app and keeps its name
window.withName = function (text, name) {
    return !name || name === 'Lumi' ? String(text) : String(text).replace(/\b[Yy]our Lumi\b|\bLumi\b(?! Island)/g, () => name);
};
// Renames a page's own fixed text and labels. It notes what's there when it's made (before anything you or the AI
// wrote is on the page), and leaves alone whatever the page has rewritten since
window.createNamer = function (root) {
    const spots = [], walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const spot = (read, write) => { if (read().includes('Lumi')) spots.push({ read, write, original: read(), shown: read() }); };
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.parentElement.closest('script, style')) { const n = node; spot(() => n.nodeValue, v => { n.nodeValue = v; }); }
    }
    for (const el of root.querySelectorAll('[aria-label], [title], [placeholder], [alt]')) {
        for (const a of ['aria-label', 'title', 'placeholder', 'alt']) if (el.hasAttribute(a)) spot(() => el.getAttribute(a), v => el.setAttribute(a, v));
    }
    return name => {
        for (const s of spots) {
            if (s.read() !== s.shown) continue;
            s.shown = withName(s.original, name);
            s.write(s.shown);
        }
    };
};
