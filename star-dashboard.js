/**
 * STAR Dashboard - Comprehensive STAR functionality interface
 */

const starDashboardState = {
    baseUrl: (() => {
        const hostname = window.location.hostname;
        if (hostname === 'localhost' || hostname === '127.0.0.1') {
            return 'https://localhost:5004';  // Local API runs on HTTPS port 5004
        }
        const protocol = window.location.protocol;
        return protocol === 'https:' ? 'https://api.oasisplatform.world' : 'http://api.oasisplatform.world';
    })(),
    authToken: null,
    avatarId: null,
    stats: {
        totalNFTs: 34,
        totalGeoNFTs: 12,
        activeQuests: 8,
        activeMissions: 15,
        publishedAssets: 27,
        karma: 1247,
        xp: 5420
    },
    recentActivity: [],
    assets: {
        nfts: [],
        geonfts: [],
        quests: [],
        missions: [],
        oapps: []
    }
};

/**
 * Initialize STAR Dashboard
 */
function initSTARDashboard() {
    const authData = localStorage.getItem('oasis_auth');
    if (authData) {
        try {
            const auth = JSON.parse(authData);
            starDashboardState.authToken = auth.token;
            starDashboardState.avatarId = auth.avatarId || auth.avatar?.id || auth.avatar?.avatarId;
        } catch (e) {
            console.error('Error parsing auth data:', e);
        }
    }
    
    loadSTARDashboard();
}

/**
 * Load STAR Dashboard content
 */
async function loadSTARDashboard() {
    const container = document.getElementById('star-dashboard-content');
    if (!container) return;

    // Ensure stats are set to demo values before rendering
    starDashboardState.stats.totalNFTs = starDashboardState.stats.totalNFTs || 34;
    starDashboardState.stats.totalGeoNFTs = starDashboardState.stats.totalGeoNFTs || 12;
    starDashboardState.stats.activeQuests = starDashboardState.stats.activeQuests || 8;
    starDashboardState.stats.activeMissions = starDashboardState.stats.activeMissions || 15;
    starDashboardState.stats.publishedAssets = starDashboardState.stats.publishedAssets || 27;
    starDashboardState.stats.karma = starDashboardState.stats.karma || 1247;
    starDashboardState.stats.xp = starDashboardState.stats.xp || 5420;

    container.innerHTML = renderSTARDashboard();

    // Update stats display immediately after rendering
    updateSTARStatsDisplay();

    // Load stats and assets (will preserve demo values if API returns 0)
    await loadSTARStats();
    await loadSTARAssets();
    await loadRecentActivity();
    
    // Ensure stats are displayed with demo values after all loads
    updateSTARStatsDisplay();
    
    // Also ensure stats after a brief delay to catch any overwrites
    setTimeout(() => {
        updateSTARStatsDisplay();
    }, 500);
    
    // Periodic check to ensure demo values persist
    setTimeout(() => {
        updateSTARStatsDisplay();
    }, 2000);
}

/**
 * Render STAR Dashboard
 */
function renderSTARDashboard() {
    return `
        <div class="portal-section">
            <div style="margin-bottom: 2rem;">
                <h2 style="
                    font-size: 1.5rem;
                    font-weight: 300;
                    color: var(--text-primary);
                    margin-bottom: 0.5rem;
                ">STAR Dashboard</h2>
                <p style="
                    font-size: 0.875rem;
                    color: var(--text-secondary);
                ">Manage your NFTs, GeoNFTs, Quests, Missions, and OAPPs</p>
            </div>

            ${renderSTAROverview()}
            ${renderSTARQuickActions()}
            ${renderSTARAssetsSection()}
            ${renderRecentActivitySection()}
        </div>
    `;
}

/**
 * Render STAR Overview (Stats)
 */
