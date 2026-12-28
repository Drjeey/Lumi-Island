// The people, errands, finds and creatures of Aqua Adventures, as data, and the rules that join them.
// What has happened is a list of short words ("on:letter", "relic:cup"), so a save is only that list. No browser needed.
import { SIGNALS, BLOOMS, PIECES, PLATES } from './abyss.js';
import { SHIPBELLS, LAMPS } from './oldsea.js';
import { BELLS, CRYSTALS, FOUNTAIN } from './skywater.js';
import { PARTS, IRON, COINS, LAMP, ISLET, TRENCH, PEOPLE, PALE, DIGS, HOUSES, SLAB, HEART, GATE, GARDEN, GROTTO, TUNNEL, ROOM, VAULT, START, LAGOON_SHELLS, shells, shellArea, PLAZA, CAVES, LAKE, ABYSS, HUSH, DEEPCAVE, FORGOTTEN, WELL, RIDGE } from './world.js';
import { WATCHERS, PAGES, WHEELS, GLOBE, LIBRARY, READING, TEMPLE } from './city.js';
import { STONES, LANTERNS, FISHING, CATCH, SPOTS } from './tropics.js';
import { PUZZLES, MIRRORS, GEMS, HALLS, HOARD, SEAL, GREAT, shine } from './caves.js';

export const NAMES = { pinch: 'Pinch', marlow: 'Old Marlow', fern: 'Fern', oona: 'Oona', pip: 'Pip', bram: 'Bram', orin: 'Orin', sela: 'Sela', wick: 'Wick', vesper: 'Vesper', juno: 'Juno', kelo: 'Kelo', bo: 'Bo', nell: 'Nell', odo: 'Odo', captain: 'Captain Bell', isla: 'Isla', nim: 'Nim', alba: 'Alba', folk0: 'Tully', folk1: 'Bibi', folk2: 'Moss', folk3: 'Perla', folk4: 'Whit', folk5: 'Coco' };
export const WHO = { pinch: 'A crab who trades by the jetty', marlow: 'The turtle who remembers everything', fern: 'A seahorse, keeper of the garden', oona: 'An octopus who mends and invents', pip: 'A puffin who keeps the lighthouse', bram: 'A guardian of stone, still at the gate of Atlantis', orin: 'A nautilus who looks after the drowned library', sela: 'A light that stayed behind in the palace', wick: 'An axolotl who draws maps of the caves', vesper: 'A bat who hangs by the lake under the hill', juno: 'An otter who fishes with a ribbon and no hook', kelo: 'A gecko who builds boats and charts islands', bo: 'A capybara who is never in a hurry', nell: 'An octopus with big ears, listening to the Abyss', odo: 'A very old woodlouse of the sea, and a very careful one', captain: 'A hermit crab who lives in a ship\'s bell', isla: 'A ship\'s figurehead who has a lot to say', nim: 'A tree frog with a leaf for a roof, on the First Step', alba: 'A heron who tends the Hanging Garden' };
// Things you are given, and how each is announced
export const GIFTS = {
    whistle: { name: 'Oona\'s whistle', text: 'Calls the nearest big turtle.', key: 'R', say: 'Oona\'s whistle: press R under water' },
    finder: { name: 'Pinch\'s finder', text: 'Blinks faster the nearer you are to something buried.', key: '', say: 'The finder blinks faster near buried coins. Spin to dig' },
    scooter: { name: 'Sea scooter', text: 'Pulls you through the water half as fast again.', key: 'F', say: 'Sea scooter: press F under water to switch it on and off' },
    sub: { name: 'Bubble', text: 'Oona\'s little submarine. It waits in the village square.', key: 'E', say: 'Bubble is ready. Find her near the Heart and press E' },
    strong: { name: 'Strong hull', text: 'Lets Bubble go all the way to the bottom of the Long Dark.', key: '', say: 'Bubble can now dive to the very bottom' },
    tide: { name: 'Tide ribbon', text: 'A gift from Sela. Your bursts of speed carry you half as far again.', key: 'Q', say: 'Tide ribbon: your bursts under water now carry you further' },
    glow: { name: 'Glow stone', text: 'A gift from Wick. It lights the water round you wherever it is dark.', key: '', say: 'Glow stone: it lights up by itself in dark places' },
    prism: { name: 'Prism', text: 'From the treasure room under the hill. Your bubbles come out in every colour.', key: '', say: 'The prism: your bubbles now trail in every colour' },
    bell: { name: 'Fish bell', text: 'A gift from Juno. It hangs on your ribbon, and fish come twice as soon.', key: '', say: 'Fish bell: the fish now come to your ribbon much sooner' },
    sail: { name: 'Sunset sail', text: 'Kelo painted it. The little boat runs a quarter faster.', key: '', say: 'Sunset sail: the little boat is now a quarter faster' },
    garland: { name: 'Flower garland', text: 'Hung for you in the village. It rains petals wherever you leap.', key: '', say: 'Flower garland: petals fly when you leap out of the water' },
    helmet: { name: 'Glass helmet', text: 'Oona blew it from one big bubble. With it Lumi can swim all the way down.', key: '', say: 'Glass helmet: you can now swim to the bottom of the Long Dark' },
    sense: { name: 'Ocean sense', text: 'Nell taught it to you. A soft call that shows what is hidden near by.', key: 'X', say: 'Ocean sense: press X, and hidden things answer' },
    pulse: { name: 'Water pulse', text: 'The old song of the listeners. A ring of water that does what a spin does, from afar.', key: 'G', say: 'Water pulse: press G to push, wake or ring things from a distance' },
    portal: { name: 'Tide door', text: 'From Captain Bell. Opens a round door in the water, back to a place you marked.', key: 'T', say: 'Tide door: press T to leave a door, and T again far away to go back to it' },
    glider: { name: 'Leaf glider', text: 'Nim\'s second best leaf. Hold it over your head and sail on the wind.', key: 'Space', say: 'Leaf glider: hold Space in the air to sail' },
    hop: { name: 'Bubble jump', text: 'A gift from Alba. Blow a bubble in the air and jump again from it.', key: 'Space', say: 'Bubble jump: press Space again in the air' },
};

// --- finds ----------------------------------------------------------------------------------------------------
export const RELICS = {
    compass: { name: 'Tide compass', text: 'It never points north. It points at whoever is missed the most.' },
    flute: { name: 'Shell flute', text: 'Sailors played it to ask the whales for directions.' },
    cup: { name: 'Sunrise cup', text: 'Fill it at dawn and it stays warm until evening.' },
    crown: { name: 'Coral crown', text: 'Not for a ruler. The village took turns wearing it, one day each.' },
};
// Each map says where to dig. A spin over the ring of pebbles is enough
export const MAPS = {
    towers: { relic: 'compass', name: 'Pinch\'s map', clue: 'East of the lagoon two stone towers stand in the sea. Dig in the sand on the side that faces the beach.' },
    tall: { relic: 'cup', name: 'Marlow\'s map', clue: 'West of the village, find the tallest rock at the back of the reef. Look behind its right shoulder.' },
    grotto: { relic: 'flute', name: 'Fern\'s map', clue: 'Swim right through the grotto in the lagoon and out of the end nearest the deep. The ring of pebbles is close.' },
};

