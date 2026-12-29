// System-default theme with a center-out circular reveal on manual switching.
// Runs from <head> so the correct theme is applied before paint.
(function () {
    'use strict';

    var STORAGE_KEY = 'site-theme';
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var HEART_MASK = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'/%3E%3C/svg%3E\")";
    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    if (saved !== 'light' && saved !== 'dark') saved = null;

    function resolve() {
        return saved || (systemDark.matches ? 'dark' : 'light');
    }

    function apply() {
        if (document.body && document.body.classList.contains('owner-mode')) {
            document.documentElement.setAttribute('data-theme', 'pink');
            document.documentElement.style.colorScheme = 'light';
            return;
        }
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

    // Heart-shaped reveal used when the owner's name is entered.
    window.startHeartTransition = function (applyChange, origin) {
        if (!document.startViewTransition) {
            applyChange();
            return;
        }
        var x = origin ? origin.x : window.innerWidth / 2;
        var y = origin ? origin.y : window.innerHeight / 2;
        var size = Math.ceil(Math.hypot(window.innerWidth, window.innerHeight) * 2.4);
        var transition = document.startViewTransition(applyChange);
        transition.ready.then(function () {
            document.documentElement.animate({
                maskImage: [HEART_MASK, HEART_MASK],
                WebkitMaskImage: [HEART_MASK, HEART_MASK],
                maskSize: ['0px 0px', size + 'px ' + size + 'px'],
                WebkitMaskSize: ['0px 0px', size + 'px ' + size + 'px'],
                maskPosition: [x + 'px ' + y + 'px', (x - size / 2) + 'px ' + (y - size / 2) + 'px'],
                WebkitMaskPosition: [x + 'px ' + y + 'px', (x - size / 2) + 'px ' + (y - size / 2) + 'px'],
                maskRepeat: ['no-repeat', 'no-repeat'],
                WebkitMaskRepeat: ['no-repeat', 'no-repeat'],
                opacity: [0.94, 1]
            }, {
                duration: reducedMotion.matches ? 420 : 950,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)'
            });
        }).catch(function () {});
        return transition;
    };

    window.burstHearts = function (x, y) {
        if (reducedMotion.matches) return;
        for (var i = 0; i < 9; i++) {
            var heart = document.createElement('span');
            heart.className = 'heart-burst';
            heart.textContent = '♥';
            heart.style.left = x + 'px';
            heart.style.top = y + 'px';
            heart.style.setProperty('--dx', Math.round(Math.random() * 180 - 90) + 'px');
            heart.style.setProperty('--dy', -Math.round(70 + Math.random() * 130) + 'px');
            document.body.appendChild(heart);
            (function (el) { setTimeout(function () { el.remove(); }, 1000); })(heart);
        }
    };

    window.applyBaseTheme = apply;
    apply();
})();
