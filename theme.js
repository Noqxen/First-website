// System-default theme with a center-out circular reveal on manual switching.
// Runs from <head> so the correct theme is applied before paint.
(function () {
    'use strict';

    var STORAGE_KEY = 'site-theme';
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    if (saved !== 'light' && saved !== 'dark') saved = null;

    function resolve() {
        return saved || (systemDark.matches ? 'dark' : 'light');
    }

    function apply() {
        var mode = resolve();
        var isDark = mode === 'dark';
        document.documentElement.setAttribute('data-theme', mode);
        document.documentElement.style.colorScheme = mode;

        var toggles = document.querySelectorAll('[data-theme-toggle]');
        for (var i = 0; i < toggles.length; i++) {
            toggles[i].setAttribute('data-dark', String(isDark));
            toggles[i].setAttribute('aria-checked', String(isDark));
            toggles[i].setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
            toggles[i].setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        }
    }

    function switchTheme() {
        var next = resolve() === 'dark' ? 'light' : 'dark';

        if (!document.startViewTransition) {
            saved = next;
            try { localStorage.setItem(STORAGE_KEY, saved); } catch (e) {}
            apply();
            return;
        }

        var x = window.innerWidth / 2;
        var y = window.innerHeight / 2;
        var radius = Math.hypot(
            Math.max(x, window.innerWidth - x),
            Math.max(y, window.innerHeight - y)
        );

        var transition = document.startViewTransition(function () {
            saved = next;
            try { localStorage.setItem(STORAGE_KEY, saved); } catch (e) {}
            apply();
        });

        transition.ready.then(function () {
            document.documentElement.animate({
                clipPath: [
                    'circle(0px at ' + x + 'px ' + y + 'px)',
                    'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'
                ],
                opacity: [0.92, 1]
            }, {
                duration: reducedMotion.matches ? 420 : 1100,
                easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                pseudoElement: '::view-transition-new(root)'
            });
        }).catch(function () {});
    }

    document.addEventListener('DOMContentLoaded', function () {
        document.addEventListener('click', function (event) {
            if (event.target.closest('[data-theme-toggle]')) switchTheme();
        });
        apply();
    });

    function onSystemChange() {
        if (!saved) apply();
    }
    if (systemDark.addEventListener) systemDark.addEventListener('change', onSystemChange);
    else if (systemDark.addListener) systemDark.addListener(onSystemChange);

    apply();
})();