// --- errands --------------------------------------------------------------------------------------------------
// ready: what must be true to hand it in. where: the place to point at, if pointing would not spoil the search
const all = (n, have) => `${Math.min(have, n)} of ${n}`;
export const QUESTS = [
    {
        id: 'letter', from: 'pinch', to: 'marlow', title: 'A letter for Old Marlow',
        goal: () => 'Take the bottle to Old Marlow, next to the Heart coral', ready: () => true,
        offer: ['Oh! A swimmer! I am Pinch. I trade, I chat, I do not swim.', 'This bottle is for Old Marlow, in the Coral Kingdom. Will you take it?', 'Swim straight out to sea and let the current help you. You cannot miss the big gate.'],
        wait: ['Old Marlow lives by the Heart coral. Straight out to sea and through the gate!'],
        thanks: ['A bottle from Pinch? Let me see. "Dear Marlow, the swimmer is nice."', 'Well. I have read many letters and I agree with this one.'],
    },
    {
        id: 'colours', from: 'marlow', to: 'marlow', title: 'Bring the colours home', gives: ['map:tall'],
        goal: s => `Spin over the pale coral: ${all(PALE.length, s.woken)} awake`, ready: s => s.woken >= PALE.length,
        where: s => PALE.find((p, i) => !s.wokenList.includes(i)),
        offer: ['When I was small, about two hundred years ago, this reef had every colour there is.', 'Sand has settled on it since. Five patches have gone pale.', 'You spin beautifully. Spin close above them and the sand will fly.'],
        already: ['Was that you, with the spinning? The Heart is glowing! It has not done that since I was a hundred and ten.', 'Take this map. I always meant to go and dig, but I sat down in 1962.'],
        wait: ['There is still pale coral out there. Get close, then spin.'],
        thanks: ['Look at the Heart! It has not glowed since I was a hundred and ten.', 'Take this map. I always meant to go and dig, but I sat down in 1962.'],
    },
    {
        id: 'shells', from: 'pinch', to: 'pinch', after: 'done:letter', title: 'Six shells for Pinch', gives: ['map:towers'],
        goal: s => `Find shells in the lagoon: ${all(6, s.shells)}`, ready: s => s.shells >= 6,
        offer: ['You came back! And Marlow wrote "nice" twice. That is a lot for Marlow.', 'I count shells. Not to keep, only to look. Show me six from this lagoon and I will show you a map.'],
        already: ['You came back! And look at those shells. Six at least! I only want to look. Keep them, keep them!', 'For the pleasure of it, here is my map. I would go myself, but, you know. Wet.'],
        wait: ['Six shells from the lagoon, please. Try near rocks, arches and the jetty.'],
        thanks: ['One, two, three, four, five, six. Oh, they are lovely. Keep them, keep them!', 'A deal is a deal: here is my map. I would go myself, but, you know. Wet.'],
    },
    {
        id: 'babies', from: 'fern', to: 'fern', title: 'Three little seahorses', gives: ['map:grotto'],
        goal: s => (s.babies < 3 ? `Find the hiding seahorses: ${all(3, s.babies)}` : 'Bring the little ones back to Fern in the garden'), ready: s => s.babies >= 3,
        offer: ['Shh. Can you hear giggling? No? That is the problem.', 'My three little ones are playing hide and seek, and they are far too good at it.', 'One likes tunnels. One likes tall kelp. One always wants to see the gate.', 'Swim up to them and they will follow you home.'],
        already: ['There you are! All three! You are in so much trouble. Come here.', 'Thank you, Lumi. I had not even finished counting to a hundred. They found this under a leaf. I think it is a map.'],
        wait: ['One likes tunnels, one likes tall kelp, and one always wants to see the gate.'],
        thanks: ['There you are! All three! You are in so much trouble. Come here.', 'Thank you, Lumi. They found this under a leaf last week. I think it is a map.'],
    },
    {
        id: 'door', from: 'oona', to: 'oona', title: 'The door that hums', gives: ['whistle'],
        goal: s => (s.has('door') ? 'Tell Oona what was behind the door' : 'Ring the four stones in the order they light up'), ready: s => s.has('door'),
        where: s => (s.has('door') ? PEOPLE.oona : SLAB),
        offer: ['I am Oona. I have eight arms and I have pushed this door with all of them.', 'It wants a tune! The four stones light up one after another. Watch the order.', 'Then spin next to each stone in that same order. If you slip, it just starts again.'],
        already: ['You opened it? By LISTENING? I am Oona, and I have pushed that door with all eight arms.', 'You have earned my whistle. Press R under water and the nearest big turtle will come to you.'],
        wait: ['Watch the stones light up, then spin beside them in the same order.'],
        thanks: ['It opened! It OPENED! Eight arms and I never thought of listening.', 'Take my whistle. Press R under water and the nearest big turtle will come to you.'],
    },
    {
        id: 'finds', from: 'marlow', to: 'marlow', after: 'done:colours', title: 'Four lost treasures',
        goal: s => `Find the old treasures: ${all(4, s.relics)}`, ready: s => s.relics >= 4,
        offer: ['Do you see the four empty stands around the Heart?', 'A compass, a flute, a cup and a crown stood there once. Three are buried. One is behind a door.', 'Our neighbours have maps. Help them and they will help you.'],
        wait: ['Your journal keeps every map you are given. Dig where the pebbles make a ring.'],
        thanks: ['All four. I did not think I would see this again.', 'We used to call someone like you a Keeper of the Reef. We still do. Thank you, Lumi.'],
    },
    {
        id: 'coins', from: 'pinch', to: 'pinch', after: 'done:shells', title: 'Five old coins', lends: ['finder'], gives: ['scooter'],
        goal: s => `Follow the finder to buried coins: ${all(COINS.length, s.coins)}`, ready: s => s.coins >= COINS.length,
        offer: ['You find things. I sell things. We should talk.', 'My cousin dropped five old coins off a boat. Take my finder! It blinks faster when one is near.', 'Two are in the lagoon, two are in the village, and one rolled off near the lighthouse island. Spin to dig them up.'],
        wait: ['Two in the lagoon, two in the village, one beside the lighthouse island. The boat at the jetty will take you.'],
        thanks: ['One, two, three, four, FIVE. My cousin will cry. Happy crying!', 'Here, a sea scooter. I bought it before I remembered that I do not swim. Press F under water.'],
    },
    {
        id: 'sub', from: 'oona', to: 'oona', after: 'done:door', title: 'Parts for Bubble', gives: ['sub'],
        goal: s => `Find the submarine parts: ${all(PARTS.length, s.parts)}`, ready: s => s.parts >= PARTS.length,
        offer: ['Now that you have ears AND fins, look over there. My submarine! I call her Bubble.', 'A storm took three parts: the propeller, the lamp and the little wheel.', 'One lies off the far side of the lighthouse island. Take the boat. One rolled into the bent tunnel. One is in the shallows, far to the west.'],
        already: ['Wait. That is my propeller. And my lamp. And my little wheel! Where did you FIND them?', 'Give me one second. Eight arms. Done! Bubble is yours to steer whenever you like.'],
        wait: ['One behind the lighthouse island, one in the bent tunnel, one in the shallows far to the west.'],
        thanks: ['All three! Hold this. And this. And this. No, I will do it, I have the arms.', 'There! Bubble is yours to steer whenever you like. She is waiting near the Heart.'],
    },
    {
        id: 'hull', from: 'oona', to: 'oona', after: 'done:sub', title: 'A stronger Bubble', gives: ['strong'],
        goal: s => `Bring sea iron from the edge of the Long Dark: ${all(IRON.length, s.irons)}`, ready: s => s.irons >= IRON.length,
        where: s => IRON.find((p, i) => !s.has('iron:' + i)),
        offer: ['Bubble is brave, but her hull is thin. Past thirty metres she starts to complain.', 'There is a great trench to the west, the Long Dark. Sea iron lies on its upper shelf.', 'Steer up to three lumps and she will pick them up. Bring them here and I will make her strong.'],
        already: ['Sea iron! Three lumps, already in the hold! You think ahead. I like that.', 'Clang, clang, clang. Done. Now she can go all the way down.'],
        wait: ['Sea iron is on the upper shelf of the trench, west of the lagoon. Bubble picks it up by herself.'],
        thanks: ['Lovely, heavy, ugly iron. Stand back.', 'Clang, clang, clang. Done. Now she can go all the way down.'],
    },
    {
        id: 'lamp', from: 'pip', to: 'pip', title: 'The light that fell',
        goal: s => (s.has('strong') ? 'Bring up the lamp pearl from the bottom of the Long Dark' : s.has('sub') ? 'The lamp pearl lies very deep. Oona can make Bubble stronger' : 'The lamp pearl lies very deep. Ask Oona for a way down'), ready: s => s.has('lamp'),
        where: s => (s.has('strong') ? LAMP : null),
        offer: ['Visitors! I have not had visitors since the light went out. I am Pip, keeper of the lighthouse.', 'The lamp was a great pearl. A wave took it, and it sank into the Long Dark, far to the west.', 'It is too deep for anyone with fins. But I hear that Oona builds things.'],
        already: ['Is that... MY LAMP? You went all the way DOWN there? For a puffin you had not even met?', 'Up it goes. Now, look. LOOK! Every boat will find its way home tonight.'],
        wait: ['The pearl is at the very bottom of the Long Dark, west past the lagoon. You will see it shine.'],
        thanks: ['You brought it back. Careful, careful, up the stairs. All ninety of them.', 'Now, look. LOOK! Every boat will find its way home tonight.'],
    },
    {
        id: 'watch', from: 'bram', to: 'bram', title: 'Four stone watchers',
        goal: s => (s.has('palace') ? 'Tell Bram the palace is open' : 'Turn the four watchers on the plaza until all of them look at the palace'), ready: s => s.has('palace'),
        where: s => (s.has('palace') ? PEOPLE.bram : PLAZA),
        offer: ['Halt. Who... oh. A visitor. Forgive me. It has been two thousand years and I had a speech ready.', 'I am Bram. I guard the gate of Atlantis. Nobody has come through it since, so I have done very well.', 'The palace is shut. Its doors open when all four watchers on the plaza look at it.', 'They are linked: turn one and the next one turns too. Shells on their feet show the order. Start with one shell.'],
        already: ['The palace is OPEN? I heard stone moving and I thought it was my knee.', 'All four watchers, in the right order. The old masons would have liked you. Go in, go in. Somebody still lives there.'],
        wait: ['Turn the watcher with one shell until it looks at the palace. Then the one with two shells, and so on.'],
        thanks: ['I heard the doors. I have waited so long to hear those doors.', 'Go in whenever you like. Somebody still lives there. And I will stay here and guard the gate. I like it.'],
    },
    {
        id: 'pages', from: 'orin', to: 'orin', title: 'Five pages of stone',
        goal: s => `Read the stone pages of Atlantis: ${all(PAGES.length, s.pages)}`, ready: s => s.pages >= PAGES.length,
        offer: ['Quietly, please. This is a library. Well, it is half a library. The other half fell on the poetry.', 'I am Orin. I look after what the city wrote down. The paper went first, of course.', 'But five pages were cut in stone, all over the city. My shell is too heavy to go and look.', 'Read them, and come and tell me how the story goes. I have only ever had the middle.'],
        already: ['You have read all five? In the right order? In ANY order?', 'So they did not drown. They moved in. Oh, that is so much better than the ending I made up.', 'Then this is yours. That shelf beside me has never been a shelf. Mind your fins.'],
        wait: ['One by the gate, one on the plaza, one in the temple, one near the water bridge, and one in the palace.'],
        thanks: ['So they did not drown. They moved in. Oh, that is so much better than the ending I made up.', 'Then this is yours. That shelf beside me has never been a shelf. Mind your fins.'],
    },
    {
        id: 'globe', from: 'sela', to: 'sela', title: 'Wake the great globe', gives: ['tide'],
        goal: s => (s.has('globe') ? 'Go back to Sela' : s.wheels < WHEELS.length ? `Spin beside the tide wheels until they turn: ${all(WHEELS.length, s.wheels)}` : !s.has('star') ? 'Find the star of the globe. Orin in the library may know' : 'Bring the star to the globe in the palace'), ready: s => s.has('globe'),
        where: s => (s.has('globe') ? PEOPLE.sela : s.wheels < WHEELS.length ? WHEELS.find((w, i) => !s.has('wheel:' + i)) : s.has('star') ? GLOBE : PEOPLE.orin),
        offer: ['You carry sunlight in your fur. I had forgotten the colour of it.', 'I am Sela. When the others moved out to the reef, I stayed to keep one light burning. I am the light.', 'This globe once turned with the tide and lit every street. Three tide wheels fed it. They are stuck.', 'Spin close to a wheel, again and again, until it runs by itself. And find the star that belongs in the middle.'],
        already: ['The globe is turning. I felt it before I saw it. It feels like being sung to.', 'Take this ribbon of tide. It will carry you further than your fins can.'],
        wait: ['Three wheels: one in the temple, one behind the palace, one past the water bridge. And one star, where stories are kept.'],
        thanks: ['It turns. Look at the streets! I had forgotten we painted them.', 'Take this ribbon of tide. It will carry you further than your fins can. Come back often. There is light now.'],
    },
    {
        id: 'curtain', from: 'wick', to: 'wick', title: 'The wall that listens to light',
        goal: s => (s.has('curtain') ? 'Tell Wick what is behind the wall' : 'Turn the two mirrors in the first hall until the light reaches the wall of crystal'), ready: s => s.has('curtain'),
        where: s => (s.has('curtain') ? PEOPLE.wick : PUZZLES.curtain.mirrors[0]),
        offer: ['Oh! Feet! No, fins. Hello! I am Wick. I am drawing a map of these caves. It keeps getting longer.', 'See that wall of crystal? My map says it is a wall. My gills say there is water moving behind it.', 'It hums when light touches it. There is a beam in this hall, and two old mirrors.', 'Turn a mirror and the light turns with it. Start with the mirror the beam already touches.'],
        already: ['Hello! I am Wick. Did you see that? The wall just... stopped being a wall!', 'I had drawn it so nicely, too. Never mind. A map with a way through is a better map.'],
        wait: ['Turn the mirror the beam touches first. When the light lands on the second one, turn that.'],
        thanks: ['It melted! Into light! I shall have to rub out a wall. I love rubbing out walls.', 'A map with a way through is always a better map.'],
    },
    {
        id: 'gems', from: 'wick', to: 'wick', after: 'done:curtain', title: 'Five of a kind', gives: ['glow'],
        goal: s => `Find the rare crystals of the caves: ${all(GEMS.length, s.gems)}`, ready: s => s.gems >= GEMS.length,
        offer: ['Most crystals here have a thousand sisters. But five have none. There is only one of each.', 'I want to mark them on my map. Swim up to one and it will come with you. They like company.', 'One is behind the wall you opened. One rolls about in the river. One sits under the great crystal.', 'One is at the far end of the hall of mirrors. And one is on the winding way to the lake.'],
        already: ['You have all five? Already? Hold still. No, sparkle still. I am drawing.', 'Here, take this one of mine. It is not rare. But it has kept me company in the dark.'],
        wait: ['Behind the wall, in the river, under the great crystal, past the mirrors, and on the winding way.'],
        thanks: ['All five together! They have not met in ten thousand years. Listen, they are humming.', 'Here, take this one of mine. It is not rare. But it has kept me company in the dark.'],
    },
    {
        id: 'crystal', from: 'vesper', to: 'vesper', title: 'Wake the great crystal',
        goal: s => (s.has('crystal') ? 'Go back to Vesper by the lake' : 'Turn the five mirrors in the hall behind the lake until the light reaches the great crystal'), ready: s => s.has('crystal'),
        where: s => (s.has('crystal') ? PEOPLE.vesper : PUZZLES.crystal.mirrors[0]),
        offer: ['Hush. You are upside down. No? One of us is, then. I am Vesper.', 'The great crystal in the lake is asleep. It used to drink the light and sing it out again, all night.', 'The lamps of Atlantis were cut from this hill. When it slept, they went dim as well.', 'Behind the lake is a hall with five mirrors. Bring the light from one to the next, and out to the lake.'],
        already: ['I heard it. I hear everything, but I heard THAT. The great crystal sang!', 'And something slid open behind the falling water. In all my years I never knew there was a door.'],
        wait: ['Five mirrors, one after the other. Always turn the last one the light touches.'],
        thanks: ['There. Do you hear it? Low, like a cat the size of a hill.', 'Something slid open near the falling water, too. I would go and look, but I have only just got comfortable.'],
    },
    {
        id: 'falls', from: 'bo', to: 'bo', title: 'The waterfall that whispers',
        goal: s => (s.stones >= STONES.length ? 'Go and tell Bo how loud the waterfall is' : `Climb the hill from the west and roll the stones out of the brook: ${all(STONES.length, s.stones)}`), ready: s => s.stones >= STONES.length,
        where: s => (s.stones >= STONES.length ? PEOPLE.bo : STONES.find((p, i) => !s.has('stone:' + i))),
        offer: ['Mmm. Hello. I am Bo. Sit, float, whatever you like. There is no rush here.', 'Do you hear that waterfall? No? That is because it is whispering. It used to roar.', 'Three stones rolled into the brook on top. I would go up, but I am in the middle of sitting.', 'The path starts on the western beach. The way down is quicker. You just jump.'],
        already: ['Mmm. Hello. I am Bo. Something changed. My ears are wet, and I have not moved.', 'You rolled the stones away? On your own? The falls have not sung like this since I was thin.'],
        wait: ['The path up starts on the beach to the west of the hill. The stones lie in the brook on top.'],
        thanks: ['There it is. That is the sound I fell asleep to when I was small.', 'If you look at it from down here, there is a rainbow. I ordered it specially.'],
    },
    {
        id: 'lanterns', from: 'bo', to: 'bo', after: 'done:falls', title: 'Six lanterns on the wind', gives: ['garland'],
        goal: s => `Find the paper lanterns the wind took: ${all(LANTERNS.length, s.lanterns)}`, ready: s => s.lanterns >= LANTERNS.length,
        offer: ['We used to have an evening of lanterns in the village. Six of them, over the square.', 'Then came a wind with no manners. It took all six, and it did not even say where.', 'One flew back to the beach you came from, on the shady side. Two were seen floating.', 'One went up, one went west, and one went over the ring of rocks. Bring them and we will have an evening.'],
        already: ['Are those... six lanterns? You already have all six? I was going to work up to asking.', 'Go and look at the village. I will be along. Tomorrow, or so.'],
        wait: ['Two are floating. One is up the hill, one is west, one is inside the ring of rocks, and one is behind your own beach.'],
        thanks: ['All six. Not even torn. Go and stand in the square and look up.', 'And this garland is from all of us. We made it slowly, so it is a good one.'],
    },
    {
        id: 'fish', from: 'juno', to: 'juno', title: 'Hello to six fish', gives: ['bell'],
        goal: s => `Say hello to different fish with the ribbon: ${all(6, s.fish)}`, ready: s => s.fish >= 6,
        where: s => FISHING.find(p => p.fish.some(id => !s.has('fish:' + id))),
        offer: ['Ahoy! I am Juno. I fish. No hook! Just a ribbon. They hold on because it is fun.', 'Stand where a rod leans on its stand, throw the ribbon in, and wait. A little dip is only a nibble.', 'When the float goes right under: pull! Up it comes, you say hello, and home it goes.', 'Every place has its own fish. The dock, the sandbar, the pool, and one place I will not tell you about.'],
        already: ['Ahoy! I am Juno. Word gets round under water, you know. Six different fish asked me who you are.', 'Take my bell. Tie it on your ribbon and they will come running. Well. Swimming.'],
        wait: ['Look for the little rod stands: here on the dock, on the sandbar, at the pool. Wait until the float goes right under.'],
        thanks: ['Six different ones! And every one went home with a story.', 'Take my bell. Tie it on your ribbon and they will come running. Well. Swimming.'],
    },
    {
        id: 'isles', from: 'kelo', to: 'kelo', title: 'Three islands with no name', gives: ['sail'],
        goal: s => `Set foot on the small islands round the lagoon: ${all(3, s.isles)}`, ready: s => s.isles >= 3,
        offer: ['Careful, wet paint. Everything here is wet paint. I am Kelo. I build boats, and I draw charts.', 'My chart has three smudges on it. They could be islands. They could be mango.', 'One is north, with a single palm. One is far to the west. One should be inside that ring of rocks in the east.', 'I walked round the ring twice and found no door. But I only looked above the water.'],
        already: ['Careful, wet paint. I am Kelo. Wait, you have BEEN to them? All three smudges?', 'Then they are not mango. This changes everything. Here, I have been painting something for whoever found out.'],
        wait: ['North, with one palm. Far west, past the hill. And inside the ring of rocks. Try looking under it.'],
        thanks: ['Three real islands! And I had been about to eat the chart.', 'I painted you a sail, in every colour of six in the evening. It pulls like a friendly horse.'],
    },
    {
        id: 'signal', from: 'oona', to: 'oona', after: 'done:lamp', title: 'A voice in the Long Dark', gives: ['helmet'],
        goal: s => `Steer Bubble to the places that hum in the Long Dark: ${all(SIGNALS.length, s.signals)}`, ready: s => s.signals >= SIGNALS.length,
        where: s => SIGNALS.find((p, i) => !s.has('signal:' + i)),
        offer: ['Bubble heard something. She has very good ears, I made them myself.', 'Three places in the Long Dark hum. The same three notes, over and over. That is no fish.', 'Steer close to each and hold still while she listens. I will be busy with a very large bubble of glass.'],
        already: ['You heard it as well? All three? Then I am not going strange. Good. Wonderful!', 'Here, a helmet of glass. Now you can follow that song on your own two fins, all the way down.'],
        wait: ['Three places in the trench hum. Follow the mark with Bubble, and let her listen.'],
        thanks: ['Play it back. Again. It is a song! Somebody down there is calling, and it is not a sad one.', 'Take this. A helmet of glass. Now you can swim down and say hello.'],
    },
    {
        id: 'blooms', from: 'nell', to: 'nell', title: 'Five flowers of light', gives: ['sense'],
        goal: s => `Spin beside the sleeping deepflowers: ${all(BLOOMS.length, s.blooms)} awake`, ready: s => s.blooms >= BLOOMS.length,
        where: s => BLOOMS.find((p, i) => !s.has('bloom:' + i)),
        offer: ['Oh! Footsteps! Fin steps. I am Nell. I listen. It is what the ears are for.', 'It is dark here, but it is not a sad dark. It is a waiting one. The deepflowers have only shut.', 'Five of them stand round this valley. Spin close to one and the water will tell it that it is morning.'],
        already: ['Did you hear that? Five flowers opening! It sounds like five very small doors.', 'Sit by me a moment. I will teach you to listen the way I do.'],
        wait: ['Five flowers, as tall as you, all shut. Spin close to them.'],
        thanks: ['Look at it. LOOK at it. I have lived here for forty years and I never saw the far wall.', 'Now let me teach you something. Call softly, and listen to what comes back.'],
    },
    {
        id: 'dial', from: 'odo', to: 'odo', title: 'A dial for the stars',
        goal: s => `Find the four pieces of the star dial: ${all(PIECES.length, s.pieces)}`, ready: s => s.pieces >= PIECES.length,
        offer: ['Slowly, please. I am Odo. I have fourteen legs, and I like to know where all of them are.', 'This was the Listening House. People built it to hear the stars from the bottom of the sea.', 'Their star dial fell into four pieces. One is in the bent cave. One is under the great arch.', 'The other two rolled towards the walls, one to the west and one to the east. They glint, if you are near.'],
        already: ['Is that... all four pieces? In one pair of hands? Give me a moment. I am counting my legs.', 'It fits. It still turns! The door in the eastern wall must be listening again.'],
        wait: ['The bent cave, the great arch, and by the walls to the west and to the east. Look for a glint of gold.'],
        thanks: ['Gently. There. Click. Did you hear that click? I have waited three hundred years for that click.', 'The dial says the listeners\' room is still whole. It is behind the eastern wall.'],
    },
    {
        id: 'hush', from: 'odo', to: 'odo', after: 'done:dial', title: 'The room of the old song', gives: ['pulse'],
        goal: s => (s.has('song') ? 'Tell Odo about the song' : s.has('hush') ? 'The door is open. Swim into the listeners\' room' : `Stand on the three plates, one soon after the other`), ready: s => s.has('song'),
        where: s => (s.has('song') ? PEOPLE.odo : s.has('hush') ? HUSH : PLATES[0]),
        offer: ['Three round plates lie in the sand of this valley. Each goes down when somebody stands on it.', 'They come up again after a while, slowly. All three must be down together.', 'There were always three listeners, you see. I am too light and too late. But you are quick.'],
        already: ['You were inside? You heard it? Then the song was never lost. It only had nobody to sing to.', 'Hum it with me. There. Feel how the water moves when you do that?'],
        wait: ['Swim down until you stand on a plate. Then hurry to the next. It does not matter which is first.'],
        thanks: ['So that is what it was. A song to say: we are here, are you? And after all this time, somebody was.', 'Hum it with me. There. Feel how the water moves when you do that?'],
    },
    {
        id: 'bells', from: 'nim', to: 'nim', title: 'Rain for the Great Lake', gives: ['glider'],
        goal: s => `Ring the cloud bells: ${all(BELLS.length, s.bells)}`, ready: s => s.bells >= BELLS.length,
        where: s => BELLS.find((p, i) => !s.has('bell:' + i)),
        offer: ['Hup! You came up the river! Nobody comes up the river. I am Nim. I look after the weather. Badly.', 'The Great Lake is half empty, and its waterfall has gone thin. The clouds have forgotten to rain here.', 'There are three cloud bells: one behind me, one in the garden and one in the ruins. Ring them!', 'The rivers in the air will carry you. If you fall, you fall into the sea. I do it twice a day.'],
        already: ['That was YOU? I thought I had done it! I was so proud for a whole minute.', 'The lake is full to the brim. Here, have my second best leaf. Hold it up and the wind does the rest.'],
        wait: ['One bell is on this island, one in the Hanging Garden, and one in the ruins.'],
        thanks: ['Rain! Real rain! Listen to the waterfall! Hup, hup, hup!', 'Here, have my second best leaf. Hold it up in the air and the wind does the rest.'],
    },
    {
        id: 'skies', from: 'alba', to: 'alba', title: 'Six pieces of the sky', gives: ['hop'],
        goal: s => `Find the sky crystals: ${all(CRYSTALS.length, s.skies)}`, ready: s => s.skies >= CRYSTALS.length,
        offer: ['Mind the seedlings. Good. I am Alba. I garden standing on one leg, it hurts the grass less.', 'When it is very clear, small pieces of the sky freeze and fall. Six are lying about up here.', 'One is under water in the Great Lake. Two are over the leaves, where only a jumper would go.', 'Bring them to me and I will plant them. I want to know what comes up.'],
        already: ['You have brought six pieces of the sky, and you have not dropped one. I am impressed on both legs.', 'Here is an old heron\'s trick. When you run out of air to jump from, bring some of your own.'],
        wait: ['One on each island below the Crown, and two out over the bouncing leaves.'],
        thanks: ['Six. I will plant them by the pool, and in a hundred years somebody will have a very blue tree.', 'Here is an old heron\'s trick. When you run out of air to jump from, bring some of your own.'],
    },
    {
        id: 'watch3', from: 'captain', to: 'captain', title: 'Three bells for the night watch', gives: ['portal'],
        goal: s => (s.has('sextant') ? 'Bring the captain\'s chart back to Captain Bell' : s.has('cabin') ? 'The cabin of the tall ship is open. Look inside' : 'Ring the bells of the three wrecks, the smallest ship first and the tallest last'), ready: s => s.has('sextant'),
        where: s => (s.has('sextant') ? PEOPLE.captain : s.has('cabin') ? null : SHIPBELLS[1]),
        offer: ['Ahoy! Captain Bell. Yes, that is a bell. Yes, I live in it. It is roomy and it keeps time.', 'Three ships came to rest here, in one night of fog. Everybody swam home. Nobody was even late for supper.', 'My chart is still in the cabin of the tall ship, and her door only opens to the night watch.', 'Ring the bells of all three: the smallest ship first, the one with the funnel next, the tall one last.'],
        already: ['My chart! And you found out about the bells all by yourself? I shall have to promote you.', 'Take this. It opens a door in the water, back to wherever you left one. Handy in fog.'],
        wait: ['The little boat first, then the one with the funnel, then the tall ship. Each bell stands by its bow.'],
        thanks: ['My chart! Not a drop on it! Well. Not a drop more than on everything else.', 'Take this. It opens a door in the water, back to wherever you left one. Handy in fog.'],
    },
    {
        id: 'well', from: 'isla', to: 'isla', title: 'Who sleeps in the Well',
        goal: s => (s.has('wander') ? 'Tell Isla who woke up' : 'Light all five lamps round the Well. Each lamp also changes the two beside it'), ready: s => s.has('wander'),
        where: s => (s.has('wander') ? PEOPLE.isla : LAMPS[0]),
        offer: ['I was the front of a ship, dear. I have always gone first. Now I look at a hole. It is a very good hole.', 'Something breathes in it. Once a minute, very slowly. The sand moves in, and the sand moves out.', 'Five lamps stand round the Well. If they all burned, I think it would wake up and we could say hello.', 'They are fussy, though. Touch one, and the lamps on both sides change as well.'],
        already: ['Did you see? Did you SEE? It had a garden on its back! I have not been so happy since I was a tree.'],
        wait: ['Touch a lamp and it changes, and so do its two neighbours. Go round slowly. You cannot break it.'],
        thanks: ['So that was Wander. The sailors told stories about an island that swam away. It was only going for a walk.', 'It will let you ride, you know. It is the sort of face that lets people ride.'],
    },
];
// The stone pages, in the order they are told. Each is read where it stands
export const PAGE_TEXT = [
    ['First page', 'The sea rose by the width of a finger each year. We built the walls higher. The sea was patient.'],
    ['Second page', 'A stranger came out of the water, small and soft and glowing. It asked why we were building walls against a friend.'],
    ['Third page', 'So we stopped. We made wheels for the tide to play with, and it lit our streets to thank us.'],
    ['Fourth page', 'When the last roof went under, nobody was afraid. We had been learning to swim for a hundred years.'],
    ['Fifth page', 'We did not drown. We moved in. If you are small and soft and glowing: welcome back.'],
];
export const GEM_TEXT = [
    ['Honeystone', 'Warm to hold. It smells very faintly of toast.'], ['Riverglass', 'Two hundred years of tumbling, and not one scratch.'], ['Rose heart', 'Grew in the shadow of the great crystal and never minded.'],
    ['Moon salt', 'Shines a little more when the moon is full, even down here.'], ['Dusk crystal', 'The exact colour of the sky ten minutes after sunset.'],
];
// Small talk, one line at a time
const CHAT = {
    pinch: ['Behind this beach, to the north, there are islands with a waterfall. The otter there owes me a hat.', 'The water is lovely today. I have been told.', 'If you find a coconut, it is probably mine.', 'I tried swimming once. I walked home along the bottom.', 'The little boat at the jetty? Take it. There is a lighthouse across the water to the east.', 'The big rock in the west glows on dark nights. Rocks should not do that. I checked with another rock.'],
    marlow: ['A whale passes behind the reef now and then. Look up when you hear it.', 'Ride my grandchildren if you like. They pretend to mind.', 'I have forgotten more than I remember, and I remember rather a lot.', 'An old road runs east from here, down to a city under the sea. My grandmother was born there.'],
    fern: ['Come slowly and the flowers open. They are shy, not rude.', 'Try to stay very still. The gobies will come and look at you.'],
    oona: ['I am building a chair with eight armrests.', 'Under the bubbles, behind the tall kelp, there is a room with crystals. I have said nothing.'],
    pip: ['Ninety steps up. Ninety steps down. I have strong little legs.', 'If you leave the boat somewhere silly, it finds its own way back. Good boat.', 'I can fly, you know. I just look better standing.'],
    bram: ['Once a year I practise saying "halt". You were very good at stopping.', 'There is moss on my left shoulder. We have been together four hundred years.', 'Something long and silver swims over the roofs. It has never once asked permission.'],
    orin: ['Please do not fold the corners of the stone.', 'I have ninety rooms in my shell. Eighty-nine are full of books.', 'Overdue? Only by two thousand years. I shall let it pass.'],
    sela: ['The dragon was a ribbon once, at a festival. Or so it likes to say.', 'The shellfolk on the reef are our great-great-grandchildren. Tell them we kept the lights.'],
    wick: ['I put little lanterns where I have been. When I see one, I know I am lost in a place I know.', 'The river goes out to sea. Quickly. I have left the caves that way eleven times, twice on purpose.', 'If I lose my tail it grows back. If I lose my pencil, that is a real problem.'],
    vesper: ['Bats do not swim. We hang above the water and give advice.', 'There is a hole in the roof. On clear days I let the sky in. On other days it comes in anyway.', 'Say something loud. The hill says it back, but kinder.'],
    juno: ['A nibble is a fish making up its mind. Never rush someone who is making up their mind.', 'I once caught my own hat. I said hello and let it go.', 'Dolphins go round and round, east of here. They say it is exercise. It is showing off.'],
    kelo: ['I can walk up walls. It makes painting them very easy and hanging pictures very confusing.', 'Tie your boat to the dock here if you like. Nobody will paint it. Probably.', 'Every boat leaks a little. That is how it tells you it is thinking of you.'],
    bo: ['The best thing about sitting is that you can do it again straight away.', 'There is a rock at the top of the falls. People jump from it. I have watched it very closely.', 'The little crabs carry their houses with them. Imagine the tidying.'],
    nell: ['The big one with the long ribbons is called the Moon Mother. I named her. She has not objected.', 'Warm water comes up from the vents. If you are cold or slow, sit in it and it lifts you.', 'You hum when you swim. Did you know? It is a nice hum.'],
    odo: ['The lantern fish here are not hunting. They are reading.', 'I shed my shell once, front half on a Monday, back half on a Thursday. A strange week.', 'It is not deep. Everything else is just rather high up.'],
    captain: ['Ding! That was me turning round. Do excuse me.', 'The long silver one is an oarfish. She hangs upright when she thinks nobody is looking.', 'A ship is never lost, you know. It is only somewhere else than expected.'],
    isla: ['I was carved from an apple tree. I still think about apples.', 'There is a way under the ridge to the north. The fog cannot get in there.', 'Do I look sideways? The whole ship did, at the end.'],
    nim: ['Hup! Leaves bounce. I do not know why. I have never asked, in case they stop.', 'If you see a whale up here: yes. That is a whale. Up here.', 'The Crown is the highest one. When the lake is full, a river goes all the way.'],
    alba: ['The puffs are jellyfish. They took a wrong turn at the rain and never went back.', 'Everything grows downwards here as well. Have a look from below.', 'From the Crown you can see the lighthouse, the palms and your own beach.'],
    folk0: ['Hello, hello! Mind the step. There is no step, but mind it.', 'Fern in the garden has lost someone small.'],
    folk1: ['My house used to be a snail. It says hello.', 'Bubbles come up behind the back rocks. Rocks do not breathe, do they?'],
    folk2: ['Yes? Oh, it is you. Good.', 'Oona has been shouting at a door again.'],
    folk3: ['You are the one with the spin! Do it! No, outside, please.', 'Marlow says the reef was brighter once.'],
    folk4: ['I waved. Did you see? I practised.', 'The big flat ones overhead are mantas. They only want to look.'],
    folk5: ['If you rush, I hide. Nothing personal.', 'There is a tunnel to the west. It bends, so you have to trust it.'],
};
const AFTER = { nell: 'I can see all of it now. It is bigger than it sounds.', odo: 'Dial, door, song. All in order. I may even take up dancing.', captain: 'All is well on the night watch. Ding.', isla: 'It looked at me when it swam past. I am sure it smiled.', nim: 'Best weather in the whole sky, if you ask me. Please ask me.', alba: 'Something blue is coming up by the pool. I am not getting excited. I am, a little.', marlow: 'Good to see you, Keeper.', oona: 'A door that only wanted to be heard. Imagine.', fern: 'They have promised not to hide again. They were giggling when they said it.', pinch: 'Still dry! Thank you for asking.', pip: 'See it turn? I could watch it all night. I do, in fact.', bram: 'Halt! Ha. Only joking. Go on through, friend.', orin: 'I have started writing a sixth page. You are in it.', sela: 'Every street is lit. I can rest my eyes now and then.', wick: 'The map is finished! So I have started a bigger one.', vesper: 'It sings all night now. I have never slept so badly, or so happily.', juno: 'The fish are asking for you. By name, mostly.', kelo: 'The chart is finished. No mango anywhere.', bo: 'Lanterns, a loud waterfall, and nothing to do. This is what I was sitting for.' };

