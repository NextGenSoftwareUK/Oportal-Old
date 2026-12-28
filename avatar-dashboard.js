// Avatar Dashboard Module
// Full implementation for Avatar tab functionality

// State management
const avatarDashboardState = {
    avatar: null,
    avatarDetail: null,
    isLoading: false,
    isEditing: false,
    error: null,
    baseUrl: null
};

// Initialize base URL (use centralized function if available, otherwise define local)
function getAvatarDashboardAPIBaseURL() {
    if (avatarDashboardState.baseUrl) {
        return avatarDashboardState.baseUrl;
    }
    
    // Try to use centralized function first
    if (typeof getOASISAPIBaseURL === 'function') {
        return getOASISAPIBaseURL();
    }
    
    // Try to use oasisAPI baseURL if available
    if (typeof oasisAPI !== 'undefined' && oasisAPI.baseURL) {
        return oasisAPI.baseURL;
    }
    
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;
    if (hostname === 'localhost' || hostname === '127.0.0.1') return 'http://localhost:5003';
    return protocol === 'https:' ? 'https://api.oasisweb4.com' : 'http://api.oasisweb4.com';
}

// Get authentication token (use centralized function if available, otherwise local)
function getAvatarDashboardAuthToken() {
    // Try to use centralized function first
    if (typeof getAuthToken === 'function') {
        const token = getAuthToken();
        if (token) return token;
    }
    
    // Try to use authStore if available
    if (typeof authStore !== 'undefined' && authStore.getAuthHeader) {
        const header = authStore.getAuthHeader();
        if (header && header.startsWith('Bearer ')) {
            return header.substring(7); // Remove 'Bearer ' prefix
        }
    }
    
    // Fallback to local implementation
    try {
        const authData = localStorage.getItem('oasis_auth');
        if (authData) {
            const auth = JSON.parse(authData);
            // Check multiple possible locations for token
            return auth.token || auth.jwtToken || auth.accessToken;
        }
    } catch (error) {
        console.error('Error getting auth token:', error);
    }
    return null;
}

// Get current avatar ID
function getCurrentAvatarId() {
    try {
        const authData = localStorage.getItem('oasis_auth');
        if (authData) {
            const auth = JSON.parse(authData);
            // Check multiple possible locations for avatar ID
            return auth.avatarId || 
                   auth.avatar?.avatarId || 
                   auth.avatar?.id || 
                   auth.id ||
                   (auth.avatar && (auth.avatar.avatarId || auth.avatar.id));
        }
    } catch (error) {
        console.error('Error getting avatar ID:', error);
    }
    return null;
}

// Fetch avatar profile
async function fetchAvatarProfile(avatarId) {
    const token = getAvatarDashboardAuthToken();
    if (!token) {
        throw new Error('Not authenticated. Please log in.');
    }

    if (!avatarId) {
        throw new Error('Avatar ID is required');
    }

    const baseUrl = getAvatarDashboardAPIBaseURL();
    const url = `${baseUrl}/api/avatar/get-by-id/${avatarId}`;
    
    console.log('Fetching avatar profile:', { url, avatarId, baseUrl });
    
    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: `HTTP ${response.status}` }));
            throw new Error(errorData.message || errorData.error || `HTTP ${response.status}`);
        }

        const data = await response.json();
        return data.result?.result || data.result || data;
    } catch (error) {
        // Handle network errors (CORS, connection failures, etc.)
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            console.error('Network error fetching avatar:', error);
            throw new Error(`Failed to connect to API at ${baseUrl}. Please check your connection and ensure the API is running.`);
        }
        throw error;
    }
}

// Fetch avatar detail (includes karma, stats, etc.)
async function fetchAvatarDetail(avatarId) {
    const token = getAvatarDashboardAuthToken();
    if (!token) {
        throw new Error('Not authenticated. Please log in.');
    }

    if (!avatarId) {
        return null; // Detail is optional
    }

    const baseUrl = getAvatarDashboardAPIBaseURL();
    const url = `${baseUrl}/api/avatar/get-avatar-detail-by-id/${avatarId}`;
    
    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            // If 403, user might not have permission for detail endpoint, return null
            if (response.status === 403) {
                return null;
            }
            const errorData = await response.json().catch(() => ({ message: `HTTP ${response.status}` }));
            throw new Error(errorData.message || errorData.error || `HTTP ${response.status}`);
        }

        const data = await response.json();
        return data.result?.result || data.result || data;
    } catch (error) {
        // Handle network errors - detail is optional, so just log and return null
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            console.warn('Network error fetching avatar detail (optional):', error);
            return null;
        }
        // For other errors, return null since detail is optional
        console.warn('Error fetching avatar detail (optional):', error);
        return null;
    }
}

