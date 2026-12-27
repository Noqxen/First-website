// PWA install support for the portfolio and Bikram Sambat calendar.
(function () {
    'use strict';

    const scriptSrc = document.currentScript && document.currentScript.src;
    const swUrl = scriptSrc ? new URL('sw.js', scriptSrc) : '/sw.js';
    let deferredPrompt = null;
    let buttons = [];

    function installed() {
        return window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    }

    function setLabel(text) {
        buttons.forEach(btn => {
            if (btn.dataset.installLabel) btn.textContent = text;
        });
    }

    function showHint() {
        const hint = 'Use your browser menu → Install app (or the install icon in the address bar)';
        setLabel('Install via browser menu');
        buttons.forEach(btn => { btn.title = hint; });
        if (typeof showToast === 'function') showToast(hint, 'info');
    }

    function updateButtons() {
        buttons = Array.from(document.querySelectorAll('[data-install-app]'));
        buttons.forEach(btn => {
            btn.hidden = installed() || !deferredPrompt;
            if (!btn.hidden && btn.dataset.installLabel && !btn.dataset.installBusy) {
                btn.textContent = btn.dataset.installLabel;
            }
        });
        if (installed()) return;

        // Arriving from the main website's "Install Calendar" button: highlight once.
        if (new URLSearchParams(location.search).get('install') === '1') {
            buttons.forEach(btn => btn.classList.add('install-attention'));
        }
    }

    function bindClicks() {
        document.addEventListener('click', event => {
            const btn = event.target.closest('[data-install-app]');
            if (!btn) return;
            if (deferredPrompt) {
                deferredPrompt.prompt();
                deferredPrompt.userChoice.then(choice => {
                    deferredPrompt = null;
                    if (choice.outcome === 'accepted') {
                        buttons.forEach(b => { b.hidden = true; });
                    }
                }).catch(() => {});
            } else {
                showHint();
            }
        });
    }

    function init() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register(swUrl).catch(() => {});
        }
        updateButtons();
        bindClicks();

        window.addEventListener('beforeinstallprompt', event => {
            event.preventDefault();
            deferredPrompt = event;
            updateButtons();
        });
        window.addEventListener('appinstalled', () => {
            deferredPrompt = null;
            updateButtons();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
