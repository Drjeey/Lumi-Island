// The live views' arithmetic: the cover's colour and what's next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../ui/island-live.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const take = name => src.slice(src.indexOf('function ' + name), src.indexOf('\n}\n', src.indexOf('function ' + name)) + 2);
const { coverColour, comingUp } = new Function(take('coverColour') + src.match(/const clockAt = .*\n/)[0] + take('comingUp') + 'return { coverColour, comingUp };')();
const cover = (...rgb) => Array.from({ length: 256 }, () => [...rgb, 255]).flat();
const at = (h, m = 0) => new Date(2026, 11, 26, h, m);

test('a cover gives its hue, always light enough to read', () => {
    assert.equal(coverColour(cover(200, 20, 20)), 'hsl(0 80% 74%)');
    assert.equal(coverColour(cover(10, 10, 60)), 'hsl(240 80% 74%)');
});
test('a grey cover stays grey', () => assert.match(coverColour(cover(90, 90, 92)), /6%/));
const next = (now, reminders, deadline, days) => { const n = comingUp(now, reminders.map(d => ({ text: 'Call', due: d / 1000 })), deadline && { title: 'Essay' }, days); return n && [n.kind, n.lead]; };
test('what is next counts down, in minutes, hours and then days', () => {
    assert.deepEqual(next(at(12), [at(12, 48)]), ['remind', 'in 48 min']);
    assert.deepEqual(next(at(12), [at(14, 5)]), ['remind', 'in 2 h 5 min']);
    assert.deepEqual(next(at(12), [at(15)]), ['remind', 'in 3 h']);
    assert.deepEqual(next(at(12), [at(33)]), ['remind', 'tomorrow']);
});
test('a reminder today comes before a deadline; after that, the sooner one', () => {
    assert.deepEqual(next(at(12), [at(18)], true, 0), ['remind', 'in 6 h']);
    assert.deepEqual(next(at(12), [at(33)], true, 0), ['due', 'today']);
    assert.deepEqual(next(at(12), [at(33)], true, 5), ['remind', 'tomorrow']);
    assert.deepEqual(next(at(12), [], true, -2), ['due', 'overdue']);
});
test('what has already passed is not next, and nothing is nothing', () => {
    assert.equal(next(at(12), [at(11)]), null);
    assert.equal(next(at(12), []), null);
});