// Update avatar profile
// Sends the request, then again with a two-step code for as long as the API asks for one
async function avatarDashboardWithSecondFactor(host, send) {
    let fields = {};
    for (;;) {
        try {
            return await send(fields);
        } catch (error) {
            if (!/^MFA_CODE_(REQUIRED|INCORRECT)$/.test(error.errorCode || '')) throw error;
            fields = await avatarDashboardAskSecondFactor(host, error.message);
            if (!fields) throw error;
        }
    }
}

// Resolves with the fields for the code the person typed, or null if they cancel
function avatarDashboardAskSecondFactor(host, message) {
    return new Promise(resolve => {
        const box = document.createElement('div');
        box.setAttribute('data-mfa', '');
        const status = document.createElement('p');
        status.setAttribute('role', 'status');
        status.textContent = message;
        const label = document.createElement('label');
        label.textContent = 'Code from your authenticator app, or a recovery code ';
        const input = document.createElement('input');
        input.type = 'text';
        input.autocomplete = 'one-time-code';
        input.setAttribute('data-mfa-code', '');
        label.appendChild(input);
        const [confirm, cancel] = ['Continue', 'Cancel'].map(text => {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = text;
            return button;
        });
        box.append(status, label, confirm, cancel);
        host.appendChild(box);
        const done = fields => { box.remove(); resolve(fields); };
        confirm.addEventListener('click', () => {
            const value = input.value.trim();
            if (!value) { input.focus(); return; }
            done(/^\d{6}$/.test(value) ? { mfaCode: value } : { mfaRecoveryCode: value });
        });
        cancel.addEventListener('click', () => done(null));
        input.focus();
    });
}

function avatarDashboardApiError(data, fallback) {
    const error = new Error(data.result?.message || data.message || data.error || fallback);
    error.errorCode = data.result?.errorCode || data.errorCode || '';
    return error;
}

async function updateAvatarProfile(avatarId, updateData) {
    const token = getAvatarDashboardAuthToken();
    if (!token) {
        throw new Error('Not authenticated. Please log in.');
    }

    const baseUrl = getAvatarDashboardAPIBaseURL();
    const response = await fetch(`${baseUrl}/api/avatar/update-by-id/${avatarId}`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify(updateData)
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: `HTTP ${response.status}` }));
        throw avatarDashboardApiError(errorData, `HTTP ${response.status}`);
    }

    const data = await response.json();
    // The API can refuse a change with HTTP 200 and isError set
    if (data.isError || data.result?.isError) {
        throw avatarDashboardApiError(data, 'Failed to update profile.');
    }
    return data.result?.result || data.result || data;
}

