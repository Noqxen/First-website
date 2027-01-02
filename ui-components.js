// Useful portfolio components, inspired by Anime.js, Motion, Kokonut UI and Backlit UI.
// Zero dependencies and no external requests so the site's strict CSP stays intact.
(() => {
    'use strict';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const EMAIL = 'pukarpoudel203@gmail.com';

    /* ---------- Status toast ---------- */
    const toast = document.getElementById('toast');
    let toastTimer = 0;

    function showToast(message) {
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
    }

    /* ---------- One-click copy email ---------- */
    async function copyEmail() {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(EMAIL);
            } else {
                const ta = document.createElement('textarea');
                ta.value = EMAIL;
                ta.setAttribute('readonly', '');
                ta.style.cssText = 'position:fixed;left:-9999px';
                document.body.appendChild(ta);
                ta.select();
                const ok = document.execCommand('copy');
                ta.remove();
                if (!ok) throw new Error('copy failed');
            }
            showToast('Email copied — ' + EMAIL);
        } catch {
            showToast('Email: ' + EMAIL);
        }
    }

    const copyBtn = document.getElementById('copyEmail');
    if (copyBtn) copyBtn.addEventListener('click', copyEmail);

    /* ---------- Backlit card highlight (pointer-tracked spotlight) ---------- */
    const glowTargets = Array.from(document.querySelectorAll('.project-card, .skill-item'));
    if (glowTargets.length && finePointer.matches && !reducedMotion.matches) {
        glowTargets.forEach((el) => {
            el.classList.add('backlit');
            let raf = 0, x = 0, y = 0;
            el.addEventListener('pointermove', (event) => {
                const r = el.getBoundingClientRect();
                x = event.clientX - r.left;
                y = event.clientY - r.top;
                if (raf) return;
                raf = requestAnimationFrame(() => {
                    el.style.setProperty('--mx', x.toFixed(1) + 'px');
                    el.style.setProperty('--my', y.toFixed(1) + 'px');
                    raf = 0;
                });
            }, { passive: true });
        });
    }

    /* ---------- Active section indicator in the nav drawer ---------- */
    const navAnchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
    const navSections = navAnchors
        .map((a) => ({ anchor: a, section: document.querySelector(a.getAttribute('href')) }))
        .filter((entry) => entry.section);

    if ('IntersectionObserver' in window && navSections.length) {
        const io = new IntersectionObserver((entries) => {
            const visible = entries.filter((e) => e.isIntersecting);
            if (!visible.length) return;
            visible.sort((a, b) => b.intersectionRatio - a.intersectionRatio);
            const active = visible[0].target;
            navSections.forEach(({ anchor, section }) => {
                if (section === active) anchor.setAttribute('aria-current', 'location');
                else anchor.removeAttribute('aria-current');
            });
        }, { rootMargin: '-30% 0px -55% 0px', threshold: [0, 0.25, 0.5] });
        navSections.forEach(({ section }) => io.observe(section));
    }

    /* ---------- Command palette (⌘K / Ctrl+K) ---------- */
    const overlay = document.getElementById('cmdOverlay');
    const input = document.getElementById('cmdInput');
    const list = document.getElementById('cmdList');
    const openBtn = document.querySelector('[data-command-open]');
    const cmdKey = document.querySelector('.cmd-key');

    if (!overlay || !input || !list) return;

    const mac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '');
    if (cmdKey && !mac) cmdKey.textContent = 'Ctrl K';

    const ICONS = {
        home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/>',
        user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-3.5 4.3-5 8-5s6.5 1.5 8 5"/>',
        grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
        box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M4 7.5L12 12l8-4.5M12 12v9"/>',
        mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
        copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
        theme: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
        music: '<circle cx="12" cy="12" r="9"/><path d="M6.4 9.4c3.4-1 7.8-.7 11 1.1M7.3 12.5c2.9-.85 6.7-.55 9.4 1.1M8.2 15.6c2.3-.65 5.2-.4 7.4.85"/>',
        link: '<path d="M7 17L17 7M8 7h9v9"/>',
        calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
        heart: '<path d="M12 20s-8-4.8-8-10.4A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8 2.8C20 15.2 12 20 12 20z"/>',
        slides: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    };

    function iconSvg(name) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.9');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        svg.innerHTML = ICONS[name] || ICONS.link;
        return svg;
    }

    function jump(hash) {
        const target = document.querySelector(hash);
        if (target) target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    }

    function openLink(url) {
        window.open(url, '_blank', 'noopener,noreferrer');
    }

    function toggleTheme() {
        const btn = document.querySelector('[data-theme-toggle]');
        if (btn) btn.click();
    }

    function toggleSpotify() {
        const btn = document.getElementById('spotifyIcon');
        if (btn) btn.click();
    }

    const ACTIONS = [
        { title: 'Home', hint: 'Section', icon: 'home', run: () => jump('#home') },
        { title: 'About Me', hint: 'Section', icon: 'user', run: () => jump('#about') },
        { title: 'Skills', hint: 'Section', icon: 'grid', run: () => jump('#skills') },
        { title: 'My Projects', hint: 'Section', icon: 'box', run: () => jump('#projects') },
        { title: 'Get in Touch', hint: 'Section', icon: 'mail', run: () => jump('#contact') },
        { title: 'Copy email address', hint: 'Action', icon: 'copy', run: copyEmail },
        { title: 'Toggle dark / light theme', hint: 'Action', icon: 'theme', run: toggleTheme },
        { title: 'Open Spotify player', hint: 'Music', icon: 'music', run: toggleSpotify },
        { title: 'Bikram Sambat calendar', hint: 'Project', icon: 'calendar', run: () => openLink('projects/bikramsambat/') },
        { title: 'Shubh Vivah invitation maker', hint: 'Project', icon: 'heart', run: () => openLink('projects/wedding-invitation/') },
        { title: 'CFA Lecture Slides (Chapters 1–13)', hint: 'Project', icon: 'slides', run: () => openLink('projects/slides/') },
        { title: 'GitHub — Noqxen', hint: 'Link', icon: 'link', run: () => openLink('https://github.com/Noqxen') },
        { title: 'LinkedIn — Pukar Poudel', hint: 'Link', icon: 'link', run: () => openLink('https://www.linkedin.com/in/pukar-poudel-702850254/') },
        { title: 'Twitter — @Noqxen', hint: 'Link', icon: 'link', run: () => openLink('https://twitter.com/Noqxen') },
        { title: 'WhatsApp — message me', hint: 'Link', icon: 'link', run: () => openLink('https://wa.me/+9779716165564') },
    ];

    function fuzzy(text, query) {
        if (!query) return true;
        const t = text.toLowerCase();
        const q = query.toLowerCase();
        if (t.includes(q)) return true;
        let i = 0;
        for (const ch of t) if (ch === q[i]) i++;
        return i === q.length;
    }

    let filtered = [];
    let activeIndex = 0;
    let lastFocused = null;
    let closeTimer = 0;

    function render() {
        const query = input.value.trim();
        filtered = ACTIONS.filter((a) => fuzzy(a.title + ' ' + a.hint, query));
        activeIndex = 0;
        list.replaceChildren();

        if (!filtered.length) {
            const empty = document.createElement('li');
            empty.className = 'cmd-empty';
            empty.textContent = 'No matching section or action';
            list.appendChild(empty);
            return;
        }

        filtered.forEach((action, i) => {
            const li = document.createElement('li');
            li.setAttribute('role', 'option');
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cmd-item';
            btn.setAttribute('aria-selected', i === activeIndex ? 'true' : 'false');
            btn.appendChild(iconSvg(action.icon));

            const label = document.createElement('span');
            label.textContent = action.title;
            btn.appendChild(label);

            const hint = document.createElement('span');
            hint.className = 'cmd-hint';
            hint.textContent = action.hint;
            btn.appendChild(hint);

            btn.addEventListener('click', () => runAction(action));
            btn.addEventListener('pointerenter', () => setActive(i));
            li.appendChild(btn);
            list.appendChild(li);
        });
    }

    function setActive(i) {
        activeIndex = (i + filtered.length) % filtered.length;
        const items = list.querySelectorAll('.cmd-item');
        items.forEach((btn, idx) => btn.setAttribute('aria-selected', idx === activeIndex ? 'true' : 'false'));
        if (items[activeIndex]) items[activeIndex].scrollIntoView({ block: 'nearest' });
    }

    function runAction(action) {
        closePalette();
        // Let the overlay dismiss before navigating or toggling theme.
        setTimeout(() => action.run(), reducedMotion.matches ? 0 : 90);
    }

    function openPalette() {
        clearTimeout(closeTimer);
        overlay.classList.remove('is-closing');
        lastFocused = document.activeElement;
        overlay.hidden = false;
        input.value = '';
        render();
        input.focus();
    }

    function closePalette() {
        if (overlay.hidden) return;
        const finish = () => {
            overlay.hidden = true;
            overlay.classList.remove('is-closing');
            if (lastFocused && document.contains(lastFocused)) lastFocused.focus();
        };
        if (reducedMotion.matches) {
            finish();
        } else {
            overlay.classList.add('is-closing');
            closeTimer = setTimeout(finish, 150);
        }
    }

    if (openBtn) openBtn.addEventListener('click', () => {
        if (overlay.hidden) openPalette();
        else closePalette();
    });

    overlay.addEventListener('pointerdown', (e) => {
        if (e.target === overlay) closePalette();
    });

    input.addEventListener('input', render);

    document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (overlay.hidden) openPalette();
            else closePalette();
            return;
        }
        if (overlay.hidden) return;
        if (e.key === 'Escape') {
            e.preventDefault();
            closePalette();
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (filtered.length) setActive(activeIndex + 1);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (filtered.length) setActive(activeIndex - 1);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (filtered[activeIndex]) runAction(filtered[activeIndex]);
        } else if (e.key === 'Tab') {
            // Keep keyboard focus inside the dialog.
            e.preventDefault();
            if (filtered.length) setActive(activeIndex + (e.shiftKey ? -1 : 1));
        }
    });

    render();
})();
