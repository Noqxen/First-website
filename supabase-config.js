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

// Loads the user's profile row. Falls back to auth metadata if the profiles
// table is not available yet, so older accounts keep working.
async function getProfile(user) {
    const meta = user.user_metadata || {};
    const toIso = (ms) => (ms ? new Date(ms).toISOString() : null);
    const fallback = {
        name: meta.name || '',
        username: meta.username || '',
        avatar_url: meta.profile_pic || null,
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
        return data;
    } catch (e) {
        return fallback;
    }
}