// What is known, in the shape the rules use. log: the saved words, found: shell numbers, woken: patch numbers
export function known(log, found, woken) {
    const has = x => log.includes(x), n = head => log.filter(x => x.startsWith(head)).length;
    return { has, shells: found.filter(i => i < LAGOON_SHELLS).length, allShells: found.length, area: [0, 1, 2, 3, 4, 5, 6, 7].map(a => found.filter(i => shellArea(i) === a).length), pages: n('page:'), signals: n('signal:'), blooms: n('bloom:'), pieces: n('piece:'), bells: n('bell:'), skies: n('sky:'), done: n('done:'), wheels: n('wheel:'), gems: n('gem:'), stones: n('stone:'), lanterns: n('lantern:'), fish: n('fish:'), isles: ['dot', 'west', 'ring'].filter(id => has('place:' + id)).length, woken: woken.length, wokenList: woken, babies: n('baby:'), relics: n('relic:'), saw: n('saw:'), met: n('met:'), places: n('place:'), parts: n('part:'), irons: n('iron:'), coins: n('coin:') };
}
const open = (q, s) => s.has('on:' + q.id) && !s.has('done:' + q.id), may = (q, s) => !s.has('on:' + q.id) && (!q.after || s.has(q.after));

// What someone says now, and what that changes. turn: how often you have already chatted with them
export function talk(id, s, turn = 0) {
    const end = QUESTS.find(q => q.to === id && open(q, s) && q.ready(s));
    if (end) return { kind: 'thanks', quest: end, lines: end.thanks, gain: ['done:' + end.id, ...(end.gives || [])] };
    const start = QUESTS.find(q => q.from === id && may(q, s));
    if (start && start.already && start.ready(s)) return { kind: 'thanks', quest: start, lines: start.already, gain: ['on:' + start.id, 'done:' + start.id, ...(start.gives || [])] };
    if (start) return { kind: 'offer', quest: start, lines: start.offer, gain: ['on:' + start.id, ...(start.lends || [])] };
    const wait = QUESTS.find(q => q.from === id && open(q, s));
    if (wait && turn % 2 === 0) return { kind: 'wait', quest: wait, lines: wait.wait, gain: [] };
    const lines = AFTER[id] && QUESTS.every(q => q.from !== id || s.has('done:' + q.id)) ? [AFTER[id], ...CHAT[id]] : CHAT[id];
    return { kind: 'chat', lines: [lines[turn % lines.length]], gain: [] };
}
// Does this person have something new for you?
export const wants = (id, s) => QUESTS.some(q => q.to === id && open(q, s) && q.ready(s) || q.from === id && may(q, s));
export const personAt = id => (id.startsWith('folk') ? HOUSES[Number(id[4])] : PEOPLE[id]);

