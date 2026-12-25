// Gift links, the way the compass points, and the village after the ending: node --test tests/winter-share.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { wrap, unwrap, clean, home } from '../ui/winter/js/gift.js';
import { guideOf, goalOf, GUESTS, guestOf, whoIs } from '../ui/winter/js/story.js';
import { bearing, facing } from '../ui/winter/js/radar.js';
import { TREE, DIG, MAP_POST } from '../ui/winter/js/world.js';
import { ORDER } from '../ui/winter/js/realm/lands.js';

test('a gift comes out of its link as it went in, in any alphabet', () => {
    for (const g of [{ to: 'Sam', from: 'Ada', text: 'Merry Christmas!', skin: 'classic' }, { to: 'Zoë', from: 'Їжак', text: '圣诞快乐 🎄 & <b>hi</b> "q"', skin: '' }]) assert.deepEqual(unwrap('#' + wrap(g)), g);
});
test('a broken, empty or oversized link is no gift, and never an error', () => {
    for (const h of ['', '#', '#gift=', '#gift=!!!!', '#gift=AAAA', '#gift=' + 'A'.repeat(5000), '#gift=' + btoa('[]'), '#gift=' + btoa('{"t":"x"}').replace(/=/g, ''), null]) assert.equal(unwrap(h), null);
    const long = unwrap('#' + wrap({ to: 'x'.repeat(99), from: 'y'.repeat(99), text: 'z'.repeat(999), skin: 'nope!' })); assert.equal(long.to.length, 24); assert.equal(long.from.length, 24); assert.equal(long.text.length, 160); assert.equal(long.skin, '');
    assert.equal(clean({ m: 'a\u202eb\nc' }).text, 'a b c');
});
test('links lead to the web page itself, or to the public copy from inside the app', () => {
    assert.equal(home({ protocol: 'https:', origin: 'https://example.test' }), 'https://example.test/'); assert.match(home({ protocol: 'http:', origin: 'http://localhost' }), /^https:\/\/[a-z-]+\.netlify\.app\/$/);
});
test('the compass: north is -z, and it turns with the camera', () => {
    const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
    near(bearing(0, -1), 0); near(bearing(1, 0), Math.PI / 2); near(bearing(-1, 0), -Math.PI / 2); near(facing(0), 0);
    for (const yaw of [0.3, -1.2, 2.5]) near(facing(yaw), bearing(-Math.sin(yaw), -Math.cos(yaw)));
});
test('the star points at each step in turn, and leaves the bauble hunt alone', () => {
    const tove = { id: 'tove', x: 1, z: 2 }, log = [], at = () => guideOf({ log }, [tove]);
    assert.equal(at(), tove); log.push('hello'); assert.equal(at(), DIG); log.push('ornament'); assert.equal(at(), tove); log.push('shown'); assert.equal(at(), null); log.push('baubles'); assert.equal(at(), TREE); log.push('lit'); assert.equal(at(), MAP_POST);
    log.push('lost-shard'); assert.equal(at(), TREE); log.push('home'); assert.equal(at(), null); assert.match(goalOf({ log }), /whole again/);
});
test('everybody who comes to the square is somebody Lumi met', () => {
    assert.equal(Object.keys(GUESTS).length, ORDER.length); for (const id in GUESTS) { assert.ok(guestOf(id), id); assert.ok(whoIs(id).name); }
});