// Render avatar profile display
function renderAvatarProfile(avatar, avatarDetail) {
    const container = document.getElementById('avatar-dashboard-content');
    if (!container) return;

    const karma = avatarDetail?.karma || avatar?.karma || 0;
    const xp = avatarDetail?.xp || avatar?.xp || 0;
    const level = avatarDetail?.level || avatar?.level || 1;
    const registrationDate = avatar?.createdDate 
        ? new Date(avatar.createdDate).toLocaleDateString()
        : 'N/A';

    container.innerHTML = `
        <div class="portal-section">
            <div class="avatar-dashboard-header">
                <h2 class="portal-section-title">Avatar Profile</h2>
                <button class="portal-button portal-button-primary" onclick="avatarDashboardEditProfile()">
                    <span class="portal-button-icon">✏️</span>
                    Edit Profile
                </button>
            </div>

            <div class="avatar-dashboard-grid">
                <!-- Profile Card -->
                <div class="avatar-profile-card">
                    <div class="avatar-profile-header">
                        <div class="avatar-profile-image">
                            ${avatar?.avatarPortrait?.value 
                                ? `<img src="${avatar.avatarPortrait.value}" alt="Avatar" />`
                                : `<div class="avatar-profile-placeholder">${(avatar?.firstName?.[0] || avatar?.username?.[0] || 'A').toUpperCase()}</div>`
                            }
                        </div>
                        <div class="avatar-profile-info">
                            <h3 class="avatar-profile-name">
                                ${avatar?.fullName || `${avatar?.firstName || ''} ${avatar?.lastName || ''}`.trim() || avatar?.username || 'User'}
                            </h3>
                            <p class="avatar-profile-username">@${avatar?.username || 'username'}</p>
                            <p class="avatar-profile-email">${avatar?.email || 'N/A'}</p>
                        </div>
                    </div>
                    
                    <div class="avatar-profile-details">
                        <div class="avatar-detail-item">
                            <span class="avatar-detail-label">Avatar ID:</span>
                            <span class="avatar-detail-value avatar-id-link" title="${avatar?.avatarId || avatar?.id}">
                                ${(avatar?.avatarId || avatar?.id || '').substring(0, 8)}...
                            </span>
                        </div>
                        <div class="avatar-detail-item">
                            <span class="avatar-detail-label">Registration Date:</span>
                            <span class="avatar-detail-value">${registrationDate}</span>
                        </div>
                        ${avatar?.avatarType 
                            ? `<div class="avatar-detail-item">
                                <span class="avatar-detail-label">Avatar Type:</span>
                                <span class="avatar-detail-value">${avatar.avatarType}</span>
                               </div>`
                            : ''
                        }
                    </div>
                </div>

                <!-- Statistics Card -->
                <div class="avatar-stats-card">
                    <h3 class="avatar-stats-title">Statistics</h3>
                    <div class="avatar-stats-grid">
                        <div class="avatar-stat-item">
                            <div class="avatar-stat-icon">⭐</div>
                            <div class="avatar-stat-content">
                                <div class="avatar-stat-label">Karma</div>
                                <div class="avatar-stat-value">${karma.toLocaleString()}</div>
                            </div>
                        </div>
                        <div class="avatar-stat-item">
                            <div class="avatar-stat-icon">📈</div>
                            <div class="avatar-stat-content">
                                <div class="avatar-stat-label">XP</div>
                                <div class="avatar-stat-value">${xp.toLocaleString()}</div>
                            </div>
                        </div>
                        <div class="avatar-stat-item">
                            <div class="avatar-stat-icon">🎯</div>
                            <div class="avatar-stat-content">
                                <div class="avatar-stat-label">Level</div>
                                <div class="avatar-stat-value">${level}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            ${avatarDetail 
                ? `<div class="avatar-additional-stats">
                    <h3>Additional Information</h3>
                    <div class="avatar-detail-grid">
                        ${avatarDetail.address 
                            ? `<div class="avatar-detail-item">
                                <span class="avatar-detail-label">Address:</span>
                                <span class="avatar-detail-value">${avatarDetail.address}</span>
                               </div>`
                            : ''
                        }
                        ${avatarDetail.dob 
                            ? `<div class="avatar-detail-item">
                                <span class="avatar-detail-label">Date of Birth:</span>
                                <span class="avatar-detail-value">${new Date(avatarDetail.dob).toLocaleDateString()}</span>
                               </div>`
                            : ''
                        }
                    </div>
                </div>`
                : ''
            }
        </div>
    `;
}

