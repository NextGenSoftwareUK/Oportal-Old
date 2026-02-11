/**
 * Games Dashboard - One dashboard for multiple STAR/OASIS games.
 * Shows avatar summary (karma, NFTs, quests) and game cards with "Play" links
 * that pass ONODE base URL and JWT so games connect with the same identity.
 */

// Optional: set window.GAMES_ISOCITY_BASE_URL to your IsoCity app URL (e.g. https://isocity.example.com or http://localhost:3000)
const GAMES_ISOCITY_BASE_URL = (typeof window !== 'undefined' && window.GAMES_ISOCITY_BASE_URL) || 'http://localhost:3000';
// Optional: set window.GAMES_DOOM_BASE_URL to your Doom app URL. Doom server defaults to 8765 (or 8766 if 8765 is in use).
const GAMES_DOOM_BASE_URL = (typeof window !== 'undefined' && window.GAMES_DOOM_BASE_URL) || 'http://localhost:8765';

const gamesDashboardState = {
    baseUrl: null,
    token: null,
    avatarId: null,
    avatar: null,
    stats: { karma: 0, nfts: 0, quests: 0 },
    games: [
        {
            id: 'isocity',
            name: 'IsoCity',
            description: 'Build and manage your city. Save worlds to STAR, complete quests, earn karma and NFTs.',
            playPath: GAMES_ISOCITY_BASE_URL + '/',
            supportsStar: true,
            icon: '🏙️',
            logoUrl: 'logos/isocity-logo.png'
        },
        {
            id: 'doom',
            name: 'Doom',
            description: 'Classic DOOM in the browser. Play with your OASIS avatar in the game page.',
            playPath: GAMES_DOOM_BASE_URL + '/',
            supportsStar: true,
            icon: '🔫',
            logoUrl: 'logos/doom-logo.png'
        }
        // Add more games: { id, name, description, playPath (full URL or path), supportsStar, icon }
    ]
};

/**
 * Get ONODE base URL (same as OASIS API for World/Avatar).
 */
function getGamesONODEBaseURL() {
    if (gamesDashboardState.baseUrl) return gamesDashboardState.baseUrl;
    if (typeof getOASISAPIBaseURL === 'function') return getOASISAPIBaseURL();
    if (typeof oasisAPI !== 'undefined' && oasisAPI.baseURL) return oasisAPI.baseURL;
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;
    if (hostname === 'localhost' || hostname === '127.0.0.1') return 'http://localhost:5003';
    return protocol === 'https:' ? 'https://api.oasisweb4.com' : 'http://api.oasisweb4.com';
}

/**
 * Get auth token from portal auth.
 */
function getGamesAuthToken() {
    if (gamesDashboardState.token) return gamesDashboardState.token;
    if (typeof getAuthToken === 'function') return getAuthToken();
    try {
        const authData = localStorage.getItem('oasis_auth');
        if (authData) {
            const auth = JSON.parse(authData);
            return auth.token || auth.jwtToken || auth.accessToken || null;
        }
    } catch (e) { console.error(e); }
    return null;
}

/**
 * Get avatar ID.
 */
function getGamesAvatarId() {
    if (gamesDashboardState.avatarId) return gamesDashboardState.avatarId;
    if (typeof getAvatarId === 'function') return getAvatarId();
    try {
        const authData = localStorage.getItem('oasis_auth');
        if (authData) {
            const auth = JSON.parse(authData);
            return auth.avatarId || auth.avatar?.avatarId || auth.avatar?.id || null;
        }
    } catch (e) { console.error(e); }
    return null;
}

/**
 * Build play URL for a game: append ?onode=...&token=... when supportsStar and we have token.
 * playPath can be relative (e.g. /isocity/) or absolute (e.g. https://isocity.example.com/).
 */
function getGameLaunchUrl(game) {
    const baseUrl = getGamesONODEBaseURL();
    const token = getGamesAuthToken();
    let url = game.playPath;
    if (!url) return '#';
    if (url.startsWith('/') && !url.startsWith('//')) {
        url = window.location.origin + url;
    }
    if (game.supportsStar && baseUrl && token) {
        const sep = url.indexOf('?') >= 0 ? '&' : '?';
        url += sep + 'onode=' + encodeURIComponent(baseUrl) + '&token=' + encodeURIComponent(token);
    }
    return url;
}

/**
 * Load avatar summary (karma, NFTs, quests) from STAR/OASIS if available.
 */
async function loadGamesDashboardStats() {
    const avatarId = getGamesAvatarId();
    const token = getGamesAuthToken();
    const baseUrl = getGamesONODEBaseURL();
    if (!avatarId || !token || !baseUrl) return;

    try {
        const res = await fetch(baseUrl + '/api/avatar/get-avatar-detail-by-id/' + avatarId, {
            headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/json' }
        });
        if (res.ok) {
            const data = await res.json();
            const detail = data?.result ?? data;
            if (detail) {
                gamesDashboardState.avatar = detail;
                gamesDashboardState.stats.karma = detail.karma ?? detail.karmaPoints ?? 0;
            }
        }
    } catch (e) { console.warn('Games dashboard: could not load avatar detail', e); }

    // Optional: load NFT count / quest count from other endpoints if available
}

/**
 * Render the Games tab: avatar summary + game cards with Play buttons.
 */
