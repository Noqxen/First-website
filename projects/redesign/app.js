// Pukar Poudel — Index of Work
// Zero-dependency motion system: scroll scrub, SVG stroke drawing, canvas engraving,
// 3D tilt, spring press, ink-wash view transition, reveals, live time, form gating.

(function () {
    'use strict';

    const root = document.documentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
    const motionAllowed = () => !reducedMotion.matches;

    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    const cssVar = (name) => getComputedStyle(root).getPropertyValue(name).trim();

    /* ---------- Theme + ink-wash view transition ---------- */
    const THEME_KEY = 'redesign-theme';
    const themeToggle = document.getElementById('themeToggle');
    const themeColor = document.querySelector('meta[name="theme-color"]');

    function storedTheme() {
        try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; }
    }

    function applyTheme(theme) {
        const isInk = theme === 'ink';
        root.dataset.theme = isInk ? 'ink' : 'paper';
        if (themeToggle) {
            themeToggle.setAttribute('aria-pressed', String(isInk));
            themeToggle.setAttribute('aria-label', isInk ? 'Switch to paper theme' : 'Switch to ink theme');
        }
        if (themeColor) themeColor.setAttribute('content', isInk ? '#161614' : '#f4f1ea');
        window.dispatchEvent(new Event('themechange'));
    }

    applyTheme(storedTheme() || (prefersDark.matches ? 'ink' : 'paper'));

    function setTheme(theme, origin) {
        if (root.dataset.theme === theme) return;
        try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* storage unavailable */ }

        if (!motionAllowed() || !document.startViewTransition) {
            applyTheme(theme);
            return;
        }
        const x = origin ? origin.clientX : window.innerWidth / 2;
        const y = origin ? origin.clientY : 36;
        const radius = Math.hypot(
            Math.max(x, window.innerWidth - x),
            Math.max(y, window.innerHeight - y)
        );
        const transition = document.startViewTransition(() => applyTheme(theme));
        transition.ready.then(() => {
            root.animate({
                clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)']
            }, {
                duration: 520,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)'
            });
        }).catch(() => { /* transition skipped */ });
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', (event) => {
            setTheme(root.dataset.theme === 'ink' ? 'paper' : 'ink', event);
        });
    }
    prefersDark.addEventListener('change', () => {
        if (!storedTheme()) applyTheme(prefersDark.matches ? 'ink' : 'paper');
    });

    /* ---------- Mobile navigation ---------- */
    const menuToggle = document.getElementById('menuToggle');
    const mobileNav = document.getElementById('mobileNav');

    if (menuToggle && mobileNav) {
        const setMenu = (open) => {
            menuToggle.setAttribute('aria-expanded', String(open));
            menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
            mobileNav.hidden = !open;
        };
        menuToggle.addEventListener('click', () => {
            setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
        });
        mobileNav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => setMenu(false));
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !mobileNav.hidden) {
                setMenu(false);
                menuToggle.focus();
            }
        });
    }

    /* ---------- SVG stroke drawing (anime.js setDashoffset principle) ---------- */
    const drawPaths = Array.from(document.querySelectorAll('.draw-path'));
    if (drawPaths.length && motionAllowed()) {
        drawPaths.forEach((path, i) => {
            if (path.hasAttribute('stroke-dasharray')) return;
            const length = path.getTotalLength();
            if (!length) return;
            path.style.strokeDasharray = length;
            path.style.strokeDashoffset = length;
            path.style.setProperty('--draw-delay', (i * 90) + 'ms');
            path.classList.add('is-drawing');
            requestAnimationFrame(() => requestAnimationFrame(() => {
                path.style.strokeDashoffset = '0';
            }));
        });
    }

    /* ---------- Scroll reveals (AOS-style data-reveal) ---------- */
    const reveals = Array.from(document.querySelectorAll('[data-reveal]'));
    if (reveals.length && motionAllowed() && 'IntersectionObserver' in window) {
        root.classList.add('reveal-ready');
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-in');
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -24px 0px' });
        reveals.forEach(el => revealObserver.observe(el));
    }

    /* ---------- Scroll-driven choreography (single rAF loop) ---------- */
    const progressBar = document.getElementById('progressBar');
    const railFill = document.getElementById('railFill');
    const railPct = document.getElementById('railPct');
    const railItems = Array.from(document.querySelectorAll('#railList li'));
    const navLinks = Array.from(document.querySelectorAll('.masthead__nav a'));
    const chapters = ['top', 'works', 'statement', 'about', 'contact']
        .map(id => document.getElementById(id)).filter(Boolean);
    const hero = document.querySelector('.hero');
    const plate = document.getElementById('plate');
    const poster = document.getElementById('statement');
    const posterLines = Array.from(document.querySelectorAll('.poster__line > span'));
    let scrollPending = false;
    let activeChapter = '';

    if (motionAllowed()) {
        poster.classList.add('poster--animated');
    }

    function setPosterProgress(p) {
        if (!posterLines.length) return;
        const windows = [[0.06, 0.36], [0.2, 0.5], [0.34, 0.64]];
        posterLines.forEach((line, i) => {
            const [start, end] = windows[i] || windows[windows.length - 1];
            const t = clamp((p - start) / (end - start), 0, 1);
            line.style.transform = 'translateY(' + ((1 - t) * 28).toFixed(1) + 'px)';
            line.style.clipPath = 'inset(0 0 ' + ((1 - t) * 100).toFixed(1) + '% 0)';
        });
    }

    function updateScroll() {
        scrollPending = false;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
        if (progressBar) progressBar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
        if (railFill) railFill.style.transform = 'scaleY(' + progress.toFixed(4) + ')';
        if (railPct) railPct.textContent = String(Math.round(progress * 100)).padStart(2, '0');

        // Active chapter by viewport midpoint
        const mid = window.innerHeight * 0.45;
        let current = chapters[0] ? chapters[0].id : '';
        chapters.forEach(section => {
            const rect = section.getBoundingClientRect();
            if (rect.top <= mid) current = section.id;
        });
        if (current !== activeChapter) {
            activeChapter = current;
            railItems.forEach(item => {
                item.classList.toggle('is-active', item.dataset.chapter === current);
            });
            navLinks.forEach(link => {
                if (link.getAttribute('href') === '#' + current) link.setAttribute('aria-current', 'location');
                else link.removeAttribute('aria-current');
            });
        }

        if (!motionAllowed()) {
            if (posterLines.length) setPosterProgress(1);
            return;
        }

        // Scrubbed hero plate parallax
        if (plate && hero) {
            const rect = hero.getBoundingClientRect();
            const t = clamp(-rect.top / Math.max(rect.height, 1), 0, 1);
            plate.style.transform = 'translate3d(0, ' + (t * -36).toFixed(1) + 'px, 0) rotate(' + (t * 4).toFixed(2) + 'deg)';
        }

        // Scrubbed poster line reveal
        if (poster) {
            const rect = poster.getBoundingClientRect();
            const p = clamp((window.innerHeight - rect.top) / (window.innerHeight + rect.height), 0, 1);
            setPosterProgress(p);
        }
    }

    function onScroll() {
        if (scrollPending) return;
        scrollPending = true;
        requestAnimationFrame(updateScroll);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateScroll();

    /* ---------- Canvas 2D: letterpress registration plate ---------- */
    const plateCanvas = document.getElementById('plateCanvas');
    const plateStage = document.getElementById('plateStage');
    const plateCoords = document.getElementById('plateCoords');
    const plateCross = document.querySelector('.plate__cross');

    if (plateCanvas && plateStage) {
        const ctx = plateCanvas.getContext('2d');
        let width = 0;
        let size = 0;
        let targetX = 0.5, targetY = 0.5;
        let currentX = 0.5, currentY = 0.5;
        let tiltX = 0, tiltY = 0, targetTiltX = 0, targetTiltY = 0;
        let plateVisible = false;
        let plateAnimating = false;

        function sizePlate() {
            const rect = plateStage.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            size = Math.max(Math.round(rect.width), 1);
            width = size;
            plateCanvas.width = Math.round(size * dpr);
            plateCanvas.height = Math.round(size * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            drawPlate();
        }

        function drawPlate() {
            if (!width) return;
            const stroke = cssVar('--canvas-stroke');
            const accent = cssVar('--accent');
            const cx = width / 2;
            const cy = width / 2;
            const radius = width * 0.37;
            ctx.clearRect(0, 0, width, width);
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 0.7;

            // Fine engraved contour lines clipped to the registration disc
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.clip();
            const lines = 34;
            for (let i = 0; i < lines; i++) {
                const y = (i / (lines - 1)) * width;
                const phase = (i * 0.35) + (currentX - 0.5) * 3.2;
                const amp = 3 + (currentY - 0.5) * 6;
                ctx.beginPath();
                for (let x = 0; x <= width; x += 8) {
                    const yy = y + Math.sin((x / width) * Math.PI * 3 + phase) * amp;
                    if (x === 0) ctx.moveTo(x, yy);
                    else ctx.lineTo(x, yy);
                }
                ctx.stroke();
            }
            ctx.restore();

            // Registration ticks around the rim
            ctx.strokeStyle = accent;
            ctx.lineWidth = 0.9;
            for (let i = 0; i < 24; i++) {
                const angle = (i / 24) * Math.PI * 2;
                const r0 = radius + 6;
                const r1 = radius + (i % 6 === 0 ? 15 : 10);
                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
                ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
                ctx.stroke();
            }
        }

        function plateLoop() {
            const dx = targetX - currentX;
            const dy = targetY - currentY;
            const tx = targetTiltX - tiltX;
            const ty = targetTiltY - tiltY;
            currentX += dx * 0.11;
            currentY += dy * 0.11;
            tiltX += tx * 0.13;
            tiltY += ty * 0.13;

            if (plateCross) {
                plateCross.style.transform = 'translate(' + ((currentX - 0.5) * 46).toFixed(1) + 'px, ' +
                    ((currentY - 0.5) * 46).toFixed(1) + 'px)';
            }
            if (plateCoords) {
                plateCoords.textContent = 'X ' + String(Math.round(currentX * 320)).padStart(3, '0') +
                    ' · Y ' + String(Math.round(currentY * 320)).padStart(3, '0');
            }
            if (motionAllowed()) {
                plateStage.style.transform = 'rotateX(' + tiltX.toFixed(2) + 'deg) rotateY(' + tiltY.toFixed(2) + 'deg)';
            }
            drawPlate();

            const settling = Math.abs(dx) + Math.abs(dy) + Math.abs(tx) + Math.abs(ty) > 0.0008;
            if (settling && plateVisible) requestAnimationFrame(plateLoop);
            else plateAnimating = false;
        }

        function kickPlate() {
            if (!plateAnimating && plateVisible && motionAllowed()) {
                plateAnimating = true;
                requestAnimationFrame(plateLoop);
            }
        }

        if (motionAllowed() && finePointer.matches) {
            plateStage.addEventListener('pointermove', (e) => {
                const rect = plateStage.getBoundingClientRect();
                targetX = clamp((e.clientX - rect.left) / rect.width, 0, 1);
                targetY = clamp((e.clientY - rect.top) / rect.height, 0, 1);
                targetTiltX = (0.5 - targetY) * 10;
                targetTiltY = (targetX - 0.5) * 10;
                kickPlate();
            }, { passive: true });
            plateStage.addEventListener('pointerleave', () => {
                targetTiltX = 0;
                targetTiltY = 0;
                kickPlate();
            }, { passive: true });
        }

        if ('IntersectionObserver' in window) {
            const plateObserver = new IntersectionObserver((entries) => {
                plateVisible = entries[0].isIntersecting;
                if (plateVisible) { sizePlate(); kickPlate(); }
            }, { threshold: 0.05 });
            plateObserver.observe(plateStage);
        } else {
            plateVisible = true;
            sizePlate();
        }
        if ('ResizeObserver' in window) new ResizeObserver(sizePlate).observe(plateStage);
        window.addEventListener('resize', sizePlate, { passive: true });
    }

    /* ---------- Canvas 2D: contour poster engraving ---------- */
    const posterCanvas = document.getElementById('posterCanvas');
    if (posterCanvas) {
        const pctx = posterCanvas.getContext('2d');
        let pw = 0, ph = 0;
        let focusX = 0.62, focusY = 0.45;
        let posterPending = false;

        function drawPoster() {
            if (!pw || !ph) return;
            const stroke = cssVar('--canvas-stroke');
            pctx.clearRect(0, 0, pw, ph);
            pctx.strokeStyle = stroke;
            pctx.lineWidth = 0.8;
            const rows = Math.max(18, Math.min(40, Math.round(ph / 22)));
            const fx = focusX * pw;
            const fy = focusY * ph;
            for (let i = 0; i < rows; i++) {
                const y = (i / (rows - 1)) * ph;
                pctx.beginPath();
                for (let x = 0; x <= pw; x += 14) {
                    const dist = Math.hypot(x - fx, y - fy);
                    const deflection = Math.exp(-dist / (pw * 0.28)) * 26;
                    const yy = y + Math.sin(dist / 48) * deflection;
                    if (x === 0) pctx.moveTo(x, yy);
                    else pctx.lineTo(x, yy);
                }
                pctx.stroke();
            }
        }

        function sizePoster() {
            const rect = poster.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            pw = Math.max(Math.round(rect.width), 1);
            ph = Math.max(Math.round(rect.height), 1);
            posterCanvas.width = Math.round(pw * dpr);
            posterCanvas.height = Math.round(ph * dpr);
            pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            drawPoster();
        }

        if (motionAllowed() && finePointer.matches) {
            poster.addEventListener('pointermove', (e) => {
                const rect = poster.getBoundingClientRect();
                focusX = clamp((e.clientX - rect.left) / rect.width, 0, 1);
                focusY = clamp((e.clientY - rect.top) / rect.height, 0, 1);
                if (posterPending) return;
                posterPending = true;
                requestAnimationFrame(() => { posterPending = false; drawPoster(); });
            }, { passive: true });
        }
        if ('ResizeObserver' in window) new ResizeObserver(sizePoster).observe(poster);
        window.addEventListener('resize', sizePoster, { passive: true });
        sizePoster();
    }

    // Redraw canvases when theme tokens change
    window.addEventListener('themechange', () => {
        window.dispatchEvent(new Event('resize'));
    });

    /* ---------- Spring press on primary actions (no magnetic pull) ---------- */
    if (motionAllowed() && finePointer.matches) {
        document.querySelectorAll('[data-spring]').forEach(el => {
            let scale = 1, vel = 0, target = 1, raf = 0;
            function step() {
                vel += ((target - scale) * 340 - vel * 22) / 60;
                scale += vel / 60;
                el.style.transform = 'scale(' + scale.toFixed(4) + ')';
                if (Math.abs(target - scale) > 0.0005 || Math.abs(vel) > 0.001) {
                    raf = requestAnimationFrame(step);
                } else {
                    el.style.removeProperty('transform');
                    raf = 0;
                }
            }
            function kick() { if (!raf) raf = requestAnimationFrame(step); }
            el.addEventListener('pointerdown', () => { if (!el.disabled) { target = 0.965; kick(); } });
            el.addEventListener('pointerup', () => { target = 1; kick(); });
            el.addEventListener('pointerleave', () => { target = 1; kick(); });
            el.addEventListener('pointercancel', () => { target = 1; kick(); });
        });
    }

    /* ---------- Nepal local time ---------- */
    const clock = document.getElementById('nepalClock');
    if (clock) {
        const formatter = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Kathmandu',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
        const tick = () => {
            const now = new Date();
            clock.textContent = formatter.format(now) + ' NPT';
            clock.setAttribute('datetime', now.toISOString());
        };
        tick();
        window.setInterval(tick, 30000);
    }

    /* ---------- Contact form gating ---------- */
    const form = document.querySelector('.letter');
    const sendButton = form && form.querySelector('button[type="submit"]');
    const hint = document.getElementById('letterHint');

    if (form && sendButton) {
        const fields = Array.from(form.querySelectorAll('input[required], textarea[required]'));
        const readyText = 'All set — send when ready';
        const waitingText = 'Complete all fields to enable sending';

        const update = () => {
            const filled = fields.every(field => field.value.trim() !== '');
            const valid = filled && form.checkValidity();
            sendButton.disabled = !valid;
            if (hint) hint.textContent = valid ? readyText : waitingText;
        };

        fields.forEach(field => {
            field.addEventListener('input', update);
            field.addEventListener('change', update);
        });
        update();
    }
})();