// Render edit profile form
function renderEditProfileForm(avatar) {
    const container = document.getElementById('avatar-dashboard-content');
    if (!container) return;

    container.innerHTML = `
        <div class="portal-section">
            <div class="avatar-dashboard-header">
                <h2 class="portal-section-title">Edit Profile</h2>
                <button class="portal-button" onclick="avatarDashboardCancelEdit()">
                    Cancel
                </button>
            </div>

            <form id="avatar-edit-form" class="avatar-edit-form" onsubmit="avatarDashboardSaveProfile(event)">
                <div class="form-group">
                    <label for="avatar-title">Title</label>
                    <select id="avatar-title" name="title" class="form-control">
                        <option value="Mr" ${avatar?.title === 'Mr' ? 'selected' : ''}>Mr</option>
                        <option value="Mrs" ${avatar?.title === 'Mrs' ? 'selected' : ''}>Mrs</option>
                        <option value="Ms" ${avatar?.title === 'Ms' ? 'selected' : ''}>Ms</option>
                        <option value="Dr" ${avatar?.title === 'Dr' ? 'selected' : ''}>Dr</option>
                    </select>
                </div>

                <div class="form-group">
                    <label for="avatar-firstname">First Name</label>
                    <input 
                        type="text" 
                        id="avatar-firstname" 
                        name="firstName" 
                        class="form-control"
                        value="${avatar?.firstName || ''}"
                        required
                    />
                </div>

                <div class="form-group">
                    <label for="avatar-lastname">Last Name</label>
                    <input 
                        type="text" 
                        id="avatar-lastname" 
                        name="lastName" 
                        class="form-control"
                        value="${avatar?.lastName || ''}"
                        required
                    />
                </div>

                <div class="form-group">
                    <label for="avatar-username">Username</label>
                    <input 
                        type="text" 
                        id="avatar-username" 
                        oninput="avatarDashboardToggleCurrentPassword()"
                        name="username" 
                        class="form-control"
                        value="${avatar?.username || ''}"
                        required
                    />
                </div>

                <div class="form-group">
                    <label for="avatar-email">Email</label>
                    <input 
                        type="email" 
                        id="avatar-email" 
                        oninput="avatarDashboardToggleCurrentPassword()"
                        name="email" 
                        class="form-control"
                        value="${avatar?.email || ''}"
                        required
                    />
                </div>

                <div class="form-group">
                    <label for="avatar-password">New Password (leave blank to keep current)</label>
                    <input 
                        type="password" 
                        id="avatar-password" 
                        autocomplete="new-password"
                        oninput="avatarDashboardToggleCurrentPassword()"
                        name="password" 
                        class="form-control"
                        placeholder="Enter new password"
                    />
                </div>

                <div class="form-group" id="avatar-current-password-group" style="display: none;">
                    <label for="avatar-current-password">Current password</label>
                    <input type="password" id="avatar-current-password" name="currentPassword" autocomplete="current-password">
                    <a href="https://oportal.oasisomniverse.one/avatar/forgot-password/" target="_blank" rel="noopener">Forgot your password, or never set one?</a>
                </div>

                <div id="avatar-edit-error" class="error-message" style="display: none;"></div>
                <div id="avatar-edit-success" class="success-message" style="display: none;"></div>

                <div class="form-actions">
                    <button type="submit" class="portal-button portal-button-primary" id="avatar-save-btn">
                        Save Changes
                    </button>
                    <button type="button" class="portal-button" onclick="avatarDashboardCancelEdit()">
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    `;
}

// Render loading state
function renderLoading() {
    const container = document.getElementById('avatar-dashboard-content');
    if (!container) return;

    container.innerHTML = `
        <div class="portal-section">
            <div class="empty-state">
                <div class="loading-spinner"></div>
                <p class="empty-state-text">Loading avatar profile...</p>
            </div>
        </div>
    `;
}

// Render error state
function renderError(error) {
    const container = document.getElementById('avatar-dashboard-content');
    if (!container) return;

    container.innerHTML = `
        <div class="portal-section">
            <div class="empty-state">
                <div class="error-icon">⚠️</div>
                <h3 class="empty-state-title">Error Loading Profile</h3>
                <p class="empty-state-text">${error || 'An error occurred while loading your avatar profile.'}</p>
                <button class="portal-button portal-button-primary" onclick="loadAvatarDashboard()">
                    Try Again
                </button>
            </div>
        </div>
    `;
}

// Render not authenticated state
function renderNotAuthenticated() {
    const container = document.getElementById('avatar-dashboard-content');
    if (!container) return;

    container.innerHTML = `
        <div class="portal-section">
            <div class="empty-state">
                <div class="error-icon">🔒</div>
                <h3 class="empty-state-title">Authentication Required</h3>
                <p class="empty-state-text">Please log in to view your avatar profile.</p>
                <button class="portal-button portal-button-primary" onclick="switchAvatarAuthMode('login')">
                    Log In
                </button>
            </div>
        </div>
    `;
}

