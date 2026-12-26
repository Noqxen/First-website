// Home page behaviour: typewriter line, mobile menu and light/dark switch.
document.addEventListener('DOMContentLoaded', () => {

    // ---------- Typewriter ----------
    const typewriter = document.getElementById('typewriter-text');
    const roles = ['Web Developer', 'Coder', 'Student', 'Problem Solver'];
    let roleIndex = 0;
    let charIndex = 0;
    let deleting = false;

    function type() {
        const role = roles[roleIndex];
        charIndex += deleting ? -1 : 1;
        typewriter.textContent = role.substring(0, charIndex);

        let delay = deleting ? 33 : 100; // typing 100 ms, deleting 3x faster
        if (!deleting && charIndex === role.length) {
            delay = 1500;
            deleting = true;
        } else if (deleting && charIndex === 0) {
            deleting = false;
            roleIndex = (roleIndex + 1) % roles.length;
            delay = 400;
        }
        setTimeout(type, delay);
    }
    if (typewriter) setTimeout(type, 600);

    // ---------- Mobile menu ----------
    const menuToggle = document.getElementById('menuToggle');
    const mobileNav = document.getElementById('mobileNav');

    function setMenu(open) {
        mobileNav.hidden = !open;
        menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    if (menuToggle && mobileNav) {
        menuToggle.addEventListener('click', () => setMenu(mobileNav.hidden));
        mobileNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    }

    // ---------- Light / dark switch ----------
    const themeToggle = document.getElementById('themeToggle');
    const moon = document.getElementById('iconMoon');
    const sun = document.getElementById('iconSun');

    function isDark() {
        const set = document.documentElement.getAttribute('data-theme');
        if (set) return set === 'dark';
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    function paintToggle() {
        const dark = isDark();
        moon.hidden = dark;
        sun.hidden = !dark;
        themeToggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }
    if (themeToggle && moon && sun) {
        paintToggle();
        themeToggle.addEventListener('click', () => {
            const next = isDark() ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            try { localStorage.setItem('theme', next); } catch (e) { /* ignore */ }
            paintToggle();
        });
    }
});
