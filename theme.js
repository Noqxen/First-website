// System-default theme with optional manual light/dark override.
// Runs from <head> so the correct theme is applied before paint.
(function () {
    'use strict';

    var STORAGE_KEY = 'site-theme';
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)');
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

    document.addEventListener('DOMContentLoaded', function () {
        document.addEventListener('click', function (event) {
            var toggle = event.target.closest('[data-theme-toggle]');
            if (!toggle) return;
            saved = resolve() === 'dark' ? 'light' : 'dark';
            try { localStorage.setItem(STORAGE_KEY, saved); } catch (e) {}
            apply();
            toggle.classList.remove('is-squishing');
            void toggle.offsetWidth; // restart the animation on rapid clicks
            toggle.classList.add('is-squishing');
            clearTimeout(toggle._squishTimer);
            toggle._squishTimer = setTimeout(function () {
                toggle.classList.remove('is-squishing');
            }, 460);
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
