// If the world cannot be drawn on this device, say so, instead of waiting for ever. Loaded before everything else.
(function () {
    function failed() {
        var start = document.getElementById('start'), text = document.getElementById('loading'), bar = document.getElementById('loadBar');
        if (!start || !start.disabled || !text) return;
        text.textContent = 'This browser could not draw the world. Open the link in an up-to-date Chrome, Edge, Firefox or Safari, or reload the page.'; if (bar) bar.hidden = true;
    }
    addEventListener('error', function (e) { if (!e.target || e.target === window || e.target.tagName === 'SCRIPT') failed(); }, true);
    addEventListener('unhandledrejection', failed);
})();
