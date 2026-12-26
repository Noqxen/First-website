// Requires ui.js and supabase-config.js to be loaded first.
//   ui.js:              showToast, flash
//   supabase-config.js: supabaseClient, getProfile, safeAvatarUrl, cleanText

// ---------- Rules shared by the signup form and the live checks (signup.js) ----------

const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COMMON_PASSWORDS = new Set([
    'password123', 'password1234', 'qwerty12345', 'qwertyuiop1', '1234567890',
    '12345678910', 'iloveyou123', 'welcome1234', 'letmein1234', 'admin12345',
    'abc1234567', 'changeme123'
]);

// Each rule has a short label (shown in the live checklist) and a message (shown if the
// visitor submits anyway). test() gets the password plus { email, username }.
const PASSWORD_RULES = [
    {
        id: 'length',
        label: 'At least 10 characters',
        message: 'Password must be at least 10 characters.',
        test: (pw) => pw.length >= 10
    },
    {
        id: 'letter',
        label: 'Contains a letter',
        message: 'Password must contain a letter.',
        test: (pw) => /[A-Za-z]/.test(pw)
    },
    {
        id: 'number',
        label: 'Contains a number or symbol',
        message: 'Password must contain a number or symbol.',
        test: (pw) => /[0-9]|[^A-Za-z0-9]/.test(pw)
    },
    {
        id: 'common',
        label: 'Not a common or repeated password',
        message: 'That password is too easy to guess. Please choose another.',
        test: (pw) => !(/^(.)\1+$/.test(pw) || COMMON_PASSWORDS.has(pw.toLowerCase()))
    },
    {
        id: 'personal',
        label: 'Does not contain your email or username',
        message: 'Password must not contain your email or username.',
        test: (pw, ctx) => {
            const lower = pw.toLowerCase();
            const emailName = (ctx.email || '').split('@')[0].toLowerCase();
            const username = (ctx.username || '').toLowerCase();
            if (emailName.length >= 4 && lower.includes(emailName)) return false;
            if (username.length >= 4 && lower.includes(username)) return false;
            return true;
        }
    }
];

function evaluatePasswordRules(password, email, username) {
    const ctx = { email: email, username: username };
    return PASSWORD_RULES.map((rule) => ({
        id: rule.id,
        label: rule.label,
        message: rule.message,
        ok: rule.test(password, ctx)
    }));
}

// Returns an error message, or null if the password is acceptable.
function checkPassword(password, email, username) {
    if (password.length > 72) return 'Password must be 72 characters or fewer.';
    const failed = evaluatePasswordRules(password, email, username).find((rule) => !rule.ok);
    return failed ? failed.message : null;
}

// ---------- Helpers ----------

// Shows an error notification and moves the cursor to the field that needs attention.
function showError(message, fieldId) {
    showToast(message, 'error');
    const field = fieldId ? document.getElementById(fieldId) : null;
    if (field) field.focus();
}

// Login speed bump. This only slows down a person at the keyboard; the real
// rate limiting happens on the Supabase server.
const LOGIN_MAX_FAILURES = 5;
const LOGIN_LOCK_MS = 60 * 1000;

function loginLockRemainingMs() {
    try {
        const until = Number(sessionStorage.getItem('loginLockUntil') || 0);
        return Math.max(0, until - Date.now());
    } catch (e) {
        return 0;
    }
}

function recordLoginFailure() {
    try {
        const failures = Number(sessionStorage.getItem('loginFailures') || 0) + 1;
        if (failures >= LOGIN_MAX_FAILURES) {
            sessionStorage.setItem('loginLockUntil', String(Date.now() + LOGIN_LOCK_MS));
            sessionStorage.setItem('loginFailures', '0');
        } else {
            sessionStorage.setItem('loginFailures', String(failures));
        }
    } catch (e) { /* storage unavailable: skip the speed bump */ }
}

function clearLoginFailures() {
    try {
        sessionStorage.removeItem('loginFailures');
        sessionStorage.removeItem('loginLockUntil');
    } catch (e) { /* ignore */ }
}

