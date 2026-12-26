// Loading screen: plays a short logo video (a portrait one on phones, a wide one on computers),
// then fades out. It is shown once per browser session, skipped for visitors who prefer reduced
// motion, and can never block the site for longer than MAX_MS.
(function () {
    var MAX_MS = 5000;
    var root = document.documentElement;
    var seen = false;
    try { seen = sessionStorage.getItem('splashSeen') === '1'; } catch (e) { /* ignore */ }
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (seen || reduce) return;

    root.classList.add('has-splash'); // reveals the overlay immediately, before the page paints

    document.addEventListener('DOMContentLoaded', function () {
        var splash = document.getElementById('splash');
        var video = document.getElementById('splashVideo');
        var skip = document.getElementById('splashSkip');
        if (!splash || !video) { root.classList.remove('has-splash'); return; }

        var finished = false;
        function finish() {
            if (finished) return;
            finished = true;
            try { sessionStorage.setItem('splashSeen', '1'); } catch (e) { /* ignore */ }
            splash.classList.add('is-done');
            root.classList.remove('has-splash');
            setTimeout(function () { splash.hidden = true; }, 600);
        }

        // Phones (portrait) get the tall video, everything else the wide one
        var portrait = window.innerHeight > window.innerWidth;
        var name = portrait ? 'splash-phone' : 'splash-desktop';
        video.poster = 'media/' + name + '-poster.jpg';
        video.src = 'media/' + name + '.mp4';

        video.addEventListener('ended', finish);
        video.addEventListener('error', finish);
        if (skip) skip.addEventListener('click', finish);
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') finish(); });
        setTimeout(finish, MAX_MS);

        var playing = video.play();
        if (playing && typeof playing.catch === 'function') playing.catch(finish); // autoplay refused
    });
})();
