// Requires supabase-config.js to be loaded first (provides supabaseClient and getProfile).

// Prevent invalid characters in username field
const usernameInput = document.getElementById('signupUsername');
if (usernameInput) {
    usernameInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^a-z0-9_]/g, '');
    });
}

// Sign Up
const signupForm = document.getElementById('signupForm');
if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signupName').value;
        const username = document.getElementById('signupUsername').value;
        const email = document.getElementById('signupEmail').value;
        const password = document.getElementById('signupPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        // Password validation
        const passwordRegex = /^(?=.*[0-9!@#$%^&*])[a-zA-Z0-9!@#$%^&*]{8,}$/;
        const usernameRegex = /^[a-z0-9_]+$/;
        
        if (password !== confirmPassword) {
            alert('Passwords do not match!');
            return;
        }
        
        if (!passwordRegex.test(password)) {
            alert('Password must be at least 8 characters and contain at least one number or special character!');
            return;
        }

        if (!usernameRegex.test(username)) {
            alert('Username can only contain lowercase letters, numbers, and underscores!');
            return;
        }

        // Check the username is free (needs the profiles table from supabase/schema.sql;
        // if the check itself fails, the database unique index still protects us)
        const { data: isFree, error: checkError } = await supabaseClient.rpc('username_available', { p_username: username });
        if (!checkError && isFree === false) {
            alert('That username is already taken. Please choose another.');
            return;
        }

        const { data, error } = await supabaseClient.auth.signUp({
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
            if (/database error/i.test(error.message)) {
                alert('Could not create the account. That username may have just been taken, so please try another.');
            } else {
                alert('Error: ' + error.message);
            }
        } else {
            alert('Sign up successful! Check your email for verification.');
            window.location.href = 'login.html';
        }
    });
}

// Login
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password,
        });

        if (error) {
            alert('Error: ' + error.message);
        } else {
            alert('Login successful!');
            window.location.href = 'index.html';
        }
    });
}

// Check if user is logged in and update UI
async function checkAuth() {
    const { data: { user } } = await supabaseClient.auth.getUser();
    return user;
}

// Update header based on auth state
async function updateHeader() {
    const user = await checkAuth();
    const loginBtn = document.querySelector('.login-btn');
    const nav = document.querySelector('nav');
    
    if (user && loginBtn) {
        loginBtn.style.display = 'none';
        
        // Create profile picture
        const profile = await getProfile(user);
        const profilePic = document.createElement('div');
        profilePic.className = 'profile-pic';

        if (profile.avatar_url) {
            profilePic.style.backgroundImage = 'url("' + profile.avatar_url.replace(/"/g, '%22') + '")';
            profilePic.style.backgroundSize = 'cover';
            profilePic.style.backgroundPosition = 'center';
        } else {
            profilePic.textContent = (profile.name || user.email).charAt(0).toUpperCase();
        }
        
        profilePic.onclick = toggleProfileMenu;
        
        // Create profile dropdown menu
        const profileMenu = document.createElement('div');
        profileMenu.className = 'profile-menu';
        profileMenu.innerHTML = `
            <a href="profile.html">Edit Profile</a>
            <a href="#" onclick="logout(); return false;">Logout</a>
        `;
        
        nav.appendChild(profilePic);
        nav.appendChild(profileMenu);
    }
}

// Toggle profile menu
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

// Call on page load
if (document.querySelector('.login-btn')) {
    updateHeader();
}

// Logout function
async function logout() {
    const { error } = await supabaseClient.auth.signOut();
    if (!error) {
        window.location.href = 'login.html';
    }
}
