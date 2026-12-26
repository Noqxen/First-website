// Password recovery: "Forgot password?" (forgot.html) and "Choose a new password" (reset.html).
// Needs ui.js, supabase-js, supabase-config.js and auth.js to be loaded first.

// ---------- forgot.html: send the reset email ----------

(function () {
    const form = document.getElementById('forgotForm');
    if (!form) return;

    const COOLDOWN_MS = 60 * 1000;
    const button = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('forgotEmail').value.trim();
        if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
            showError('Please enter a valid email address.', 'forgotEmail');
            return;
        }

        setBusy(form, true);
        const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + '/reset.html'
        });

        if (error) {
            setBusy(form, false);
            showToast(friendlyAuthError(error, 'Could not send the email. Please try again in a minute.'), 'error');
            return;
        }

        // The same message whether or not the address has an account, so nobody can use this
        // form to find out who is registered.
        showToast('If an account exists for that email, a reset link is on its way. Check your inbox and spam folder.', 'success', 10000);
        setBusy(form, false);
        button.disabled = true;
        button.textContent = 'Link sent';
        setTimeout(() => {
            button.disabled = false;
            button.textContent = 'Send reset link';
        }, COOLDOWN_MS);
    });
})();

// ---------- reset.html: choose the new password ----------

(function () {
    const form = document.getElementById('resetForm');
    if (!form) return;

    const intro = document.getElementById('resetIntro');
    const expired = document.getElementById('resetExpired');
    const passwordInput = document.getElementById('newPassword');
    const confirmInput = document.getElementById('newPasswordConfirm');
    const confirmHint = document.getElementById('confirmHint');
    const rulesList = document.getElementById('passwordRules');

    // Remember now whether this page was opened from a reset email (supabase-js tidies the URL)
    const fromEmailLink = /type=recovery/.test(INITIAL_AUTH_URL) || /[?&]code=/.test(INITIAL_AUTH_URL);
    const linkFailed = /[#&?]error(_code)?=/.test(INITIAL_AUTH_URL);

    let userEmail = '';
    let ready = false;
    let touchedConfirm = false;

    // Password checklist (same rules as signup)
    const ruleItems = PASSWORD_RULES.map((rule) => {
        const item = document.createElement('li');
        const icon = document.createElement('span');
        icon.className = 'rule-icon';
        icon.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.textContent = rule.label;
        const status = document.createElement('span');
        status.className = 'sr-only';
        item.appendChild(icon);
        item.appendChild(label);
        item.appendChild(status);
        rulesList.appendChild(item);
        return { id: rule.id, item: item, status: status };
    });

    function showForm(session) {
        if (ready) return;
        ready = true;
        userEmail = (session && session.user && session.user.email) || '';
        intro.textContent = 'Choose a new password for your account.';
        form.hidden = false;
        passwordInput.focus();
    }

    function showExpired() {
        if (ready) return;
        intro.textContent = '';
        intro.hidden = true;
        expired.hidden = false;
    }

    function render() {
        const pw = passwordInput.value;
        const typed = pw.length > 0;
        const results = evaluatePasswordRules(pw, userEmail, '');
        const longEnough = results[0].ok;
        let all = true;
        ruleItems.forEach((entry, i) => {
            const guardOnly = entry.id === 'common' || entry.id === 'personal';
            const met = typed && results[i].ok && (!guardOnly || longEnough);
            entry.item.classList.toggle('met', met);
            entry.status.textContent = typed ? (met ? ' (done)' : ' (not yet)') : '';
            if (!results[i].ok) all = false;
        });
        const pwOk = typed && all && pw.length <= 72;
        passwordInput.classList.toggle('is-valid', pwOk);

        const confirmValue = confirmInput.value;
        const match = confirmValue !== '' && confirmValue === pw && pwOk;
        confirmInput.classList.toggle('is-valid', match);
        const mismatch = confirmValue !== '' && confirmValue !== pw && touchedConfirm;
        confirmInput.classList.toggle('is-invalid', mismatch);
        confirmHint.textContent = match ? '✓ Passwords match' : (confirmValue !== '' && confirmValue !== pw ? 'Passwords do not match yet.' : '');
        confirmHint.classList.toggle('ok', match);
        confirmHint.classList.toggle('bad', confirmValue !== '' && confirmValue !== pw);
    }

    passwordInput.addEventListener('input', render);
    confirmInput.addEventListener('input', render);
    confirmInput.addEventListener('blur', () => { touchedConfirm = true; render(); });
    render();

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const password = passwordInput.value;
        const problem = checkPassword(password, userEmail, '');
        if (problem) {
            showError(problem, 'newPassword');
            return;
        }
        if (password !== confirmInput.value) {
            touchedConfirm = true;
            render();
            showError('Passwords do not match.', 'newPasswordConfirm');
            return;
        }

        setBusy(form, true);
        try {
            const { error } = await supabaseClient.auth.updateUser({ password: password });
            if (error) {
                if (/same|different|should be different/i.test(error.message || '')) {
                    showError('Please choose a password you have not used before.', 'newPassword');
                } else {
                    showError(friendlyAuthError(error, 'Could not update the password. The link may have expired, so please request a new one.'));
                }
                return;
            }
            clearLoginFailures();
            flash('Password updated. You are now logged in.', 'success', 8000);
            window.location.href = 'index.html';
        } finally {
            setBusy(form, false);
        }
    });

    // Wait for supabase-js to read the link in the address bar
    supabaseClient.auth.onAuthStateChange((event, session) => {
        if (session && (event === 'PASSWORD_RECOVERY' || (fromEmailLink && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')))) {
            showForm(session);
        }
    });

    if (linkFailed || !fromEmailLink) {
        showExpired();
    } else {
        setTimeout(showExpired, 4000);
    }
})();
