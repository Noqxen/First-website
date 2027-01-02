// Cookie banner and visit counter.
// Nothing is saved or sent until the visitor presses Accept cookies. A browser privacy
// signal (Do Not Track / Global Privacy Control) also prevents tracking. The IP address
// is added by the database from the request headers, never by this script. Rows go to
// the portfolio_visits table in Supabase, which the public key can only add to, never read
// (see supabase/visits.sql).
(() => {
    const API = 'https://rejarsuilmgalwtjnuto.supabase.co/rest/v1/portfolio_visits';
    const KEY = 'sb_publishable_8fjhTPrYAAqy8DcGmXwDuA_g7zQCK0Q';
    const CONSENT = 'cookie_consent';
    const VISITOR = 'visitor_id';
    const NAME = 'visitor_name';
    const CONSENT_DAYS = 180;
    const VISITOR_DAYS = 365;

    // Private signature markers: SHA-256 hashes of normalized special names (full and
    // first name). No plaintext names are stored or displayed anywhere on the site.
    // To add one, hash a lowercase trimmed name with SHA-256 and paste the hex here.
    const SIGNATURE_HASHES = new Set([
        'baad3fdaf5958b3145d0fee571b7b96fbf82c1525d7fb455631fcdc858eb9aef',
        '757d665440c096d867888b6ccf6b01cd3b9b07c1a99665b1edba416d285e20e7'
    ]);

    function getCookie(name) {
        const match = document.cookie.split('; ').find((c) => c.startsWith(name + '='));
        return match ? decodeURIComponent(match.slice(name.length + 1)) : '';
    }

    function setCookie(name, value, days, sameSite) {
        const secure = location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = name + '=' + encodeURIComponent(value) + '; max-age=' + days * 86400 +
            '; path=/; SameSite=' + (sameSite || 'Strict') + secure;
    }

    function deleteCookie(name) {
        document.cookie = name + '=; max-age=0; path=/; SameSite=Lax';
    }

    function newId() {
        if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        bytes[6] = (bytes[6] & 0x0f) | 0x40;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        const h = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
        return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
    }

    function cut(value, max) {
        // Slice by Unicode code points so accents, symbols and emoji stay intact.
        return Array.from(String(value || '')).slice(0, max).join('');
    }

    // Query strings and #fragments can carry private data, so only origin + path are kept.
    function cleanReferrer() {
        try {
            const url = new URL(document.referrer);
            return cut(url.origin + url.pathname, 300);
        } catch (e) {
            return '';
        }
    }

    // Rough device, browser and OS from the user-agent string (order matters: Edge/Opera also say Chrome)
    function describeDevice() {
        const ua = navigator.userAgent;
        const touchMac = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
        let device = 'desktop';
        if (/iPad|Tablet/i.test(ua) || touchMac || (/Android/i.test(ua) && !/Mobile/i.test(ua))) device = 'tablet';
        else if (/Mobi|iPhone|iPod|Android/i.test(ua)) device = 'phone';

        let browser = 'Other';
        if (/Edg\//.test(ua)) browser = 'Edge';
        else if (/OPR\/|Opera/.test(ua)) browser = 'Opera';
        else if (/SamsungBrowser/.test(ua)) browser = 'Samsung Internet';
        else if (/Firefox|FxiOS/.test(ua)) browser = 'Firefox';
        else if (/Chrome|CriOS/.test(ua)) browser = 'Chrome';
        else if (/Safari/.test(ua)) browser = 'Safari';

        let os = 'Other';
        if (/Windows/.test(ua)) os = 'Windows';
        else if (/Android/.test(ua)) os = 'Android';
        else if (/iPhone|iPad|iPod/.test(ua) || touchMac) os = 'iOS';
        else if (/Mac OS X/.test(ua)) os = 'macOS';
        else if (/CrOS/.test(ua)) os = 'ChromeOS';
        else if (/Linux/.test(ua)) os = 'Linux';
        return { device: device, browser: browser, os: os };
    }

    // Circuit breaker: stop retrying visit logging if the endpoint keeps failing.
    let visitFailures = 0;
    let breakerOpenUntil = 0;

    function logVisit() {
        if (Date.now() < breakerOpenUntil) return;
        let id = getCookie(VISITOR);
        if (!/^[0-9a-f-]{36}$/i.test(id)) {
            id = newId();
            setCookie(VISITOR, id, VISITOR_DAYS);
        }

        // One count per page per browser tab session, so reloads do not inflate the numbers
        const page = cut(location.pathname || '/', 200);
        const guard = 'visit-logged:' + page;
        try {
            if (sessionStorage.getItem(guard)) return;
            sessionStorage.setItem(guard, '1');
        } catch (e) { /* storage blocked: log anyway */ }

        let timezone = '';
        try { timezone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* ignore */ }

        const info = describeDevice();

        fetch(API, {
            method: 'POST',
            headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
            body: JSON.stringify({
                visitor_id: id,
                page: page,
                referrer: cleanReferrer(),
                language: cut(navigator.language, 20),
                timezone: cut(timezone, 60),
                screen: cut(screen.width + 'x' + screen.height, 20),
                user_agent: cut(navigator.userAgent, 300),
                device: info.device,
                browser: info.browser,
                os: info.os,
                visitor_name: cut(getCookie(NAME), 60) || null
            }),
            keepalive: true
        }).then(() => { visitFailures = 0; }).catch(() => {
            visitFailures++;
            if (visitFailures >= 3) breakerOpenUntil = Date.now() + 60000;
        });
    }

    async function sha256(text) {
        if (!window.crypto || !crypto.subtle) return '';
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
    }

    // Hero copy swaps when the owner's name is entered; only static markup, never user text.
    const ORIGINAL_H1 = 'Hi, I\'m <span class="highlight">Pukar Poudel</span>';
    const OWNER_H1 = 'I am <span class="highlight">your pukar</span>';
    const ORIGINAL_P = 'I am a <span id="typewriter-text"></span><span class="cursor"></span>';
    const OWNER_P = 'I am yours';
    const ORIGINAL_CTA = 'View My Work';
    const OWNER_CTA = 'A Little Note For You ♥';
    let ownerActive = null;
    let heartIntroTimer = null;

    function setOwnerCopy(active) {
        const eyebrow = document.getElementById('heroEyebrow');
        const h1 = document.getElementById('heroTitle');
        const p = document.getElementById('heroSubtitle');
        const cta = document.getElementById('heroCta');
        if (eyebrow) eyebrow.textContent = active ? 'With love · Portfolio' : 'Developer · Portfolio';
        if (h1) h1.innerHTML = active ? OWNER_H1 : ORIGINAL_H1;
        if (p) p.innerHTML = active ? OWNER_P : ORIGINAL_P;
        if (cta) {
            const label = cta.querySelector('.magnetic-label');
            const text = active ? OWNER_CTA : ORIGINAL_CTA;
            if (label) label.textContent = text;
            else cta.textContent = text;
            cta.setAttribute('href', active ? '#about' : '#projects');
        }
        if (!active && window.restartTypewriter) window.restartTypewriter();
    }

    function applyOwnerMode(active, animate) {
        const changed = ownerActive !== active;
        ownerActive = active;
        document.body.classList.toggle('signature-visitor', active);
        document.body.classList.toggle('owner-mode', active);

        const applyChange = () => {
            // The heart reveal on the hero name only runs when a name is entered,
            // never on a normal page load.
            document.body.classList.toggle('heart-intro', active && !!animate);
            clearTimeout(heartIntroTimer);
            if (active && animate) {
                heartIntroTimer = setTimeout(() => document.body.classList.remove('heart-intro'), 2600);
            }
            setOwnerCopy(active);
            if (active) {
                document.documentElement.setAttribute('data-theme', 'pink');
                document.documentElement.style.colorScheme = 'light';
            } else if (window.applyBaseTheme) {
                window.applyBaseTheme();
            }
        };

        if (animate && window.startHeartTransition) {
            // The heart pattern always blooms from the middle of the screen.
            window.startHeartTransition(applyChange);
            if (active && window.burstHearts) window.burstHearts();
        } else {
            applyChange();
        }

        if (changed || animate) {
            window.dispatchEvent(new CustomEvent('owner-mode-change', { detail: { active, animate: !!animate } }));
        }
    }

    async function applySignature(name, animate) {
        const normalized = String(name || '').toLowerCase().replace(/\s+/g, ' ').trim();
        let special = false;
        if (normalized) {
            const full = await sha256(normalized);
            const first = await sha256(normalized.split(' ')[0]);
            special = SIGNATURE_HASHES.has(full) || SIGNATURE_HASHES.has(first);
        }
        applyOwnerMode(special, animate);
    }

    // The name shown in the hamburger menu is this visitor's own cookie only.
    // No list of saved names is ever displayed or fetched.
    const nameDisplay = document.getElementById('nameDisplay');
    const nameEditForm = document.getElementById('nameEditForm');
    const menuNameValue = document.getElementById('menuNameValue');
    const menuNameInput = document.getElementById('menuNameInput');

    function updateMenuName() {
        if (!menuNameValue) return;
        const name = getCookie(NAME);
        menuNameValue.textContent = name || 'Your name';
        menuNameValue.classList.toggle('is-empty', !name);
    }

    function openInlineEditor() {
        if (!nameDisplay || !nameEditForm) return;
        const nav = document.querySelector('.nav-links');
        const burger = document.querySelector('.hamburger');
        if (nav && burger && !nav.classList.contains('nav-active')) {
            nav.classList.add('nav-active');
            burger.classList.add('active');
        }
        menuNameInput.value = getCookie(NAME);
        nameDisplay.hidden = true;
        nameEditForm.hidden = false;
        menuNameInput.focus();
        menuNameInput.select();
    }

    function closeInlineEditor() {
        if (!nameDisplay || !nameEditForm) return;
        nameEditForm.hidden = true;
        nameDisplay.hidden = false;
    }

    function saveInlineName() {
        const name = cut(menuNameInput.value.trim(), 60);
        if (name) setCookie(NAME, name, VISITOR_DAYS);
        else deleteCookie(NAME);
        updateMenuName();
        applySignature(getCookie(NAME), true);
        closeInlineEditor();
    }

    const editBtn = document.getElementById('editNameBtn');
    if (editBtn) editBtn.addEventListener('click', openInlineEditor);
    if (nameEditForm) nameEditForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveInlineName();
    });
    if (menuNameInput) menuNameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeInlineEditor();
    });
    const settings = document.getElementById('cookieSettings');
    if (settings) settings.addEventListener('click', (e) => {
        e.stopPropagation();
        openInlineEditor();
    });

    // First-visit consent dialog: only shown until Accept cookies is pressed once.
    const privacySignal = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
    const banner = document.getElementById('cookieBanner');
    const nameInput = document.getElementById('cookieName');
    const cookieAccept = document.getElementById('cookieAccept');

    function updateAcceptButton() {
        if (!cookieAccept || !nameInput) return;
        cookieAccept.disabled = !cut(nameInput.value.trim(), 60);
    }

    function accept() {
        const name = cut(nameInput.value.trim(), 60);
        if (!name) return; // a name is required; the dialog cannot be skipped
        setCookie(CONSENT, 'accepted', CONSENT_DAYS, 'Lax');
        setCookie(NAME, name, VISITOR_DAYS);
        banner.hidden = true;
        updateMenuName();
        applySignature(name, true);
        logVisit();
    }

    if (banner && cookieAccept && nameInput) {
        cookieAccept.addEventListener('click', accept);
        nameInput.addEventListener('input', updateAcceptButton);
        nameInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') accept();
        });
        updateAcceptButton();
    }

    const saved = getCookie(CONSENT);
    if (privacySignal) {
        if (saved !== 'declined') setCookie(CONSENT, 'declined', CONSENT_DAYS, 'Lax');
        deleteCookie(VISITOR);
        deleteCookie(NAME);
    } else if (saved === 'accepted') {
        logVisit();
    } else if (saved !== 'declined' && banner) {
        banner.hidden = false;
        if (nameInput) nameInput.focus();
    }
    updateMenuName();
    applySignature(getCookie(NAME));
})();
