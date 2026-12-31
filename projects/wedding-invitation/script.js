(() => {
    'use strict';

    const $ = id => document.getElementById(id);

    /* ---------- Ornamental gold mandala (shared by form, card and seal) ---------- */
    function mandalaSVG() {
        const petals = 12;
        let paths = '';
        for (let i = 0; i < petals; i++) {
            paths += `<path d="M50 50 C42 35 44 20 50 9 C56 20 58 35 50 50 Z" transform="rotate(${i * 360 / petals} 50 50)"/>`;
        }
        return `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" aria-hidden="true">
            <circle cx="50" cy="50" r="47" stroke-opacity="0.55"/>
            <circle cx="50" cy="50" r="43" stroke-dasharray="2 3" stroke-opacity="0.65"/>
            ${paths}
            <circle cx="50" cy="50" r="20" stroke-opacity="0.75"/>
            <circle cx="50" cy="50" r="10"/>
            <circle cx="50" cy="50" r="2.5" fill="currentColor" stroke="none"/>
        </svg>`;
    }

    ['formMandala', 'cardMandala', 'sealMandala'].forEach(id => {
        const el = $(id);
        if (el) el.innerHTML = mandalaSVG();
    });

    /* ---------- Floating gold dust ---------- */
    const dust = $('goldDust');
    if (dust && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for (let i = 0; i < 22; i++) {
            const dot = document.createElement('i');
            dot.style.left = Math.random() * 100 + 'vw';
            dot.style.top = Math.random() * 100 + 'vh';
            dot.style.animationDuration = (7 + Math.random() * 9).toFixed(1) + 's';
            dot.style.animationDelay = (-Math.random() * 12).toFixed(1) + 's';
            dot.style.opacity = (0.25 + Math.random() * 0.45).toFixed(2);
            dust.appendChild(dot);
        }
    }

    /* ---------- Keep envelope proportions on phones ---------- */
    const scaler = $('envelopeScaler');
    function fitEnvelope() {
        const scale = Math.min(1, (window.innerWidth - 36) / 460, (window.innerHeight - 90) / 620);
        scaler.style.setProperty('--env-scale', Math.max(0.45, scale).toFixed(3));
    }
    window.addEventListener('resize', fitEnvelope);
    fitEnvelope();

    /* ---------- Form -> Card ---------- */
    const formPanel = $('formPanel');
    const stagePanel = $('stagePanel');
    const form = $('inviteForm');
    const envelope = $('envelope');
    const hint = $('stageHint');
    const actions = $('stageActions');
    let actionsTimer = null;

    function setOpen(open) {
        clearTimeout(actionsTimer);
        actions.hidden = false;
        envelope.classList.toggle('open', open);
        envelope.setAttribute('aria-expanded', String(open));
        hint.classList.toggle('gone', open);
        if (open) {
            actions.classList.remove('show');
            actionsTimer = setTimeout(() => actions.classList.add('show'), 2100);
        } else {
            actions.classList.remove('show');
        }
    }

    form.addEventListener('submit', e => {
        e.preventDefault();
        const data = {
            groom: $('groom').value.trim(),
            bride: $('bride').value.trim(),
            date: $('date').value.trim(),
            time: $('time').value.trim(),
            address: $('address').value.trim()
        };
        if (!data.groom || !data.bride || !data.date || !data.time || !data.address) return;

        $('cardGroom').textContent = data.groom;
        $('cardBride').textContent = data.bride;
        $('cardDate').textContent = data.date;
        $('cardTime').textContent = data.time;
        $('cardAddress').textContent = data.address;

        formPanel.hidden = true;
        stagePanel.hidden = false;
        hint.classList.remove('gone');
        setOpen(false);
        fitEnvelope();
        envelope.focus({ preventScroll: true });
    });

    function toggleEnvelope() {
        setOpen(!envelope.classList.contains('open'));
    }

    envelope.addEventListener('click', toggleEnvelope);
    envelope.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleEnvelope();
        }
    });

    $('replayBtn').addEventListener('click', () => {
        setOpen(false);
        clearTimeout(actionsTimer);
        setTimeout(() => setOpen(true), 420);
    });

    $('editBtn').addEventListener('click', () => {
        setOpen(false);
        stagePanel.hidden = true;
        formPanel.hidden = false;
        $('groom').focus();
    });

    $('printBtn').addEventListener('click', () => window.print());
})();
