(() => {
    'use strict';

    const CHAPTERS = [
        {
            number: 1,
            title: 'Introduction to Computer System',
            status: 'ready',
            badge: '12 Slides',
            description: 'Simple overview of what a computer is, its characteristics, uses, history, generations, types, and mobile computers.',
            topics: [
                '1.1 Introduction to Computers',
                '1.2 Characteristics of Computers',
                '1.3 Applications of Computers',
                '1.4 History of Computers',
                '1.5 Generations of Computers',
                '1.6 Classifications of Computers',
                '1.7 Mobile Computers'
            ],
            href: 'chapter-1/',
            pptx: 'chapter-1/Chapter-1-Introduction-to-Computer-System.pptx'
        },
        { number: 2, title: 'Chapter 2', status: 'upcoming', badge: 'Coming soon', description: 'Slides for Chapter 2 will be added in the chapter-2 folder.' },
        { number: 3, title: 'Chapter 3', status: 'upcoming', badge: 'Coming soon', description: 'Slides for Chapter 3 will be added in the chapter-3 folder.' },
        { number: 4, title: 'Chapter 4', status: 'upcoming', badge: 'Coming soon', description: 'Slides for Chapter 4 will be added in the chapter-4 folder.' },
        { number: 5, title: 'Chapter 5', status: 'upcoming', badge: 'Coming soon', description: 'Slides for Chapter 5 will be added in the chapter-5 folder.' },
        { number: 6, title: 'Chapter 6', status: 'upcoming', badge: 'Coming soon', description: 'Slides for Chapter 6 will be added in the chapter-6 folder.' },
        { number: 7, title: 'Chapter 7', status: 'upcoming', badge: 'Coming soon', description: 'Slides for Chapter 7 will be added in the chapter-7 folder.' },
        { number: 8, title: 'Chapter 8', status: 'upcoming', badge: 'Coming soon', description: 'Slides for Chapter 8 will be added in the chapter-8 folder.' },
        { number: 9, title: 'Chapter 9', status: 'upcoming', badge: 'Coming soon', description: 'Slides for Chapter 9 will be added in the chapter-9 folder.' },
        { number: 10, title: 'Chapter 10', status: 'upcoming', badge: 'Coming soon', description: 'Slides for Chapter 10 will be added in the chapter-10 folder.' },
        { number: 11, title: 'Chapter 11', status: 'upcoming', badge: 'Coming soon', description: 'Slides for Chapter 11 will be added in the chapter-11 folder.' },
        { number: 12, title: 'Chapter 12', status: 'upcoming', badge: 'Coming soon', description: 'Slides for Chapter 12 will be added in the chapter-12 folder.' },
        { number: 13, title: 'Chapter 13', status: 'upcoming', badge: 'Coming soon', description: 'Slides for Chapter 13 will be added in the chapter-13 folder.' }
    ];

    const grid = document.getElementById('chaptersGrid');
    const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));

    function svgArrow() {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', '15');
        svg.setAttribute('height', '15');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2.2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M5 12h14M13 6l6 6-6 6');
        svg.appendChild(path);
        return svg;
    }

    function svgDownload() {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', '15');
        svg.setAttribute('height', '15');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2.1');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2');
        svg.appendChild(path);
        return svg;
    }

    function buildCard(ch) {
        const card = document.createElement('article');
        card.className = 'chapter-card ' + (ch.status === 'ready' ? 'is-ready' : 'is-upcoming');
        card.dataset.status = ch.status;

        const top = document.createElement('div');
        top.className = 'chapter-top';

        const num = document.createElement('span');
        num.className = 'chapter-num';
        num.textContent = 'Chapter ' + String(ch.number).padStart(2, '0');

        const badge = document.createElement('span');
        badge.className = 'status-badge ' + ch.status;
        badge.textContent = ch.badge;

        top.append(num, badge);
        card.appendChild(top);

        const h2 = document.createElement('h2');
        h2.textContent = ch.title;
        card.appendChild(h2);

        const desc = document.createElement('p');
        desc.className = 'chapter-desc';
        desc.textContent = ch.description;
        card.appendChild(desc);

        if (Array.isArray(ch.topics) && ch.topics.length) {
            const ul = document.createElement('ul');
            ul.className = 'topic-list';
            ch.topics.forEach((topic) => {
                const li = document.createElement('li');
                li.textContent = topic;
                ul.appendChild(li);
            });
            card.appendChild(ul);
        }

        const actions = document.createElement('div');
        actions.className = 'chapter-actions';

        if (ch.status === 'ready') {
            const openBtn = document.createElement('a');
            openBtn.href = ch.href;
            openBtn.className = 'btn-primary';
            const span = document.createElement('span');
            span.textContent = 'Open Slides';
            openBtn.append(span, svgArrow());
            actions.appendChild(openBtn);

            if (ch.pptx) {
                const dlBtn = document.createElement('a');
                dlBtn.href = ch.pptx;
                dlBtn.className = 'btn-secondary';
                dlBtn.setAttribute('download', '');
                const dlSpan = document.createElement('span');
                dlSpan.textContent = 'PPTX';
                dlBtn.append(svgDownload(), dlSpan);
                actions.appendChild(dlBtn);
            }
        } else {
            const waitSpan = document.createElement('span');
            waitSpan.className = 'btn-disabled';
            waitSpan.setAttribute('aria-disabled', 'true');
            waitSpan.textContent = 'Slides not uploaded yet';
            actions.appendChild(waitSpan);
        }

        card.appendChild(actions);
        return card;
    }

    if (grid) {
        grid.replaceChildren();
        CHAPTERS.forEach((ch) => grid.appendChild(buildCard(ch)));
    }

    filterButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;
            filterButtons.forEach((b) => {
                const active = b === btn;
                b.classList.toggle('is-active', active);
                b.setAttribute('aria-selected', String(active));
            });

            if (!grid) return;
            grid.querySelectorAll('.chapter-card').forEach((card) => {
                const show = filter === 'all' || card.dataset.status === filter;
                card.hidden = !show;
            });
        });
    });
})();
