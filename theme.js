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
        document.documentElement.setAttribute('data-theme', mode);
        document.documentElement.style.colorScheme = mode;

        var buttons = document.querySelectorAll('[data-theme-set]');
        for (var i = 0; i < buttons.length; i++) {
            buttons[i].setAttribute('aria-pressed', String(buttons[i].getAttribute('data-theme-set') === mode));
        }
        var toggles = document.querySelectorAll('[data-theme-toggle]');
        for (var j = 0; j < toggles.length; j++) {
            var next = mode === 'dark' ? 'light' : 'dark';
            toggles[j].setAttribute('aria-label', 'Switch to ' + next + ' mode');
            toggles[j].setAttribute('title', 'Switch to ' + next + ' mode');
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        document.addEventListener('click', function (event) {
            var toggle = event.target.closest('[data-theme-toggle]');
            if (toggle) {
                saved = resolve() === 'dark' ? 'light' : 'dark';
                try { localStorage.setItem(STORAGE_KEY, saved); } catch (e) {}
                apply();
                return;
            }
            var btn = event.target.closest('[data-theme-set]');
            if (!btn) return;
            saved = btn.getAttribute('data-theme-set');
            try { localStorage.setItem(STORAGE_KEY, saved); } catch (e) {}
            apply();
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
