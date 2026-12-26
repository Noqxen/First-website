// Applies the saved light/dark choice before the page paints (loaded in <head>, so there is no flash).
// With no saved choice the site follows the device setting.
(function () {
    try {
        var saved = localStorage.getItem('theme');
        if (saved === 'light' || saved === 'dark') document.documentElement.setAttribute('data-theme', saved);
    } catch (e) { /* storage blocked: follow the device setting */ }
})();
