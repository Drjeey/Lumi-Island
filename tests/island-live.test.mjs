// The live views' arithmetic: the cover's colour and the line of the day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../ui/island-live.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const take = name => src.slice(src.indexOf('function ' + name), src.indexOf('\n}\n', src.indexOf('function ' + name)) + 2);
const { coverColour, dayScale } = new Function(take('coverColour') + src.match(/const SKY = .*\n/)[0] + take('dayScale') + 'return { coverColour, dayScale };')();
const cover = (...rgb) => Array.from({ length: 256 }, () => [...rgb, 255]).flat();
const at = (h, m = 0) => new Date(2026, 11, 26, h, m);

test('a cover gives its hue, always light enough to read', () => {
    assert.equal(coverColour(cover(200, 20, 20)), 'hsl(0 80% 74%)');
    assert.equal(coverColour(cover(10, 10, 60)), 'hsl(240 80% 74%)');
});
test('a grey cover stays grey', () => assert.match(coverColour(cover(90, 90, 92)), /6%/));
test('the small hours only show if you were up in them', () => {
    assert.equal(dayScale(at(12), [], []).from, 6);
    assert.equal(dayScale(at(12), [], []).now, 100 / 3);
    assert.equal(dayScale(at(12), [{ end: '06:30', minutes: 60 }], []).from, 0);
    assert.equal(dayScale(at(2), [], []).from, 0);
});
test('everything stays on the line, even around midnight', () => {
    for (const now of [at(0, 5), at(12), at(23, 58)]) {
        const s = dayScale(now, [{ end: '00:10', minutes: 45 }], [{ text: 'x', due: at(23, 59).getTime() / 1000 }]);
        for (const v of [s.now, ...s.done.flatMap(d => [d.left, d.left + d.width]), ...s.dots.map(d => d.left)]) assert.ok(v >= 0 && v <= 100, String(v));
    }
});
test("tomorrow's reminders are left out", () => assert.equal(dayScale(at(12), [], [{ text: 'x', due: at(36).getTime() / 1000 }]).dots.length, 0));
