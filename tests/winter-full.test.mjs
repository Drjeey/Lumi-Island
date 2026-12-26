import test from 'node:test'; import assert from 'node:assert/strict';
import { createFull } from '../ui/winter/js/full.js'; import { clean } from '../ui/winter/js/save.js';
function browser({ inside = false, can = true, ua = '' } = {}) {
    const els = {}, $ = id => els[id] || (els[id] = { hidden: false, checked: false, on: {}, label: {}, closest() { return this.label; }, addEventListener(n, f) { this.on[n] = f; } }), doc = { hidden: false, fullscreenEnabled: can, fullscreenElement: null, on: {}, addEventListener(n, f) { this.on[n] = f; } }, win = { navigator: { userAgent: ua }, matchMedia: () => ({ matches: false }) }; win.parent = inside ? {} : win;
    const set = e => { doc.fullscreenElement = e; doc.on.fullscreenchange(); }, root = can ? { async requestFullscreen() { set(root); } } : {}; doc.exitFullscreen = async () => set(null);
    const settings = clean(null); let lost = 0; const full = createFull({ $, settings, save() {}, lost: () => lost++, root, doc, win }); return { $, doc, set, settings, full, lost: () => lost };
}
test('walking in fills the screen, unless that was switched off', async () => {
    const b = browser(); await b.full.enter(); assert.ok(b.full.on());
    const c = browser(); c.$('full').checked = false; c.$('full').on.change(); await c.full.enter(); assert.ok(!c.full.on()); assert.equal(c.settings.fullScreen, false);
});
test('leaving by Esc pauses, and is not undone by going on', async () => {
    const b = browser(); await b.full.enter(); b.set(null); assert.equal(b.lost(), 1); await b.full.enter(); assert.ok(!b.full.on()); assert.equal(b.$('full2').checked, false);
    b.$('full2').checked = true; b.$('full2').on.change(); assert.ok(b.full.on()); assert.equal(b.settings.fullScreen, true);
});
test('losing it to another app does not count as leaving it', async () => { const b = browser(); await b.full.enter(); b.doc.hidden = true; b.set(null); b.doc.hidden = false; assert.equal(b.lost(), 0); await b.full.enter(); assert.ok(b.full.on()); });
test('no choice is offered where it cannot work: inside Lumi, or on an iPhone, which gets a hint', () => {
    const a = browser({ inside: true }); assert.ok(a.$('full').label.hidden && a.$('fullHint').hidden); const b = browser({ can: false, ua: 'iPhone' }); assert.ok(b.$('full').label.hidden); assert.equal(b.$('fullHint').hidden, false);
});
