// Requires supabase-config.js to be loaded first
// (provides supabaseClient, getProfile, safeAvatarUrl and cleanText).
// Also needs ui.js (showToast, flash).

const NAME_COOLDOWN_DAYS = 10;
const USERNAME_COOLDOWN_DAYS = 60;
const AVATAR_SIZE = 256;           // px, square
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

let currentUser = null;
let currentProfile = null;
let newAvatarDataUrl = null;

// Days left before a field can change again (0 = can change now).
function daysRemaining(lastUpdatedIso, cooldownDays) {
    if (!lastUpdatedIso) return 0;
    const elapsedMs = Date.now() - new Date(lastUpdatedIso).getTime();
    const remainingMs = cooldownDays * 24 * 60 * 60 * 1000 - elapsedMs;
    return remainingMs > 0 ? Math.ceil(remainingMs / (24 * 60 * 60 * 1000)) : 0;
}

// Load current user data
async function loadProfile() {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    currentUser = user;
    currentProfile = await getProfile(user);

    document.getElementById('profileName').value = currentProfile.name || '';
    document.getElementById('profileUsername').value = currentProfile.username || '';
    const avatar = safeAvatarUrl(currentProfile.avatar_url);
    if (avatar) {
        document.getElementById('profileImage').src = avatar;
    }

    applyUpdateLimits();
}

// Lock fields that are still in their cooldown period
function applyUpdateLimits() {
    const nameDays = daysRemaining(currentProfile.name_updated_at, NAME_COOLDOWN_DAYS);
    const usernameDays = daysRemaining(currentProfile.username_updated_at, USERNAME_COOLDOWN_DAYS);

    if (nameDays > 0) {
        const warning = document.getElementById('nameWarning');
        warning.textContent = `You can change your name in ${nameDays} day${nameDays === 1 ? '' : 's'}`;
        warning.style.display = 'block';
        document.getElementById('profileName').disabled = true;
    }

    if (usernameDays > 0) {
        const warning = document.getElementById('usernameWarning');
        warning.textContent = `You can change your username in ${usernameDays} day${usernameDays === 1 ? '' : 's'}`;
        warning.style.display = 'block';
        document.getElementById('profileUsername').disabled = true;
    }
}

// Shrink and compress an image to a small square JPEG data URL.
// The file is read with FileReader (not a blob: URL) so the CSP can stay strict.
function resizeImageToDataUrl(file, size) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read that image.'));
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const side = Math.min(img.width, img.height);
                const sx = (img.width - side) / 2;
                const sy = (img.height - side) / 2;

                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

                resolve(canvas.toDataURL('image/jpeg', 0.85));
            };
            img.onerror = () => reject(new Error('Could not read that image.'));
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

// "Change Picture" button opens the hidden file picker
document.getElementById('changePicBtn').addEventListener('click', () => {
    document.getElementById('profilePicInput').click();
});

// Handle profile picture upload
document.getElementById('profilePicInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        showToast('Please choose a JPEG, PNG, WebP or GIF image.', 'error');
        return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
        showToast('That image is too large. Please choose one under 5 MB.', 'error');
        return;
    }

    try {
        // Re-encoding through a canvas also removes hidden metadata such as GPS location
        const resized = await resizeImageToDataUrl(file, AVATAR_SIZE);
        if (!safeAvatarUrl(resized)) {
            throw new Error('Could not process that image.');
        }
        newAvatarDataUrl = resized;
        document.getElementById('profileImage').src = newAvatarDataUrl;
    } catch (err) {
        showToast(err.message, 'error');
    }
});

// Update profile
const profileForm = document.getElementById('profileForm');
profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    const nameInput = document.getElementById('profileName');
    const usernameInput = document.getElementById('profileUsername');
    const name = cleanText(nameInput.value, 100);
    const username = usernameInput.value;

    const updates = {};

    if (!nameInput.disabled && name !== (currentProfile.name || '')) {
        if (!name) {
            showToast('Please enter your name.', 'error');
            nameInput.focus();
            return;
        }
        updates.name = name;
    }

    if (!usernameInput.disabled && username !== (currentProfile.username || '')) {
        if (!/^[a-z0-9_]{3,30}$/.test(username)) {
            showToast('Username must be 3 to 30 characters: lowercase letters, numbers and underscores.', 'error');
            usernameInput.focus();
            return;
        }
        const { data: isFree, error: checkError } = await supabaseClient.rpc('portfolio_username_available', { p_username: username });
        if (!checkError && isFree === false) {
            showToast('That username is already taken. Please choose another.', 'error');
            usernameInput.focus();
            return;
        }
        updates.username = username;
    }

    if (newAvatarDataUrl) {
        updates.avatar_url = newAvatarDataUrl;
    }

    if (Object.keys(updates).length === 0) {
        window.location.href = 'index.html';
        return;
    }

    // The database enforces the cooldowns and unique usernames; see supabase/schema.sql
    const { data, error } = await supabaseClient
        .from('portfolio_profiles')
        .update(updates)
        .eq('id', currentUser.id)
        .select();

    if (error) {
        if (error.code === '23505') {
            showToast('That username is already taken. Please choose another.', 'error');
        } else if (/once every \d+ days/.test(error.message || '')) {
            // The database's own cooldown messages are written for visitors
            showToast(error.message, 'error');
        } else {
            console.error('Profile update failed:', error.code, error.message);
            showToast('Could not update your profile. Please try again.', 'error');
        }
        return;
    }

    if (!data || data.length === 0) {
        showToast('Could not find your profile. Please log out and log in again.', 'error');
        return;
    }

    flash('Profile updated successfully!', 'success');
    window.location.href = 'index.html';
});

// Prevent invalid characters in username
document.getElementById('profileUsername').addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^a-z0-9_]/g, '');
});

loadProfile();
