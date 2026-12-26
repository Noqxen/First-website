// Loading screen: plays a short logo video (a portrait one on phones, a wide one on computers),
// then fades out. It is shown once per browser session, skipped for visitors who prefer reduced
// motion, and can never block the site for longer than MAX_MS.
(function () {
    let MAX_MS = 5000;
    let root = document.documentElement;
    let seen = false;
    try { seen = sessionStorage.getItem('splashSeen') === '1'; } catch (e) { /* ignore */ }
    let reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (seen || reduce) return;

    root.classList.add('has-splash'); // reveals the overlay immediately, before the page paints

    document.addEventListener('DOMContentLoaded', function () {
        let splash = document.getElementById('splash');
        let video = document.getElementById('splashVideo');
        let skip = document.getElementById('splashSkip');
        if (!splash || !video) { root.classList.remove('has-splash'); return; }

        let finished = false;
        function finish() {
            if (finished) return;
            finished = true;
            try { sessionStorage.setItem('splashSeen', '1'); } catch (e) { /* ignore */ }
            splash.classList.add('is-done');
            root.classList.remove('has-splash');
            setTimeout(function () { splash.hidden = true; }, 600);
        }

        // Phones (portrait) get the tall video, everything else the wide one
        let portrait = window.innerHeight > window.innerWidth;
        let name = portrait ? 'splash-phone' : 'splash-desktop';
        video.poster = 'assets/media/' + name + '-poster.jpg';
        video.src = 'assets/media/' + name + '.mp4';

        video.addEventListener('ended', finish);
        video.addEventListener('error', finish);
        if (skip) skip.addEventListener('click', finish);
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') finish(); });
        setTimeout(finish, MAX_MS);

        let playing = video.play();
        if (playing && typeof playing.catch === 'function') playing.catch(finish); // autoplay refused
    });
})();
