/* The share card: a picture of your Lumi with your focus streak, drawn as SVG and saved as a PNG.
 * It shows only what's passed in; nothing is uploaded anywhere. */
(function (root) {
    const W = 1200, H = 630;
    const escape = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    // Lumi's body in its 60×50 box. Corner radii as % of the box (x for TL TR BR BL, then y), as in lumi-skins.css
    const SHAPES = {
        classic: [55, 45, 42, 58, 58, 48, 52, 42], bear: [50, 50, 46, 46, 54, 54, 46, 46], hologram: [50, 50, 40, 40, 58, 58, 42, 42],
        cloud: [46, 46, 46, 46, 46, 46, 46, 46], slime: [48, 52, 44, 44, 72, 72, 28, 28], sprout: [50, 50, 48, 48, 42, 42, 58, 58],
        gingerbread: [48, 48, 48, 48, 48, 48, 48, 48], pumpkin: [48, 48, 46, 46, 52, 52, 48, 48]
    };
    function body(skin, color) {
        if (skin === 'star') return '';  // drawn by its own art
        if (skin === 'robot') return `<rect width="60" height="50" rx="13" fill="${color}"/>`;
        if (skin === 'pixel') return `<g fill="${color}"><rect y="4" width="60" height="42"/><rect x="4" width="52" height="50"/></g>`;
        const [tl, tr, br, bl, tly, try_, bry, bly] = (SHAPES[skin] || SHAPES.classic).map((v, i) => v / 100 * (i < 4 ? 60 : 50));
        const d = `M${tl} 0H${60 - tr}A${tr} ${try_} 0 0 1 60 ${try_}V${50 - bry}A${br} ${bry} 0 0 1 ${60 - br} 50H${bl}`
            + `A${bl} ${bly} 0 0 1 0 ${50 - bly}V${tly}A${tl} ${tly} 0 0 1 ${tl} 0Z`;
        const jumper = skin === 'jumper' ? '<g clip-path="url(#shape)"><rect y="35" width="60" height="15" fill="#C8343A"/>'
            + '<rect y="40.500" width="60" height="4" fill="#2E8B57"/></g>' : '';
        return `<clipPath id="shape"><path d="${d}"/></clipPath><path d="${d}" fill="${color}"/>${jumper}`;
    }
    const minutes = m => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;

    // data: card_data() from Python. look: { color, art, face, accessory } for the skin being worn
    root.lumiCardSvg = function (data, look) {
        const font = "font-family=\"'Segoe UI Variable Display','Segoe UI',sans-serif\"";
        const text = (x, y, size, fill, content, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${font} ${extra}>${escape(content)}</text>`;
        const stat = (x, value, label) => text(x, 440, 52, '#FFFFFF', value, 'font-weight="700"') + text(x, 478, 24, '#A3A3AD', label);
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`
            + `<style>.skin-part{fill:${look.color}}.star-body{stroke:${look.color}}.eye-happy,.eye-closed{display:none}</style>`
            + `<rect width="${W}" height="${H}" fill="#16161C"/><rect x="450" y="36" width="300" height="44" rx="22" fill="#050507"/>`
            + `<g transform="translate(90 190) scale(5.6)">${body(data.skin, look.color)}${look.art}${look.face}${look.accessory}</g>`
            + text(540, 200, 66, '#FFFFFF', data.name, 'font-weight="700"')
            + text(542, 248, 30, '#8FB4FF', `Level ${data.level} · ${data.level_name}`)
            + text(540, 352, 40, '#F5B83D', data.streak === 1 ? '1 day focus streak' : `${data.streak} day focus streak`, 'font-weight="700"')
            + stat(540, minutes(data.week), 'focused this week') + stat(790, minutes(data.total), 'focused in all')
            + stat(1040, String(data.sessions), 'sessions')
            + text(W / 2, 590, 22, '#6C6C76', 'Lumi Island', 'text-anchor="middle"')
            + '</svg>';
    };
    // Resolves to a PNG data URL of the card
    root.lumiCardPng = function (svg) {
        return new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => {
                const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
                canvas.getContext('2d').drawImage(image, 0, 0);
                resolve(canvas.toDataURL('image/png'));
            };
            image.onerror = () => reject(new Error('The card could not be drawn'));
            image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        });
    };
})(window);
