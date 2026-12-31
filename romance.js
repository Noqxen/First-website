// Romantic layer for the pink heart theme:
//  - a hearts trail that follows the cursor (and swipes up on phones)
//  - the chosen song (Kasari - Yabesh Thapa) fading in slowly instead of starting abruptly
(() => {
    'use strict';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const coarsePointer = window.matchMedia('(pointer: coarse)');
    const musicBtn = document.getElementById('musicToggle');

    /* ---------------- Hearts trail (desktop + touch) ---------------- */

    let trailEnabled = false;
    let lastX = -999, lastY = -999, lastTrailAt = 0;
    let lastTouchX = -999, lastTouchY = -999, lastTouchAt = 0;
    const trailColors = ['#e11d74', '#f43f8e', '#fb7185', '#f472b6', '#be185d'];
    const MAX_TRAIL_DESKTOP = 44;
    const MAX_TRAIL_TOUCH = 14; // keep phones smooth

    function trailActive() {
        return trailEnabled && !reducedMotion.matches;
    }

    function spawnTrailHeart(x, y, big, isTouch) {
        const hearts = document.querySelectorAll('.heart-trail');
        const limit = isTouch ? MAX_TRAIL_TOUCH : MAX_TRAIL_DESKTOP;
        if (hearts.length >= limit) hearts[0].remove();

        const heart = document.createElement('span');
        heart.className = 'heart-trail';
        heart.textContent = Math.random() < 0.22 ? '♡' : '♥';
        heart.style.left = x + 'px';
        // Lift touch hearts above the fingertip so the finger doesn't cover them.
        heart.style.top = (isTouch ? y - 34 : y) + 'px';
        heart.style.color = trailColors[Math.floor(Math.random() * trailColors.length)];
        heart.style.setProperty('--size', (isTouch
            ? (big ? 1.35 : 0.95 + Math.random() * 0.4)
            : (big ? 1.1 : 0.65 + Math.random() * 0.6)).toFixed(2) + 'rem');
        heart.style.setProperty('--drift', Math.round(Math.random() * (isTouch ? 28 : 44) - (isTouch ? 14 : 22)) + 'px');
        heart.style.setProperty('--tilt', Math.round(Math.random() * 34 - 17) + 'deg');
        document.body.appendChild(heart);
        heart.addEventListener('animationend', () => heart.remove(), { once: true });
        setTimeout(() => heart.remove(), 1600);
    }

    function onPointerMove(e) {
        if (e.pointerType !== 'mouse' || !trailActive() || !finePointer.matches) return;
        const now = performance.now();
        if (now - lastTrailAt < 48) return;
        if (Math.hypot(e.clientX - lastX, e.clientY - lastY) < 16) return;
        lastX = e.clientX;
        lastY = e.clientY;
        lastTrailAt = now;
        spawnTrailHeart(e.clientX, e.clientY, false, false);
    }

    function onPointerDown(e) {
        if (e.pointerType !== 'mouse' || !trailActive() || !finePointer.matches) return;
        for (let i = 0; i < 3; i++) {
            spawnTrailHeart(
                e.clientX + (Math.random() * 26 - 13),
                e.clientY + (Math.random() * 26 - 13),
                i === 0,
                false
            );
        }
    }

    function onTouchStart(e) {
        if (!trailActive() || !coarsePointer.matches || !e.touches.length) return;
        const t = e.touches[0];
        lastTouchX = t.clientX;
        lastTouchY = t.clientY;
        lastTouchAt = performance.now();
        spawnTrailHeart(t.clientX, t.clientY, true, true);
    }

    function onTouchMove(e) {
        if (!trailActive() || !coarsePointer.matches || !e.touches.length) return;
        const t = e.touches[0];
        const now = performance.now();
        const dx = t.clientX - lastTouchX;
        const dy = t.clientY - lastTouchY;
        // Throttle gently so scrolling stays smooth on phones.
        if (now - lastTouchAt < 115) return;
        if (Math.hypot(dx, dy) < 28) return;
        lastTouchX = t.clientX;
        lastTouchY = t.clientY;
        lastTouchAt = now;
        // Strongest on upward swipes, occasional hearts on other directions.
        if (dy < -4 || Math.random() < 0.3) {
            spawnTrailHeart(t.clientX, t.clientY, false, true);
        }
    }

    function setTrail(active) {
        trailEnabled = active && !reducedMotion.matches;
        if (!trailEnabled) {
            document.querySelectorAll('.heart-trail').forEach(el => el.remove());
        }
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    reducedMotion.addEventListener('change', () => setTrail(trailEnabled));

    /* ---------------- The chosen song, faded in slowly ---------------- */

    // Official 30-second preview of the chosen track ("Kasari" by Yabesh Thapa),
    // routed through a Web Audio GainNode so its volume can genuinely swell.
    const SONG_PREVIEW = 'https://p.scdn.co/mp3-preview/750f595fd70b32f049e5da0f7de20a7f426acb24';
    const FADE_IN_SECONDS = 9;
    const FADE_OUT_SECONDS = 1.4;
    const TARGET_VOLUME = 0.95;

    let ctx = null;
    let gain = null;
    let audio = null;
    let playing = false;
    let userMuted = false;
    let fadeTimer = null;

    function buildAudio() {
        if (audio) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audio = document.createElement('audio');
        audio.crossOrigin = 'anonymous';
        audio.loop = true;
        audio.preload = 'none';
        audio.src = SONG_PREVIEW;

        ctx = new AC();
        gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        const source = ctx.createMediaElementSource(audio);
        source.connect(gain);
        gain.connect(ctx.destination);
    }

    function updateMusicButton() {
        if (!musicBtn) return;
        const on = playing && !userMuted;
        musicBtn.setAttribute('aria-pressed', String(on));
        musicBtn.setAttribute('aria-label', on ? 'Pause romantic music' : 'Play romantic music');
        musicBtn.title = on ? 'Pause romantic music' : 'Play romantic music';
    }

    function startMusic(fadeSeconds) {
        if (userMuted) return;
        buildAudio();
        if (!audio || !gain) return;
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        clearTimeout(fadeTimer);

        const now = ctx.currentTime;
        const fade = fadeSeconds === undefined ? FADE_IN_SECONDS : fadeSeconds;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(TARGET_VOLUME, now + fade);

        audio.play().catch(() => {});
        playing = true;
        updateMusicButton();
    }

    function stopMusic() {
        if (!playing || !gain || !audio) return;
        playing = false;
        clearTimeout(fadeTimer);
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + FADE_OUT_SECONDS);
        fadeTimer = setTimeout(() => {
            if (!playing) audio.pause();
        }, FADE_OUT_SECONDS * 1000 + 80);
        updateMusicButton();
    }

    if (musicBtn) {
        musicBtn.addEventListener('click', () => {
            if (userMuted || !playing) {
                userMuted = false;
                startMusic(4);
            } else {
                userMuted = true;
                stopMusic();
            }
        });
    }

    let waitingForGesture = false;
    function onFirstGesture(e) {
        if (!waitingForGesture) return;
        if (e && e.target && e.target.closest && e.target.closest('#musicToggle')) return;
        waitingForGesture = false;
        window.removeEventListener('pointerdown', onFirstGesture);
        window.removeEventListener('keydown', onFirstGesture);
        window.removeEventListener('touchstart', onFirstGesture);
        startMusic();
    }

    window.addEventListener('owner-mode-change', (e) => {
        const active = !!(e.detail && e.detail.active);
        setTrail(active);
        if (active) {
            if (e.detail.animate) {
                waitingForGesture = false;
                startMusic();
            } else if (!playing && !userMuted) {
                waitingForGesture = true;
                window.addEventListener('pointerdown', onFirstGesture, { once: true });
                window.addEventListener('keydown', onFirstGesture, { once: true });
                window.addEventListener('touchstart', onFirstGesture, { once: true });
            }
        } else {
            waitingForGesture = false;
            stopMusic();
        }
    });

    // Returning visitor already in pink mode: no autoplay until they interact.
    const startInPink = document.body.classList.contains('owner-mode');
    setTrail(startInPink);
    updateMusicButton();
    if (startInPink) {
        waitingForGesture = true;
        window.addEventListener('pointerdown', onFirstGesture, { once: true });
        window.addEventListener('keydown', onFirstGesture, { once: true });
        window.addEventListener('touchstart', onFirstGesture, { once: true });
    }
})();
