/* Floating Spotify player: expands out of the icon, collapses into it during playback.
 * Talks to the Spotify Embed iframe over postMessage so the site's strict CSP
 * (no 'unsafe-eval', no third-party scripts) stays intact.
 */
(() => {
    'use strict';

    // Swap this for your own public playlist URI or open.spotify.com URL.
    const SPOTIFY_ENTITY = 'spotify:playlist:37i9dQZF1DXcBWIGoYBM5M';
    const OWNER_TRACK_URI = 'spotify:track:2rXfg1yLOb8tKgSM7Xj5UH';

    // The Spotify Embed iframe has no native "next track" command, so the compact
    // Next button loads these public tracks one by one.
    const TRACK_QUEUE = [
        { uri: OWNER_TRACK_URI, title: 'Kasari' },
        { uri: 'spotify:track:4cOdK2wGLETKBW3PvgPWqT', title: 'Never Gonna Give You Up' },
        { uri: 'spotify:track:0VjIjW4GlUZAMYd2vXMi3b', title: 'Blinding Lights' },
        { uri: 'spotify:track:3KkXRkHbMCARz0aVfEt68P', title: 'Sunflower' },
        { uri: 'spotify:track:7qiZfU4dY1lWllzX7mPBI3', title: 'Shape of You' },
        { uri: 'spotify:track:2Fxmhks0bxGSBdJ92vM42m', title: 'bad guy' },
        { uri: 'spotify:track:5ChkMS8OtdzJeqyybCc9R5', title: 'Billie Jean' },
        { uri: 'spotify:track:0e7ipj03S05BNilyu5bRzt', title: 'rockstar' },
        { uri: 'spotify:track:1mea3bSkSGXuIRvnydlB5b', title: 'Viva La Vida' }
    ];

    const SPOTIFY_ORIGIN = 'https://open.spotify.com';
    const widget = document.getElementById('spotifyWidget');
    if (!widget) return;

    const icon = document.getElementById('spotifyIcon');
    const panel = document.getElementById('spotifyPanel');
    const panelHint = document.getElementById('spotifyPanelHint');
    const closeBtn = document.getElementById('spotifyClose');
    const embedHost = document.getElementById('spotifyEmbed');
    const controls = document.getElementById('spotifyControls');
    const playPauseBtn = document.getElementById('spotifyPlayPause');
    const nextBtn = document.getElementById('spotifyNext');
    const trackName = document.getElementById('spotifyTrackName');

    const knownTitles = new Map(TRACK_QUEUE.map(t => [t.uri, t.title]));
    const titleCache = new Map();

    let initialEntity = SPOTIFY_ENTITY;
    let iframe = null;
    let iframeReady = false;
    let pendingPlay = false;
    let commandQueue = [];
    let playingURI = '';
    let isPlaying = false;
    let collapseArmed = false;
    let titleToken = 0;
    let collapseTimer = null;
    let popTimer = null;
    let readyFallbackTimer = null;

    function entityToEmbedUrl(entity) {
        const match = /^spotify:(track|album|playlist|episode|show):([A-Za-z0-9]+)$/.exec(entity);
        if (match) return `${SPOTIFY_ORIGIN}/embed/${match[1]}/${match[2]}?utm_source=iframe-api`;
        if (/^https:\/\/open\.spotify\.com\/embed\//.test(entity)) return entity;
        return `${SPOTIFY_ORIGIN}/embed/playlist/37i9dQZF1DXcBWIGoYBM5M?utm_source=iframe-api`;
    }

    function send(command) {
        if (!iframe || !iframe.contentWindow) return;
        if (!iframeReady) {
            commandQueue.push(command);
            return;
        }
        iframe.contentWindow.postMessage(command, SPOTIFY_ORIGIN);
    }

    function onIframeReady() {
        iframeReady = true;
        clearTimeout(readyFallbackTimer);
        send({ command: 'load_complete_ack' });
        const queued = commandQueue;
        commandQueue = [];
        queued.forEach(send);
        if (pendingPlay) {
            pendingPlay = false;
            send({ command: 'play_from_start' });
        }
    }

    function popIcon() {
        widget.classList.remove('is-popping');
        void widget.offsetWidth;
        widget.classList.add('is-popping');
        clearTimeout(popTimer);
        popTimer = setTimeout(() => widget.classList.remove('is-popping'), 550);
    }

    function openPanel() {
        clearTimeout(collapseTimer);
        collapseArmed = false; // manual open should not auto-collapse on the next tick
        widget.classList.add('is-open');
        panel.removeAttribute('inert');
        panel.setAttribute('aria-hidden', 'false');
        icon.setAttribute('aria-expanded', 'true');
        controls.setAttribute('aria-hidden', 'true');
        ensureEmbed();
    }

    function closePanel() {
        clearTimeout(collapseTimer);
        widget.classList.remove('is-open');
        panel.setAttribute('inert', '');
        panel.setAttribute('aria-hidden', 'true');
        icon.setAttribute('aria-expanded', 'false');
        if (widget.classList.contains('has-song')) {
            controls.removeAttribute('aria-hidden');
            popIcon();
        }
    }

    function setPlaying(playing) {
        if (isPlaying === playing) return;
        isPlaying = playing;
        widget.classList.toggle('is-playing', playing);
        playPauseBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    }

    function setTrackTitle(title) {
        trackName.textContent = title || 'Now playing';
        widget.classList.add('has-song');
        if (!widget.classList.contains('is-open')) controls.removeAttribute('aria-hidden');
    }

    // Circuit breaker for optional oEmbed title lookups.
    let oembedFailures = 0;
    let oembedOpenUntil = 0;

    async function updateTrackTitle(uri) {
        const token = ++titleToken;
        if (knownTitles.has(uri)) {
            setTrackTitle(knownTitles.get(uri));
            return;
        }
        if (titleCache.has(uri)) {
            setTrackTitle(titleCache.get(uri));
            return;
        }
        if (Date.now() < oembedOpenUntil) return;
        const match = /^spotify:(track|album|playlist|episode|show):([A-Za-z0-9]+)$/.exec(uri || '');
        if (!match) return;
        try {
            const url = `${SPOTIFY_ORIGIN}/oembed?url=${encodeURIComponent(
                `${SPOTIFY_ORIGIN}/${match[1]}/${match[2]}`
            )}`;
            const res = await fetch(url);
            if (!res.ok) throw new Error('oEmbed unavailable');
            const data = await res.json();
            oembedFailures = 0;
            if (data.title && token === titleToken) {
                titleCache.set(uri, data.title);
                setTrackTitle(data.title);
            }
        } catch {
            oembedFailures++;
            if (oembedFailures >= 3) oembedOpenUntil = Date.now() + 60000;
        }
    }

    function scheduleCollapse() {
        if (!widget.classList.contains('is-open') || collapseTimer) return;
        collapseTimer = setTimeout(() => {
            collapseTimer = null;
            closePanel();
        }, 220);
    }

    function onPlayback(data) {
        const uri = data.playingURI || '';
        const changed = Boolean(uri) && uri !== playingURI;
        const playingNow = !data.isPaused;
        const started = playingNow && (!isPlaying || changed);
        if (changed) {
            playingURI = uri;
            updateTrackTitle(uri);
        }
        if (started) collapseArmed = true;
        setPlaying(playingNow);
        // Once a song actually starts, shrink the UI back into the icon.
        if (started && uri && collapseArmed) {
            collapseArmed = false;
            scheduleCollapse();
        }
    }

    window.addEventListener('message', (event) => {
        if (!iframe || event.origin !== SPOTIFY_ORIGIN || event.source !== iframe.contentWindow) return;
        const msg = event.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'ready') {
            onIframeReady();
        } else if (msg.type === 'playback_update') {
            onPlayback(msg.payload || {});
        } else if (msg.type === 'playback_started') {
            onPlayback({ ...(msg.payload || {}), isPaused: false });
        } else if (msg.type === 'error') {
            panelHint.textContent = 'Playback unavailable right now — try another track';
        }
    });

    function loadEntity(uri, autoplay) {
        iframeReady = false;
        pendingPlay = autoplay;
        commandQueue = [];
        iframe.src = entityToEmbedUrl(uri);
        clearTimeout(readyFallbackTimer);
        readyFallbackTimer = setTimeout(() => {
            if (!iframeReady && iframe && iframe.contentWindow) {
                iframe.contentWindow.postMessage({ command: 'load_complete_ack' }, SPOTIFY_ORIGIN);
                if (pendingPlay) {
                    iframe.contentWindow.postMessage({ command: 'play_from_start' }, SPOTIFY_ORIGIN);
                }
            }
        }, 1500);
    }

    function ensureEmbed(entity, autoplay) {
        if (iframe) return;
        panelHint.textContent = 'Press play — the player tucks into the icon';
        iframe = document.createElement('iframe');
        iframe.title = 'Spotify player';
        iframe.setAttribute('allow', 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture');
        embedHost.replaceChildren(iframe);
        loadEntity(entity || initialEntity, !!autoplay);
    }

    function nextTrack() {
        if (!iframe) {
            openPanel();
            return;
        }
        const idx = TRACK_QUEUE.findIndex(t => t.uri === playingURI);
        const next = TRACK_QUEUE[(idx + 1) % TRACK_QUEUE.length];
        playingURI = next.uri;
        setTrackTitle(next.title);
        setPlaying(true);
        loadEntity(next.uri, true);
    }

    // Owner name entered: make the owner's song the default, but never start it
    // at full volume. romance.js fades in its soft melody instead; Spotify is
    // ready here for whenever the visitor chooses to press play.
    window.addEventListener('owner-mode-change', (e) => {
        if (!e.detail || !e.detail.active) return;
        initialEntity = OWNER_TRACK_URI;
        if (iframe && playingURI !== OWNER_TRACK_URI) {
            loadEntity(OWNER_TRACK_URI, false);
        }
    });

    icon.addEventListener('click', () => {
        if (widget.classList.contains('is-open')) closePanel();
        else openPanel();
    });
    closeBtn.addEventListener('click', closePanel);

    playPauseBtn.addEventListener('click', () => {
        if (!iframe) {
            openPanel();
            return;
        }
        send({ command: isPlaying ? 'pause' : 'resume' });
    });

    nextBtn.addEventListener('click', nextTrack);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && widget.classList.contains('is-open')) closePanel();
    });
})();
