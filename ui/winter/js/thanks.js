// Who made this, and how to support them. It opens only when somebody asks for it, and giving unlocks nothing.
// The numbers are the ones in SUPPORT.md, the README and Lumi's own settings; a test keeps them the same.
import { copy } from './share.js';
export const WAYS = [['Kenya, M-Pesa', '+254115915556', 'from 500 KES'], ['Uganda, Mobile Money', '+256752634420', 'from 10,000 UGX']];

export function createThanks({ $, show, mode, audio }) {
    let from = 'menu'; const el = (tag, text) => { const o = document.createElement(tag); if (text) o.textContent = text; return o; };
    for (const [place, number, least] of WAYS) {
        const row = el('div'), words = el('div'), b = el('button', 'Copy'); words.append(el('b', place), el('span', number), el('small', least)); b.type = 'button'; b.setAttribute('aria-label', `Copy the number for ${place}`); row.append(words, b); $('ways').append(row);
        b.addEventListener('click', async () => { const ok = await copy(number); $('thanksSaid').textContent = ok ? `Copied ${number}. Paste it in your mobile money app. Thank you!` : `Copying was refused. The number is ${number}`; if (ok) audio.play('cups'); });
    }
    const close = () => { show(from); const back = { menu: 'thanksMenu', pause: 'thanksPause', end: 'thanksEnd' }[from]; if (back) $(back).focus(); };
    for (const id of ['thanksMenu', 'thanksPause', 'thanksEnd']) $(id).addEventListener('click', () => { from = mode(); $('thanksSaid').textContent = ''; show('thanks'); $('thanks').scrollTop = 0; $('thanksDone').focus({ preventScroll: true }); });
    $('thanksDone').addEventListener('click', close); return { close };
}