// Turns a Supabase error into a message that does not leak internals.
function friendlyAuthError(error, fallback) {
    const msg = (error && error.message) || '';
    const status = error && error.status;
    if (error) console.error('Auth error:', error.name, status, msg);

    if (error && (error.name === 'AuthRetryableFetchError' || status === 0 ||
                  /failed to fetch|networkerror|load failed/i.test(msg))) {
        return "Can't reach the server. Check your internet connection and try again.";
    }
    if (status === 429 || /rate limit|too many/i.test(msg)) {
        return 'Too many attempts. Please wait a few minutes and try again.';
    }
    if (/email not confirmed/i.test(msg)) {
        return 'Please confirm your email first. Check your inbox for the verification link.';
    }
    if (/invalid login credentials/i.test(msg)) {
        return 'Incorrect email or password.';
    }
    if (/password/i.test(msg) && /weak|short|least|characters/i.test(msg)) {
        return 'That password is too weak. Please choose a longer, less common one.';
    }
    return fallback;
}

// Disables the submit button and shows a short "please wait" label while a request is running.
function setBusy(form, busy) {
    const button = form.querySelector('button[type="submit"]');
    if (!button) return;
    if (busy) {
        button.dataset.label = button.textContent;
        button.textContent = form.id === 'loginForm' ? 'Logging in…' : 'Please wait…';
    } else if (button.dataset.label) {
        button.textContent = button.dataset.label;
    }
    button.disabled = busy;
    button.classList.toggle('is-busy', busy);
}

// ---------- Username field: only allowed characters ----------

const usernameInput = document.getElementById('signupUsername');
if (usernameInput) {
    usernameInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^a-z0-9_]/g, '');
    });
}

// ---------- Sign Up ----------

const signupForm = document.getElementById('signupForm');
if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = cleanText(document.getElementById('signupName').value, 100);
        const username = document.getElementById('signupUsername').value;
        const email = document.getElementById('signupEmail').value.trim();
        const password = document.getElementById('signupPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (name.length < 2) {
            showError('Please enter your full name.', 'signupName');
            return;
        }

        if (!USERNAME_PATTERN.test(username)) {
            showError('Username must be 3 to 30 characters: lowercase letters, numbers and underscores.', 'signupUsername');
            return;
        }

        if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
            showError('Please enter a valid email address.', 'signupEmail');
            return;
        }

        const passwordProblem = checkPassword(password, email, username);
        if (passwordProblem) {
            showError(passwordProblem, 'signupPassword');
            return;
        }

        if (password !== confirmPassword) {
            showError('Passwords do not match.', 'confirmPassword');
            return;
        }

        setBusy(signupForm, true);
        try {
            // Check the username is free (the database unique index still protects us
            // if this check itself fails)
            const { data: isFree, error: checkError } = await supabaseClient.rpc('portfolio_username_available', { p_username: username });
            if (!checkError && isFree === false) {
                showError('That username is already taken. Please choose another.', 'signupUsername');
                return;
            }

            const { error } = await supabaseClient.auth.signUp({
                email: email,
                password: password,
                options: {
                    data: {
                        name: name,
                        username: username
                    }
                }
            });

            if (error) {
                if (/database error/i.test(error.message || '')) {
                    showError('Could not create the account. That username may have just been taken, so please try another.', 'signupUsername');
                } else {
                    showError(friendlyAuthError(error, 'Could not create the account. Please check your details and try again.'));
                }
            } else {
                flash('Account created! Check your email to verify it, then log in.', 'success', 10000);
                window.location.href = 'login.html';
            }
        } finally {
            setBusy(signupForm, false);
        }
    });
}

// ---------- Login ----------

