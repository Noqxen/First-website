(() => {
    'use strict';

    const slides = Array.from(document.querySelectorAll('.slide'));
    const counter = document.getElementById('slideCounter');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const dotsWrap = document.getElementById('dots');
    const gridBtn = document.getElementById('gridBtn');
    const fullscreenBtn = document.getElementById('fullscreenBtn');
    const overviewModal = document.getElementById('overviewModal');
    const overviewGrid = document.getElementById('overviewGrid');
    const closeOverviewBtn = document.getElementById('closeOverviewBtn');
    const deck = document.getElementById('deck');

    if (!slides.length) return;

    let current = 0;

    function buildDots() {
        if (!dotsWrap) return;
        dotsWrap.replaceChildren();
        slides.forEach((slide, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'dot';
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-label', 'Go to slide ' + (idx + 1));
            btn.addEventListener('click', () => goTo(idx));
            dotsWrap.appendChild(btn);
        });
    }

    function buildOverview() {
        if (!overviewGrid) return;
        overviewGrid.replaceChildren();
        slides.forEach((slide, idx) => {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'overview-item';

            const num = document.createElement('span');
            num.textContent = 'Slide ' + (idx + 1);

            const title = document.createElement('strong');
            title.textContent = slide.dataset.title || ('Slide ' + (idx + 1));

            item.append(num, title);
            item.addEventListener('click', () => {
                goTo(idx);
                closeOverview();
            });
            overviewGrid.appendChild(item);
        });
    }

    function goTo(index) {
        current = Math.max(0, Math.min(slides.length - 1, index));

        slides.forEach((s, idx) => {
            s.classList.toggle('is-active', idx === current);
        });

        if (counter) {
            counter.textContent = (current + 1) + ' / ' + slides.length;
        }
        if (prevBtn) prevBtn.disabled = current === 0;
        if (nextBtn) nextBtn.disabled = current === slides.length - 1;

        if (dotsWrap) {
            Array.from(dotsWrap.children).forEach((dot, idx) => {
                dot.classList.toggle('is-active', idx === current);
                dot.setAttribute('aria-selected', String(idx === current));
            });
        }

        if (overviewGrid) {
            Array.from(overviewGrid.children).forEach((item, idx) => {
                item.classList.toggle('is-active', idx === current);
            });
        }

        try {
            history.replaceState(null, '', '#slide-' + (current + 1));
        } catch {}
    }

    function openOverview() {
        if (!overviewModal) return;
        overviewModal.hidden = false;
    }

    function closeOverview() {
        if (!overviewModal) return;
        overviewModal.hidden = true;
    }

    function toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
        } else {
            document.exitFullscreen().catch(() => {});
        }
    }

    if (prevBtn) prevBtn.addEventListener('click', () => goTo(current - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => goTo(current + 1));
    if (gridBtn) gridBtn.addEventListener('click', openOverview);
    if (closeOverviewBtn) closeOverviewBtn.addEventListener('click', closeOverview);
    if (fullscreenBtn) fullscreenBtn.addEventListener('click', toggleFullscreen);

    if (overviewModal) {
        overviewModal.addEventListener('click', (e) => {
            if (e.target === overviewModal) closeOverview();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (overviewModal && !overviewModal.hidden) {
            if (e.key === 'Escape') closeOverview();
            return;
        }
        if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
            e.preventDefault();
            goTo(current + 1);
        } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
            e.preventDefault();
            goTo(current - 1);
        } else if (e.key === 'Home') {
            e.preventDefault();
            goTo(0);
        } else if (e.key === 'End') {
            e.preventDefault();
            goTo(slides.length - 1);
        } else if (e.key.toLowerCase() === 'g') {
            openOverview();
        } else if (e.key.toLowerCase() === 'f') {
            toggleFullscreen();
        }
    });

    // Touch swipe support
    if (deck) {
        let touchX = 0;
        deck.addEventListener('touchstart', (e) => {
            touchX = e.changedTouches[0].clientX;
        }, { passive: true });

        deck.addEventListener('touchend', (e) => {
            const dx = e.changedTouches[0].clientX - touchX;
            if (Math.abs(dx) > 48) {
                if (dx < 0) goTo(current + 1);
                else goTo(current - 1);
            }
        }, { passive: true });
    }

    buildDots();
    buildOverview();

    const hashMatch = location.hash.match(/^#slide-(\d+)$/);
    const initial = hashMatch ? parseInt(hashMatch[1], 10) - 1 : 0;
    goTo(initial);
})();
