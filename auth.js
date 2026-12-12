// Requires supabase-config.js to be loaded first
// (provides supabaseClient, getProfile, safeAvatarUrl and cleanText).

// ---------- Helpers ----------

const USERNAME_PATTERN = /^[a-z0-9_]{1,30}$/;
const COMMON_PASSWORDS = new Set([
    'password123', 'password1234', 'qwerty12345', 'qwertyuiop1', '1234567890',
    '12345678910', 'iloveyou123', 'welcome1234', 'letmein1234', 'admin12345',
    'abc1234567', 'changeme123'
]);

// Returns an error message, or null if the password is acceptable.
function checkPassword(password, email, username) {
    if (password.length < 10) return 'Password must be at least 10 characters.';
    if (password.length > 72) return 'Password must be 72 characters or fewer.';
    if (!/[A-Za-z]/.test(password) || !/[0-9]|[^A-Za-z0-9]/.test(password)) {
        return 'Password must contain a letter and at least one number or symbol.';
    }
    if (/^(.)\1+$/.test(password) || COMMON_PASSWORDS.has(password.toLowerCase())) {
        return 'That password is too easy to guess. Please choose another.';
    }
    const lower = password.toLowerCase();
    const emailName = (email || '').split('@')[0].toLowerCase();
    if ((emailName.length >= 4 && lower.includes(emailName)) ||
        (username && username.length >= 4 && lower.includes(username))) {
        return 'Password must not contain your email or username.';
    }
    return null;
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

function setBusy(form, busy) {
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = busy;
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

        if (!name) {
            alert('Please enter your name.');
            return;
        }

        if (!USERNAME_PATTERN.test(username)) {
            alert('Username can only contain lowercase letters, numbers, and underscores (max 30 characters)!');
            return;
        }

        if (email.length > 254) {
            alert('That email address is too long.');
            return;
        }

        if (password !== confirmPassword) {
            alert('Passwords do not match!');
            return;
        }

        const passwordProblem = checkPassword(password, email, username);
        if (passwordProblem) {
            alert(passwordProblem);
            return;
        }

        setBusy(signupForm, true);
        try {
            // Check the username is free (needs the profiles table from supabase/schema.sql;
            // if the check itself fails, the database unique index still protects us)
            const { data: isFree, error: checkError } = await supabaseClient.rpc('portfolio_username_available', { p_username: username });
            if (!checkError && isFree === false) {
                alert('That username is already taken. Please choose another.');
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
                    alert('Could not create the account. That username may have just been taken, so please try another.');
                } else {
                    alert(friendlyAuthError(error, 'Could not create the account. Please check your details and try again.'));
                }
            } else {
                alert('Sign up successful! Check your email for verification.');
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
            alert('Too many failed attempts. Please wait ' + Math.ceil(waitMs / 1000) + ' seconds and try again.');
            return;
        }

        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;

        setBusy(loginForm, true);
        try {
            const { error } = await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password,
            });

            if (error) {
                recordLoginFailure();
                alert(friendlyAuthError(error, 'Could not log in. Please try again.'));
            } else {
                clearLoginFailures();
                alert('Login successful!');
                window.location.href = 'index.html';
            }
        } finally {
            setBusy(loginForm, false);
        }
    });
}

// ---------- Header (logged-in state) ----------

async function checkAuth() {
    const { data: { user } } = await supabaseClient.auth.getUser();
    return user;
}

async function updateHeader() {
    const user = await checkAuth();
    const loginBtn = document.querySelector('.login-btn');
    const nav = document.querySelector('nav');

    if (user && loginBtn) {
        loginBtn.style.display = 'none';

        const profile = await getProfile(user);
        const profilePic = document.createElement('div');
        profilePic.className = 'profile-pic';

        const avatar = safeAvatarUrl(profile.avatar_url);
        if (avatar) {
            profilePic.style.backgroundImage = 'url("' + avatar + '")';
            profilePic.style.backgroundSize = 'cover';
            profilePic.style.backgroundPosition = 'center';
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

        nav.appendChild(profilePic);
        nav.appendChild(profileMenu);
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
    if (!error) {
        window.location.href = 'login.html';
    }
}