// Main load function
async function loadAvatarDashboard() {
    console.log('Avatar dashboard module loaded');
    const container = document.getElementById('avatar-dashboard-content');
    if (!container) {
        console.error('Avatar dashboard container not found');
        return;
    }

    // Check authentication and get avatar ID
    const avatarId = getCurrentAvatarId();
    const token = getAvatarDashboardAuthToken();
    
    console.log('Avatar dashboard auth check:', { 
        hasAvatarId: !!avatarId, 
        hasToken: !!token,
        avatarId: avatarId 
    });
    
    if (!avatarId) {
        console.warn('No avatar ID found in auth data');
        renderNotAuthenticated();
        return;
    }
    
    if (!token) {
        console.warn('No auth token found');
        renderNotAuthenticated();
        return;
    }

    // Set loading state
    avatarDashboardState.isLoading = true;
    avatarDashboardState.error = null;
    renderLoading();

    try {
        // Fetch avatar profile and detail in parallel
        const [avatar, avatarDetail] = await Promise.all([
            fetchAvatarProfile(avatarId),
            fetchAvatarDetail(avatarId).catch((err) => {
                console.warn('Avatar detail fetch failed (optional):', err);
                return null; // Detail might fail if not authorized
            })
        ]);

        avatarDashboardState.avatar = avatar;
        avatarDashboardState.avatarDetail = avatarDetail;
        avatarDashboardState.isLoading = false;

        console.log('Avatar data loaded successfully:', { 
            hasAvatar: !!avatar, 
            hasDetail: !!avatarDetail 
        });
        
        renderAvatarProfile(avatar, avatarDetail);
    } catch (error) {
        console.error('Error loading avatar dashboard:', error);
        avatarDashboardState.error = error.message;
        avatarDashboardState.isLoading = false;
        
        // Provide more helpful error messages
        let errorMessage = error.message;
        if (error.message.includes('Failed to connect') || error.message.includes('fetch')) {
            errorMessage = `Unable to connect to the API. Please check your connection and ensure the API is running at ${getAvatarDashboardAPIBaseURL()}`;
        } else if (error.message.includes('401') || error.message.includes('403')) {
            errorMessage = 'Authentication failed. Please log in again.';
        }
        
        renderError(errorMessage);
    }
}

// Edit profile function
function avatarDashboardEditProfile() {
    if (!avatarDashboardState.avatar) {
        loadAvatarDashboard();
        return;
    }
    avatarDashboardState.isEditing = true;
    renderEditProfileForm(avatarDashboardState.avatar);
}

// Cancel edit function
function avatarDashboardCancelEdit() {
    avatarDashboardState.isEditing = false;
    if (avatarDashboardState.avatar) {
        renderAvatarProfile(avatarDashboardState.avatar, avatarDashboardState.avatarDetail);
    } else {
        loadAvatarDashboard();
    }
}

// The email or password differs from what the account has now
function avatarDashboardCredentialChanges() {
    const email = (document.getElementById('avatar-email')?.value || '').trim();
    const password = document.getElementById('avatar-password')?.value || '';
    const username = (document.getElementById('avatar-username')?.value || '').trim();
    return {
        username: username !== '' && username !== (avatarDashboardState.avatar?.username || ''),
        email: email !== '' && email !== (avatarDashboardState.avatar?.email || ''),
        password: password !== ''
    };
}

// Ask for the current password only when the username, email or password is being changed
function avatarDashboardToggleCurrentPassword() {
    const changes = avatarDashboardCredentialChanges();
    const needed = changes.username || changes.email || changes.password;
    const group = document.getElementById('avatar-current-password-group');
    const input = document.getElementById('avatar-current-password');
    if (!group || !input) return;
    group.style.display = needed ? '' : 'none';

    // Say before saving that a password change signs them out
    let note = document.getElementById('avatar-password-note');
    if (!note) {
        note = document.createElement('p');
        note.id = 'avatar-password-note';
        note.textContent = 'After changing your password you will need to sign in again.';
        group.parentNode.insertBefore(note, group);
    }
    note.style.display = changes.password ? '' : 'none';
    input.required = needed;
    if (!needed) input.value = '';
}

