/* ================= D0: Dragon World numbers (design: design/dragon-world-design.md) =================
   One place for every flight number and every dragon. Nothing here draws or moves anything; it is read by
   dragonworld.js (the Roost) and, later, by the flight code. Handling multipliers (m) multiply the base values. */
const DRAGON_CFG={
 cruise:14,boost:26,accel:6,decel:8,turnRate:70,bank:28,pitchUp:35,pitchDown:50,climb:6,glideSink:1.2,dive:12,
 ceiling:70,floor:3,energyMax:100,drainFlap:8,drainBoost:22,regenGround:30,regenRing:15,regenStream:35,regenFriend:4,regenGlide:2,
 trickCooldown:1.2,camDist:9,camHeight:3.2,camLag:.18,camLagRM:.35,fov:62,fovBoost:68,autoLandHeight:5,
 stick:120,btnMin:48};
const DRAGONS=[
 {id:'bloop',n:'Bloop',col:0x8EE3C8,belly:0xE6FFF4,horn:0xC9F0DA,glow:0x7FFFD4,size:.98,wing:1,extra:'leaf',
  pers:'calm, a little sleepy, kind',line:'Bloop... slow and steady, okay?',
  m:{cruise:.9,turn:.8,glideSink:.7,energy:1.2,boost:1,climb:1,trick:1}},
 {id:'sunny',n:'Sunny',col:0xFFD36A,belly:0xFFF3C4,horn:0xFFB347,glow:0xFFE08A,size:.92,wing:1,extra:'rays',
  pers:'cheerful and balanced',line:'Sunny skies! Let us go!',
  m:{cruise:1,turn:1,glideSink:1,energy:1,boost:1,climb:1,trick:1}},
 {id:'zip',n:'Zip',col:0x7FD6FF,belly:0xE3F6FF,horn:0xFFFFFF,glow:0xB5F0FF,size:.86,wing:1.15,extra:'fins',
  pers:'fast, chatty, always in a hurry',line:'Zoom zoom! Hold on tight!',
  m:{cruise:1.15,turn:1.3,glideSink:1,energy:.8,boost:1,climb:1,trick:1,bank:1.3}},
 {id:'plum',n:'Plum',col:0xC9A8F0,belly:0xF3E9FF,horn:0xE8D6FF,glow:0xE0C8FF,size:.96,wing:1.25,extra:'fluff',
  pers:'dreamy and floaty, loves clouds',line:'Ooh, look at that cloud...',
  m:{cruise:1,turn:.9,glideSink:.5,energy:1,boost:.85,climb:.9,trick:1}},
 {id:'ember',n:'Ember',col:0xFF8F7A,belly:0xFFE3D6,horn:0xFFD36A,glow:0xFFB060,size:.94,wing:1.1,extra:'crest',
  pers:'proud show-off, loves tricks',line:'Watch this! Wheee!',
  m:{cruise:1,turn:1,glideSink:1,energy:.9,boost:1.25,climb:1,trick:.58}}];
