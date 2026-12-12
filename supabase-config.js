// Shared Supabase client. Load this before auth.js or profile.js.
// The anon key is designed to be public; access is controlled by Row Level Security
// (see supabase/schema.sql).
const SUPABASE_URL = 'https://pazutpfupsfoekknvjgb.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBhenV0cGZ1cHNmb2Vra252amdiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODgyMjMwNjksImV4cCI6MjEwMzc5OTA2OX0.9eu4HYVmBI9mM-QRRtPpfGPlwr12Yxx4aIcK02s-ZTM';

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});

// Only accept small base64 images (the kind the profile page creates). Anything else,
// such as a URL or a data URI of another type, is ignored. This keeps odd values out
// of CSS url(...) and <img src>.
const AVATAR_PATTERN = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/;
const AVATAR_MAX_CHARS = 1000000;
function safeAvatarUrl(url) {
    if (typeof url !== 'string' || url.length > AVATAR_MAX_CHARS) return null;
    return AVATAR_PATTERN.test(url) ? url : null;
}

// Trim, remove control characters, collapse whitespace and cap the length.
function cleanText(value, maxLen) {
    return String(value || '')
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
            .from('profiles')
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
