// Cookie banner and visit counter.
// Nothing is saved or sent until the visitor presses Accept. Declining (or a browser privacy
// signal) means no tracking cookie and no data. The IP address is added by the database from
// the request headers, never by this script. Rows go to the portfolio_visits table in
// Supabase, which the public key can only add to, never read (see supabase/visits.sql).
(() => {
    const API = 'https://rejarsuilmgalwtjnuto.supabase.co/rest/v1/portfolio_visits';
    const KEY = 'sb_publishable_8fjhTPrYAAqy8DcGmXwDuA_g7zQCK0Q';
    const CONSENT = 'cookie_consent';
    const VISITOR = 'visitor_id';
    const NAME = 'visitor_name';
    const CONSENT_DAYS = 180;
    const VISITOR_DAYS = 365;

    function getCookie(name) {
        const match = document.cookie.split('; ').find((c) => c.startsWith(name + '='));
        return match ? decodeURIComponent(match.slice(name.length + 1)) : '';
    }

    function setCookie(name, value, days) {
        const secure = location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = name + '=' + encodeURIComponent(value) + '; max-age=' + days * 86400 +
            '; path=/; SameSite=Lax' + secure;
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
        return String(value || '').slice(0, max);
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

    function logVisit() {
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
        }).catch(() => { /* a failed count must never affect the visitor */ });
    }

    const privacySignal = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';

    function choose(choice) {
        setCookie(CONSENT, choice, CONSENT_DAYS);
        if (choice === 'accepted') {
            const typed = nameInput ? nameInput.value.trim().slice(0, 60) : '';
            if (typed) setCookie(NAME, typed, VISITOR_DAYS);
            logVisit();
        } else {
            deleteCookie(VISITOR);
            deleteCookie(NAME);
        }
        banner.hidden = true;
    }

    const banner = document.getElementById('cookieBanner');
    if (!banner) return;
    const nameInput = document.getElementById('cookieName');

    document.getElementById('cookieAccept').addEventListener('click', () => choose('accepted'));
    document.getElementById('cookieDecline').addEventListener('click', () => choose('declined'));
    const settings = document.getElementById('cookieSettings');
    if (settings) settings.addEventListener('click', () => { banner.hidden = false; });

    const saved = getCookie(CONSENT);
    if (privacySignal) {
        if (saved !== 'declined') setCookie(CONSENT, 'declined', CONSENT_DAYS);
        deleteCookie(VISITOR);
        deleteCookie(NAME);
    } else if (saved === 'accepted') {
        logVisit();
    } else if (saved !== 'declined') {
        banner.hidden = false;
    }
})();
