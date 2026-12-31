/* The phone app's own part of the 3D room; mobile/android/build.py adds it just before app-room.js. The PC never loads it.
   Upright, the buttons take one row you swipe, and the scene sits in the middle of what they leave free. */
(function () {
    const style = document.createElement('style');
    style.textContent = `
        button[id$="Worlds"], #nkDyT [data-t="keep"] { display: none !important; }
        @media (orientation: portrait) {
            #nkd #nkTools { flex-wrap: nowrap !important; overflow-x: auto !important; scrollbar-width: none; }
            #nkd #nkTools .b { flex: 0 0 auto; white-space: nowrap; }
        }
    `;
    document.head.appendChild(style);
    // Only Lumi's Nook is on the phone: no world map, and no page of keepsakes from places you can't visit here
    window.wmOpen = () => {};
    const panel = document.querySelector('#nkd');
    let moved = false;
    // Sideways there is little height, so turning the phone folds the open panel away, and turning back opens it again
    const wide = matchMedia('(orientation: landscape) and (max-height: 450px)');
    let folded = false;
    wide.addEventListener('change', () => {
        const min = panel.classList.contains('min'), hide = document.getElementById('nkHide');
        if (wide.matches && !min) { hide.click(); folded = true; }
        else if (!wide.matches && folded) { if (min) hide.click(); folded = false; }
    });
    setInterval(() => {
        if (document.hidden || typeof CAM === 'undefined') return;
        if (innerHeight > innerWidth && panel.offsetHeight) { CAM.voT = Math.max(0, (stage.clientHeight - panel.getBoundingClientRect().top) / 2); moved = true; }
        else if (moved) { CAM.voT = 0; moved = false; }
    }, 200);
})();
