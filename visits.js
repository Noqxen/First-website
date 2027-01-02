// Visit logger: records the connecting device's IP address (filled by Supabase from
// the request headers) together with its device/browser footprint. No names or consent
// prompts. Rows go to portfolio_visits, which the public key can only insert into.
(() => {
    'use strict';

    const API = 'https://rejarsuilmgalwtjnuto.supabase.co/rest/v1/portfolio_visits';
    const KEY = 'sb_publishable_8fjhTPrYAAqy8DcGmXwDuA_g7zQCK0Q';
    const VISITOR = 'visitor_id';
    const VISITOR_DAYS = 365;

    function getCookie(name) {
        const match = document.cookie.split('; ').find((c) => c.startsWith(name + '='));
        return match ? decodeURIComponent(match.slice(name.length + 1)) : '';
    }

    function setCookie(name, value, days) {
        const secure = location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = name + '=' + encodeURIComponent(value) + '; max-age=' + days * 86400 +
            '; path=/; SameSite=Strict' + secure;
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
        return Array.from(String(value || '')).slice(0, max).join('');
    }

    function cleanReferrer() {
        try {
            const url = new URL(document.referrer);
            return cut(url.origin + url.pathname, 300);
        } catch (e) {
            return '';
        }
    }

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

    // Circuit breaker: pause logging if the endpoint keeps failing.
    let failures = 0;
    let openUntil = 0;

    function logVisit() {
        if (Date.now() < openUntil) return;
        let id = getCookie(VISITOR);
        if (!/^[0-9a-f-]{36}$/i.test(id)) {
            id = newId();
            setCookie(VISITOR, id, VISITOR_DAYS);
        }

        // One count per page per browser tab session.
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
                os: info.os
            }),
            keepalive: true
        }).then(() => { failures = 0; }).catch(() => {
            failures++;
            if (failures >= 3) openUntil = Date.now() + 60000;
        });
    }

    logVisit();
})();
