/* Lumi's outfits that come and go with what's happening.
 * Art is in Lumi's own 60×50 box, solid colours only (see lumi-skins.js), and stays within the room around it. */
(function (root) {
    root.LUMI_PROP_ART = {
        headphones: '<path fill="none" stroke="#2F5FC4" stroke-width="3.5" stroke-linecap="round" d="M3 20C3-12 57-12 57 20"/>'
            + '<g fill="#2F5FC4"><rect x="-4" y="16" width="9" height="17" rx="4"/><rect x="55" y="16" width="9" height="17" rx="4"/></g>'
            + '<g fill="#8FB4FF"><rect x="-1.5" y="20" width="3.5" height="9" rx="1.75"/><rect x="58" y="20" width="3.5" height="9" rx="1.75"/></g>',
        mug: '<g transform="translate(-6 33)"><path fill="none" stroke="#B5622F" stroke-width="2.4" d="M2 5c-6 0-6 8 0 8"/>'
            + '<rect fill="#E07A3F" x="1" y="2" width="14" height="15" rx="3"/><rect fill="#FFFFFF" x="1" y="6" width="14" height="2.5"/>'
            + '<path class="steam" fill="none" stroke="#B8B8C4" stroke-width="1.5" stroke-linecap="round" d="M5-1c-2-3 2-4 0-7M10-1c-2-3 2-4 0-7"/></g>',
        umbrella: '<g transform="translate(63 15) scale(-1 1)"><path fill="none" stroke="#6E4B32" stroke-width="1.8" stroke-linecap="round" d="M0 0v21c0 4-5 4-5 0"/>'
            + '<path fill="#3D7BE0" d="M-13 2C-12-15 12-15 13 2c-3-3-6-3-8.5 0-3-3-6-3-9 0-3-3-6-3-8.5 0z"/>'
            + '<path fill="none" stroke="#FFFFFF" stroke-width="1" d="M0-11C-4-8-5-3-4.500 1M0-11c4 3 5 8 4.500 12"/></g>'
    };
    // What Lumi has on right now: headphones for music; in its hand, an umbrella if it's raining, else a morning mug
    root.lumiProps = function ({ enabled, playing, raining, hour }) {
        if (!enabled) return [];
        const worn = [];
        if (playing) worn.push('headphones');
        if (raining) worn.push('umbrella');
        else if (hour >= 6 && hour < 11) worn.push('mug');
        return worn;
    };
})(window);