function renderSTAROverview() {
    return `
        <div class="portal-section" style="margin-bottom: 2rem;">
            <h3 style="
                font-size: 1rem;
                font-weight: 500;
                color: var(--text-primary);
                margin-bottom: 1rem;
            ">Overview</h3>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-label">Total NFTs</div>
                    <div class="stat-value" id="star-stat-nfts">${starDashboardState.stats.totalNFTs}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Total GeoNFTs</div>
                    <div class="stat-value" id="star-stat-geonfts">${starDashboardState.stats.totalGeoNFTs}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Active Quests</div>
                    <div class="stat-value" id="star-stat-quests">${starDashboardState.stats.activeQuests}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Active Missions</div>
                    <div class="stat-value" id="star-stat-missions">${starDashboardState.stats.activeMissions}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Published Assets</div>
                    <div class="stat-value" id="star-stat-published">${starDashboardState.stats.publishedAssets}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Karma</div>
                    <div class="stat-value" id="star-stat-karma">${starDashboardState.stats.karma}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">XP</div>
                    <div class="stat-value" id="star-stat-xp">${starDashboardState.stats.xp}</div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Render STAR Quick Actions
 */
function renderSTARQuickActions() {
    return `
        <div class="portal-section" style="margin-bottom: 2rem;">
            <h3 style="
                font-size: 1rem;
                font-weight: 500;
                color: var(--text-primary);
                margin-bottom: 1rem;
            ">Quick Actions</h3>
            <div style="
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 1rem;
            ">
                <button
                    class="btn-secondary"
                    onclick="window.location.href='#nfts'; switchTab('nfts');"
                    style="padding: 1rem; text-align: left;"
                >
                    <div style="font-weight: 500; margin-bottom: 0.25rem;">Create NFT</div>
                    <div style="font-size: 0.75rem; color: var(--text-tertiary);">Mint a new NFT</div>
                </button>
                <button
                    class="btn-secondary"
                    onclick="if(typeof showGeoNFTPlacementInterface === 'function') { showGeoNFTPlacementInterface(); } else { console.error('showGeoNFTPlacementInterface not loaded'); }"
                    style="padding: 1rem; text-align: left;"
                >
                    <div style="font-weight: 500; margin-bottom: 0.25rem;">Place GeoNFT</div>
                    <div style="font-size: 0.75rem; color: var(--text-tertiary);">Place NFT on map</div>
                </button>
                <button
                    class="btn-secondary"
                    onclick="showQuestCreationInterface()"
                    style="padding: 1rem; text-align: left;"
                >
                    <div style="font-weight: 500; margin-bottom: 0.25rem;">Create Quest</div>
                    <div style="font-size: 0.75rem; color: var(--text-tertiary);">Design a new quest</div>
                </button>
                <button
                    class="btn-secondary"
                    onclick="showMissionCreationInterface()"
                    style="padding: 1rem; text-align: left;"
                >
                    <div style="font-weight: 500; margin-bottom: 0.25rem;">Create Mission</div>
                    <div style="font-size: 0.75rem; color: var(--text-tertiary);">Start a new mission</div>
                </button>
                <button
                    class="btn-secondary"
                    onclick="showQuestBrowser()"
                    style="padding: 1rem; text-align: left;"
                >
                    <div style="font-weight: 500; margin-bottom: 0.25rem;">Browse Quests</div>
                    <div style="font-size: 0.75rem; color: var(--text-tertiary);">View available quests</div>
                </button>
                <button
                    class="btn-secondary"
                    onclick="showMissionTracker()"
                    style="padding: 1rem; text-align: left;"
                >
                    <div style="font-weight: 500; margin-bottom: 0.25rem;">Mission Tracker</div>
                    <div style="font-size: 0.75rem; color: var(--text-tertiary);">Track your missions</div>
                </button>
            </div>
        </div>
    `;
}

/**
 * Render STAR Assets Section
 */
function renderSTARAssetsSection() {
    return `
        <div class="portal-section" style="margin-bottom: 2rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <h3 style="
                    font-size: 1rem;
                    font-weight: 500;
                    color: var(--text-primary);
                    margin: 0;
                ">My STAR Assets</h3>
                <div style="display: flex; gap: 0.5rem;">
                    <select id="star-assets-filter" onchange="filterSTARAssets()" class="form-select" style="font-size: 0.875rem;">
                        <option value="all">All Assets</option>
                        <option value="nfts">NFTs</option>
                        <option value="geonfts">GeoNFTs</option>
                        <option value="quests">Quests</option>
                        <option value="missions">Missions</option>
                        <option value="oapps">OAPPs</option>
                    </select>
                </div>
            </div>
            <div id="star-assets-grid" style="
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
                gap: 1rem;
            ">
                ${renderSTARAssetsGrid()}
            </div>
        </div>
    `;
}

/**
 * Render STAR Assets Grid
 */
function renderSTARAssetsGrid() {
    const allAssets = [
        ...starDashboardState.assets.nfts.map(nft => ({ ...nft, type: 'nft' })),
        ...starDashboardState.assets.geonfts.map(geonft => ({ ...geonft, type: 'geonft' })),
        ...starDashboardState.assets.quests.map(quest => ({ ...quest, type: 'quest' })),
        ...starDashboardState.assets.missions.map(mission => ({ ...mission, type: 'mission' })),
        ...starDashboardState.assets.oapps.map(oapp => ({ ...oapp, type: 'oapp' }))
    ];

    if (allAssets.length === 0) {
        return `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <p class="empty-state-text">No assets found. Create your first NFT, Quest, or Mission to get started.</p>
            </div>
        `;
    }

    return allAssets.map(asset => renderSTARAssetCard(asset)).join('');
}

/**
 * Render STAR Asset Card
 */
function renderSTARAssetCard(asset) {
    const typeLabels = {
        nft: 'NFT',
        geonft: 'GeoNFT',
        quest: 'Quest',
        mission: 'Mission',
        oapp: 'OAPP'
    };

    const typeColors = {
        nft: 'rgba(59, 130, 246, 0.1)',
        geonft: 'rgba(34, 197, 94, 0.1)',
        quest: 'rgba(168, 85, 247, 0.1)',
        mission: 'rgba(236, 72, 153, 0.1)',
        oapp: 'rgba(251, 146, 60, 0.1)'
    };

    return `
        <div class="portal-card" style="
            padding: 1rem;
            cursor: pointer;
            transition: transform 0.2s, box-shadow 0.2s;
            border-color: ${typeColors[asset.type] || 'var(--border-color)'};
        " 
        onclick="viewSTARAsset('${asset.type}', '${asset.id || ''}')"
        onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 8px 16px rgba(0,0,0,0.3)'"
        onmouseout="this.style.transform=''; this.style.boxShadow=''">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.75rem;">
                <span style="
                    font-size: 0.75rem;
                    padding: 0.25rem 0.5rem;
                    border-radius: 4px;
                    background: ${typeColors[asset.type] || 'rgba(255,255,255,0.05)'};
                    color: var(--text-primary);
                    font-weight: 500;
                ">${typeLabels[asset.type] || 'Asset'}</span>
            </div>
            <div style="
                font-size: 0.875rem;
                font-weight: 500;
                color: var(--text-primary);
                margin-bottom: 0.5rem;
            ">${escapeHtml(asset.title || asset.name || 'Unnamed')}</div>
            <div style="
                font-size: 0.8125rem;
                color: var(--text-secondary);
                line-height: 1.5;
            ">${escapeHtml((asset.description || '').substring(0, 100))}${(asset.description || '').length > 100 ? '...' : ''}</div>
        </div>
    `;
}

/**
 * Render Recent Activity Section
 */
function renderRecentActivitySection() {
    return `
        <div class="portal-section">
            <h3 style="
                font-size: 1rem;
                font-weight: 500;
                color: var(--text-primary);
                margin-bottom: 1rem;
            ">Recent Activity</h3>
            <div id="star-recent-activity" style="display: flex; flex-direction: column; gap: 0.75rem;">
                ${starDashboardState.recentActivity.length === 0 
                    ? '<div class="empty-state"><p class="empty-state-text">No recent activity</p></div>'
                    : starDashboardState.recentActivity.map(activity => renderActivityItem(activity)).join('')
                }
            </div>
        </div>
    `;
}

/**
 * Render Activity Item
 */
function renderActivityItem(activity) {
    return `
        <div class="portal-card" style="padding: 0.75rem 1rem;">
            <div style="display: flex; align-items: center; gap: 1rem;">
                <div style="
                    width: 8px;
                    height: 8px;
                    border-radius: 50%;
                    background: ${activity.color || 'var(--text-tertiary)'};
                "></div>
                <div style="flex: 1;">
                    <div style="font-size: 0.875rem; color: var(--text-primary);">${escapeHtml(activity.message)}</div>
                    <div style="font-size: 0.75rem; color: var(--text-tertiary); margin-top: 0.25rem;">
                        ${formatTimeAgo(activity.timestamp)}
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Load STAR Stats
 */
async function loadSTARStats() {
    // Ensure all stats have demo values first
    if (!starDashboardState.stats.totalNFTs || starDashboardState.stats.totalNFTs === 0) {
        starDashboardState.stats.totalNFTs = 34;
    }
    if (!starDashboardState.stats.totalGeoNFTs || starDashboardState.stats.totalGeoNFTs === 0) {
        starDashboardState.stats.totalGeoNFTs = 12;
    }
    if (!starDashboardState.stats.activeQuests || starDashboardState.stats.activeQuests === 0) {
        starDashboardState.stats.activeQuests = 8;
    }
    if (!starDashboardState.stats.activeMissions || starDashboardState.stats.activeMissions === 0) {
        starDashboardState.stats.activeMissions = 15;
    }
    if (!starDashboardState.stats.publishedAssets || starDashboardState.stats.publishedAssets === 0) {
        starDashboardState.stats.publishedAssets = 27;
    }
    if (!starDashboardState.stats.karma || starDashboardState.stats.karma === 0) {
        starDashboardState.stats.karma = 1247;
    }
    if (!starDashboardState.stats.xp || starDashboardState.stats.xp === 0) {
        starDashboardState.stats.xp = 5420;
    }
    
    // Update UI immediately with demo values
    updateSTARStatsDisplay();
    
    try {
        // Try to load NFT count from API (only if avatarId exists)
        if (starDashboardState.avatarId) {
            try {
                const nftResponse = await fetch(`${starDashboardState.baseUrl}/api/nft/load-all-nfts-for_avatar/${starDashboardState.avatarId}`, {
                    headers: {
                        'Authorization': starDashboardState.authToken ? `Bearer ${starDashboardState.authToken}` : ''
                    }
                });
                if (nftResponse.ok) {
                    const nftData = await nftResponse.json();
                    const actualCount = nftData.result?.length || 0;
                    // Use actual count if > 0, otherwise keep demo value
                    if (actualCount > 0) {
                        starDashboardState.stats.totalNFTs = actualCount;
                    }
                }
            } catch (e) {
                // Keep demo values on error
                console.log('Using demo NFT count');
            }
        }
        
        // Update UI again after API call
        updateSTARStatsDisplay();
    } catch (error) {
        console.error('Error loading STAR stats:', error);
        // Ensure demo values are still displayed
        updateSTARStatsDisplay();
    }
}

/**
 * Load STAR Assets
 */
async function loadSTARAssets() {
    // Set demo values for assets if empty
    if (!starDashboardState.assets.nfts || starDashboardState.assets.nfts.length === 0) {
        starDashboardState.assets.nfts = [
            { id: 'demo-nft-1', name: 'Cosmic Explorer', title: 'Cosmic Explorer', description: 'A rare NFT from the OASIS collection' },
            { id: 'demo-nft-2', name: 'Digital Artifact', title: 'Digital Artifact', description: 'Unique digital collectible with special properties' },
            { id: 'demo-nft-3', name: 'Star Fragment', title: 'Star Fragment', description: 'Fragment of a distant star, captured on-chain' },
            { id: 'demo-nft-4', name: 'Quantum Token', title: 'Quantum Token', description: 'Tokenized quantum state representation' },
            { id: 'demo-nft-5', name: 'Metaverse Avatar', title: 'Metaverse Avatar', description: 'Customizable avatar for virtual worlds' }
        ];
    }
    if (!starDashboardState.assets.geonfts || starDashboardState.assets.geonfts.length === 0) {
        starDashboardState.assets.geonfts = [
            { id: 'demo-geonft-1', name: 'Tokyo Landmark', title: 'Tokyo Landmark', description: 'GeoNFT marking a historic location in Tokyo' },
            { id: 'demo-geonft-2', name: 'New York Plaza', title: 'New York Plaza', description: 'Location-based NFT in Manhattan' },
            { id: 'demo-geonft-3', name: 'London Bridge', title: 'London Bridge', description: 'GeoNFT at a famous London location' }
        ];
    }
    if (!starDashboardState.assets.quests || starDashboardState.assets.quests.length === 0) {
        starDashboardState.assets.quests = [
            { id: 'demo-quest-1', name: 'The Great Hunt', title: 'The Great Hunt', description: 'Embark on an epic quest to discover hidden treasures' },
            { id: 'demo-quest-2', name: 'Code Breaker', title: 'Code Breaker', description: 'Solve cryptographic puzzles to unlock rewards' },
            { id: 'demo-quest-3', name: 'Explorer\'s Journey', title: 'Explorer\'s Journey', description: 'Travel through virtual worlds and collect artifacts' },
            { id: 'demo-quest-4', name: 'Master Builder', title: 'Master Builder', description: 'Create and deploy smart contracts to complete challenges' }
        ];
    }
    if (!starDashboardState.assets.missions || starDashboardState.assets.missions.length === 0) {
        starDashboardState.assets.missions = [
            { id: 'demo-mission-1', name: 'Alpha Mission', title: 'Alpha Mission', description: 'First mission in the OASIS protocol series' },
            { id: 'demo-mission-2', name: 'Beta Challenge', title: 'Beta Challenge', description: 'Advanced mission requiring strategic thinking' },
            { id: 'demo-mission-3', name: 'Gamma Quest', title: 'Gamma Quest', description: 'Elite mission for experienced users' },
            { id: 'demo-mission-4', name: 'Delta Operation', title: 'Delta Operation', description: 'Cooperative mission with team objectives' },
            { id: 'demo-mission-5', name: 'Epsilon Expedition', title: 'Epsilon Expedition', description: 'Exploration mission across multiple chains' },
            { id: 'demo-mission-6', name: 'Zeta Initiative', title: 'Zeta Initiative', description: 'Innovation mission focusing on new features' }
        ];
    }
    if (!starDashboardState.assets.oapps || starDashboardState.assets.oapps.length === 0) {
        starDashboardState.assets.oapps = [
            { id: 'demo-oapp-1', name: 'NFT Mint Studio', title: 'NFT Mint Studio', description: 'Multi-chain NFT minting platform' },
            { id: 'demo-oapp-2', name: 'Contract Generator', title: 'Contract Generator', description: 'Smart contract deployment tool' }
        ];
    }
    
    try {
        // Load NFTs - use demo values if empty
        try {
            const nftResponse = await fetch(`${starDashboardState.baseUrl}/api/nft/load-all-nfts-for_avatar/${starDashboardState.avatarId}`, {
                headers: {
                    'Authorization': starDashboardState.authToken ? `Bearer ${starDashboardState.authToken}` : ''
                }
            });
            if (nftResponse.ok) {
                const nftData = await nftResponse.json();
                const actualNFTs = (nftData.result || []).slice(0, 10);
                starDashboardState.assets.nfts = actualNFTs.length > 0 ? actualNFTs : starDashboardState.assets.nfts;
            }
        } catch (e) {
            // Keep demo values on error
        }

        // Update UI
        updateSTARAssetsDisplay();
    } catch (error) {
        console.error('Error loading STAR assets:', error);
    }
}

/**
 * Load Recent Activity
 */
async function loadRecentActivity() {
    // Set demo recent activity if empty
    if (!starDashboardState.recentActivity || starDashboardState.recentActivity.length === 0) {
        const now = Date.now();
        starDashboardState.recentActivity = [
            { message: 'Minted NFT: Cosmic Explorer', timestamp: now - 3600000, color: '#3b82f6' },
            { message: 'Created Quest: The Great Hunt', timestamp: now - 7200000, color: '#a855f7' },
            { message: 'Deployed GeoNFT: Tokyo Landmark', timestamp: now - 10800000, color: '#22c55e' },
            { message: 'Completed Mission: Alpha Mission', timestamp: now - 14400000, color: '#ec4899' },
            { message: 'Published OAPP: NFT Mint Studio', timestamp: now - 18000000, color: '#fb923c' }
        ];
    }
    updateRecentActivityDisplay();
}

/**
 * Update STAR Stats Display
 */
function updateSTARStatsDisplay() {
    // Always use demo values as fallback - ensure stats are never 0
    const nftsValue = starDashboardState.stats.totalNFTs || 34;
    const geonftsValue = starDashboardState.stats.totalGeoNFTs || 12;
    const questsValue = starDashboardState.stats.activeQuests || 8;
    const missionsValue = starDashboardState.stats.activeMissions || 15;
    const publishedValue = starDashboardState.stats.publishedAssets || 27;
    const karmaValue = starDashboardState.stats.karma || 1247;
    const xpValue = starDashboardState.stats.xp || 5420;
    
    // Update DOM elements
    const nftsEl = document.getElementById('star-stat-nfts');
    if (nftsEl) {
        nftsEl.textContent = nftsValue;
    }
    const geonftsEl = document.getElementById('star-stat-geonfts');
    if (geonftsEl) {
        geonftsEl.textContent = geonftsValue;
    }
    const questsEl = document.getElementById('star-stat-quests');
    if (questsEl) {
        questsEl.textContent = questsValue;
    }
    const missionsEl = document.getElementById('star-stat-missions');
    if (missionsEl) {
        missionsEl.textContent = missionsValue;
    }
    const publishedEl = document.getElementById('star-stat-published');
    if (publishedEl) {
        publishedEl.textContent = publishedValue;
    }
    const karmaEl = document.getElementById('star-stat-karma');
    if (karmaEl) {
        karmaEl.textContent = karmaValue;
    }
    const xpEl = document.getElementById('star-stat-xp');
    if (xpEl) {
        xpEl.textContent = xpValue;
    }
    
    // Also update dashboard stats if they exist
    const dashboardNFTsEl = document.getElementById('statNFTs');
    if (dashboardNFTsEl && (dashboardNFTsEl.textContent === '0' || dashboardNFTsEl.textContent.trim() === '')) {
        dashboardNFTsEl.textContent = nftsValue;
    }
    const dashboardKarmaEl = document.getElementById('statKarma');
    if (dashboardKarmaEl && (dashboardKarmaEl.textContent === '0' || dashboardKarmaEl.textContent.trim() === '')) {
        dashboardKarmaEl.textContent = karmaValue;
    }
}

/**
 * Update STAR Assets Display
 */
function updateSTARAssetsDisplay() {
    const container = document.getElementById('star-assets-grid');
    if (container) {
        container.innerHTML = renderSTARAssetsGrid();
    }
}

/**
 * Update Recent Activity Display
 */
function updateRecentActivityDisplay() {
    const container = document.getElementById('star-recent-activity');
    if (container) {
        container.innerHTML = starDashboardState.recentActivity.length === 0 
            ? '<div class="empty-state"><p class="empty-state-text">No recent activity</p></div>'
            : starDashboardState.recentActivity.map(activity => renderActivityItem(activity)).join('');
    }
}

/**
 * Filter STAR Assets
 */
function filterSTARAssets() {
    const filter = document.getElementById('star-assets-filter')?.value || 'all';
    // Filter logic would go here
    updateSTARAssetsDisplay();
}

/**
 * View STAR Asset
 */
function viewSTARAsset(type, id) {
    if (type === 'quest') {
        showQuestDetail(id);
    } else if (type === 'mission') {
        showMissionDetail(id);
    } else if (type === 'geonft') {
        showGeoNFTDetail(id);
    } else {
        // Navigate to appropriate section
        console.log(`View ${type} with id ${id}`);
    }
}

/**
 * Helper Functions
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatTimeAgo(timestamp) {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return 'Just now';
}

// Export functions to window
if (typeof window !== 'undefined') {
    window.initSTARDashboard = initSTARDashboard;
    window.loadSTARDashboard = loadSTARDashboard;
    window.filterSTARAssets = filterSTARAssets;
    window.viewSTARAsset = viewSTARAsset;
    
    // Don't export showGeoNFTPlacementInterface here - it's exported by geonft-interface.js
    // Just ensure it exists as a fallback until geonft-interface.js loads
    if (typeof window.showGeoNFTPlacementInterface === 'undefined') {
        window.showGeoNFTPlacementInterface = function() {
            // This will be replaced when geonft-interface.js loads
            if (typeof showGeoNFTPlacementInterface === 'function') {
                return showGeoNFTPlacementInterface.apply(this, arguments);
            }
            console.warn('showGeoNFTPlacementInterface not yet loaded. Please wait for geonft-interface.js to load.');
        };
    }
    
    // Only assign to window if functions are defined
    if (typeof showQuestCreationInterface !== 'undefined') {
        window.showQuestCreationInterface = showQuestCreationInterface;
    } else {
        window.showQuestCreationInterface = function() {
            console.warn('showQuestCreationInterface not yet loaded. Please wait for quest-interface.js to load.');
        };
    }
    
    if (typeof showMissionCreationInterface !== 'undefined') {
        window.showMissionCreationInterface = showMissionCreationInterface;
    } else {
        window.showMissionCreationInterface = function() {
            console.warn('showMissionCreationInterface not yet loaded.');
        };
    }
    
    if (typeof showQuestBrowser !== 'undefined') {
        window.showQuestBrowser = showQuestBrowser;
    }
    if (typeof showMissionTracker !== 'undefined') {
        window.showMissionTracker = showMissionTracker;
    }
    if (typeof showQuestDetail !== 'undefined') {
        window.showQuestDetail = showQuestDetail;
    }
    if (typeof showMissionDetail !== 'undefined') {
        window.showMissionDetail = showMissionDetail;
    }
    if (typeof showGeoNFTDetail !== 'undefined') {
        window.showGeoNFTDetail = showGeoNFTDetail;
    }
}

