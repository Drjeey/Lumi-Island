// Lumi in the pill: how wide the island is, and which buttons it shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../ui/island-pill.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const pillShape = new Function(src.slice(0, src.indexOf('let pillNear')) + src.slice(src.indexOf('function pillShape'), src.indexOf('function sizePill')) + 'return pillShape;')();

test('quiet, the island is only as wide as Lumi, with room for the unread dot', () => {
    assert.deepEqual(pillShape('', 120), { width: 44, extra: 0, mic: false, more: false });
    assert.equal(pillShape('', 120, { unread: true }).width, 58);
});
test('the pointer brings the mic, and the dashboard button when nothing is on', () => {
    assert.deepEqual(pillShape('', 120, { near: true }), { width: 44, extra: 68, mic: true, more: true });
    assert.deepEqual(pillShape('media', 224, { near: true }), { width: 254, extra: 32, mic: true, more: false });
});
test('no mic while Lumi is busy or something is being confirmed', () => {
    for (const act of ['status', 'toast', 'volume', 'battery', 'notice']) assert.equal(pillShape(act, 200, { near: true }).extra, 0, act);
});
test('an agent at work takes less room than one that needs a sentence', () =>
    assert.ok(pillShape('agent', 290).width < pillShape('agent', 290, { agentRunning: false }).width));
