// On-page notifications. These replace the browser's built-in alert() boxes.
//
//   showToast('Saved!', 'success');            // 'success' | 'error' | 'info'
//   flash('Welcome back!', 'success');         // shows on the NEXT page (use right before redirecting)
//
// Messages are inserted with textContent, never as HTML, so they cannot inject markup.

const TOAST_ICONS = { success: '✓', error: '!', info: 'i' };
const TOAST_MAX_VISIBLE = 4;
const FLASH_KEY = 'flashMessage';

function getToastRegion() {
    let region = document.getElementById('toastRegion');
    if (!region) {
        region = document.createElement('div');
        region.id = 'toastRegion';
        region.className = 'toast-region';
        region.setAttribute('aria-live', 'polite');
        document.body.appendChild(region);
    }
    return region;
}

function showToast(message, type, duration) {
    type = TOAST_ICONS[type] ? type : 'info';
    if (typeof duration !== 'number') duration = type === 'error' ? 6500 : 4500;

    const region = getToastRegion();
    while (region.children.length >= TOAST_MAX_VISIBLE) {
        region.removeChild(region.firstChild);
    }

    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

    const icon = document.createElement('span');
    icon.className = 'toast-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = TOAST_ICONS[type];

    const text = document.createElement('span');
    text.className = 'toast-text';
    text.textContent = String(message);

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'toast-close';
    close.setAttribute('aria-label', 'Dismiss message');
    close.textContent = '×';

    toast.appendChild(icon);
    toast.appendChild(text);
    toast.appendChild(close);

    let timer = null;
    function dismiss() {
        clearTimeout(timer);
        if (toast.classList.contains('leaving')) return;
        toast.classList.add('leaving');
        setTimeout(() => toast.remove(), 250);
    }
    function startTimer() {
        clearTimeout(timer);
        timer = setTimeout(dismiss, duration);
    }

    close.addEventListener('click', dismiss);
    // Keep the message on screen while the pointer is over it
    toast.addEventListener('mouseenter', () => clearTimeout(timer));
    toast.addEventListener('mouseleave', startTimer);

    region.appendChild(toast);
    startTimer();
    return dismiss;
}

// Remember a message so the next page can show it (for example "Welcome back!" after login).
function flash(message, type, duration) {
    try {
        sessionStorage.setItem(FLASH_KEY, JSON.stringify({ message: message, type: type, duration: duration }));
    } catch (e) {
        /* storage unavailable: the message is simply skipped */
    }
}

function showPendingFlash() {
    try {
        const raw = sessionStorage.getItem(FLASH_KEY);
        if (!raw) return;
        sessionStorage.removeItem(FLASH_KEY);
        const data = JSON.parse(raw);
        if (data && typeof data.message === 'string') {
            showToast(data.message, data.type, data.duration);
        }
    } catch (e) {
        /* ignore a damaged value */
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showPendingFlash);
} else {
    showPendingFlash();
}