function renderGamesDashboard() {
    const token = getGamesAuthToken();
    const avatarId = getGamesAvatarId();
    const isLoggedIn = !!(token && avatarId);
    const stats = gamesDashboardState.stats;
    const avatar = gamesDashboardState.avatar;

    const summaryHtml = isLoggedIn
        ? `
            <div class="portal-section" style="margin-bottom: 2rem;">
                <div class="portal-section-header">
                    <div>
                        <h2 class="portal-section-title">Your OASIS identity</h2>
                        <p class="portal-section-subtitle">One avatar across all games — karma, NFTs, and quests</p>
                    </div>
                </div>
                <div class="stats-grid" style="max-width: 600px;">
                    <div class="stat-card">
                        <div class="stat-label">Karma</div>
                        <div class="stat-value" id="games-stat-karma">${stats.karma}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">NFTs</div>
                        <div class="stat-value" id="games-stat-nfts">${stats.nfts || '—'}</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-label">Active quests</div>
                        <div class="stat-value" id="games-stat-quests">${stats.quests || '—'}</div>
                    </div>
                </div>
                ${avatar && (avatar.username || avatar.email) ? `<p class="portal-section-subtitle" style="margin-top: 0.5rem;">Playing as <strong>${avatar.username || avatar.email || 'Avatar'}</strong></p>` : ''}
            </div>`
        : `
            <div class="portal-section" style="margin-bottom: 2rem;">
                <div class="portal-card">
                    <p class="empty-state-text">Sign in to use your OASIS identity in games (karma, NFTs, quests).</p>
                    <button type="button" class="portal-btn portal-button-primary" onclick="typeof switchTab === 'function' && switchTab('avatar')">Sign in</button>
                </div>
            </div>`;

    const gameCards = gamesDashboardState.games.map(function (game) {
        const launchUrl = getGameLaunchUrl(game);
        const canPlay = !game.supportsStar || (getGamesONODEBaseURL() && getGamesAuthToken());
        const iconHtml = game.logoUrl
            ? '<img src="' + game.logoUrl + '" alt="" style="width: 48px; height: 48px; object-fit: contain;" onerror="this.style.display=\'none\'; this.nextElementSibling.style.display=\'inline\';"><span style="display:none; font-size: 2rem;">' + (game.icon || '🎮') + '</span>'
            : '<span style="font-size: 2rem;">' + (game.icon || '🎮') + '</span>';
        return `
            <div class="portal-card" style="padding: 1.5rem;">
                <div style="display: flex; align-items: flex-start; gap: 1rem;">
                    <span style="flex-shrink: 0; width: 48px; height: 48px; display: flex; align-items: center; justify-content: center;">${iconHtml}</span>
                    <div style="flex: 1;">
                        <h3 style="font-size: 1.25rem; font-weight: 500; color: var(--text-primary); margin-bottom: 0.5rem;">${game.name}</h3>
                        <p style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 1rem;">${game.description}</p>
                        <a href="${launchUrl}" target="_blank" rel="noopener" class="portal-btn portal-button-primary" ${!canPlay && game.supportsStar ? 'style="opacity: 0.7;" title="Sign in to play with STAR"' : ''}>Play</a>
                    </div>
                </div>
            </div>`;
    }).join('');

    return `
        <div class="portal-section">
            <div style="margin-bottom: 2rem;">
                <h2 style="font-size: 1.5rem; font-weight: 300; color: var(--text-primary); margin-bottom: 0.5rem;">Games</h2>
                <p style="font-size: 0.875rem; color: var(--text-secondary);">One dashboard for all STAR-powered games. Play with the same avatar, karma, and rewards.</p>
            </div>
            ${summaryHtml}
            <div class="portal-section-header">
                <div>
                    <h2 class="portal-section-title">Available games</h2>
                    <p class="portal-section-subtitle">Launch any game; your session is passed so you stay signed in</p>
                </div>
            </div>
            <div class="portal-grid" style="grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 1.5rem;">
                ${gameCards}
            </div>

            <div class="portal-section-header" style="margin-top: 3rem;">
                <div>
                    <h2 class="portal-section-title">Quest SDK</h2>
                    <p class="portal-section-subtitle">Connect your open-source game to OASIS avatar and cross-game quests</p>
                </div>
            </div>
            <div class="portal-card" style="padding: 1.5rem;">
                <p style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 1rem;">One identity and quests that persist across games. Add the SDK, read <code>onode</code> + <code>token</code> from the Play link, and call <code>completeObjective(gameId, objectiveKey)</code> when objectives are achieved.</p>
                <pre style="background: rgba(0,0,0,0.3); padding: 1rem; border-radius: 6px; font-size: 0.8rem; overflow-x: auto; margin-bottom: 1rem;"><code>npm install @oasis/quest-sdk</code></pre>
                <p style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.5rem;">Repo: <strong>OASIS_CLEAN/QuestSDK</strong> — feature it on the OASIS website and in this portal.</p>
                <a href="https://github.com/NextGenSoftware-OASIS/OASIS_CLEAN/tree/main/QuestSDK" target="_blank" rel="noopener" class="portal-btn portal-button-primary" style="display: inline-block;">Quest SDK on GitHub</a>
            </div>
        </div>`;
}

/**
 * Load and render the Games dashboard tab.
 */
function loadGamesDashboard() {
    const container = document.getElementById('games-dashboard-content');
    if (!container) return;

    gamesDashboardState.baseUrl = getGamesONODEBaseURL();
    gamesDashboardState.token = getGamesAuthToken();
    gamesDashboardState.avatarId = getGamesAvatarId();

    container.innerHTML = '<div class="empty-state"><p class="empty-state-text">Loading games...</p></div>';

    loadGamesDashboardStats().then(function () {
        container.innerHTML = renderGamesDashboard();
    }).catch(function () {
        container.innerHTML = renderGamesDashboard();
    });
}

if (typeof window !== 'undefined') {
    window.loadGamesDashboard = loadGamesDashboard;
    window.getGameLaunchUrl = getGameLaunchUrl;
    window.getGamesONODEBaseURL = getGamesONODEBaseURL;
    window.getGamesAuthToken = getGamesAuthToken;
}