// These say themselves what to do once they are ready
export const OWN_WORDS = ['letter', 'door', 'babies', 'watch', 'globe', 'curtain', 'crystal', 'hush', 'watch3', 'well'];
// The errand shown on screen: the chosen one, or the newest one still open
export function errand(s, chosen = '') {
    const list = QUESTS.filter(q => open(q, s)), q = list.find(x => x.id === chosen) || list[list.length - 1];
    if (!q) {
        if (!s.has('on:letter')) return { id: '', title: 'Say hello to Pinch, the crab next to the jetty', at: PEOPLE.pinch };
        const who = ['marlow', 'pinch', 'fern', 'oona'].find(id => wants(id, s));
        if (!who && wants('pip', s)) return { id: '', title: 'Take the boat at the jetty and sail east to the lighthouse', at: PEOPLE.pip };
        if (!who && s.has('done:finds') && wants('bram', s)) return { id: '', title: 'Follow the old road east from the Coral Kingdom', at: PEOPLE.bram };
        const old = s.has('met:bram') && ['orin', 'sela'].find(id => wants(id, s) && (id !== 'sela' || s.has('palace')));
        if (!who && old) return { id: '', title: `${NAMES[old]} could use a hand`, at: PEOPLE[old] };
        const cave = !who && s.has('done:finds') && (s.has('met:wick') || s.has('done:globe')) && ['wick', 'vesper'].find(id => wants(id, s));
        if (cave) return { id: '', title: s.has('met:' + cave) || cave === 'vesper' ? `${NAMES[cave]} could use a hand` : 'Swim west from the beach to the hollow hill', at: PEOPLE[cave] };
        const isle = !who && (s.has('met:juno') || s.has('met:bo') || s.has('met:kelo') || s.has('done:crystal')) && ['juno', 'bo', 'kelo'].find(id => wants(id, s));
        if (isle) return { id: '', title: s.has('met:' + isle) || s.has('place:landing') ? `${NAMES[isle]} could use a hand` : 'Swim or sail north, behind the beach, to the islands', at: PEOPLE[isle] };
        const far = !who && [['nell', 'helmet', 'Put on the glass helmet and follow the Long Dark down'], ['odo', 'helmet', 'Somebody keeps the old Listening House in the Abyss'], ['nim', 'done:isles', 'Look at the sky north of the lighthouse. A river goes up into it'], ['alba', 'met:nim', 'Somebody gardens on one of the Skywater Islands'], ['captain', 'done:falls', 'Follow the current west from the islands, into the fog'], ['isla', 'met:captain', 'Somebody is calling from beside the Well']].find(([id, need]) => (s.has(need) || s.has('met:' + id)) && wants(id, s));
        if (far) return { id: '', title: s.has('met:' + far[0]) ? `${NAMES[far[0]]} could use a hand` : far[2], at: PEOPLE[far[0]] };
        return who ? { id: '', title: `${NAMES[who]} could use a hand`, at: PEOPLE[who] } : null;
    }
    const ready = q.ready(s);
    return { id: q.id, title: ready && !OWN_WORDS.includes(q.id) ? `Go back to ${NAMES[q.to]}` : q.goal(s), at: q.where && !(ready && !OWN_WORDS.includes(q.id)) ? q.where(s) : ready ? PEOPLE[q.to] : null };
}

