# Index of Work — Design System

Brand voice, tokens, and motion rules for this edition of Pukar Poudel's portfolio.
Built as a self-contained editorial page: no external fonts, libraries, images, or tracking.

## Direction

- **Character:** austere, typographic, deliberate.
- **World:** a letterpress studio and engineering notebook — paper, ink, registration marks, hairline rules.
- **One bright moment:** the interactive registration plate in the frontispiece and the scroll-set statement poster. Navigation, buttons, and labels stay quiet.
- **Signature:** monospace marginalia (`00`–`04`, `X 160 · Y 160`) and printed crop marks at the poster corners.

## Voice

Plain, specific, first person. No hype words, no exclamation marks, no invented metrics or testimonials. Short labels in sentence case.

## Token layers

`styles.css` follows primitive → semantic → component:

| Primitive | Semantic (paper) | Semantic (ink) | Use |
|---|---|---|---|
| `--p-paper-100` / `--p-ink-dark-950` | `--paper` | `--paper` | Page ground |
| `--p-paper-50` / `--p-ink-dark-850` | `--surface` | `--surface` | Raised panels, poster, colophon |
| `--p-ink-900` / `--p-ink-light-100` | `--ink` | `--ink` | Primary text, strong rules |
| `--p-ink-700` / `--p-ink-light-300` | `--ink-2` | `--ink-2` | Body copy |
| `--p-ink-500` / `--p-ink-light-500` | `--ink-3` | `--ink-3` | Marginalia, muted text |
| `--p-rule-light` / `--p-ink-dark-700` | `--rule` | `--rule` | Hairlines |
| `--p-terracotta-700` / `--p-terracotta-300` | `--accent` | `--accent` | One accent: state, focus, key word |

Component tokens (`--btn-bg`, `--btn-fg`, `--btn-border`, `--work-rule`, `--work-hover`, `--plate-stroke`, `--plate-accent`, `--focus-ring`) map back to the semantic layer. Both themes keep text contrast above 4.5:1.

Type uses system serif (`Georgia`) for display and body, and system monospace for marginalia. All spacing follows a 4px grid, with one easing curve `cubic-bezier(0.22, 1, 0.36, 1)`.

## Motion rules

| Motion | Technique | Trigger |
|---|---|---|
| Monogram stroke drawing | SVG `stroke-dashoffset` | Load |
| Scroll reveals | `data-reveal` + IntersectionObserver | Viewport entry |
| Chapter rail & progress rule | Single rAF scroll loop, transform only | Scroll |
| Hero plate parallax & tilt | CSS 3D + canvas contour redraw | Scroll / pointer |
| Statement poster | Scrubbed `clip-path` + transform | Scroll |
| Primary button press | Damped spring (stiffness 340, damping 22) | Pointer down/up |
| Paper / ink switch | View Transitions circular clip reveal | Toggle click |

No looping decorative animation, no magnetic pull on links or navigation, and all motion is disabled under `prefers-reduced-motion: reduce`. Canvas redraw and tilt stop when offscreen or on touch devices.

## Skill principles applied

`ui-ux-pro-max` · `unslop` · `modern-web-design` · `design-system` · `brand` · `ui-styling` · `gsap-scrolltrigger` · `animejs` · `lightweight-3d-effects` · `pixijs-2d` · `scroll-reveal-libraries` · `motion-framer` · `react-spring-physics` · `banner-design` · `slides`

All are implemented in dependency-free HTML, CSS, SVG, Canvas 2D, and vanilla JS so the page works offline under its strict Content-Security-Policy.
