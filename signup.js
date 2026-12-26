// Live feedback on the signup form.
// Needs ui.js, supabase-config.js and auth.js to be loaded first.
//
//  - a field glows green as soon as it is complete and correct
//  - a field turns red only after the visitor leaves it with something wrong in it
//  - the username is checked for availability while typing
//  - the password requirements tick off one by one, live

(function () {
    const form = document.getElementById('signupForm');
    if (!form) return;

    const nameInput = document.getElementById('signupName');
    const usernameField = document.getElementById('signupUsername');
    const emailInput = document.getElementById('signupEmail');
    const passwordInput = document.getElementById('signupPassword');
    const confirmInput = document.getElementById('confirmPassword');
    const usernameHint = document.getElementById('usernameHint');
    const confirmHint = document.getElementById('confirmHint');
    const rulesList = document.getElementById('passwordRules');

    const touched = new Set();           // fields the visitor has already left once
    let availability = 'unknown';        // unknown | checking | available | taken
    let availabilityFor = '';            // the username the answer above belongs to
    let availabilityTimer = null;
    let availabilityRun = 0;             // lets us ignore answers that arrive too late

    // Build the checklist once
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

    // ----- Is each field correct? -----

    const nameOk = () => cleanText(nameInput.value, 100).length >= 2;
    const usernameFormatOk = () => USERNAME_PATTERN.test(usernameField.value);
    const emailOk = () => {
        const value = emailInput.value.trim();
        return value.length <= 254 && EMAIL_PATTERN.test(value);
    };
    const passwordResults = () => evaluatePasswordRules(
        passwordInput.value, emailInput.value.trim(), usernameField.value
    );
    const passwordOk = () => {
        const pw = passwordInput.value;
        return pw.length > 0 && pw.length <= 72 && passwordResults().every((r) => r.ok);
    };
    const confirmOk = () => confirmInput.value !== '' && confirmInput.value === passwordInput.value;

    // ----- Showing the result -----

    // valid -> green glow. invalid -> red, but only once the visitor has left the field.
    function applyState(input, ok, forceInvalid) {
        const hasValue = input.value !== '';
        const invalid = !ok && hasValue && (forceInvalid || touched.has(input.id));
        input.classList.toggle('is-valid', ok);
        input.classList.toggle('is-invalid', invalid);
        input.setAttribute('aria-invalid', invalid ? 'true' : 'false');
    }

    function setHint(element, text, kind) {
        element.textContent = text;
        element.classList.toggle('ok', kind === 'ok');
        element.classList.toggle('bad', kind === 'bad');
    }

    function render() {
        applyState(nameInput, nameOk(), false);
        applyState(emailInput, emailOk(), false);

        // Username: format first, then whether somebody already has it
        const formatOk = usernameFormatOk();
        const taken = formatOk && availability === 'taken';
        const usernameOk = formatOk && (availability === 'available' || availability === 'unknown');
        applyState(usernameField, usernameOk, taken);
        if (usernameField.value === '') {
            setHint(usernameHint, '', '');
        } else if (!formatOk) {
            setHint(usernameHint, '3 to 30 characters: lowercase letters, numbers and underscores.', '');
        } else if (availability === 'checking') {
            setHint(usernameHint, 'Checking if it is available…', '');
        } else if (availability === 'available') {
            setHint(usernameHint, '✓ Username is available', 'ok');
        } else if (taken) {
            setHint(usernameHint, 'That username is already taken.', 'bad');
        } else {
            setHint(usernameHint, '', '');
        }

        // Password checklist: stays neutral until the visitor starts typing
        const typed = passwordInput.value.length > 0;
        const results = passwordResults();
        // "Does not contain..." rules only earn a tick once the password is long enough to mean something
        const longEnough = results.length > 0 && results[0].ok;
        ruleItems.forEach((entry, index) => {
            const guardOnly = entry.id === 'common' || entry.id === 'personal';
            const met = typed && results[index].ok && (!guardOnly || longEnough);
            entry.item.classList.toggle('met', met);
            entry.status.textContent = typed ? (met ? ' (done)' : ' (not yet)') : '';
        });
        applyState(passwordInput, passwordOk(), false);

        // Confirm password
        applyState(confirmInput, confirmOk(), false);
        if (confirmInput.value === '') {
            setHint(confirmHint, '', '');
        } else if (confirmOk()) {
            setHint(confirmHint, '✓ Passwords match', 'ok');
        } else {
            setHint(confirmHint, 'Passwords do not match yet.', touched.has('confirmPassword') ? 'bad' : '');
        }
    }

    // ----- Username availability (checked a moment after the visitor stops typing) -----

    function scheduleAvailabilityCheck() {
        clearTimeout(availabilityTimer);
        const username = usernameField.value;

        if (!USERNAME_PATTERN.test(username)) {
            availabilityRun++;
            availability = 'unknown';
            availabilityFor = '';
            return;
        }
        if (availabilityFor === username && (availability === 'available' || availability === 'taken')) {
            return;
        }

        availability = 'checking';
        availabilityFor = username;
        const run = ++availabilityRun;

        availabilityTimer = setTimeout(async () => {
            let result = 'unknown';
            try {
                const { data, error } = await supabaseClient.rpc('portfolio_username_available', { p_username: username });
                if (!error) result = data === false ? 'taken' : 'available';
            } catch (e) {
                result = 'unknown';
            }
            if (run !== availabilityRun) return;   // the visitor kept typing; ignore this answer
            availability = result;
            render();
        }, 450);
    }

    // ----- Wire it up -----

    [nameInput, usernameField, emailInput, passwordInput, confirmInput].forEach((input) => {
        input.addEventListener('input', () => {
            if (input === usernameField) scheduleAvailabilityCheck();
            render();
        });
        input.addEventListener('blur', () => {
            touched.add(input.id);
            render();
        });
    });

    // A failed submit marks every field, so mistakes are easy to spot
    form.addEventListener('submit', () => {
        [nameInput, usernameField, emailInput, passwordInput, confirmInput].forEach((input) => touched.add(input.id));
        render();
    });

    render();
})();