// --- digging ---------------------------------------------------------------------------------------------------
export const digNear = (x, y, z, s) => Object.keys(DIGS).find(k => !s.has('relic:' + MAPS[k].relic) && Math.hypot(x - DIGS[k].x, z - DIGS[k].z) < 2.8 && y - DIGS[k].y < 3.6) || '';
export const coinNear = (x, z, s) => COINS.reduce((best, p, i) => { const d = Math.hypot(p.x - x, p.z - z); return s.has('coin:' + i) || d > best.d ? best : { i, d }; }, { i: -1, d: 1e9 });

// --- the humming door ------------------------------------------------------------------------------------------
// It plays its tune over and over. Ringing the stones in that order opens it; a wrong one only starts it again
export const TUNE = [1, 3, 0, 2], NOTES = [392, 494, 587, 784];
export function createChimes(opened = false) {
    const c = { open: opened, right: 0, glow: [0, 0, 0, 0], clock: 0, quiet: 0 };
    // Returns the stone that sounds this moment, or -1. listening: is anyone near enough to see
    c.step = (dt, listening) => {
        c.glow = c.glow.map((g, i) => (c.open || TUNE.slice(0, c.right).includes(i) ? 1 : Math.max(0, g - dt * 1.5)));
        if (c.open || !listening) { c.clock = 0; return -1; }
        if ((c.quiet -= dt) > 0) return -1;
        if (c.right) { c.right = 0; }  // you stopped halfway: it forgets and hums again
        const was = c.clock; c.clock += dt;
        const beat = Math.floor(c.clock / 0.85), first = was === 0;
        if (beat >= TUNE.length + 2) { c.clock = 0; return -1; }
        if ((first || beat !== Math.floor(was / 0.85)) && beat < TUNE.length) { c.glow[TUNE[beat]] = 1; return TUNE[beat]; }
        return -1;
    };
    c.ring = i => {
        if (c.open) return 'open';
        c.glow[i] = 1; c.quiet = 14; c.clock = 0;
        if (TUNE[c.right] === i) { c.right++; if (c.right === TUNE.length) { c.open = true; return 'open'; } return 'right'; }
        c.right = 0; c.quiet = 1.6;
        return 'wrong';
    };
    return c;
}

