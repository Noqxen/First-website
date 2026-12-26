// Adds a "Show / Hide" button and a Caps Lock warning to every password field marked data-reveal.
// No dependencies. Works with the strict CSP (no inline code or styles).

(function () {
    document.querySelectorAll('input[type="password"][data-reveal]').forEach(function (input) {
        // Wrap the input so the button can sit inside it
        const wrap = document.createElement('div');
        wrap.className = 'input-wrap';
        input.parentNode.insertBefore(wrap, input);
        wrap.appendChild(input);

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'reveal-btn';
        button.textContent = 'Show';
        button.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-label', 'Show password');
        wrap.appendChild(button);

        button.addEventListener('click', function () {
            const show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            button.textContent = show ? 'Hide' : 'Show';
            button.setAttribute('aria-pressed', show ? 'true' : 'false');
            button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
            input.focus();
        });

        // Caps Lock warning
        const warning = document.createElement('small');
        warning.className = 'caps-warning';
        warning.textContent = 'Caps Lock is on';
        warning.hidden = true;
        warning.setAttribute('role', 'status');
        wrap.parentNode.insertBefore(warning, wrap.nextSibling);

        function checkCaps(e) {
            if (typeof e.getModifierState !== 'function') return;
            warning.hidden = !e.getModifierState('CapsLock');
        }
        input.addEventListener('keydown', checkCaps);
        input.addEventListener('keyup', checkCaps);
        input.addEventListener('blur', function () { warning.hidden = true; });
    });
})();
