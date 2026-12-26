// Shared Supabase client. Load this before auth.js or profile.js.
// The anon key is designed to be public; access is controlled by Row Level Security
// (see supabase/schema.sql).
// Remember how the page was opened (password-reset emails link here with a token in the address).
// supabase-js removes that token from the address bar as soon as it has read it.
const INITIAL_AUTH_URL = window.location.hash + '&' + window.location.search;

const SUPABASE_URL = 'https://rejarsuilmgalwtjnuto.supabase.co';
const SUPABASE_KEY = 'sb_publishable_8fjhTPrYAAqy8DcGmXwDuA_g7zQCK0Q';

// Where the login is kept. By default it lives in localStorage, so the visitor stays logged in
// after closing the browser. If they untick "Keep me logged in", it lives in sessionStorage
// instead and disappears when the tab or browser is closed.
const SESSION_ONLY_KEY = 'portfolio-session-only';

function authStore() {
    try {
        return localStorage.getItem(SESSION_ONLY_KEY) === '1' ? sessionStorage : localStorage;
    } catch (e) {
        return sessionStorage;
    }
}

const authStorage = {
    getItem: (key) => { try { return authStore().getItem(key); } catch (e) { return null; } },
    setItem: (key, value) => { try { authStore().setItem(key, value); } catch (e) { /* storage blocked */ } },
    removeItem: (key) => {
        try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
        try { sessionStorage.removeItem(key); } catch (e) { /* ignore */ }
    }
};

// Call this just before logging in.
function setRememberMe(remember) {
    try {
        if (remember) localStorage.removeItem(SESSION_ONLY_KEY);
        else localStorage.setItem(SESSION_ONLY_KEY, '1');
        // Drop any old login kept in the other place
        const other = remember ? sessionStorage : localStorage;
        Object.keys(other).filter((k) => k.indexOf('sb-') === 0).forEach((k) => other.removeItem(k));
    } catch (e) { /* storage blocked: nothing to do */ }
}

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
        storage: authStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});

// Only accept small base64 images (the kind the profile page creates). Anything else,
// such as a URL or a data URI of another type, is ignored. This keeps odd values out
// of CSS url(...) and <img src>.
const AVATAR_PATTERN = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const AVATAR_MAX_CHARS = 1000000;
function safeAvatarUrl(url) {
    if (typeof url !== 'string' || url.length > AVATAR_MAX_CHARS) return null;
    return AVATAR_PATTERN.test(url) ? url : null;
}

// Trim, remove control characters, collapse whitespace and cap the length.
function cleanText(value, maxLen) {
    return String(value || '')
        // Strips control characters on purpose
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u001f\u007f-\u009f]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLen);
}

// Loads the user's profile row. Falls back to auth metadata if the profiles
// table is not available yet, so older accounts keep working.
async function getProfile(user) {
    const meta = user.user_metadata || {};
    const toIso = (ms) => (ms ? new Date(ms).toISOString() : null);
    const fallback = {
        name: meta.name || '',
        username: meta.username || '',
        avatar_url: safeAvatarUrl(meta.profile_pic),
        name_updated_at: toIso(meta.name_updated_at),
        username_updated_at: toIso(meta.username_updated_at)
    };

    try {
        const { data, error } = await supabaseClient
            .from('portfolio_profiles')
            .select('name, username, avatar_url, name_updated_at, username_updated_at')
            .eq('id', user.id)
            .maybeSingle();
        if (error || !data) return fallback;
        data.avatar_url = safeAvatarUrl(data.avatar_url);
        return data;
    } catch (e) {
        return fallback;
    }
}