// --- the four watchers --------------------------------------------------------------------------------------------
// Turning one also turns the next, but never the one before: from the first to the last, it always works out.
// off: quarter turns each is away from the palace
export function createWatchers(opened = false) {
    const w = { open: opened, off: opened ? [0, 0, 0, 0] : [3, 2, 1, 1] };
    w.turn = i => {
        if (w.open) return 'open';
        w.off[i] = (w.off[i] + 1) % 4; if (i + 1 < w.off.length) w.off[i + 1] = (w.off[i + 1] + 1) % 4;
        w.open = w.off.every(o => o === 0);
        return w.open ? 'open' : w.off[i] === 0 ? 'right' : 'turn';
    };
    return w;
}
// --- the tide wheels ----------------------------------------------------------------------------------------------
// Each spin beside one pushes it; it slows down again, but three spins in a row set it going for good
export function createWheels(turning = []) {
    const w = { on: WHEELS.map((p, i) => turning.includes(i)), speed: WHEELS.map((p, i) => (turning.includes(i) ? 1 : 0)) };
    w.step = dt => { w.speed = w.speed.map((v, i) => (w.on[i] ? v + (1 - v) * Math.min(1, dt * 2) : Math.max(0, v - dt * 0.055))); };
    w.push = i => { if (w.on[i]) return false; w.speed[i] += 0.4; if (w.speed[i] < 0.99) return false; w.on[i] = true; return true; };
    return w;
}
// --- mirrors and light ---------------------------------------------------------------------------------------------
// Each mirror has four settings. Turning one sends the light another way at once, and nothing can go wrong for good
export function createMirrors(key, done = false) {
    const p = PUZZLES[key], right = p.mirrors.map((m, i) => ANSWERS[key][i]), m = { key, open: done, face: done ? right : p.mirrors.map(q => q.start) };
    m.beam = shine(key, m.face);
    m.turn = i => {
        if (m.open) return 'open';
        const was = new Set(m.beam.hit).size; m.face[i] = (m.face[i] + 1) % 4; m.beam = shine(key, m.face); m.open = m.beam.home;
        return m.open ? 'open' : new Set(m.beam.hit).size > was ? 'right' : 'turn';
    };
    return m;
}
export const ANSWERS = { curtain: [1, 3], crystal: [3, 3, 1, 3, 3] };
const nearest = (list, x, y, z, far, high = 3.6) => list.reduce((best, p, i) => { const d = Math.hypot(p.x - x, p.z - z); return d < best.d && Math.abs(y - p.y) < high ? { i, d } : best; }, { i: -1, d: far }).i;
export const watcherNear = (x, y, z) => nearest(WATCHERS, x, y, z, 2.8), pageNear = (x, y, z) => nearest(PAGES, x, y, z, 2.6), wheelNear = (x, y, z) => nearest(WHEELS, x, y, z, 4, 5.5), mirrorNear = (x, y, z) => nearest(MIRRORS, x, y, z, 2.4);

