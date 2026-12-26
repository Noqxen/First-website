/** Build the home-page stylesheet with:  npx tailwindcss@3 -i src/input.css -o css/site.css --minify
 *  (site.css is committed, so the site itself needs no build step or third-party scripts.)
 *  Colours point at the CSS variables in css/base.css, which is how light and dark mode switch. */
const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

module.exports = {
  content: ['./index.html'],
  theme: {
    extend: {
      colors: {
        primary: c('primary'), 'on-primary': c('on-primary'),
        'primary-container': c('primary-container'), 'on-primary-container': c('on-primary-container'),
        secondary: c('secondary'), 'secondary-container': c('secondary-container'),
        'on-secondary-container': c('on-secondary-container'),
        error: c('error'), surface: c('surface'), lowest: c('lowest'), low: c('low'),
        container: c('container'), high: c('high'), 'on-surface': c('on-surface'),
        'surface-variant': c('surface-variant'), 'on-surface-variant': c('on-surface-variant'),
        outline: c('outline'), 'outline-variant': c('outline-variant'),
      },
      borderRadius: { none: '0px', sm: '6px', DEFAULT: '8px', md: '8px', lg: '12px', full: '9999px' },
      spacing: {
        'gutter-xs': '4px', 'gutter-sm': '8px', 'gutter-md': '16px', 'gutter-lg': '24px',
        'gutter-xl': '32px', section: '64px', 'page-margin': '32px',
      },
      fontFamily: {
        display: ['"Outfit"', 'sans-serif'], headline: ['"Outfit"', 'sans-serif'],
        title: ['"Hanken Grotesk"', 'sans-serif'], body: ['"Hanken Grotesk"', 'sans-serif'],
        label: ['"Hanken Grotesk"', 'sans-serif'], mono: ['"JetBrains Mono"', 'monospace'],
      },
      fontSize: {
        'display-lg': ['48px', { lineHeight: '54px', letterSpacing: '-1px', fontWeight: '600' }],
        'display-lg-mobile': ['34px', { lineHeight: '40px', letterSpacing: '-0.5px', fontWeight: '600' }],
        'headline-md': ['24px', { lineHeight: '30px', letterSpacing: '-0.25px', fontWeight: '600' }],
        'title-lg': ['20px', { lineHeight: '26px', letterSpacing: '-0.15px', fontWeight: '500' }],
        'title-md': ['16px', { lineHeight: '22px', fontWeight: '600' }],
        'body-lg': ['18px', { lineHeight: '28px', fontWeight: '400' }],
        'body-md': ['15px', { lineHeight: '24px', fontWeight: '400' }],
        'body-sm': ['13px', { lineHeight: '20px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '600' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.3px', fontWeight: '600' }],
        'mono-sm': ['12px', { lineHeight: '18px', fontWeight: '500' }],
      },
      transitionDuration: { state: '100ms' },
    },
  },
  plugins: [],
};
