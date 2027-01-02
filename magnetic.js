// Magnetic buttons: spring physics + 3D tilt (ported from Framer's MagneticButton)
// plus inner-label parallax so the text follows the cursor too.
// Opt-in only: CTA buttons, never text links, nav items, or icons.

(function () {
    'use strict';

    const SELECTOR = '.btn:not(:disabled), .btn-primary:not(:disabled), .btn-icon:not(:disabled), .btn-install:not(:disabled)';
    const EXCLUDE = '.project-link.disabled, .day-grid button, .day-grid a, .events-list button, .cookie-actions, [hidden], [aria-disabled="true"]';
    const NO_LABEL_WRAP = '.hamburger, .switch-btn';
    const LABEL_CLASS = 'magnetic-label';

    // Framer MagneticButton defaults
    const MAGNET_STRENGTH = 20;  // px of pull at full engagement
    const STIFFNESS = 150;
    const DAMPING = 15;
    const TILT = 10;             // degrees of rotateX / rotateY
    const HOVER_SCALE = 1.06;
    const TAP_SCALE = 0.95;
    const RADIUS = 70;           // activation padding outside the resting box
    const LABEL_PARALLAX = 0.25; // inner text moves a bit extra
    const DT = 1 / 60;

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
        const computed = window.getComputedStyle(el).transform;
        return {
            el: el,
            label: wrapLabel(el),
            baseTransform: computed && computed !== 'none' ? computed : '',
            x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0,
            scale: 1, vScale: 0, tScale: 1,
            hovering: false, pressed: false
        };
    }

    function collect() {
        const nodes = Array.from(document.querySelectorAll(SELECTOR)).filter(el =>
            !el.matches(EXCLUDE) && !el.closest(EXCLUDE)
        );
        const nodeSet = new Set(nodes);
        const next = [];
        for (const el of nodes) {
            if (el.parentElement && nodeSet.has(el.parentElement)) continue;
            let item = tracked.get(el);
            if (!item) {
                item = makeItem(el);
                tracked.set(el, item);
            }
            next.push(item);
        }
        const activeEls = new Set(next.map(item => item.el));
        for (const [el, item] of tracked) {
            if (activeEls.has(el)) continue;
            el.style.removeProperty('transform');
            if (item.label) item.label.style.removeProperty('translate');
            tracked.delete(el);
        }
        items = next;
    }

    function clearOffsets() {
        for (const item of items) {
            item.x = item.y = item.vx = item.vy = item.tx = item.ty = 0;
            item.scale = item.tScale = 1;
            item.vScale = 0;
            item.hovering = item.pressed = false;
            item.el.style.removeProperty('transform');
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
                item.tx = item.ty = 0;
                item.tScale = 1;
                item.hovering = item.pressed = false;
                continue;
            }
            const rect = item.el.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const dx = p.x - cx;
            const dy = p.y - cy;
            const outsideX = Math.max(0, Math.abs(dx) - rect.width / 2);
            const outsideY = Math.max(0, Math.abs(dy) - rect.height / 2);
            const outside = Math.hypot(outsideX, outsideY);
            const inside = outside === 0;
            const falloff = Math.pow(Math.max(0, 1 - outside / RADIUS), 1.5);

            if (outside <= RADIUS) {
                item.tx = clamp(dx * falloff, MAGNET_STRENGTH);
                item.ty = clamp(dy * falloff, MAGNET_STRENGTH);
                item.hovering = inside;
                item.tScale = item.pressed && inside ? TAP_SCALE : (inside ? HOVER_SCALE : 1);
            } else {
                item.tx = item.ty = 0;
                item.tScale = 1;
                item.hovering = item.pressed = false;
            }
        }
        startLoop();
    }

    function spring(pos, vel, target) {
        const acceleration = (target - pos) * STIFFNESS - vel * DAMPING;
        vel += acceleration * DT;
        return [pos + vel * DT, vel];
    }

    function step() {
        let active = false;
        for (const item of items) {
            [item.x, item.vx] = spring(item.x, item.vx, item.tx);
            [item.y, item.vy] = spring(item.y, item.vy, item.ty);
            [item.scale, item.vScale] = spring(item.scale, item.vScale, item.tScale);

            const moving =
                Math.abs(item.tx) + Math.abs(item.ty) + Math.abs(item.tScale - 1) > 0.001 ||
                Math.abs(item.x) + Math.abs(item.y) + Math.abs(item.scale - 1) > 0.001 ||
                Math.abs(item.vx) + Math.abs(item.vy) + Math.abs(item.vScale) > 0.001;

            if (moving) {
                const rx = -(item.y / MAGNET_STRENGTH) * TILT;
                const ry = (item.x / MAGNET_STRENGTH) * TILT;
                const lift = item.hovering ? -2 : 0;
                const base = item.baseTransform ? ' ' + item.baseTransform : '';
                item.el.style.transform =
                    'perspective(700px) translate3d(' + item.x.toFixed(2) + 'px, ' +
                    (item.y + lift).toFixed(2) + 'px, 0) rotateX(' + rx.toFixed(2) + 'deg) ' +
                    'rotateY(' + ry.toFixed(2) + 'deg) scale(' + item.scale.toFixed(3) + ')' + base;
                if (item.label) {
                    item.label.style.translate =
                        (item.x * LABEL_PARALLAX).toFixed(2) + 'px ' +
                        (item.y * LABEL_PARALLAX).toFixed(2) + 'px';
                }
                active = true;
            } else {
                item.x = item.y = item.vx = item.vy = 0;
                item.scale = item.tScale = 1;
                item.vScale = 0;
                item.el.style.removeProperty('transform');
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
        let resizePending = false;
        window.addEventListener('resize', () => {
            if (resizePending || !pointer) return;
            resizePending = true;
            requestAnimationFrame(() => { resizePending = false; updateTargets(); });
        });
        reducedMotion.addEventListener('change', updateTargets);
        finePointer.addEventListener('change', updateTargets);

        document.addEventListener('pointerdown', (event) => {
            const el = event.target.closest(SELECTOR);
            const item = el && tracked.get(el);
            if (item) { item.pressed = true; updateTargets(); }
        }, { passive: true });
        document.addEventListener('pointerup', () => {
            items.forEach(item => { item.pressed = false; });
            updateTargets();
        }, { passive: true });

        const observer = new MutationObserver(scheduleRefresh);
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['disabled', 'aria-disabled', 'hidden']
        });

        updateTargets();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
