// Pages of the Lumi window. window.showPage is also how Python opens it on a page (ui/app.html#ai, or later).
(function () {
    function showPage(name) {
        const section = document.getElementById('page-' + name);
        if (!section) return;
        document.querySelectorAll('.page').forEach(p => { p.hidden = p !== section; });
        document.querySelectorAll('.nav').forEach(n => {
            const here = n.dataset.page === name;
            n.classList.toggle('selected', here);
            if (here) { n.setAttribute('aria-current', 'page'); n.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
            else n.removeAttribute('aria-current');
        });
        document.querySelector('main').scrollTop = 0;
        document.getElementById('status').textContent = '';
        window.dispatchEvent(new CustomEvent('lumi-page', { detail: name }));
    }
    window.showPage = showPage;
    document.querySelectorAll('.nav').forEach(b => b.addEventListener('click', () => showPage(b.dataset.page)));
    document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => showPage(b.dataset.goto)));
    if (location.hash) showPage(location.hash.slice(1));
})();
