// Two-layer magnetic buttons: the control and its inner label both follow the
// cursor when it comes near. No opt-in needed — every button and button-like
// link is detected automatically, including ones created later (toasts, etc.).

(function () {
    'use strict';

    const SELECTOR = 'button:not(:disabled), a[href], .hamburger, [role="button"], [role="switch"]';
    const EXCLUDE = '.project-link.disabled, .day-grid button, .day-grid a, .events-list button, [hidden], [aria-disabled="true"]';
    const NO_LABEL_WRAP = '.hamburger, .switch-btn';
    const LABEL_CLASS = 'magnetic-label';

    const OUTER_STRENGTH = 0.3;   // Button follows 30% of cursor distance
    const OUTER_MAX = 22;         // Keep the button inside its hit area
    const INNER_STRENGTH = 0.22;  // Label adds extra parallax on top
    const INNER_MAX = 12;
    const RADIUS = 90;            // Start pulling 90px outside the button edge
    const STIFFNESS = 0.18;
    const DAMPING = 0.72;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

    const tracked = new Map();
    let items = [];
    let pointer = null;
    let rafId = 0;
    let refreshQueued = false;

    function enabled() {
        return finePointer.matches && !reducedMotion.matches;
    }

    function clamp(value, limit) {
        return Math.max(-limit, Math.min(limit, value));
    }

    function wrapLabel(el) {
        const existing = el.querySelector('.' + LABEL_CLASS);
        if (existing) return existing;
        if (el.matches(NO_LABEL_WRAP)) return null;

        const span = document.createElement('span');
        span.className = LABEL_CLASS;
        while (el.firstChild) span.appendChild(el.firstChild);
        el.appendChild(span);
        return span;
    }

    function makeItem(el) {
        return {
            el: el,
            label: wrapLabel(el),
            x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0,
            ix: 0, iy: 0, ivx: 0, ivy: 0, tix: 0, tiy: 0
        };
    }

    function collect() {
        const nodes = Array.from(document.querySelectorAll(SELECTOR)).filter(el =>
            !el.matches(EXCLUDE) && !el.closest(EXCLUDE)
        );
        const nodeSet = new Set(nodes);
        const next = [];
        for (const el of nodes) {
            // Avoid double offsets on nested interactive elements.
            if (el.parentElement && nodeSet.has(el.parentElement)) continue;
            let item = tracked.get(el);
            if (!item) {
                item = makeItem(el);
                tracked.set(el, item);
            }
            next.push(item);
        }
        items = next;
    }

    function clearOffsets() {
        for (const item of items) {
            item.tx = item.ty = item.tix = item.tiy = 0;
            item.x = item.y = item.ix = item.iy = 0;
            item.vx = item.vy = item.ivx = item.ivy = 0;
            item.el.style.removeProperty('translate');
            if (item.label) item.label.style.removeProperty('translate');
        }
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
    }

    function updateTargets() {
        if (!enabled()) {
            clearOffsets();
            return;
        }
        const p = pointer;
        for (const item of items) {
            if (!p) {
                item.tx = item.ty = item.tix = item.tiy = 0;
                continue;
            }
            const rect = item.el.getBoundingClientRect();
            // Resting box = current box minus the offset we applied ourselves.
            const cx = rect.left - item.x + rect.width / 2;
            const cy = rect.top - item.y + rect.height / 2;
            const dx = p.x - cx;
            const dy = p.y - cy;
            const outsideX = Math.max(0, Math.abs(dx) - rect.width / 2);
            const outsideY = Math.max(0, Math.abs(dy) - rect.height / 2);
            const outside = Math.hypot(outsideX, outsideY);

            if (outside <= RADIUS) {
                const falloff = Math.pow(1 - outside / RADIUS, 1.5);
                item.tx = clamp(dx * OUTER_STRENGTH * falloff, OUTER_MAX);
                item.ty = clamp(dy * OUTER_STRENGTH * falloff, OUTER_MAX);
                item.tix = clamp(dx * INNER_STRENGTH * falloff, INNER_MAX);
                item.tiy = clamp(dy * INNER_STRENGTH * falloff, INNER_MAX);
            } else {
                item.tx = item.ty = item.tix = item.tiy = 0;
            }
        }
        startLoop();
    }

    function spring(pos, vel, target) {
        vel = (vel + (target - pos) * STIFFNESS) * DAMPING;
        return [pos + vel, vel];
    }

    function step() {
        let active = false;
        for (const item of items) {
            [item.x, item.vx] = spring(item.x, item.vx, item.tx);
            [item.y, item.vy] = spring(item.y, item.vy, item.ty);
            [item.ix, item.ivx] = spring(item.ix, item.ivx, item.tix);
            [item.iy, item.ivy] = spring(item.iy, item.ivy, item.tiy);

            const moving =
                Math.abs(item.tx) + Math.abs(item.ty) + Math.abs(item.tix) + Math.abs(item.tiy) > 0.01 ||
                Math.abs(item.x) + Math.abs(item.y) + Math.abs(item.ix) + Math.abs(item.iy) > 0.01 ||
                Math.abs(item.vx) + Math.abs(item.vy) + Math.abs(item.ivx) + Math.abs(item.ivy) > 0.01;

            if (moving) {
                item.el.style.translate = item.x.toFixed(2) + 'px ' + item.y.toFixed(2) + 'px';
                if (item.label) item.label.style.translate = item.ix.toFixed(2) + 'px ' + item.iy.toFixed(2) + 'px';
                active = true;
            } else {
                item.x = item.y = item.ix = item.iy = 0;
                item.vx = item.vy = item.ivx = item.ivy = 0;
                item.el.style.removeProperty('translate');
                if (item.label) item.label.style.removeProperty('translate');
            }
        }
        rafId = active ? requestAnimationFrame(step) : 0;
    }

    function startLoop() {
        if (!rafId) rafId = requestAnimationFrame(step);
    }

    function scheduleRefresh() {
        if (refreshQueued) return;
        refreshQueued = true;
        requestAnimationFrame(() => {
            refreshQueued = false;
            collect();
            updateTargets();
        });
    }

    function init() {
        collect();
        if (!items.length) return;

        window.addEventListener('pointermove', (event) => {
            if (!enabled()) return;
            pointer = { x: event.clientX, y: event.clientY };
            updateTargets();
        }, { passive: true });

        function release() {
            pointer = null;
            updateTargets();
        }
        document.documentElement.addEventListener('pointerleave', release);
        window.addEventListener('blur', release);
        window.addEventListener('scroll', () => { if (pointer) updateTargets(); }, { passive: true });
        window.addEventListener('resize', () => { if (pointer) updateTargets(); });
        reducedMotion.addEventListener('change', updateTargets);
        finePointer.addEventListener('change', updateTargets);

        const observer = new MutationObserver(scheduleRefresh);
        observer.observe(document.body, { childList: true, subtree: true });

        updateTargets();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
