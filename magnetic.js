// Subtle magnetic pull for focal CTA buttons.
// Opt in with data-magnetic on a button or button-styled link.
// Honors prefers-reduced-motion and only runs for precise hover pointers.

(function () {
    'use strict';

    const SELECTOR = '[data-magnetic]';
    const STRENGTH = 0.3;       // Fraction of cursor distance from center
    const MAX_OFFSET = 12;      // Cap so the button never leaves its hit box
    const RADIUS = 24;          // Extra activation padding around the button

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

    let items = [];

    function enabled() {
        return finePointer.matches && !reducedMotion.matches;
    }

    function clamp(value, limit) {
        return Math.max(-limit, Math.min(limit, value));
    }

    function applyOffset(item, x, y, mode) {
        if (item.x === x && item.y === y && item.mode === mode) return;
        item.x = x;
        item.y = y;
        item.mode = mode;
        item.el.classList.toggle('magnetic-pull', mode === 'pull');
        item.el.classList.toggle('magnetic-release', mode === 'release');
        item.el.style.setProperty('--mag-x', x.toFixed(2) + 'px');
        item.el.style.setProperty('--mag-y', y.toFixed(2) + 'px');
    }

    function clear(item) {
        item.x = 0;
        item.y = 0;
        item.mode = '';
        item.el.classList.remove('magnetic-pull', 'magnetic-release');
        item.el.style.removeProperty('--mag-x');
        item.el.style.removeProperty('--mag-y');
    }

    function resetAll() {
        items.forEach(clear);
    }

    function onPointerMove(event) {
        if (!enabled() || !items.length) {
            if (items.length) resetAll();
            return;
        }

        // Read all layout first, then write all styles, to avoid frame thrashing.
        const updates = [];
        for (const item of items) {
            const rect = item.el.getBoundingClientRect();
            const dx = event.clientX - (rect.left - item.x + rect.width / 2);
            const dy = event.clientY - (rect.top - item.y + rect.height / 2);
            const nearby =
                Math.abs(dx) <= rect.width / 2 + RADIUS &&
                Math.abs(dy) <= rect.height / 2 + RADIUS;

            if (nearby) {
                updates.push([item, clamp(dx * STRENGTH, MAX_OFFSET), clamp(dy * STRENGTH, MAX_OFFSET), 'pull']);
            } else if (item.x !== 0 || item.y !== 0) {
                updates.push([item, 0, 0, 'release']);
            }
        }
        updates.forEach(([item, x, y, mode]) => applyOffset(item, x, y, mode));
    }

    function sync() {
        if (!enabled()) resetAll();
    }

    function init() {
        items = Array.from(document.querySelectorAll(SELECTOR)).map(el => ({
            el: el,
            x: 0,
            y: 0,
            mode: ''
        }));
        if (!items.length) return;

        window.addEventListener('pointermove', onPointerMove, { passive: true });
        document.documentElement.addEventListener('pointerleave', resetAll);
        window.addEventListener('blur', resetAll);
        window.addEventListener('scroll', sync, { passive: true });
        window.addEventListener('resize', sync);
        reducedMotion.addEventListener('change', sync);
        finePointer.addEventListener('change', sync);
        sync();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
