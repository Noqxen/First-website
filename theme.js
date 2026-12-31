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

    // Heart-shaped reveal that always blossoms from the middle of the screen.
    // The new theme is masked by a growing heart centered on the viewport.
    window.startHeartTransition = function (applyChange) {
        var x = window.innerWidth / 2;
        var y = window.innerHeight / 2;
        // Just large enough to cover the whole viewport, so the heart silhouette
        // stays visible as it expands instead of flashing past in a few frames.
        var size = Math.ceil(Math.max(window.innerWidth * 1.28, window.innerHeight * 1.5));
        var duration = reducedMotion.matches ? 420 : 1400;
        var easing = 'cubic-bezier(0.25, 0.8, 0.25, 1)';

        var heartFrames = {
            maskImage: [HEART_MASK, HEART_MASK],
            WebkitMaskImage: [HEART_MASK, HEART_MASK],
            maskSize: ['0px 0px', size + 'px ' + size + 'px'],
            WebkitMaskSize: ['0px 0px', size + 'px ' + size + 'px'],
            maskPosition: [x + 'px ' + y + 'px', (x - size / 2) + 'px ' + (y - size / 2) + 'px'],
            WebkitMaskPosition: [x + 'px ' + y + 'px', (x - size / 2) + 'px ' + (y - size / 2) + 'px'],
            maskRepeat: ['no-repeat', 'no-repeat'],
            WebkitMaskRepeat: ['no-repeat', 'no-repeat'],
            opacity: [0.96, 1]
        };

        if (!document.startViewTransition) {
            // Fallback for browsers without View Transitions: a pink heart overlay
            // expands from the center while the real theme is swapped underneath.
            applyChange();
            var overlay = document.createElement('div');
            overlay.className = 'heart-reveal-overlay';
            overlay.style.background = '#fff0f6';
            document.body.appendChild(overlay);
            if (overlay.animate) {
                var anim = overlay.animate(heartFrames, { duration: duration, easing: easing, fill: 'forwards' });
                anim.finished.then(function () { overlay.remove(); }).catch(function () { overlay.remove(); });
            } else {
                setTimeout(function () { overlay.remove(); }, duration);
            }
            return;
        }

        var transition = document.startViewTransition(applyChange);
        transition.ready.then(function () {
            document.documentElement.animate(heartFrames, {
                duration: duration,
                easing: easing,
                pseudoElement: '::view-transition-new(root)'
            });
        }).catch(function () {});
        return transition;
    };

    // Hearts blossom outward from the middle of the screen in concentric heart curves.
    window.burstHearts = function () {
        if (reducedMotion.matches) return;
        var cx = window.innerWidth / 2;
        var cy = window.innerHeight / 2;
        var scale = Math.min(window.innerWidth, window.innerHeight);
        var light = window.matchMedia('(pointer: coarse)').matches;
        var rings = light ? [
            { radius: scale * 0.22, count: 6 },
            { radius: scale * 0.42, count: 10 },
            { radius: scale * 0.64, count: 14 }
        ] : [
            { radius: scale * 0.22, count: 12 },
            { radius: scale * 0.42, count: 18 },
            { radius: scale * 0.64, count: 24 }
        ];
        var glyphs = ['♥', '♥', '♡', '💗'];
        var maxDelay = 0;

        function heartPoint(t) {
            return {
                x: 16 * Math.pow(Math.sin(t), 3) / 17,
                y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17
            };
        }

        rings.forEach(function (ring, ringIndex) {
            for (var i = 0; i < ring.count; i++) {
                var p = heartPoint((i / ring.count) * Math.PI * 2);
                var jitter = 0.9 + Math.random() * 0.2;
                var delay = ringIndex * 0.16 + (i / ring.count) * 0.12;
                maxDelay = Math.max(maxDelay, delay);
                var heart = document.createElement('span');
                heart.className = 'heart-burst';
                heart.textContent = glyphs[(i + ringIndex) % glyphs.length];
                heart.style.left = cx + 'px';
                heart.style.top = cy + 'px';
                heart.style.setProperty('--dx', Math.round(p.x * ring.radius * jitter) + 'px');
                heart.style.setProperty('--dy', Math.round(p.y * ring.radius * jitter) + 'px');
                heart.style.setProperty('--delay', delay.toFixed(2) + 's');
                heart.style.setProperty('--heart-size', (0.9 + Math.random() * 0.75 - ringIndex * 0.1).toFixed(2) + 'rem');
                document.body.appendChild(heart);
                (function (el, ms) {
                    setTimeout(function () { el.remove(); }, ms);
                })(heart, 1500 + delay * 1000);
            }
        });

        // One larger heart at the exact center to anchor the pattern.
        var core = document.createElement('span');
        core.className = 'heart-burst heart-burst-core';
        core.textContent = '♥';
        core.style.left = cx + 'px';
        core.style.top = cy + 'px';
        core.style.setProperty('--dx', '0px');
        core.style.setProperty('--dy', '-14px');
        core.style.setProperty('--delay', '0s');
        document.body.appendChild(core);
        setTimeout(function () { core.remove(); }, 1600);
    };

    window.applyBaseTheme = apply;
    apply();
})();
