document.addEventListener('DOMContentLoaded', () => {
    const pageLoadedAt = Date.now();

    document.querySelectorAll('nav ul li a, #heroCta').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();

            document.querySelector(this.getAttribute('href')).scrollIntoView({
                behavior: 'smooth'
            });
        });
    });

    const sections = document.querySelectorAll('section');

    const observerOptions = {
        root: null, // viewport
        rootMargin: '0px',
        threshold: 0.1
    };

    const sectionObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                entry.target.style.opacity = 1;
                entry.target.style.transform = 'translateY(0)';
                entry.target.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    sections.forEach(section => {

        if (section.id !== 'home') {
            section.style.opacity = 0;
            section.style.transform = 'translateY(20px)';
            sectionObserver.observe(section);
        }
    });

    const typewriterTextElement = document.getElementById('typewriter-text');
    const roles = ["Web Developer", "Coder", "Student", "Problem Solver"];
    let roleIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    let typewriterStopped = false;

    function typeWriter() {
        if (document.body.classList.contains('owner-mode')) {
            typewriterStopped = true;
            return;
        }
        const currentRole = roles[roleIndex];
        if (isDeleting) {
            typewriterTextElement.textContent = currentRole.substring(0, charIndex - 1);
            charIndex--;
        } else {
            typewriterTextElement.textContent = currentRole.substring(0, charIndex + 1);
            charIndex++;
        }

        let typeSpeed = 100; // Typing speed
        if (isDeleting) {
            typeSpeed /= 3; // Deleting faster
        }

        if (!isDeleting && charIndex === currentRole.length) {
            typeSpeed = 1500;
            isDeleting = true;
        } else if (isDeleting && charIndex === 0) {
            isDeleting = false;
            roleIndex = (roleIndex + 1) % roles.length;
            typeSpeed = 500;
        }

        setTimeout(typeWriter, typeSpeed);
    }

    window.restartTypewriter = () => {
        if (typewriterStopped && typewriterTextElement) {
            typewriterStopped = false;
            roleIndex = 0;
            charIndex = 0;
            isDeleting = false;
            setTimeout(typeWriter, 300);
        }
    };

    if (typewriterTextElement && !document.body.classList.contains('owner-mode')) {
        setTimeout(typeWriter, 1000);
    }

    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');

    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => {
            navLinks.classList.toggle('nav-active');
            hamburger.classList.toggle('active');
        });

        document.addEventListener('click', (e) => {
            if (!hamburger.contains(e.target) && !navLinks.contains(e.target)) {
                if (navLinks.classList.contains('nav-active')) {
                    navLinks.classList.remove('nav-active');
                    hamburger.classList.remove('active');
                }
            }
        });

        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                if (navLinks.classList.contains('nav-active')) {
                    navLinks.classList.remove('nav-active');
                    hamburger.classList.remove('active');
                }
            });
        });
    }

    const contactForm = document.querySelector('.contact-form');
    const sendButton = contactForm && contactForm.querySelector('button[type="submit"]');

    if (contactForm && sendButton) {
        const contactFields = Array.from(contactForm.querySelectorAll('input[required], textarea[required]'));

        const updateSendButton = () => {
            const allFilled = contactFields.every(field => field.value.trim() !== '');
            sendButton.disabled = !allFilled || !contactForm.checkValidity();
        };

        contactFields.forEach(field => {
            field.addEventListener('input', updateSendButton);
            field.addEventListener('change', updateSendButton);
        });
        updateSendButton();

        // Bot guard: reject instant submissions and filled honeypots.
        contactForm.addEventListener('submit', (e) => {
            const honeypot = contactForm.querySelector('.honeypot');
            if ((honeypot && honeypot.value) || Date.now() - pageLoadedAt < 1500) {
                e.preventDefault();
            }
        });
    }

    const header = document.querySelector('header');
    const progressBar = document.querySelector('.scroll-progress');
    let lastScrollY = window.scrollY;
    let scrollTicking = false;

    function onScroll() {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;

        if (progressBar) {
            progressBar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
        }

        if (header) {
            if (y > lastScrollY && y > 80) {
                header.classList.add('hide');
                if (navLinks && hamburger) {
                    navLinks.classList.remove('nav-active');
                    hamburger.classList.remove('active');
                }
            } else if (y < lastScrollY) {
                header.classList.remove('hide');
            }
        }

        lastScrollY = y;
        scrollTicking = false;
    }

    window.addEventListener('scroll', () => {
        if (!scrollTicking) {
            requestAnimationFrame(onScroll);
            scrollTicking = true;
        }
    }, { passive: true });

    onScroll();
});
