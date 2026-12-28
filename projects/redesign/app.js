// Pukar Poudel — Index of Work
// Progressive enhancement: reading progress, ink/paper theme, reveals, live time, form gating.

(function () {
    'use strict';

    const root = document.documentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');

    /* ---------- Theme ---------- */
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
    }

    applyTheme(storedTheme() || (prefersDark.matches ? 'ink' : 'paper'));

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const next = root.dataset.theme === 'ink' ? 'paper' : 'ink';
            applyTheme(next);
            try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* storage unavailable */ }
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

    /* ---------- Reading progress ---------- */
    const progressBar = document.getElementById('progressBar');
    let scrollPending = false;

    function updateProgress() {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
        if (progressBar) progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
        scrollPending = false;
    }

    window.addEventListener('scroll', () => {
        if (scrollPending) return;
        scrollPending = true;
        requestAnimationFrame(updateProgress);
    }, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();

    /* ---------- Scroll reveals ---------- */
    const reveals = Array.from(document.querySelectorAll('.reveal'));
    if (reveals.length && !reducedMotion.matches && 'IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-in');
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });
        reveals.forEach(el => revealObserver.observe(el));
    }

    /* ---------- Current section in nav ---------- */
    const navLinks = Array.from(document.querySelectorAll('.masthead__nav a'));
    const watchedSections = navLinks
        .map(link => document.querySelector(link.getAttribute('href')))
        .filter(Boolean);

    if (watchedSections.length && 'IntersectionObserver' in window) {
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                navLinks.forEach(link => {
                    if (link.getAttribute('href') === '#' + entry.target.id) {
                        link.setAttribute('aria-current', 'location');
                    } else {
                        link.removeAttribute('aria-current');
                    }
                });
            });
        }, { rootMargin: '-35% 0px -55% 0px' });
        watchedSections.forEach(section => sectionObserver.observe(section));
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