// Save profile function
async function avatarDashboardSaveProfile(event) {
    event.preventDefault();
    
    const avatarId = getCurrentAvatarId();
    if (!avatarId) {
        alert('Not authenticated. Please log in.');
        return;
    }

    const form = event.target;
    const formData = new FormData(form);
    const updateData = {
        title: formData.get('title') || undefined,
        firstName: formData.get('firstName') || undefined,
        lastName: formData.get('lastName') || undefined,
        username: formData.get('username') || undefined,
        email: formData.get('email') || undefined,
        password: formData.get('password') || undefined
    };

    const changes = avatarDashboardCredentialChanges();
    if (!changes.username) delete updateData.username;
    if (!changes.email) delete updateData.email;
    if (changes.username || changes.email || changes.password) updateData.currentPassword = formData.get('currentPassword') || undefined;

    // A password change ends the session, so a new email could not be confirmed afterwards
    if (changes.password && changes.email) {
        const box = document.getElementById('avatar-edit-error');
        if (box) {
            box.textContent = 'Change your password and your email one at a time.';
            box.style.display = 'block';
        }
        return;
    }

    // The API requires a new password to be confirmed
    if (updateData.password) updateData.confirmPassword = updateData.password;

    // Remove undefined values
    Object.keys(updateData).forEach(key => {
        if (updateData[key] === undefined || updateData[key] === '') {
            delete updateData[key];
        }
    });

    const errorDiv = document.getElementById('avatar-edit-error');
    const successDiv = document.getElementById('avatar-edit-success');
    const saveBtn = document.getElementById('avatar-save-btn');

    // Hide previous messages
    if (errorDiv) errorDiv.style.display = 'none';
    if (successDiv) successDiv.style.display = 'none';

    // Disable save button
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
    }

    try {
        const previousEmail = avatarDashboardState.avatar?.email || '';
        const updatedAvatar = await avatarDashboardWithSecondFactor(form.parentNode,
            fields => updateAvatarProfile(avatarId, { ...updateData, ...fields }));
        avatarDashboardState.avatar = updatedAvatar;

        // Update localStorage auth data
        try {
            const authData = localStorage.getItem('oasis_auth');
            if (authData) {
                const auth = JSON.parse(authData);
                auth.avatar = { ...auth.avatar, ...updatedAvatar };
                localStorage.setItem('oasis_auth', JSON.stringify(auth));
            }
        } catch (e) {
            console.warn('Could not update localStorage:', e);
        }

        // A password change ends every session, including this one, so go straight to sign-in
        if (changes.password) {
            if (saveBtn) saveBtn.textContent = 'Saved';
            if (successDiv) {
                successDiv.textContent = 'Password changed. Please sign in again.';
                successDiv.style.display = 'block';
            }
            avatarDashboardSignInAgain('Password changed. Please sign in again.');
            return;
        }

        // A pending email change comes back with the old address still on the avatar
        const returnedEmail = updatedAvatar?.email;
        if (changes.email && returnedEmail && returnedEmail.toLowerCase() !== updateData.email.toLowerCase()) {
            if (saveBtn) saveBtn.textContent = 'Saved';
            avatarDashboardShowEmailCode(form.parentNode, updateData.email, previousEmail);
            return;
        }

        // Show success message
        if (successDiv) {
            successDiv.textContent = changes.email
                ? 'Profile updated. Verify your new email address, then sign in again.'
                : 'Profile updated successfully!';
            successDiv.style.display = 'block';
        }

        // Reload profile after a short delay. An email change ends the session, so keep the message on screen
        if (!changes.email) {
            setTimeout(() => {
                avatarDashboardState.isEditing = false;
                loadAvatarDashboard();
            }, 1500);
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        if (errorDiv) {
            errorDiv.textContent = error.message || 'Failed to update profile. Please try again.';
            errorDiv.style.display = 'block';
        }
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save Changes';
        }
    } finally {
        const currentPassword = document.getElementById('avatar-current-password');
        if (currentPassword) currentPassword.value = '';
    }
}

// Export to window
if (typeof window !== 'undefined') {
    window.loadAvatarDashboard = loadAvatarDashboard;
    window.avatarDashboardEditProfile = avatarDashboardEditProfile;
    window.avatarDashboardCancelEdit = avatarDashboardCancelEdit;
    window.avatarDashboardSaveProfile = avatarDashboardSaveProfile;
}

