const js = require('@eslint/js');
const globals = require('globals');

// The site uses plain <script> tags (no bundler), so files share browser globals.
// Anything one file defines for another is listed here.
const shared = {
    // ui.js
    showToast: 'readonly', flash: 'readonly', showPendingFlash: 'readonly',
    // supabase-config.js
    supabaseClient: 'readonly', setRememberMe: 'readonly', safeAvatarUrl: 'readonly',
    cleanText: 'readonly', getProfile: 'readonly', checkAuth: 'readonly', INITIAL_AUTH_URL: 'readonly',
    // auth.js
    EMAIL_PATTERN: 'readonly', USERNAME_PATTERN: 'readonly', PASSWORD_RULES: 'readonly',
    evaluatePasswordRules: 'readonly', checkPassword: 'readonly', showError: 'readonly',
    setBusy: 'readonly', friendlyAuthError: 'readonly', clearLoginFailures: 'readonly',
    loginForm: 'readonly', signupForm: 'readonly',
};

module.exports = [
    { ignores: ['js/vendor/**', 'node_modules/**'] },
    js.configs.recommended,
    {
        files: ['js/**/*.js'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'script',
            globals: { ...globals.browser, ...shared, supabase: 'readonly' },
        },
        rules: {
            'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none', varsIgnorePattern: '^(showToast|flash|showPendingFlash|supabaseClient|setRememberMe|safeAvatarUrl|cleanText|getProfile|checkAuth|INITIAL_AUTH_URL|EMAIL_PATTERN|USERNAME_PATTERN|PASSWORD_RULES|evaluatePasswordRules|checkPassword|showError|setBusy|friendlyAuthError|clearLoginFailures|loginForm|signupForm)$' }],
            'no-redeclare': ['error', { builtinGlobals: false }],
            'no-var': 'error',
            eqeqeq: ['error', 'always'],
        },
    },
    { files: ['eslint.config.js', 'tailwind.config.js'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },
];
