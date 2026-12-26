// Things worth sending: a postcard made from what is on screen, and a gift that is only a link. Nothing is uploaded: the
// picture goes to the phone's own share sheet or is saved, and a gift's words live in the link itself.
import { wrap, home } from './gift.js';
const inApp = () => { try { const p = window.parent; return p !== window && p.pywebview && p.pywebview.api && p.pywebview.api.winter_photo ? p.pywebview.api : null; } catch (e) { return null; } };
const link = () => home(location), date = () => new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

export async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch (e) { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = 0; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} t.remove(); return ok; } }

export function createShare({ $, settings, canvas, redraw, where, show, back, audio, note, save }) {
    let card = null, url = '';
    // --- the postcard ---
    function paint(words) {
        const tall = innerWidth < innerHeight, W = tall ? 1080 : 1600, H = tall ? 1440 : 1130, m = 36, foot = tall ? 190 : 150, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
        x.fillStyle = '#FBF1DF'; x.fillRect(0, 0, W, H); redraw(true); const w = W - m * 2, h = H - m - foot, k = Math.max(w / canvas.width, h / canvas.height), sw = w / k, sh = h / k; x.imageSmoothingQuality = 'high'; x.drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, m, m, w, h); redraw(false);
        // a stamp, with Lumi on it
        const s = tall ? 150 : 132, sx = W - m - s - 22, sy = m + 22; x.save(); x.translate(sx + s / 2, sy + s / 2); x.rotate(0.05); x.fillStyle = '#FFF8EC'; x.shadowColor = 'rgba(20,16,30,.35)'; x.shadowBlur = 10; x.beginPath(); const n = 9; x.rect(-s / 2, -s / 2, s, s); x.fill(); x.shadowBlur = 0; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#14302B'; x.fillRect(-s / 2 + 10, -s / 2 + 10, s - 20, s - 20); x.fillStyle = '#FFF8EC'; for (let i = 0; i <= n; i++) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const q = -s / 2 + i * s / n; x.beginPath(); x.arc(a ? a * (s / 2 - 10) : q, b ? b * (s / 2 - 10) : q, 5, 0, 7); x.fill(); }
        x.fillStyle = '#FFD9C4'; x.beginPath(); x.arc(0, 8, s * 0.27, 0, 7); x.fill(); x.fillStyle = '#1C1C1E'; for (const e of [-1, 1]) { x.beginPath(); x.ellipse(e * s * 0.09, 6, s * 0.022, s * 0.042, 0, 0, 7); x.fill(); } x.fillStyle = '#FFC766'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = s * (i % 2 ? 0.045 : 0.1); x.lineTo(Math.cos(a) * r, -s * 0.3 + Math.sin(a) * r); } x.fill(); x.restore();
        x.fillStyle = '#B3322E'; x.font = `700 ${tall ? 58 : 52}px Georgia, serif`; x.textBaseline = 'alphabetic'; x.fillText(words || 'Greetings from Winterlight', m + 6, H - foot + (tall ? 84 : 70), w - 20); x.fillStyle = '#2A211C'; x.font = `600 ${tall ? 32 : 28}px "Segoe UI", system-ui, sans-serif`; const site = link().replace(/^https:\/\/|\/$/g, ''); x.fillText(`${where()}, ${date()}`, m + 8, H - foot + (tall ? 138 : 114)); if (site) { x.textAlign = 'right'; x.fillText(site, W - m - 8, H - foot + (tall ? 138 : 114)); }
        return c;
    }
    const blob = c => new Promise(r => c.toBlob(r, 'image/jpeg', 0.92)), file = b => new File([b], 'winterlight.jpg', { type: 'image/jpeg' });
    const canShare = f => { try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { return false; } };
    async function take() {
        audio.play('photo'); $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go'); const c = paint($('photoWords').value.trim()); card = await blob(c); if (!card) { note('The picture did not come out. Try again.', 5); return; }
        if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(card); $('cardImg').src = url; $('cardShare').hidden = !canShare(file(card)); $('cardSaid').textContent = ''; if (!settings.log.includes('card')) settings.log.push('card'); save(); show('postcard'); $($('cardShare').hidden ? 'cardSave' : 'cardShare').focus();
    }
    $('photoTake').addEventListener('click', take); $('photoDone').addEventListener('click', back); $('cardBack').addEventListener('click', () => show('photo')); $('cardDone').addEventListener('click', back);
    $('cardShare').addEventListener('click', async () => { try { await navigator.share({ files: [file(card)], title: 'Winterlight Realms', text: link() ? `Greetings from Winterlight. ${link()}` : 'Greetings from Winterlight.' }); } catch (e) { if (e.name !== 'AbortError') $('cardSaid').textContent = 'Sharing did not work here. Save the picture instead.'; } });
    $('cardSave').addEventListener('click', async () => {
        const api = inApp(); if (api) { const data = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(card); }), path = await api.winter_photo(data); $('cardSaid').textContent = path ? `Saved to ${path}` : 'It could not be saved.'; return; }
        const a = document.createElement('a'); a.href = url; a.download = 'winterlight.jpg'; document.body.append(a); a.click(); a.remove(); $('cardSaid').textContent = 'Saved. Look in your downloads.';
    });

    // --- a gift ---
    const words = () => ({ to: $('giftTo').value, from: $('giftFrom').value, text: $('giftText').value, skin: settings.skin === 'mine' ? '' : settings.skin }), address = () => link() + '#' + wrap(words());
    function ready() { const ok = !!link() && !!($('giftFrom').value.trim() || $('giftText').value.trim()); $('giftCopy').disabled = $('giftSend').disabled = !ok; $('giftSaid').textContent = link() ? '' : 'Gifts need the web version of Winterlight.'; }
    for (const id of ['giftTo', 'giftFrom', 'giftText']) $(id).addEventListener('input', ready);
    function sent() { if (!settings.log.includes('wrapped')) settings.log.push('wrapped'); save(); audio.play('cups'); }
    $('giftCopy').addEventListener('click', async () => { const ok = await copy(address()); $('giftSaid').textContent = ok ? 'Copied. Paste it to your friend: the gift will be waiting under the tree.' : 'Copying was refused. Here it is: ' + address(); if (ok) sent(); });
    $('giftSend').addEventListener('click', async () => { const w = words(); try { await navigator.share({ title: 'A gift from Winterlight', text: `${w.from.trim() || 'Somebody'} left you a gift under the tree in Winterlight.`, url: address() }); sent(); $('giftSaid').textContent = 'On its way.'; } catch (e) { if (e.name !== 'AbortError') $('giftSaid').textContent = 'Sharing did not work here. Copy the link instead.'; } });
    $('giftDone').addEventListener('click', back);
    return {
        photo() { $('photoWords').value = ''; show('photo'); },
        wrap() { $('giftSend').hidden = !navigator.share; ready(); show('wrap'); $('giftFrom').focus({ preventScroll: true }); },
        open(g) { $('openTitle').textContent = g.to ? `For ${g.to}` : 'For you'; $('openText').textContent = g.text || 'Merry Christmas!'; $('openFrom').textContent = g.from ? `From ${g.from}` : 'From a friend'; if (!settings.log.includes('opened')) settings.log.push('opened'); save(); show('open'); $('openDone').focus(); },
    };
}