// The step shown while an email change waits for the code sent to the new address.
// It is only shown when the API reports the change as pending.
function avatarDashboardShowEmailCode(host, newEmail, oldEmail) {
    const element = (tag, text, attributes) => {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        Object.entries(attributes || {}).forEach(([name, value]) => node.setAttribute(name, value));
        return node;
    };
    host.querySelector('[data-email-code]')?.remove();
    const step = element('div', '', { 'data-email-code': '' });
    step.appendChild(element('p', `We sent a confirmation code to ${newEmail}. Your current address, ${oldEmail}, stays in use until you enter it. If nothing arrives, check the address and send the code again.`));
    const codeLabel = element('label', 'Confirmation code ');
    const code = element('input', '', { type: 'text', autocomplete: 'one-time-code', inputmode: 'numeric', 'data-code': '' });
    codeLabel.appendChild(code);
    const passwordLabel = element('label', 'Current password, to send a new code ');
    const password = element('input', '', { type: 'password', autocomplete: 'current-password', 'data-resend-password': '' });
    passwordLabel.appendChild(password);
    passwordLabel.style.display = 'none';
    const confirm = element('button', 'Confirm', { type: 'button' });
    const resend = element('button', 'Send a new code', { type: 'button' });
    const cancel = element('button', 'Cancel', { type: 'button' });
    const status = element('p', '', { role: 'status' });
    step.append(codeLabel, passwordLabel, confirm, resend, cancel, status);
    host.appendChild(step);

    const send = async (path, body) => {
        const response = await fetch(`${getAvatarDashboardAPIBaseURL()}/api/avatar/${path}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${getAvatarDashboardAuthToken()}`, 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(body)
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || data.isError || data.result?.isError) {
            throw avatarDashboardApiError(data, `HTTP ${response.status}`);
        }
    };
    const run = async (message, action) => {
        [confirm, resend, cancel].forEach(button => { button.disabled = true; });
        status.textContent = message;
        try {
            await action();
        } catch (error) {
            status.textContent = error.message;
            [confirm, resend, cancel].forEach(button => { button.disabled = false; });
        }
    };

    confirm.addEventListener('click', () => {
        const value = code.value.trim();
        if (!value) { status.textContent = 'Enter the code from the email.'; return; }
        code.value = '';
        run('Checking the code...', async () => {
            await send('confirm-email-change', { code: value });
            // Confirming ends every session, so this one is cleared and the person signs in again
            status.textContent = 'Your email address has been changed. Taking you to sign in...';
            avatarDashboardSignInAgain('Your email address has been changed. Please sign in again.');
        });
    });
    resend.addEventListener('click', () => {
        if (!password.value) {
            passwordLabel.style.display = '';
            status.textContent = 'Enter your current password, then send a new code.';
            password.focus();
            return;
        }
        const value = password.value;
        password.value = '';
        run('Sending a new code...', async () => {
            await avatarDashboardWithSecondFactor(host, fields => send('change-email', { currentPassword: value, newEmail, ...fields }));
            passwordLabel.style.display = 'none';
            status.textContent = `A new code is on its way to ${newEmail}.`;
            [confirm, resend, cancel].forEach(button => { button.disabled = false; });
        });
    });
    cancel.addEventListener('click', () => {
        step.remove();
        avatarDashboardState.isEditing = false;
        loadAvatarDashboard();
    });
    code.focus();
}

// Some changes end every session: clear this one, reload, then open the portal's sign-in panel and say why
function avatarDashboardSignInAgain(message) {
    localStorage.removeItem('oasis_auth');
    localStorage.removeItem('oasis_jwt');
    sessionStorage.setItem('oasis_sign_in_again', message);
    setTimeout(() => window.location.reload(), 1500);
}

function avatarDashboardAskToSignInAgain() {
    const message = sessionStorage.getItem('oasis_sign_in_again');
    if (!message) return;
    sessionStorage.removeItem('oasis_sign_in_again');
    if (typeof openLoginModal === 'function') openLoginModal();
    const box = document.getElementById('avatarAuthError');
    if (box) {
        box.textContent = message;
        box.style.display = 'block';
    }
}

if (document.readyState === 'complete') {
    avatarDashboardAskToSignInAgain();
} else {
    window.addEventListener('load', avatarDashboardAskToSignInAgain);
}