// --- creatures for the journal ----------------------------------------------------------------------------------
// see: how near you must be to have met it
export const CREATURES = [
    { id: 'sun', see: 6, rarity: 'Common', region: 'Lagoon', text: 'Always in company. If you hold still, the whole school comes to look at you.' },
    { id: 'blue', see: 6, rarity: 'Common', region: 'Lagoon', text: 'A little shy. It turns as one, as if somebody had counted to three.' },
    { id: 'rose', see: 6, rarity: 'Common', region: 'Lagoon', text: 'Loves the shade of the grotto and comes out pink with surprise.' },
    { id: 'wrasse', see: 6, rarity: 'Common', region: 'Coral Kingdom', text: 'Greets visitors at the gate. Nobody asked them to, and they are very good at it.' },
    { id: 'tang', see: 6, rarity: 'Common', region: 'Coral Kingdom', text: 'Swims rings around the Heart, always the same way round.' },
    { id: 'goby', see: 5, rarity: 'Uncommon', region: 'Coral Kingdom', text: 'Lives among the flowers and is hardly ever wider than a petal.' },
    { id: 'chromis', see: 6, rarity: 'Common', region: 'Coral Kingdom', text: 'Sleeps in the tunnel and spends the day pretending it did not.' },
    { id: 'lantern', see: 9, rarity: 'Rare', region: 'The Long Dark', text: 'Carries its own light, and politely dims it when two of them meet.' },
    { id: 'silver', see: 6, rarity: 'Uncommon', region: 'Sunken Atlantis', text: 'Keeps its scales so clean that the city used it as a mirror.' },
    { id: 'glass', see: 6, rarity: 'Uncommon', region: 'Crystal Caves', text: 'Lights up from the inside when it is happy, which is always. It never goes anywhere alone.' },
    { id: 'angel', see: 6, rarity: 'Common', region: 'Tropical Paradise', text: 'Striped by the sunlight and never quite sure which stripes are its own.' },
    { id: 'ember', see: 7, rarity: 'Uncommon', region: 'The Abyss', text: 'A whole school shares one light and passes it along, so nobody is ever left with it.' },
    { id: 'pewter', see: 7, rarity: 'Uncommon', region: 'The Forgotten Ocean', text: 'Turns sideways and is gone. Turns back and is very pleased with itself.' },
    { id: 'turtle', see: 5, rarity: 'Uncommon', region: 'Both', name: 'Garden turtle', text: 'Knows the way from beach to reef. Swims beside anyone who is calm, and lets friends hold on.' },
    { id: 'jelly', see: 6, rarity: 'Common', region: 'The drop', name: 'Bell jelly', text: 'Rises when it closes and sinks when it opens. It is never in a hurry.' },
    { id: 'manta', see: 11, rarity: 'Rare', region: 'Coral Kingdom', name: 'Shadow manta', text: 'Circles high above the village. Its tail is the longest part of a long animal.' },
    { id: 'seahorse', see: 4, rarity: 'Uncommon', region: 'Coral Kingdom', name: 'Ribbon seahorse', text: 'Holds on to grass with its tail so the current does not carry it off while it thinks.' },
    { id: 'whale', see: 52, rarity: 'Rare', region: 'Beyond the reef', name: 'Evening whale', text: 'Passes behind the reef and sings on the way. Some songs are older than the village.' },
    { id: 'dragon', see: 13, rarity: 'Rare', region: 'Sunken Atlantis', name: 'Ribbon dragon', text: 'Winds over the roofs of Atlantis and has never been seen to turn round. Harmless, and a little vain.' },
    { id: 'snail', see: 5, rarity: 'Uncommon', region: 'Crystal Caves', name: 'Garden snail of the deep', text: 'Grows crystals on its shell, one a year. It is always on its way home, and always there.' },
    { id: 'dolphin', see: 16, dry: true, rarity: 'Rare', region: 'Tropical Paradise', name: 'Skipping dolphin', text: 'Goes round in circles for the joy of it. Clap if you like. It is counting.' },
    { id: 'hermit', see: 3.4, dry: true, rarity: 'Common', region: 'Tropical Paradise', name: 'Pebble hermit', text: 'Trots a few steps, stops to think, and trots back. It is carrying everything it owns.' },
    { id: 'angler', see: 8, rarity: 'Rare', region: 'The Abyss', name: 'Reading lantern', text: 'Looks fierce and is only short-sighted. The lamp is for its book.' },
    { id: 'mother', see: 20, rarity: 'Legendary', region: 'The Abyss', name: 'Moon Mother', text: 'As wide as a house and as light as a thought. Other jellies go quiet when she passes.' },
    { id: 'chain', see: 9, rarity: 'Rare', region: 'The Abyss', name: 'String of a thousand', text: 'Not one animal but hundreds, holding hands. They have agreed on a direction, mostly.' },
    { id: 'seaangel', see: 4, rarity: 'Uncommon', region: 'The Abyss', name: 'Sea angel', text: 'Flies through the dark on two small wings and glows where its heart is.' },
    { id: 'worm', see: 3.6, rarity: 'Common', region: 'The Abyss', name: 'Feather worm', text: 'Puts out its red feathers when the water is warm, and pulls them in when somebody stares.' },
    { id: 'wander', see: 22, rarity: 'Legendary', region: 'The Forgotten Ocean', name: 'Wander', text: 'Sailors drew it on charts as an island. It has moved since, and it takes the garden along.' },
    { id: 'oarfish', see: 9, rarity: 'Rare', region: 'The Forgotten Ocean', name: 'Silver oarfish', text: 'Longer than any story about it. The red comb is for special occasions, which is every day.' },
    { id: 'skywhale', see: 30, dry: true, rarity: 'Legendary', region: 'Skywater Islands', name: 'Cloud whale', text: 'Swims round the islands on the wind. When it rains upwards, that was its breath.' },
    { id: 'skyray', see: 12, dry: true, rarity: 'Rare', region: 'Skywater Islands', name: 'Sky ray', text: 'Learned to fly by not noticing where the water stopped.' },
    { id: 'lampjelly', see: 5, rarity: 'Rare', region: 'Lagoon, at night', name: 'Lamp jelly', text: 'Sleeps in the sand all day. At dusk it lights its lamp and goes for a walk.' },
    { id: 'puff', see: 5, dry: true, rarity: 'Common', region: 'Skywater Islands', name: 'Puff', text: 'A jellyfish that went up with the mist one morning, and liked it.' },
];
// --- places: found by going there ---
export const PLACES = [
    { id: 'beach', name: 'The beach', ...START, r: 9 }, { id: 'grotto', name: 'The grotto', x: GROTTO.x, z: GROTTO.z, r: 7 }, { id: 'gate', name: 'The great gate', x: GATE.x, z: GATE.z, r: 7 },
    { id: 'heart', name: 'The Heart', x: HEART.x, z: HEART.z, r: 9 }, { id: 'garden', name: 'The flower garden', x: GARDEN.x, z: GARDEN.z, r: 7 }, { id: 'tunnel', name: 'The bent tunnel', x: TUNNEL[4].x, z: TUNNEL[4].z, r: 4.5 },
    { id: 'room', name: 'The crystal room', x: ROOM.x, z: ROOM.z, r: 4.6, secret: true }, { id: 'vault', name: 'The humming vault', x: VAULT.x, z: VAULT.z, r: 3, secret: true },
    { id: 'light', name: 'Lighthouse island', x: ISLET.x, z: ISLET.z, r: 13 }, { id: 'trench', name: 'The Long Dark', x: TRENCH.x, z: TRENCH.z, r: 20, deep: 22 },
    { id: 'city', name: 'Sunken Atlantis', x: PLAZA.x, z: PLAZA.z, r: 12, deep: 6 }, { id: 'library', name: 'The drowned library', x: (LIBRARY.x0 + LIBRARY.x1) / 2, z: 62, r: 5, deep: 9 }, { id: 'temple', name: 'The open temple', x: TEMPLE.x, z: TEMPLE.z, r: 6, deep: 9 },
    { id: 'palace', name: 'The palace of tides', x: GLOBE.x, z: GLOBE.z, r: 7, deep: 9 }, { id: 'reading', name: 'The secret reading room', x: READING.x, z: READING.z, r: 3, deep: 11, secret: true },
    { id: 'caves', name: 'The Crystal Caves', x: HALLS.hall.x, z: HALLS.hall.z, r: 6, deep: 4 }, { id: 'lake', name: 'The lake under the hill', x: LAKE.x, z: LAKE.z, r: 8 }, { id: 'mirrors', name: 'The hall of mirrors', x: HALLS.mirrors.x, z: HALLS.mirrors.z, r: 6, deep: 4 },
    { id: 'nook', name: 'The amber nook', x: HALLS.nook.x, z: HALLS.nook.z, r: 3.4, deep: 4, secret: true }, { id: 'river', name: 'The river under the hill', x: -101.5, z: -13.5, r: 4, deep: 4 }, { id: 'hoard', name: 'The treasure room', x: HALLS.hoard.x, z: HALLS.hoard.z, r: 3.6, deep: 4, secret: true },
    { id: 'landing', name: 'Lantern Landing', ...SPOTS.landing }, { id: 'falls', name: 'The falls and the pool', ...SPOTS.falls }, { id: 'dive', name: 'The jumping rock', ...SPOTS.dive }, { id: 'bar', name: 'The sandbar', ...SPOTS.bar },
    { id: 'abyss', name: 'The Abyss', x: ABYSS.x, z: ABYSS.z, r: 15, deep: 36 }, { id: 'listen', name: 'The Listening House', x: -108.6, z: 105, r: 5.5, deep: 36 }, { id: 'deepcave', name: 'The bent cave', x: DEEPCAVE[2].x, z: DEEPCAVE[2].z, r: 3.4, deep: 36 }, { id: 'hushroom', name: 'The listeners\' room', x: HUSH.x, z: HUSH.z, r: 3.4, deep: 36, secret: true },
    { id: 'old', name: 'The Forgotten Ocean', x: FORGOTTEN.x, z: FORGOTTEN.z, r: 20, deep: 8 }, { id: 'wellplace', name: 'The Well', x: WELL.x, z: WELL.z, r: 7, deep: 20 }, { id: 'ridge', name: 'The way under the ridge', x: RIDGE[1].x, z: RIDGE[1].z, r: 3.4, deep: 12, secret: true },
    { id: 'step', name: 'The First Step', x: 94, z: -78, r: 11, high: 22 }, { id: 'greatlake', name: 'The Great Lake', x: 106, z: -98, r: 14, high: 26 }, { id: 'ruinsair', name: 'The Ruins in the Air', x: 84, z: -110, r: 10, high: 38 }, { id: 'hanging', name: 'The Hanging Garden', x: 114, z: -74, r: 9, high: 41 }, { id: 'crownplace', name: 'The Crown', x: FOUNTAIN.x, z: FOUNTAIN.z, r: 8, high: 54, secret: true },
    { id: 'dot', name: 'One Palm Island', ...SPOTS.dot }, { id: 'west', name: 'West Island', ...SPOTS.west }, { id: 'ring', name: 'The hidden lagoon', ...SPOTS.ring, secret: true },
];
export const BADGES = [
    { name: 'First hello', how: 'Talk to someone', done: s => s.met > 0 }, { name: 'Good neighbour', how: 'Talk to everybody', done: s => s.met >= Object.keys(NAMES).length },
    { name: 'Reef watcher', how: 'Meet every creature', done: s => s.saw >= CREATURES.length }, { name: 'Shell finder', how: `Find all ${shells.length} shells`, done: s => s.allShells >= shells.length },
    { name: 'Pathfinder', how: 'Visit every place', done: s => s.places >= PLACES.length }, { name: 'Keeper of the Reef', how: 'Bring back the four treasures', done: s => s.has('done:finds') },
    { name: 'Good sport', how: 'Finish all three races with Zip', done: s => ['lagoon', 'wrecks', 'sky'].every(r => s.has('race:' + r)) }, { name: 'Say cheese', how: 'Take a picture', done: s => s.has('photo') },
    { name: 'Lightbringer', how: 'Light the lighthouse again', done: s => s.has('done:lamp') }, { name: 'Friend of Atlantis', how: 'Wake the great globe', done: s => s.has('done:globe') },
    { name: 'Heart of the hill', how: 'Wake the great crystal', done: s => s.has('done:crystal') }, { name: 'Crystal finder', how: 'Find the five rare crystals', done: s => s.gems >= GEMS.length },
    { name: 'Friend of fish', how: `Say hello to all ${Object.keys(CATCH).length} ribbon fish`, done: s => s.fish >= Object.keys(CATCH).length }, { name: 'Evening of lanterns', how: 'Bring the six lanterns home', done: s => s.has('done:lanterns') },
    { name: 'Light of the deep', how: 'Wake the five deepflowers', done: s => s.has('done:blooms') }, { name: 'Listener', how: 'Hear the old song', done: s => s.has('song') }, { name: 'Rainmaker', how: 'Fill the Great Lake', done: s => s.has('done:bells') },
    { name: 'Friend of Wander', how: 'Wake whoever sleeps in the Well', done: s => s.has('wander') }, { name: 'Lumi of all waters', how: 'Finish every errand', done: s => s.done >= QUESTS.length },
];
const words = () => new Set([...QUESTS.flatMap(q => ['on:' + q.id, 'done:' + q.id]), ...Object.keys(MAPS).map(m => 'map:' + m), ...Object.keys(RELICS).map(r => 'relic:' + r), ...CREATURES.map(c => 'saw:' + c.id), ...Object.keys(NAMES).map(n => 'met:' + n), ...PLACES.map(p => 'place:' + p.id), 'race:lagoon', 'race:wrecks', 'race:sky', 'photo', 'baby:0', 'baby:1', 'baby:2', 'door', 'lamp', 'palace', 'star', 'globe', 'curtain', 'crystal', 'hoard', 'hush', 'song', 'cabin', 'sextant', 'wander', ...SIGNALS.map((p, i) => 'signal:' + i), ...BLOOMS.map((p, i) => 'bloom:' + i), ...PIECES.map((p, i) => 'piece:' + i), ...BELLS.map((p, i) => 'bell:' + i), ...CRYSTALS.map((p, i) => 'sky:' + i), ...GEMS.map((p, i) => 'gem:' + i), ...STONES.map((p, i) => 'stone:' + i), ...LANTERNS.map((p, i) => 'lantern:' + i), ...Object.keys(CATCH).map(id => 'fish:' + id), ...PAGES.map((p, i) => 'page:' + i), ...WHEELS.map((p, i) => 'wheel:' + i), ...Object.keys(GIFTS), ...PARTS.map((p, i) => 'part:' + i), ...IRON.map((p, i) => 'iron:' + i), ...COINS.map((p, i) => 'coin:' + i)]);
// Only words this version knows, each once
export const clean = log => { const ok = words(); return [...new Set(log)].filter(x => ok.has(x)); };