const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const waitMs = loginLockRemainingMs();
        if (waitMs > 0) {
            showToast('Too many failed attempts. Please wait ' + Math.ceil(waitMs / 1000) + ' seconds and try again.', 'error');
            return;
        }

        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;

        if (!EMAIL_PATTERN.test(email)) {
            showError('Please enter a valid email address.', 'loginEmail');
            return;
        }
        if (!password) {
            showError('Please enter your password.', 'loginPassword');
            return;
        }

        setBusy(loginForm, true);
        try {
            const keep = document.getElementById('rememberMe');
            setRememberMe(!keep || keep.checked);
            const { error } = await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password,
            });

            if (error) {
                const message = friendlyAuthError(error, 'Could not log in. Please try again.');
                // Only real "wrong password" answers count toward the lockout, not network problems
                if (/incorrect email or password/i.test(message)) recordLoginFailure();
                showToast(message, 'error');
                // Unverified account: offer to send the verification email again
                const resendBtn = document.getElementById('resendBtn');
                if (resendBtn && /email not confirmed/i.test(error.message || '')) resendBtn.hidden = false;
            } else {
                clearLoginFailures();
                flash('Welcome back!', 'success');
                window.location.href = 'index.html';
            }
        } finally {
            setBusy(loginForm, false);
        }
    });
}

// ---------- Resend verification email ----------

const resendButton = document.getElementById('resendBtn');
if (resendButton) {
    resendButton.addEventListener('click', async () => {
        const email = document.getElementById('loginEmail').value.trim();
        if (!EMAIL_PATTERN.test(email)) {
            showError('Enter your email address above first.', 'loginEmail');
            return;
        }
        resendButton.disabled = true;
        const { error } = await supabaseClient.auth.resend({ type: 'signup', email: email });
        if (error) {
            showToast(friendlyAuthError(error, 'Could not send the email. Please try again in a minute.'), 'error');
        } else {
            showToast('Verification email sent. Please check your inbox (and spam folder).', 'success', 8000);
        }
        // Short cooldown so the button cannot be spammed
        setTimeout(() => { resendButton.disabled = false; }, 60000);
    });
}

// ---------- Already logged in? Skip the login and signup pages ----------

if (loginForm || signupForm) {
    supabaseClient.auth.getSession().then(({ data }) => {
        if (data && data.session) window.location.replace('index.html');
    }).catch(() => { /* ignore: stay on the page */ });
}

// ---------- Header (logged-in state) ----------

async function checkAuth() {
    const { data: { user } } = await supabaseClient.auth.getUser();
    return user;
}

async function updateHeader() {
    const user = await checkAuth();
    const loginBtn = document.querySelector('.login-btn');
    const slot = document.getElementById('authSlot') || document.querySelector('nav');

    if (user && loginBtn) {
        loginBtn.hidden = true;
        loginBtn.style.display = 'none';

        const profile = await getProfile(user);
        const profilePic = document.createElement('div');
        profilePic.className = 'profile-pic';

        const avatar = safeAvatarUrl(profile.avatar_url);
        if (avatar) {
            const img = document.createElement('img');
            img.src = avatar;
            img.alt = '';
            profilePic.appendChild(img);
        } else {
            profilePic.textContent = (profile.name || user.email || '?').charAt(0).toUpperCase();
        }

        profilePic.addEventListener('click', toggleProfileMenu);

        // Built with DOM calls (no innerHTML and no inline handlers)
        const profileMenu = document.createElement('div');
        profileMenu.className = 'profile-menu';

        const editLink = document.createElement('a');
        editLink.href = 'profile.html';
        editLink.textContent = 'Edit Profile';

        const logoutLink = document.createElement('a');
        logoutLink.href = '#';
        logoutLink.textContent = 'Logout';
        logoutLink.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });

        profileMenu.appendChild(editLink);
        profileMenu.appendChild(logoutLink);

        slot.appendChild(profilePic);
        slot.appendChild(profileMenu);
    }
}

function toggleProfileMenu() {
    const menu = document.querySelector('.profile-menu');
    if (menu) {
        menu.classList.toggle('show');
    }
}

// Close menu when clicking outside
document.addEventListener('click', (e) => {
    const menu = document.querySelector('.profile-menu');
    const profilePic = document.querySelector('.profile-pic');
    if (menu && !profilePic?.contains(e.target) && !menu.contains(e.target)) {
        menu.classList.remove('show');
    }
});

if (document.querySelector('.login-btn')) {
    updateHeader();
}

async function logout() {
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
        showToast('Could not log out. Please try again.', 'error');
    } else {
        flash('You have been logged out.', 'info');
        window.location.href = 'login.html';
    }
}
