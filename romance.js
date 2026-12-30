// Romantic layer for the pink heart theme:
//  - a hearts trail that follows the cursor
//  - a soft, original melody whose volume fades in slowly instead of starting abruptly
// Everything is synthesized with Web Audio (no external media, fully CSP-safe).
(() => {
    'use strict';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const musicBtn = document.getElementById('musicToggle');

    /* ---------------- Cursor hearts trail ---------------- */

    let trailEnabled = false;
    let lastX = -999, lastY = -999, lastTrailAt = 0;
    const trailColors = ['#e11d74', '#f43f8e', '#fb7185', '#f472b6', '#be185d'];
    const MAX_TRAIL = 44;

    function spawnTrailHeart(x, y, big) {
        const hearts = document.querySelectorAll('.heart-trail');
        if (hearts.length >= MAX_TRAIL) hearts[0].remove();

        const heart = document.createElement('span');
        heart.className = 'heart-trail';
        heart.textContent = Math.random() < 0.22 ? '♡' : '♥';
        heart.style.left = x + 'px';
        heart.style.top = y + 'px';
        heart.style.color = trailColors[Math.floor(Math.random() * trailColors.length)];
        heart.style.setProperty('--size', (big ? 1.1 : 0.65 + Math.random() * 0.6).toFixed(2) + 'rem');
        heart.style.setProperty('--drift', Math.round(Math.random() * 44 - 22) + 'px');
        heart.style.setProperty('--tilt', Math.round(Math.random() * 34 - 17) + 'deg');
        document.body.appendChild(heart);
        heart.addEventListener('animationend', () => heart.remove(), { once: true });
        setTimeout(() => heart.remove(), 1600);
    }

    function onPointerMove(e) {
        if (!trailEnabled || !finePointer.matches || reducedMotion.matches) return;
        const now = performance.now();
        if (now - lastTrailAt < 48) return;
        if (Math.hypot(e.clientX - lastX, e.clientY - lastY) < 16) return;
        lastX = e.clientX;
        lastY = e.clientY;
        lastTrailAt = now;
        spawnTrailHeart(e.clientX, e.clientY, false);
    }

    function onPointerDown(e) {
        if (!trailEnabled || !finePointer.matches || reducedMotion.matches) return;
        for (let i = 0; i < 3; i++) {
            spawnTrailHeart(
                e.clientX + (Math.random() * 26 - 13),
                e.clientY + (Math.random() * 26 - 13),
                i === 0
            );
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
    reducedMotion.addEventListener('change', () => setTrail(trailEnabled));

    /* ---------------- Slowly fading romantic music ---------------- */

    const FADE_IN_SECONDS = 9;   // gentle, noticeable swell instead of a sudden start
    const FADE_OUT_SECONDS = 1.6;
    const TARGET_VOLUME = 0.18;
    const STEP_SECONDS = 0.38;

    // Cmaj7 -> Am7 -> Fmaj7 -> G6, arpeggiated like a soft music box.
    const CHORDS = [
        [60, 64, 67, 71],
        [57, 60, 64, 67],
        [53, 57, 60, 64],
        [55, 59, 62, 64]
    ];
    const PATTERN = [0, 1, 2, 3, 2, 1, 3, 2];
    const MELODY = [76, null, 79, null, 76, 72, 74, null,
                    76, null, 72, null, 69, 72, 71, null,
                    72, null, 76, null, 77, 76, 72, null,
                    74, null, 71, null, 67, 71, 74, null];

    const midiToFreq = n => 440 * Math.pow(2, (n - 69) / 12);

    let ctx = null;
    let master = null;
    let inputNode = null;
    let timer = null;
    let nextStepTime = 0;
    let step = 0;
    let playing = false;
    let userMuted = false;

    function buildGraph() {
        if (ctx) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();

        master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, ctx.currentTime);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 2200;
        filter.Q.value = 0.4;

        const delay = ctx.createDelay(1);
        delay.delayTime.value = 0.32;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.22;
        const wet = ctx.createGain();
        wet.gain.value = 0.24;

        filter.connect(master);
        filter.connect(delay);
        delay.connect(feedback);
        feedback.connect(delay);
        delay.connect(wet);
        wet.connect(master);
        master.connect(ctx.destination);

        inputNode = filter;
    }

    function playNote(midi, when, duration, volume, type) {
        const freq = midiToFreq(midi);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, when);
        env.gain.linearRampToValueAtTime(volume, when + 0.035);
        env.gain.exponentialRampToValueAtTime(0.0001, when + duration);
        env.connect(inputNode);

        const osc = ctx.createOscillator();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, when);
        osc.connect(env);
        osc.start(when);
        osc.stop(when + duration + 0.04);

        // A quiet octave harmonic gives the notes a soft bell-like shimmer.
        const overtone = ctx.createOscillator();
        const overEnv = ctx.createGain();
        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(freq * 2, when);
        overEnv.gain.setValueAtTime(0.0001, when);
        overEnv.gain.linearRampToValueAtTime(volume * 0.18, when + 0.02);
        overEnv.gain.exponentialRampToValueAtTime(0.0001, when + duration * 0.65);
        overtone.connect(overEnv);
        overEnv.connect(inputNode);
        overtone.start(when);
        overtone.stop(when + duration + 0.04);
    }

    function scheduleStep(index, when) {
        const chord = CHORDS[Math.floor(index / 8) % CHORDS.length];
        const note = chord[PATTERN[index % 8]];
        playNote(note, when, 1.55, 0.22, 'sine');

        if (index % 8 === 0) {
            playNote(chord[0] - 12, when, 2.6, 0.16, 'sine');
        }
        const melody = MELODY[index % MELODY.length];
        if (melody !== null) {
            playNote(melody, when + 0.01, 1.25, 0.1, 'triangle');
        }
    }

    function scheduler() {
        if (!playing || !ctx) return;
        while (nextStepTime < ctx.currentTime + 0.35) {
            scheduleStep(step, nextStepTime);
            nextStepTime += STEP_SECONDS;
            step = (step + 1) % (CHORDS.length * 8);
        }
    }

    function startMusic(fadeSeconds) {
        if (userMuted) return;
        buildGraph();
        if (!ctx) return;
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});

        if (playing) return;
        playing = true;
        const now = ctx.currentTime;
        const fade = fadeSeconds === undefined ? FADE_IN_SECONDS : fadeSeconds;

        // Start at silence and swell slowly to the target volume.
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.exponentialRampToValueAtTime(TARGET_VOLUME, now + fade);

        step = 0;
        nextStepTime = now + 0.12;
        scheduler();
        timer = setInterval(scheduler, 120);
        updateMusicButton();
    }

    function stopMusic(fadeOut) {
        if (!playing || !ctx) return;
        playing = false;
        clearInterval(timer);
        timer = null;
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.exponentialRampToValueAtTime(0.0001, now + (fadeOut === false ? 0.05 : FADE_OUT_SECONDS));
        updateMusicButton();
    }

    function updateMusicButton() {
        if (!musicBtn) return;
        const on = playing && !userMuted;
        musicBtn.setAttribute('aria-pressed', String(on));
        musicBtn.setAttribute('aria-label', on ? 'Pause romantic music' : 'Play romantic music');
        musicBtn.title = on ? 'Pause romantic music' : 'Play romantic music';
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
        // Let the music button's own click handle starting/pausing on its first press.
        if (e && e.target && e.target.closest && e.target.closest('#musicToggle')) return;
        waitingForGesture = false;
        window.removeEventListener('pointerdown', onFirstGesture);
        window.removeEventListener('keydown', onFirstGesture);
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
                // Returning visitor in pink mode: start the gentle swell on first interaction.
                waitingForGesture = true;
                window.addEventListener('pointerdown', onFirstGesture, { once: true });
                window.addEventListener('keydown', onFirstGesture, { once: true });
            }
        } else {
            waitingForGesture = false;
            stopMusic();
        }
    });

    // Reflect the initial state when the page loads with the pink theme already active.
    const startInPink = document.body.classList.contains('owner-mode');
    setTrail(startInPink);
    updateMusicButton();
    if (startInPink) {
        waitingForGesture = true;
        window.addEventListener('pointerdown', onFirstGesture, { once: true });
        window.addEventListener('keydown', onFirstGesture, { once: true });
    }
})();
