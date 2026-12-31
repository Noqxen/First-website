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

    /* ---------- Form, card and shareable link ---------- */
    const formPanel = $('formPanel');
    const stagePanel = $('stagePanel');
    const form = $('inviteForm');
    const envelope = $('envelope');
    const scene = $('envelopeScene');
    const hint = $('stageHint');
    const downloadBtn = $('downloadBtn');

    let details = { groom: '', bride: '', date: '', time: '', address: '' };

    function setOpen(open) {
        envelope.classList.toggle('open', open);
        scene.classList.toggle('open', open);
        envelope.setAttribute('aria-expanded', String(open));
        hint.classList.toggle('gone', open);
        downloadBtn.hidden = !open;
    }

    function fillCard(data) {
        details = data;
        $('cardGroom').textContent = data.groom;
        $('cardBride').textContent = data.bride;
        $('cardDate').textContent = data.date;
        $('cardTime').textContent = data.time;
        $('cardAddress').textContent = data.address;
        $('groom').value = data.groom;
        $('bride').value = data.bride;
        $('date').value = data.date;
        $('time').value = data.time;
        $('address').value = data.address;
    }

    function showStage() {
        formPanel.hidden = true;
        stagePanel.hidden = false;
        setOpen(false);
        fitEnvelope();
    }

    function shareUrl(data) {
        const params = new URLSearchParams({
            g: data.groom, b: data.bride, d: data.date, t: data.time, a: data.address
        });
        const url = new URL(window.location.href);
        url.search = params.toString();
        try { window.history.replaceState(null, '', url.toString()); } catch (e) { /* file:// */ }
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
        fillCard(data);
        shareUrl(data);
        showStage();
        envelope.focus({ preventScroll: true });
    });

    // Shared link: open the invitation directly with the sender's details.
    const shared = new URLSearchParams(window.location.search);
    if (shared.has('g') && shared.has('b') && shared.has('d') && shared.has('t') && shared.has('a')) {
        fillCard({
            groom: shared.get('g'), bride: shared.get('b'), date: shared.get('d'),
            time: shared.get('t'), address: shared.get('a')
        });
        showStage();
    }

    function toggleEnvelope() {
        setOpen(!scene.classList.contains('open'));
    }
    envelope.addEventListener('click', toggleEnvelope);
    envelope.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleEnvelope();
        }
    });

    $('editBtn').addEventListener('click', () => {
        setOpen(false);
        stagePanel.hidden = true;
        formPanel.hidden = false;
        $('groom').focus();
    });

    /* ---------- Downloadable PNG of the invitation card ---------- */
    function wrapLines(ctx, text, maxWidth) {
        const words = String(text || '').split(/\s+/);
        const lines = [];
        let line = '';
        for (const word of words) {
            const test = line ? line + ' ' + word : word;
            if (ctx.measureText(test).width > maxWidth && line) {
                lines.push(line);
                line = word;
            } else {
                line = test;
            }
        }
        if (line) lines.push(line);
        return lines.length ? lines : [''];
    }

    function drawCorner(ctx, x, y, flipX, flipY) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(flipX, flipY);
        ctx.strokeStyle = '#f9e3ac';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 66);
        ctx.lineTo(0, 22);
        ctx.quadraticCurveTo(0, 0, 22, 0);
        ctx.lineTo(66, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(12, 54);
        ctx.lineTo(12, 24);
        ctx.quadraticCurveTo(12, 12, 24, 12);
        ctx.lineTo(54, 12);
        ctx.stroke();
        ctx.restore();
    }

    function downloadCard() {
        const W = 940, H = 904;
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const c = canvas.getContext('2d');
        const serif = 'Georgia, "Times New Roman", "Noto Serif Devanagari", "Nirmala UI", serif';

        const bg = c.createLinearGradient(0, 0, W * 0.3, H);
        bg.addColorStop(0, '#8b152c');
        bg.addColorStop(0.55, '#680e21');
        bg.addColorStop(1, '#4a0817');
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);

        // Double gold border and corner flourishes
        c.strokeStyle = '#e8c072';
        c.lineWidth = 5;
        c.strokeRect(14, 14, W - 28, H - 28);
        c.strokeStyle = 'rgba(232, 192, 114, 0.6)';
        c.lineWidth = 2;
        c.strokeRect(32, 32, W - 64, H - 64);
        drawCorner(c, 40, 40, 1, 1);
        drawCorner(c, W - 40, 40, -1, 1);
        drawCorner(c, 40, H - 40, 1, -1);
        drawCorner(c, W - 40, H - 40, -1, -1);

        c.textAlign = 'center';
        c.textBaseline = 'middle';

        // Lotus mandala crest
        const cx = W / 2, cy = 104, R = 52;
        c.strokeStyle = '#f9e3ac';
        c.lineWidth = 1.6;
        c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.arc(cx, cy, R - 5, 0, Math.PI * 2); c.stroke();
        for (let i = 0; i < 12; i++) {
            c.save();
            c.translate(cx, cy);
            c.rotate(i * Math.PI * 2 / 12);
            c.beginPath();
            c.moveTo(0, 0);
            c.bezierCurveTo(-9, -16, -7, -34, 0, -46);
            c.bezierCurveTo(7, -34, 9, -16, 0, 0);
            c.stroke();
            c.restore();
        }
        c.beginPath(); c.arc(cx, cy, 11, 0, Math.PI * 2); c.stroke();

        c.fillStyle = '#f9e3ac';
        c.font = '56px ' + serif;
        c.fillText('शुभ विवाह', cx, 198);
        c.font = '16px ' + serif;
        c.fillStyle = '#e8c072';
        c.fillText('S H U B H   V I V A H', cx, 236);

        c.strokeStyle = 'rgba(232, 192, 114, 0.8)';
        c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(cx - 120, 264); c.lineTo(cx - 22, 264); c.moveTo(cx + 22, 264); c.lineTo(cx + 120, 264); c.stroke();
        c.fillStyle = '#e8c072';
        c.font = '18px ' + serif;
        c.fillText('✦', cx, 264);

        c.fillStyle = 'rgba(255, 245, 228, 0.85)';
        c.font = 'italic 20px ' + serif;
        c.fillText('With the blessings of our families', cx, 302);

        // Couple names (exact entered values)
        const names = details.groom + '  &  ' + details.bride;
        c.fillStyle = '#f9e3ac';
        c.font = '40px ' + serif;
        const nameLines = wrapLines(c, names, W - 130);
        nameLines.forEach((line, i) => c.fillText(line, cx, 356 + i * 48));

        const afterNames = 356 + (nameLines.length - 1) * 48 + 46;
        c.fillStyle = 'rgba(255, 245, 228, 0.85)';
        c.font = '19px ' + serif;
        c.fillText('request the honour of your presence', cx, afterNames);
        c.fillText('at their marriage ceremony', cx, afterNames + 27);

        const ruleY = afterNames + 62;
        c.strokeStyle = 'rgba(232, 192, 114, 0.45)';
        c.beginPath(); c.moveTo(90, ruleY); c.lineTo(W - 90, ruleY); c.stroke();

        // Date & time
        c.fillStyle = '#e8c072';
        c.font = '15px ' + serif;
        c.fillText('मिति · DATE', W * 0.29, ruleY + 30);
        c.fillText('समय · TIME', W * 0.71, ruleY + 30);
        c.fillStyle = '#fff5e4';
        c.font = '23px ' + serif;
        wrapLines(c, details.date, W * 0.4).forEach((line, i) => c.fillText(line, W * 0.29, ruleY + 62 + i * 28));
        wrapLines(c, details.time, W * 0.4).forEach((line, i) => c.fillText(line, W * 0.71, ruleY + 62 + i * 28));

        const ruleY2 = ruleY + 118;
        c.strokeStyle = 'rgba(232, 192, 114, 0.45)';
        c.beginPath(); c.moveTo(90, ruleY2); c.lineTo(W - 90, ruleY2); c.stroke();

        c.fillStyle = '#e8c072';
        c.font = '15px ' + serif;
        c.fillText('स्थान · VENUE', cx, ruleY2 + 30);
        c.fillStyle = '#fff5e4';
        c.font = '23px ' + serif;
        wrapLines(c, details.address, W - 160).forEach((line, i) => c.fillText(line, cx, ruleY2 + 62 + i * 30));

        c.fillStyle = 'rgba(249, 227, 172, 0.85)';
        c.font = 'italic 18px ' + serif;
        c.fillText('Your gracious presence is our greatest blessing', cx, H - 62);

        const slug = (details.groom + '-' + details.bride).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'wedding';
        canvas.toBlob(blob => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = slug + '-invitation.png';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
        }, 'image/png');
    }

    downloadBtn.addEventListener('click', downloadCard);
})();
