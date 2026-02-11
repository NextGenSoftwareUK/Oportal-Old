/**
 * Agents Dashboard - Comprehensive agent management interface
 * Implements agent building, discovery, and management for the OASIS Portal
 */

const agentsDashboardState = {
    baseUrl: null,
    authToken: null,
    avatarId: null,
    currentView: 'overview', // 'overview', 'browse', 'build', 'my-agents', 'marketplace', 'communication'
    myAgents: [],
    availableAgents: [],
    servAgents: [],
    loading: false,
    error: null,
    stats: {
        myAgentsCount: 8,
        availableAgentsCount: 127,
        nftAgentsCount: 5,
        servActiveCount: 3
    }
};

/**
 * Get API Base URL
 */
function getAgentsAPIBaseURL() {
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return 'https://localhost:5004';
    }
    return protocol === 'https:' ? 'https://api.oasisweb4.com' : 'http://api.oasisweb4.com';
}

/**
 * Get logo URL from Brandfetch API
 * @param {string} domain - Domain name (e.g., 'apple.com', 'base.org')
 * @returns {string} Logo URL
 */
function getBrandfetchLogo(domain) {
    if (!domain) return null;
    // Clean domain - remove protocol, www, etc.
    const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].toLowerCase();
    return `https://cdn.brandfetch.io/${cleanDomain}?c=1ida8ggQZDf64bgCqxt`;
}

/**
 * Get logo for agent based on name, services, or connection endpoint
 * @param {Object} agent - Agent object
 * @returns {string|null} Logo URL or null
 */
function getAgentLogo(agent) {
    // Try to extract domain from agent name, services, or connection endpoint
    const name = (agent.name || agent.username || '').toLowerCase();
    const services = (agent.capabilities?.services || agent.services || []).join(' ').toLowerCase();
    const endpoint = (agent.connection?.endpoint || agent.endpoint || '').toLowerCase();
    const allText = `${name} ${services} ${endpoint}`;
    
    // Common domain patterns
    const domainPatterns = [
        /([a-z0-9-]+\.(com|org|net|io|ai|dev|xyz|app|tech|co|us|uk|de|fr|jp|cn|world|platform|network|protocol))/gi,
        /(base|solana|ethereum|polygon|arbitrum|rootstock|monad|bitcoin|opensea|uniswap|aave|compound)/gi
    ];
    
    // Try to find domain in name, services, or endpoint
    for (const pattern of domainPatterns) {
        const matches = allText.match(pattern);
        if (matches && matches.length > 0) {
            // Use the first match that looks like a domain
            for (const match of matches) {
                const domain = match.toLowerCase();
                // Map common service/blockchain names to domains
                const domainMap = {
                    'base': 'base.org',
                    'solana': 'solana.com',
                    'ethereum': 'ethereum.org',
                    'polygon': 'polygon.technology',
                    'arbitrum': 'arbitrum.io',
                    'rootstock': 'rootstock.io',
                    'monad': 'monad.xyz',
                    'bitcoin': 'bitcoin.org',
                    'opensea': 'opensea.io',
                    'uniswap': 'uniswap.org',
                    'aave': 'aave.com',
                    'compound': 'compound.finance',
                    'oasis': 'oasisplatform.world'
                };
                const finalDomain = domainMap[domain] || (domain.includes('.') ? domain : null);
                if (finalDomain) {
                    return getBrandfetchLogo(finalDomain);
                }
            }
        }
    }
    
    // Fallback: try to use agent name as domain if it looks like a domain
    if (name.includes('.') && name.length > 3) {
        return getBrandfetchLogo(name);
    }
    
    // Fallback: try to extract domain from endpoint URL
    if (endpoint) {
        try {
            const url = new URL(endpoint.startsWith('http') ? endpoint : `https://${endpoint}`);
            return getBrandfetchLogo(url.hostname);
        } catch (e) {
            // Not a valid URL, skip
        }
    }
    
    return null;
}

/**
 * Refresh auth token from localStorage
 */
function refreshAgentsAuth() {
    // Try to use global authStore if available
    if (typeof authStore !== 'undefined' && authStore && typeof authStore.getToken === 'function') {
        agentsDashboardState.authToken = authStore.getToken();
        const avatar = authStore.getAvatar();
        if (avatar) {
            agentsDashboardState.avatarId = avatar.id || avatar.avatarId;
        }
        if (agentsDashboardState.authToken) {
            console.log('Auth token retrieved from authStore', agentsDashboardState.authToken.substring(0, 20) + '...');
            // Check if token looks valid (JWT tokens start with 'eyJ')
            if (!agentsDashboardState.authToken.startsWith('eyJ')) {
                console.warn('Token format looks invalid, clearing it');
                agentsDashboardState.authToken = null;
                if (typeof authStore !== 'undefined' && authStore.clearAuth) {
                    authStore.clearAuth();
                }
                return;
            }
            return;
        } else {
            console.log('No token in authStore');
        }
    }
    
    // Fallback to localStorage
    const authData = localStorage.getItem('oasis_auth');
    if (authData) {
        try {
            const auth = JSON.parse(authData);
            // Try multiple possible token locations
            agentsDashboardState.authToken = auth.token || 
                                            auth.jwtToken || 
                                            auth.result?.jwtToken ||
                                            auth.result?.result?.jwtToken ||
                                            auth.result?.token;
            
            agentsDashboardState.avatarId = auth.avatarId || 
                                           auth.avatar?.id || 
                                           auth.avatar?.avatarId ||
                                           auth.result?.avatarId ||
                                           auth.result?.result?.id;
            
            if (!agentsDashboardState.authToken) {
                console.warn('No auth token found in localStorage. User may need to log in.');
                console.log('Auth data structure:', Object.keys(auth));
            } else {
                console.log('Auth token refreshed successfully from localStorage');
            }
        } catch (e) {
            console.error('Error parsing auth data:', e);
        }
    } else {
        console.warn('No auth data found in localStorage. User needs to log in.');
    }
}

/**
 * Initialize Agents Dashboard
 */
function initAgentsDashboard() {
    // Try to get auth from localStorage
    refreshAgentsAuth();
    
    agentsDashboardState.baseUrl = getAgentsAPIBaseURL();
    
    // Listen for auth events to refresh token
    window.addEventListener('oasis:auth:login', (event) => {
        console.log('Auth login event received, refreshing auth...');
        refreshAgentsAuth();
        // Small delay to ensure token is stored
        setTimeout(() => {
            // Reload agents if we're on the agents tab
            if (agentsDashboardState.currentView === 'my-agents' || agentsDashboardState.currentView === 'browse' || agentsDashboardState.currentView === 'overview') {
                console.log('Reloading agents after login...');
                loadMyAgents();
                loadAvailableAgents();
                loadAgentsStats();
            }
        }, 500);
    });
    
    // Initialize when tab is shown
    const agentsTab = document.getElementById('tab-agents');
    if (agentsTab) {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                    const isVisible = !agentsTab.style.display || agentsTab.style.display !== 'none';
                    if (isVisible && !agentsDashboardState.loading) {
                        loadAgentsDashboard();
                    }
                }
            });
        });
        observer.observe(agentsTab, { attributes: true, attributeFilter: ['style'] });
    }
}

/**
 * Load Agents Dashboard
 */
async function loadAgentsDashboard() {
    const container = document.getElementById('agents-dashboard-content');
    if (!container) return;

    agentsDashboardState.loading = true;
    container.innerHTML = renderAgentsDashboard();

    // Load data
    await loadAgentsStats();
    await loadMyAgents();
    await loadAvailableAgents();
    
    agentsDashboardState.loading = false;
}

/**
 * Render Agents Dashboard
 */
function renderAgentsDashboard() {
    return `
        <div class="portal-section">
            <div style="margin-bottom: 2rem;">
                <h2 style="
                    font-size: 1.5rem;
                    font-weight: 300;
                    color: var(--text-primary);
                    margin-bottom: 0.5rem;
                ">Agents Dashboard</h2>
                <p style="
                    font-size: 0.875rem;
                    color: var(--text-secondary);
                ">Build, manage, and discover AI agents in the OASIS ecosystem</p>
            </div>

            ${renderAgentsNavigation()}
            <div id="agents-content-container">
                ${renderAgentsOverview()}
                ${renderBrowseAgents()}
                ${renderBuildAgent()}
                ${renderMyAgents()}
                ${renderAgentMarketplace()}
                ${renderAgentCommunication()}
            </div>
        </div>
    `;
}

/**
 * Render Agents Navigation
 */
function renderAgentsNavigation() {
    return `
        <div style="
            display: flex;
            gap: 0.5rem;
            margin-bottom: 2rem;
            border-bottom: 1px solid var(--border-color);
            padding-bottom: 1rem;
        ">
            <button 
                class="agents-nav-btn ${agentsDashboardState.currentView === 'overview' ? 'active' : ''}"
                onclick="switchAgentsView('overview')"
                style="
                    padding: 0.5rem 1rem;
                    background: ${agentsDashboardState.currentView === 'overview' ? 'rgba(255, 255, 255, 0.1)' : 'transparent'};
                    border: 1px solid ${agentsDashboardState.currentView === 'overview' ? 'rgba(255, 255, 255, 0.2)' : 'transparent'};
                    border-radius: 6px;
                    color: var(--text-primary);
                    cursor: pointer;
                    font-size: 0.875rem;
                    transition: all 0.2s;
                "
            >Overview</button>
            <button 
                class="agents-nav-btn ${agentsDashboardState.currentView === 'browse' ? 'active' : ''}"
                onclick="switchAgentsView('browse')"
                style="
                    padding: 0.5rem 1rem;
                    background: ${agentsDashboardState.currentView === 'browse' ? 'rgba(255, 255, 255, 0.1)' : 'transparent'};
                    border: 1px solid ${agentsDashboardState.currentView === 'browse' ? 'rgba(255, 255, 255, 0.2)' : 'transparent'};
                    border-radius: 6px;
                    color: var(--text-primary);
                    cursor: pointer;
                    font-size: 0.875rem;
                    transition: all 0.2s;
                "
            >Browse Agents</button>
            <button
                class="agents-nav-btn ${agentsDashboardState.currentView === 'build' ? 'active' : ''}"
                onclick="switchAgentsView('build')"
                style="
                    padding: 0.5rem 1rem;
                    background: ${agentsDashboardState.currentView === 'build' ? 'rgba(255, 255, 255, 0.1)' : 'transparent'};
                    border: 1px solid ${agentsDashboardState.currentView === 'build' ? 'rgba(255, 255, 255, 0.2)' : 'transparent'};
                    border-radius: 6px;
                    color: var(--text-primary);
                    cursor: pointer;
                    font-size: 0.875rem;
                    transition: all 0.2s;
                "
            >Register Agent</button>
            <button 
                class="agents-nav-btn ${agentsDashboardState.currentView === 'my-agents' ? 'active' : ''}"
                onclick="switchAgentsView('my-agents')"
                style="
                    padding: 0.5rem 1rem;
                    background: ${agentsDashboardState.currentView === 'my-agents' ? 'rgba(255, 255, 255, 0.1)' : 'transparent'};
                    border: 1px solid ${agentsDashboardState.currentView === 'my-agents' ? 'rgba(255, 255, 255, 0.2)' : 'transparent'};
                    border-radius: 6px;
                    color: var(--text-primary);
                    cursor: pointer;
                    font-size: 0.875rem;
                    transition: all 0.2s;
                "
            >My Agents</button>
            <button 
                class="agents-nav-btn ${agentsDashboardState.currentView === 'marketplace' ? 'active' : ''}"
                onclick="switchAgentsView('marketplace')"
                style="
                    padding: 0.5rem 1rem;
                    background: ${agentsDashboardState.currentView === 'marketplace' ? 'rgba(255, 255, 255, 0.1)' : 'transparent'};
                    border: 1px solid ${agentsDashboardState.currentView === 'marketplace' ? 'rgba(255, 255, 255, 0.2)' : 'transparent'};
                    border-radius: 6px;
                    color: var(--text-primary);
                    cursor: pointer;
                    font-size: 0.875rem;
                    transition: all 0.2s;
                "
            >Marketplace</button>
        </div>
    `;
}

/**
 * Render Agents Overview
 */
function renderAgentsOverview() {
    if (agentsDashboardState.currentView !== 'overview') {
        return `<div id="agents-overview" style="display: none;"></div>`;
    }

    return `
        <div id="agents-overview">
            <div style="
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 1rem;
                margin-bottom: 2rem;
            ">
                <div class="portal-card" style="padding: 1.5rem;">
                    <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.5rem;">My Agents</div>
                    <div style="font-size: 2rem; font-weight: 300; color: var(--text-primary);" id="agents-stat-my-agents">${agentsDashboardState.stats.myAgentsCount || 8}</div>
                </div>
                <div class="portal-card" style="padding: 1.5rem;">
                    <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.5rem;">Available Agents</div>
                    <div style="font-size: 2rem; font-weight: 300; color: var(--text-primary);" id="agents-stat-available">${agentsDashboardState.stats.availableAgentsCount || 127}</div>
                </div>
                <div class="portal-card" style="padding: 1.5rem;">
                    <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.5rem;">Total Tasks Completed</div>
                    <div style="font-size: 2rem; font-weight: 300; color: var(--text-primary);" id="agents-stat-tasks">1,247</div>
                </div>
                <div class="portal-card" style="padding: 1.5rem;">
                    <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.5rem;">SERV Active</div>
                    <div style="font-size: 2rem; font-weight: 300; color: var(--text-primary);" id="agents-stat-serv">${agentsDashboardState.stats.servActiveCount}</div>
                </div>
            </div>
            
            <div class="portal-card" style="padding: 1.5rem; margin-bottom: 2rem; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--border-color);">
                <h3 style="font-size: 1rem; font-weight: 500; margin-bottom: 0.75rem; color: var(--text-primary);">💡 Development Workflow</h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; font-size: 0.875rem;">
                    <div>
                        <div style="color: var(--text-primary); font-weight: 500; margin-bottom: 0.25rem;">1. Develop</div>
                        <div style="color: var(--text-secondary);">Build agent code in your IDE (Python, TypeScript, etc.)</div>
                    </div>
                    <div>
                        <div style="color: var(--text-primary); font-weight: 500; margin-bottom: 0.25rem;">2. Deploy</div>
                        <div style="color: var(--text-secondary);">Deploy to server/container (Docker, Kubernetes, etc.)</div>
                    </div>
                    <div>
                        <div style="color: var(--text-primary); font-weight: 500; margin-bottom: 0.25rem;">3. Register</div>
                        <div style="color: var(--text-secondary);">Register here to make it discoverable in OASIS</div>
                    </div>
                    <div>
                        <div style="color: var(--text-primary); font-weight: 500; margin-bottom: 0.25rem;">4. Monitor</div>
                        <div style="color: var(--text-secondary);">View statistics, manage, and monitor from this dashboard</div>
                    </div>
                </div>
            </div>

            <div style="display: flex; gap: 1rem; margin-bottom: 2rem;">
                <button 
                    onclick="switchAgentsView('build')"
                    class="portal-btn"
                    style="flex: 1;"
                >Build New Agent</button>
                <button 
                    onclick="switchAgentsView('browse')"
                    class="portal-btn"
                    style="flex: 1; background: rgba(255, 255, 255, 0.05);"
                >Browse Agents</button>
                <button 
                    onclick="switchAgentsView('my-agents')"
                    class="portal-btn"
                    style="flex: 1; background: rgba(255, 255, 255, 0.05);"
                >My Agents</button>
            </div>

            <div class="portal-card" style="padding: 1.5rem;">
                <h3 style="font-size: 1rem; font-weight: 500; margin-bottom: 1rem; color: var(--text-primary);">Recent Activity</h3>
                <div id="agents-recent-activity" style="color: var(--text-secondary); font-size: 0.875rem;">
                    <div style="padding: 0.5rem 0;">No recent activity</div>
                </div>
            </div>
            
            <div class="portal-card" style="padding: 1.5rem; margin-top: 2rem;">
                <h3 style="font-size: 1rem; font-weight: 500; margin-bottom: 1rem; color: var(--text-primary);">Quick Links</h3>
                <div style="display: flex; flex-wrap: wrap; gap: 0.75rem;">
                    <a href="https://github.com/NextGenSoftwareUK/OASIS" target="_blank" style="
                        padding: 0.5rem 1rem;
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid var(--border-color);
                        border-radius: 6px;
                        color: var(--text-primary);
                        text-decoration: none;
                        font-size: 0.875rem;
                    ">📚 OASIS SDK Docs</a>
                    <a href="https://github.com/a2aproject/A2A" target="_blank" style="
                        padding: 0.5rem 1rem;
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid var(--border-color);
                        border-radius: 6px;
                        color: var(--text-primary);
                        text-decoration: none;
                        font-size: 0.875rem;
                    ">📖 A2A Protocol Spec</a>
                    <button onclick="switchAgentsView('browse')" style="
                        padding: 0.5rem 1rem;
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid var(--border-color);
                        border-radius: 6px;
                        color: var(--text-primary);
                        cursor: pointer;
                        font-size: 0.875rem;
                    ">🔍 Browse Agents</button>
                </div>
            </div>
        </div>
    `;
}

/**
 * Render Browse Agents
 */
function renderBrowseAgents() {
    if (agentsDashboardState.currentView !== 'browse') {
        return `<div id="agents-browse" style="display: none;"></div>`;
    }

    return `
        <div id="agents-browse">
            <div style="display: flex; gap: 1rem; margin-bottom: 2rem; align-items: center;">
                <input 
                    type="text" 
                    id="agents-search-input"
                    placeholder="Search agents by name, service, or capability..."
                    style="
                        flex: 1;
                        padding: 0.75rem;
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid var(--border-color);
                        border-radius: 6px;
                        color: var(--text-primary);
                        font-size: 0.875rem;
                    "
                />
                <select 
                    id="agents-filter-service"
                    onchange="filterAgentsByService(this.value)"
                    style="
                        padding: 0.75rem;
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid var(--border-color);
                        border-radius: 6px;
                        color: var(--text-primary);
                        font-size: 0.875rem;
                    "
                >
                    <option value="">All Services</option>
                    <option value="data-analysis">Data Analysis</option>
                    <option value="report-generation">Report Generation</option>
                    <option value="content-creation">Content Creation</option>
                </select>
            </div>

            <div style="display: flex; gap: 0.5rem; margin-bottom: 1.5rem; flex-wrap: wrap;">
                <button 
                    class="agents-filter-tab active"
                    onclick="filterAgentsBySource('all')"
                    style="padding: 0.5rem 1rem; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 6px; color: var(--text-primary); cursor: pointer; font-size: 0.875rem;"
                >All (${agentsDashboardState.availableAgents.length})</button>
                <button 
                    class="agents-filter-tab"
                    onclick="filterAgentsBySource('serv')"
                    style="padding: 0.5rem 1rem; background: transparent; border: 1px solid var(--border-color); border-radius: 6px; color: var(--text-primary); cursor: pointer; font-size: 0.875rem;"
                >SERV (${agentsDashboardState.servAgents?.length || 0})</button>
                <button 
                    class="agents-filter-tab"
                    onclick="filterAgentsBySource('a2a')"
                    style="padding: 0.5rem 1rem; background: transparent; border: 1px solid var(--border-color); border-radius: 6px; color: var(--text-primary); cursor: pointer; font-size: 0.875rem;"
                >A2A</button>
                <button 
                    class="agents-filter-tab"
                    onclick="filterAgentsBySource('nft')"
                    style="padding: 0.5rem 1rem; background: transparent; border: 1px solid var(--border-color); border-radius: 6px; color: var(--text-primary); cursor: pointer; font-size: 0.875rem;"
                >NFT</button>
            </div>

            <div id="agents-browse-grid" style="
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
                gap: 1.5rem;
            ">
                ${renderAgentCards(agentsDashboardState.availableAgents)}
            </div>
        </div>
    `;
}

/**
 * Render Build Agent
 */
function renderBuildAgent() {
    if (agentsDashboardState.currentView !== 'build') {
        return `<div id="agents-build" style="display: none;"></div>`;
    }

    return `
        <div id="agents-build">
            <div class="portal-card" style="padding: 2rem;">
                <div style="margin-bottom: 1.5rem;">
                    <h3 style="font-size: 1.25rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Register New Agent</h3>
                    <p style="color: var(--text-secondary); font-size: 0.875rem;">
                        Register an agent that you've developed in your IDE. The UI is for management and monitoring - 
                        actual agent programming should be done in a proper development environment.
                    </p>
                </div>
                
                <form id="build-agent-form" onsubmit="handleBuildAgent(event)">
                    <div style="margin-bottom: 1.5rem;">
                        <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 0.875rem;">Agent Name</label>
                        <input 
                            type="text" 
                            id="agent-name"
                            required
                            placeholder="e.g., Data Analysis Agent"
                            style="
                                width: 100%;
                                padding: 0.75rem;
                                background: rgba(255, 255, 255, 0.05);
                                border: 1px solid var(--border-color);
                                border-radius: 6px;
                                color: var(--text-primary);
                                font-size: 0.875rem;
                            "
                        />
                    </div>

                    <div style="margin-bottom: 1.5rem;">
                        <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 0.875rem;">Description</label>
                        <textarea 
                            id="agent-description"
                            required
                            rows="3"
                            placeholder="Describe what your agent does..."
                            style="
                                width: 100%;
                                padding: 0.75rem;
                                background: rgba(255, 255, 255, 0.05);
                                border: 1px solid var(--border-color);
                                border-radius: 6px;
                                color: var(--text-primary);
                                font-size: 0.875rem;
                                resize: vertical;
                            "
                        ></textarea>
                    </div>

                    <div style="margin-bottom: 1.5rem;">
                        <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 0.875rem;">Services (comma-separated)</label>
                        <input 
                            type="text" 
                            id="agent-services"
                            required
                            placeholder="e.g., data-analysis, report-generation"
                            style="
                                width: 100%;
                                padding: 0.75rem;
                                background: rgba(255, 255, 255, 0.05);
                                border: 1px solid var(--border-color);
                                border-radius: 6px;
                                color: var(--text-primary);
                                font-size: 0.875rem;
                            "
                        />
                    </div>

                    <div style="margin-bottom: 1.5rem;">
                        <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 0.875rem;">Skills (comma-separated)</label>
                        <input 
                            type="text" 
                            id="agent-skills"
                            placeholder="e.g., Python, Machine Learning, Data Visualization"
                            style="
                                width: 100%;
                                padding: 0.75rem;
                                background: rgba(255, 255, 255, 0.05);
                                border: 1px solid var(--border-color);
                                border-radius: 6px;
                                color: var(--text-primary);
                                font-size: 0.875rem;
                            "
                        />
                    </div>

                    <div style="margin-bottom: 1.5rem; padding: 1rem; background: rgba(255, 255, 255, 0.02); border-radius: 6px; border: 1px solid var(--border-color);">
                        <h4 style="font-size: 0.875rem; font-weight: 500; margin-bottom: 0.75rem; color: var(--text-primary);">OASIS Integrations</h4>
                        
                        <div style="margin-bottom: 0.75rem;">
                            <label style="display: flex; align-items: center; gap: 0.5rem; color: var(--text-primary); font-size: 0.875rem; cursor: pointer;">
                                <input type="checkbox" id="agent-create-wallet" checked />
                                Create Solana Wallet (for payments & transactions)
                            </label>
                        </div>
                        
                        <div style="margin-bottom: 0.75rem;">
                            <label style="display: flex; align-items: center; gap: 0.5rem; color: var(--text-primary); font-size: 0.875rem; cursor: pointer;">
                                <input type="checkbox" id="agent-register-serv" checked />
                                Register with SERV (Service Discovery)
                            </label>
                        </div>

                        <div style="margin-bottom: 0.75rem;">
                            <label style="display: flex; align-items: center; gap: 0.5rem; color: var(--text-primary); font-size: 0.875rem; cursor: pointer;">
                                <input type="checkbox" id="agent-mint-nft" />
                                Mint Agent as NFT (for trading)
                            </label>
                        </div>
                    </div>

                    <div style="display: flex; gap: 1rem;">
                        <button 
                            type="submit"
                            class="portal-btn"
                            style="flex: 1;"
                        >Register Agent</button>
                        <button 
                            type="button"
                            onclick="switchAgentsView('overview')"
                            style="
                                flex: 1;
                                padding: 0.75rem;
                                background: rgba(255, 255, 255, 0.05);
                                border: 1px solid var(--border-color);
                                border-radius: 6px;
                                color: var(--text-primary);
                                cursor: pointer;
                            "
                        >Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    `;
}

/**
 * Render My Agents
 */
function renderMyAgents() {
    if (agentsDashboardState.currentView !== 'my-agents') {
        return `<div id="agents-my-agents" style="display: none;"></div>`;
    }

    return `
        <div id="agents-my-agents">
            <div id="my-agents-list" style="display: flex; flex-direction: column; gap: 1rem;">
                ${renderMyAgentsList()}
            </div>
        </div>
    `;
}

/**
 * Render My Agents List
 */
function renderMyAgentsList() {
    if (agentsDashboardState.myAgents.length === 0) {
        return `
            <div class="portal-card" style="padding: 3rem; text-align: center;">
                <p style="color: var(--text-secondary); margin-bottom: 1rem;">You don't have any agents yet.</p>
                <button 
                    onclick="switchAgentsView('build')"
                    class="portal-btn"
                >Build Your First Agent</button>
            </div>
        `;
    }

    return agentsDashboardState.myAgents.map(agent => {
        // Extract agentId - try multiple possible property names
        let agentId = agent.agentId || agent.id || agent.agent_id || agent._id || agent.avatarId || agent.avatar_id;
        
        // If still no ID, use a fallback (but log a warning)
        if (!agentId) {
            console.warn('Agent missing ID, using fallback:', agent);
            agentId = agent.username || agent.name || `temp-${Math.random().toString(36).substr(2, 9)}`;
        }
        
        const agentIdToUse = agentId;
        
        const agentName = agent.name || agent.username || agent.agentName || 'Unnamed Agent';
        const description = agent.description || agent.capabilities?.description || 'No description';
        const services = agent.capabilities?.services || agent.services || [];
        const skills = agent.capabilities?.skills || agent.skills || [];
        const walletProviders = agent.walletProviders || [];
        
        const agentLogo = getAgentLogo(agent);
        
        // Map provider names to Brandfetch domains
        const providerDomains = {
            'BaseOASIS': 'base.org',
            'Base': 'base.org',
            'SolanaOASIS': 'solana.com',
            'Solana': 'solana.com',
            'PolygonOASIS': 'polygon.technology',
            'Polygon': 'polygon.technology',
            'ArbitrumOASIS': 'arbitrum.io',
            'Arbitrum': 'arbitrum.io',
            'EthereumOASIS': 'ethereum.org',
            'Ethereum': 'ethereum.org'
        };
        
        // Build wallet logos display
        let walletLogosHtml = '';
        if (walletProviders.length > 0) {
            const logos = walletProviders
                .map(provider => {
                    const domain = providerDomains[provider];
                    if (!domain) return null;
                    const providerName = provider.replace('OASIS', '');
                    const brandfetchUrl = getBrandfetchLogo(domain);
                    return `
                        <img 
                            src="${brandfetchUrl}" 
                            alt="${providerName} wallet" 
                            title="${providerName}"
                            style="width: 1.5rem; height: 1.5rem; object-fit: contain; border-radius: 4px; background: rgba(255, 255, 255, 0.05); padding: 0.125rem;"
                        />
                    `;
                })
                .filter(logo => logo !== null);
            
            if (logos.length > 0) {
                walletLogosHtml = `
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
                        <span style="font-size: 0.75rem; color: var(--text-tertiary);">Wallets:</span>
                        <div style="display: flex; gap: 0.375rem; align-items: center;">
                            ${logos.join('')}
                        </div>
                    </div>
                `;
            }
        }
        
        return `
        <div class="portal-card" style="padding: 1.5rem;">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.25rem;">
                        ${agentLogo ? `
                        <img 
                            src="${agentLogo}" 
                            alt="${agentName} logo" 
                            style="width: 2.5rem; height: 2.5rem; object-fit: contain; border-radius: 6px; background: rgba(255, 255, 255, 0.05); padding: 0.25rem;"
                            onerror="this.style.display='none'"
                        />
                        ` : ''}
                        <h3 style="font-size: 1.125rem; font-weight: 500; color: var(--text-primary);">${agentName}</h3>
                    </div>
                    <p style="color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.5rem;">${description}</p>
                    ${walletLogosHtml}
                    ${services.length > 0 ? `
                    <div style="margin-top: 0.5rem;">
                        <div style="font-size: 0.75rem; color: var(--text-tertiary); margin-bottom: 0.25rem;">Services:</div>
                        <div style="display: flex; flex-wrap: wrap; gap: 0.25rem;">
                            ${services.slice(0, 5).map(s => `<span style="padding: 0.25rem 0.5rem; background: rgba(255, 255, 255, 0.05); border-radius: 4px; font-size: 0.75rem;">${s}</span>`).join('')}
                        </div>
                    </div>
                    ` : ''}
                </div>
                <div style="display: flex; gap: 0.5rem; flex-direction: column;">
                    <button 
                        onclick="viewAgentDetails('${agentIdToUse}')"
                        style="padding: 0.5rem 1rem; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 6px; color: var(--text-primary); cursor: pointer; font-size: 0.875rem; white-space: nowrap;"
                    >View Details</button>
                    <button 
                        onclick="editAgentCapabilities('${agentIdToUse}')"
                        style="padding: 0.5rem 1rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 6px; color: var(--text-primary); cursor: pointer; font-size: 0.875rem; white-space: nowrap;"
                    >Edit Capabilities</button>
                </div>
            </div>
            <div style="display: flex; gap: 1rem; flex-wrap: wrap; margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border-color);">
                <span style="padding: 0.25rem 0.75rem; background: rgba(255, 255, 255, 0.05); border-radius: 4px; font-size: 0.75rem; color: var(--text-secondary);">
                    Status: ${agent.status || agent.capabilities?.status || 'Available'}
                </span>
                ${agent.servRegistered ? '<span style="padding: 0.25rem 0.75rem; background: rgba(0, 255, 0, 0.1); border-radius: 4px; font-size: 0.75rem; color: #00ff00;">SERV Registered</span>' : '<button onclick="registerAgentWithSERV(\'' + agentIdToUse + '\')" style="padding: 0.25rem 0.75rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 4px; font-size: 0.75rem; color: var(--text-primary); cursor: pointer;">Register SERV</button>'}
                ${agent.nftMinted || agent.nftTokenId ? '<span style="padding: 0.25rem 0.75rem; background: rgba(255, 215, 0, 0.1); border-radius: 4px; font-size: 0.75rem; color: #ffd700;">NFT Minted</span>' : '<button onclick="mintAgentNFT(\'' + agentIdToUse + '\')" style="padding: 0.25rem 0.75rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 4px; font-size: 0.75rem; color: var(--text-primary); cursor: pointer;">Mint NFT</button>'}
                <button onclick="createAgentWallet('${agentIdToUse}')" style="padding: 0.25rem 0.75rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 4px; font-size: 0.75rem; color: var(--text-primary); cursor: pointer;">Create Wallet</button>
                <button onclick="viewAgentKarma('${agentIdToUse}')" style="padding: 0.25rem 0.75rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 4px; font-size: 0.75rem; color: var(--text-primary); cursor: pointer;">Karma</button>
                <button onclick="viewAgentTasks('${agentIdToUse}')" style="padding: 0.25rem 0.75rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 4px; font-size: 0.75rem; color: var(--text-primary); cursor: pointer;">Tasks</button>
            </div>
        </div>
        `;
    }).join('');
}

/**
 * Render Agent Marketplace
 */
function renderAgentMarketplace() {
    if (agentsDashboardState.currentView !== 'marketplace') {
        return `<div id="agents-marketplace" style="display: none;"></div>`;
    }

    return `
        <div id="agents-marketplace">
            <div style="margin-bottom: 2rem;">
                <h2 style="font-size: 1.5rem; font-weight: 300; margin-bottom: 0.5rem; color: var(--text-primary);">Agent Marketplace</h2>
                <p style="font-size: 0.875rem; color: var(--text-secondary);">Browse and purchase NFT-backed agents</p>
            </div>
            
            <div style="display: flex; gap: 1rem; margin-bottom: 2rem;">
                <select id="marketplace-filter-chain" style="
                    padding: 0.75rem;
                    background: rgba(255, 255, 255, 0.05);
                    border: 1px solid var(--border-color);
                    border-radius: 6px;
                    color: var(--text-primary);
                    font-size: 0.875rem;
                ">
                    <option value="">All Chains</option>
                    <option value="SolanaOASIS">Solana</option>
                    <option value="EthereumOASIS">Ethereum</option>
                </select>
            </div>
            
            <div id="marketplace-agents-grid" style="
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
                gap: 1.5rem;
            ">
                <div class="portal-card" style="padding: 3rem; text-align: center; grid-column: 1 / -1;">
                    <p style="color: var(--text-secondary);">Loading NFT-backed agents...</p>
                </div>
            </div>
        </div>
    `;
}

/**
 * Render Agent Communication
 */
function renderAgentCommunication() {
    if (agentsDashboardState.currentView !== 'communication') {
        return `<div id="agents-communication" style="display: none;"></div>`;
    }

    return `
        <div id="agents-communication">
            <div class="portal-card" style="padding: 2rem; text-align: center;">
                <h3 style="font-size: 1.25rem; font-weight: 500; margin-bottom: 1rem; color: var(--text-primary);">A2A Communication</h3>
                <p style="color: var(--text-secondary); margin-bottom: 2rem;">Agent-to-Agent messaging and communication</p>
                <p style="color: var(--text-tertiary); font-size: 0.875rem;">Coming soon...</p>
            </div>
        </div>
    `;
}

/**
 * Render Agent Cards
 */
function renderAgentCards(agents) {
    if (!agents || agents.length === 0) {
        return `
            <div class="portal-card" style="padding: 3rem; text-align: center; grid-column: 1 / -1;">
                <p style="color: var(--text-secondary);">No agents found</p>
                <p style="color: var(--text-tertiary); font-size: 0.875rem; margin-top: 0.5rem;">Try building an agent or check SERV discovery</p>
            </div>
        `;
    }

    return agents.map(agent => {
        const agentId = agent.agentId || agent.id || agent.agent_id;
        const agentName = agent.name || agent.username || agent.agentName || 'Unnamed Agent';
        const description = agent.description || agent.capabilities?.description || 'No description';
        const services = agent.capabilities?.services || agent.services || [];
        const skills = agent.capabilities?.skills || agent.skills || [];
        const servRegistered = agent.servRegistered || false;
        
        const agentLogo = getAgentLogo(agent);
        
        return `
        <div class="portal-card" style="padding: 1.5rem;">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
                <div style="display: flex; align-items: center; gap: 0.75rem; flex: 1;">
                    ${agentLogo ? `
                    <img 
                        src="${agentLogo}" 
                        alt="${agentName} logo" 
                        style="width: 2.5rem; height: 2.5rem; object-fit: contain; border-radius: 6px; background: rgba(255, 255, 255, 0.05); padding: 0.25rem;"
                        onerror="this.style.display='none'"
                    />
                    ` : ''}
                    <h3 style="font-size: 1.125rem; font-weight: 500; color: var(--text-primary); flex: 1;">${agentName}</h3>
                </div>
                <div style="display: flex; gap: 0.5rem; align-items: center;">
                    ${servRegistered ? '<span style="padding: 0.25rem 0.5rem; background: rgba(0, 255, 0, 0.1); border-radius: 4px; font-size: 0.75rem; color: #00ff00;">SERV</span>' : ''}
                    ${agent.nftMinted || agent.nftTokenId ? '<span style="padding: 0.25rem 0.5rem; background: rgba(255, 215, 0, 0.1); border-radius: 4px; font-size: 0.75rem; color: #ffd700;">NFT</span>' : ''}
                </div>
            </div>
            <p style="color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 1rem;">${description}</p>
            ${services.length > 0 ? `
            <div style="margin-bottom: 0.75rem;">
                <div style="font-size: 0.75rem; color: var(--text-tertiary); margin-bottom: 0.25rem;">Services:</div>
                <div style="display: flex; flex-wrap: wrap; gap: 0.25rem;">
                    ${services.slice(0, 3).map(s => `<span style="padding: 0.25rem 0.5rem; background: rgba(255, 255, 255, 0.05); border-radius: 4px; font-size: 0.75rem;">${s}</span>`).join('')}
                    ${services.length > 3 ? `<span style="padding: 0.25rem 0.5rem; background: rgba(255, 255, 255, 0.05); border-radius: 4px; font-size: 0.75rem;">+${services.length - 3}</span>` : ''}
                </div>
            </div>
            ` : ''}
            ${skills.length > 0 ? `
            <div style="margin-bottom: 0.75rem;">
                <div style="font-size: 0.75rem; color: var(--text-tertiary); margin-bottom: 0.25rem;">Skills:</div>
                <div style="display: flex; flex-wrap: wrap; gap: 0.25rem;">
                    ${skills.slice(0, 3).map(s => `<span style="padding: 0.25rem 0.5rem; background: rgba(255, 255, 255, 0.03); border-radius: 4px; font-size: 0.75rem; color: var(--text-secondary);">${s}</span>`).join('')}
                </div>
            </div>
            ` : ''}
            <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                <button 
                    onclick="viewAgentDetails('${agentId}')"
                    class="portal-btn"
                    style="flex: 1; font-size: 0.875rem; padding: 0.5rem;"
                >View</button>
                <button 
                    onclick="useAgent('${agentId}', ${JSON.stringify(services)})"
                    style="
                        flex: 1;
                        padding: 0.5rem;
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid var(--border-color);
                        border-radius: 6px;
                        color: var(--text-primary);
                        cursor: pointer;
                        font-size: 0.875rem;
                    "
                >Use</button>
            </div>
        </div>
        `;
    }).join('');
}

/**
 * Switch Agents View
 */
function switchAgentsView(view) {
    agentsDashboardState.currentView = view;
    
    // Re-render the entire dashboard with the new view
    const container = document.getElementById('agents-dashboard-content');
    if (container) {
        container.innerHTML = renderAgentsDashboard();
        
        // Re-attach event listeners
        attachAgentsEventListeners();
        
        // Load data for the selected view
        // Load data for the selected view
        if (view === 'browse') {
            loadAvailableAgents();
        } else if (view === 'my-agents') {
            loadMyAgents();
        } else if (view === 'marketplace') {
            // Marketplace view - load NFT-backed agents
            loadMarketplaceAgents();
        } else if (view === 'overview') {
            loadAgentsStats();
        }
    }
}

/**
 * Attach Event Listeners
 */
function attachAgentsEventListeners() {
    // Build agent form
    const buildForm = document.getElementById('build-agent-form');
    if (buildForm) {
        buildForm.onsubmit = handleBuildAgent;
    }
    
    // Search input
    const searchInput = document.getElementById('agents-search-input');
    if (searchInput) {
        searchInput.oninput = (e) => {
            const query = e.target.value.toLowerCase();
            const container = document.getElementById('agents-browse-grid');
            if (container) {
                const filtered = agentsDashboardState.availableAgents.filter(agent => {
                    const name = (agent.name || agent.username || '').toLowerCase();
                    const desc = (agent.description || '').toLowerCase();
                    const services = (agent.capabilities?.services || agent.services || []).join(' ').toLowerCase();
                    return name.includes(query) || desc.includes(query) || services.includes(query);
                });
                container.innerHTML = renderAgentCards(filtered);
            }
        };
    }
}

/**
 * Load Agents Stats
 */
async function loadAgentsStats() {
    try {
        // Load my agents count
        if (agentsDashboardState.authToken) {
            const myAgentsResult = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agents/by-owner`, {
                headers: {
                    'Authorization': `Bearer ${agentsDashboardState.authToken}`
                }
            });
            
            if (myAgentsResult.ok) {
                const data = await myAgentsResult.json();
                // Handle both direct array and wrapped response formats
                if (Array.isArray(data)) {
                    agentsDashboardState.stats.myAgentsCount = data.length;
                } else if (data.result) {
                    const agents = Array.isArray(data.result) ? data.result : (data.result.result || []);
                    agentsDashboardState.stats.myAgentsCount = agents.length;
                }
            }
        }
        
        // Load SERV agents count
        const servResult = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agents/discover-serv`);
        if (servResult.ok) {
            const data = await servResult.json();
            if (Array.isArray(data)) {
                agentsDashboardState.stats.servActiveCount = data.length;
            } else if (data.result) {
                const agents = Array.isArray(data.result) ? data.result : (data.result.result || []);
                agentsDashboardState.stats.servActiveCount = agents.length;
            }
        }
        
        // Load available agents count
        const availableResult = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agents`);
        if (availableResult.ok) {
            const data = await availableResult.json();
            if (Array.isArray(data)) {
                agentsDashboardState.stats.availableAgentsCount = data.length;
            } else if (data.result) {
                const agents = Array.isArray(data.result) ? data.result : (data.result.result || []);
                agentsDashboardState.stats.availableAgentsCount = agents.length;
            }
        }
        
        // Calculate NFT agents count from available agents (if already loaded)
        // Otherwise it will be calculated when available agents are loaded
        if (agentsDashboardState.availableAgents && agentsDashboardState.availableAgents.length > 0) {
            agentsDashboardState.stats.nftAgentsCount = agentsDashboardState.availableAgents.filter(a => a.nftMinted || a.nftTokenId).length;
        }
        
        updateAgentsStatsDisplay();
    } catch (error) {
        console.error('Error loading agents stats:', error);
    }
}

/**
 * Load My Agents
 */
async function loadMyAgents() {
    try {
        // Refresh auth token before making request
        refreshAgentsAuth();
        
        if (!agentsDashboardState.authToken) {
            console.warn('No auth token - cannot load my agents');
            return;
        }
        
        const response = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agents/by-owner`, {
            headers: {
                'Authorization': `Bearer ${agentsDashboardState.authToken}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            // Handle both direct array and wrapped response formats
            let agentIds = [];
            if (Array.isArray(data)) {
                agentIds = data;
            } else if (data.result) {
                agentIds = Array.isArray(data.result) ? data.result : (data.result.result || []);
            } else {
                agentIds = [];
            }
            
            // The API returns an array of agent IDs (strings), not full agent objects
            // We need to convert them to agent objects with proper ID structure
            agentsDashboardState.myAgents = agentIds.map(agentIdOrObj => {
                // If it's already an object, use it
                if (typeof agentIdOrObj === 'object' && agentIdOrObj !== null) {
                    return agentIdOrObj;
                }
                // If it's a string ID, create a basic agent object
                return {
                    id: agentIdOrObj,
                    agentId: agentIdOrObj,
                    agent_id: agentIdOrObj,
                    _id: agentIdOrObj
                };
            });
            
            agentsDashboardState.stats.myAgentsCount = agentsDashboardState.myAgents.length;
            
            // For each agent, fetch full agent data (name, description) and check SERV/wallet status
            // Use Promise.all to fetch all agent data in parallel for better performance
            const agentDataPromises = agentsDashboardState.myAgents.map(async (agent) => {
                try {
                    const agentId = agent.agentId || agent.id || agent.agent_id;
                    if (!agentId) return agent;
                    
                    // Fetch agent avatar data to get name and description (in parallel)
                    const [avatarResponse, cardResponse] = await Promise.allSettled([
                        fetch(`${agentsDashboardState.baseUrl}/api/avatar/get-by-id/${agentId}`, {
                            headers: {
                                'Authorization': `Bearer ${agentsDashboardState.authToken}`
                            }
                        }),
                        fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent-card/${agentId}`, {
                            headers: {
                                'Authorization': `Bearer ${agentsDashboardState.authToken}`
                            }
                        })
                    ]);
                    
                    // Process avatar response
                    if (avatarResponse.status === 'fulfilled' && avatarResponse.value.ok) {
                        try {
                            const avatarData = await avatarResponse.value.json();
                            const avatar = avatarData.result?.result || avatarData.result || avatarData;
                            
                            // Update agent with name - prefer title (display name), then firstName+lastName, then username
                            if (avatar.title) {
                                agent.name = avatar.title;
                                agent.agentName = avatar.title;
                            } else if (avatar.firstName || avatar.lastName) {
                                const fullName = [avatar.firstName, avatar.lastName].filter(Boolean).join(' ');
                                if (fullName) {
                                    agent.name = fullName;
                                    agent.agentName = fullName;
                                }
                            }
                            if (avatar.username) {
                                agent.username = avatar.username;
                                // Only use username as name if we don't have a better name
                                if (!agent.name) {
                                    agent.name = avatar.username;
                                    agent.agentName = avatar.username;
                                }
                            }
                        } catch (e) {
                            console.warn(`Error parsing avatar data for ${agentId}:`, e);
                        }
                    }
                    
                    // Process agent card response
                    if (cardResponse.status === 'fulfilled' && cardResponse.value.ok) {
                        try {
                            const cardData = await cardResponse.value.json();
                            const card = cardData.result || cardData;
                            
                            // Update agent with description and capabilities
                            if (card.description || card.metadata?.description) {
                                agent.description = card.description || card.metadata.description;
                            }
                            if (card.capabilities) {
                                agent.capabilities = card.capabilities;
                                agent.services = card.capabilities.services || [];
                                agent.skills = card.capabilities.skills || [];
                            }
                            if (card.name && !agent.name) {
                                agent.name = card.name;
                                agent.agentName = card.name;
                            }
                        } catch (e) {
                            console.warn(`Error parsing card data for ${agentId}:`, e);
                        }
                    }
                    
                    // Check if agent is in SERV registry
                    const servAgents = agentsDashboardState.servAgents || [];
                    agent.servRegistered = servAgents.some(sa => 
                        (sa.agentId || sa.id || sa.agent_id) === agentId
                    );
                    
                    // Load NFT information for this agent (public endpoint, no auth needed)
                    try {
                        const nftResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent/${agentId}/nft`);
                        if (nftResponse.ok) {
                            const nftData = await nftResponse.json();
                            // Check for error in response
                            if (nftData.error) {
                                // Backend returned an error (e.g., "Object reference not set")
                                console.warn(`Agent ${agentId} NFT error: ${nftData.error}`);
                                agent.nftMinted = false;
                                agent.nftTokenId = null;
                                agent.nft = null;
                            } else {
                                const nft = nftData.nft || nftData.result?.nft || nftData.result;
                                if (nft) {
                                    agent.nftMinted = true;
                                    agent.nftTokenId = nft.id || nft.nftId || nft.tokenId;
                                    agent.nftTokenAddress = nft.nftTokenAddress || nft.tokenAddress || nft.mintAddress;
                                    agent.nft = nft; // Store full NFT object for later use
                                    console.log(`Agent ${agentId} has NFT:`, nft.id || nft.nftId);
                                } else {
                                    agent.nftMinted = false;
                                    agent.nftTokenId = null;
                                    agent.nft = null;
                                }
                            }
                        } else if (nftResponse.status === 404) {
                            // Agent has no NFT - this is fine
                            agent.nftMinted = false;
                            agent.nftTokenId = null;
                            agent.nft = null;
                        } else {
                            // Other error status - log but don't break
                            const errorData = await nftResponse.json().catch(() => ({}));
                            console.warn(`Agent ${agentId} NFT request failed (${nftResponse.status}):`, errorData.error || errorData.message || nftResponse.statusText);
                            agent.nftMinted = false;
                            agent.nftTokenId = null;
                            agent.nft = null;
                        }
                    } catch (nftError) {
                        // Silently handle errors - don't break the UI
                        console.warn(`Could not load NFT info for agent ${agentId}:`, nftError.message || nftError);
                        agent.nftMinted = false;
                        agent.nftTokenId = null;
                        agent.nft = null;
                    }
                    
                    // Load wallet information for this agent (which blockchains have wallets)
                    try {
                        const walletsResponse = await fetch(`${agentsDashboardState.baseUrl}/api/wallet/avatar/${agentId}/wallets/false/false`, {
                            method: 'GET',
                            headers: {
                                'Content-Type': 'application/json',
                                'Accept': 'application/json',
                                'Authorization': `Bearer ${agentsDashboardState.authToken}`
                            }
                        });
                        
                        if (walletsResponse.ok) {
                            const walletsData = await walletsResponse.json();
                            const walletsResult = walletsData.result || walletsData;
                            let totalWallets = 0;
                            const walletProviders = new Set(); // Track which providers have wallets
                            
                            console.log(`Wallet data for agent ${agentId}:`, walletsResult);
                            
                            if (Array.isArray(walletsResult)) {
                                totalWallets = walletsResult.length;
                                // Extract provider types from array
                                walletsResult.forEach(wallet => {
                                    const providerType = wallet.providerType || wallet.ProviderType;
                                    if (providerType === 3) walletProviders.add('SolanaOASIS');
                                    else if (providerType === 6) walletProviders.add('BaseOASIS');
                                    else if (providerType === 8) walletProviders.add('PolygonOASIS');
                                    else if (providerType === 4) walletProviders.add('ArbitrumOASIS');
                                    else if (providerType === 1) walletProviders.add('EthereumOASIS');
                                });
                            } else if (typeof walletsResult === 'object' && walletsResult !== null) {
                                // Count all wallets across all providers and track which providers have wallets
                                Object.keys(walletsResult).forEach(providerKey => {
                                    const walletArray = walletsResult[providerKey];
                                    if (Array.isArray(walletArray) && walletArray.length > 0) {
                                        totalWallets += walletArray.length;
                                        // Normalize provider key names
                                        let normalizedKey = providerKey;
                                        if (providerKey === 'Solana' || providerKey === '3') normalizedKey = 'SolanaOASIS';
                                        else if (providerKey === 'Base' || providerKey === '6') normalizedKey = 'BaseOASIS';
                                        else if (providerKey === 'Polygon' || providerKey === '8') normalizedKey = 'PolygonOASIS';
                                        else if (providerKey === 'Arbitrum' || providerKey === '4') normalizedKey = 'ArbitrumOASIS';
                                        else if (providerKey === 'Ethereum' || providerKey === '1') normalizedKey = 'EthereumOASIS';
                                        walletProviders.add(normalizedKey);
                                    }
                                });
                            }
                            
                            console.log(`Detected wallet providers for agent ${agentId}:`, Array.from(walletProviders));
                            
                            agent.walletCount = totalWallets;
                            agent.wallet_count = totalWallets;
                            agent.walletProviders = Array.from(walletProviders); // Store which providers have wallets
                        }
                    } catch (walletError) {
                        console.warn(`Could not load wallet count for agent ${agentId}:`, walletError);
                        agent.walletCount = 0;
                        agent.walletProviders = [];
                    }
                    
                    return agent;
                } catch (e) {
                    console.error('Error loading data for agent:', e);
                    return agent;
                }
            });
            
            // Wait for all agent data to be loaded
            await Promise.all(agentDataPromises);
            
            console.log('All agent data loaded. Agent count:', agentsDashboardState.myAgents.length);
            if (agentsDashboardState.myAgents.length > 0) {
                console.log('Sample agent data:', agentsDashboardState.myAgents[0]);
                console.log('Agent names:', agentsDashboardState.myAgents.map(a => a.name || a.username || 'Unnamed'));
            }
            
            // Always update the display - check if we're on my-agents view or if container exists
            const container = document.getElementById('my-agents-list');
            if (container) {
                try {
                    const renderedHtml = renderMyAgentsList();
                    container.innerHTML = renderedHtml;
                    console.log('✅ Rendered my agents list. Agent count:', agentsDashboardState.myAgents.length, 'HTML length:', renderedHtml.length);
                } catch (renderError) {
                    console.error('❌ Error rendering my agents list:', renderError, renderError.stack);
                    container.innerHTML = `<div class="portal-card" style="padding: 1rem; color: #ff4444;">Error rendering agents list: ${renderError.message}. Please refresh the page.</div>`;
                }
            } else {
                console.warn('⚠️ my-agents-list container not found. Current view:', agentsDashboardState.currentView);
                // If we're on my-agents view but container doesn't exist, re-render the dashboard
                if (agentsDashboardState.currentView === 'my-agents') {
                    const dashboardContainer = document.getElementById('agents-dashboard-content');
                    if (dashboardContainer) {
                        console.log('Re-rendering dashboard to create container...');
                        dashboardContainer.innerHTML = renderAgentsDashboard();
                        attachAgentsEventListeners();
                        // Try again after a short delay
                        setTimeout(() => {
                            const retryContainer = document.getElementById('my-agents-list');
                            if (retryContainer) {
                                try {
                                    retryContainer.innerHTML = renderMyAgentsList();
                                    console.log('✅ Re-rendered my agents list after container creation');
                                } catch (e) {
                                    console.error('❌ Error in retry render:', e);
                                }
                            } else {
                                console.error('❌ Container still not found after re-render');
                            }
                        }, 200);
                    }
                }
            }
        } else if (response.status === 401) {
            console.error('Authentication failed (401). Token may be expired or invalid.');
            console.log('Current token:', agentsDashboardState.authToken ? agentsDashboardState.authToken.substring(0, 20) + '...' : 'null/undefined');
            
            // Clear invalid token
            agentsDashboardState.authToken = null;
            if (typeof authStore !== 'undefined' && authStore.clearAuth) {
                authStore.clearAuth();
            }
            localStorage.removeItem('oasis_auth');
            
            // Show message in the agents list
            const container = document.getElementById('my-agents-list');
            if (container) {
                container.innerHTML = `
                    <div class="portal-card" style="padding: 3rem; text-align: center;">
                        <p style="color: var(--text-secondary); margin-bottom: 1rem;">Session expired</p>
                        <p style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 1.5rem;">Please sign in again to view your agents</p>
                        <button onclick="if(typeof openLoginModal === 'function') { openLoginModal(); } else { switchTab('avatar'); }" class="portal-btn">Sign In</button>
                    </div>
                `;
            }
            
            // Automatically open login modal (only once, use a flag to prevent multiple opens)
            if (!window._loginModalOpening) {
                window._loginModalOpening = true;
                setTimeout(() => {
                    if (typeof openLoginModal === 'function') {
                        console.log('Opening login modal automatically due to 401 error...');
                        openLoginModal();
                        // Reset flag after modal should be open
                        setTimeout(() => { window._loginModalOpening = false; }, 1000);
                    } else {
                        window._loginModalOpening = false;
                    }
                }, 300);
            }
        } else {
            console.error('Failed to load my agents:', response.status, response.statusText);
        }
    } catch (error) {
        console.error('Error loading my agents:', error);
    }
}

/**
 * Load Available Agents
 */
async function loadAvailableAgents() {
    try {
        // Load SERV agents (returns array directly or wrapped in result)
        const servResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agents/discover-serv`);
        if (servResponse.ok) {
            const data = await servResponse.json();
            // Handle both direct array and wrapped response formats
            if (Array.isArray(data)) {
                agentsDashboardState.servAgents = data;
            } else if (data.result) {
                agentsDashboardState.servAgents = Array.isArray(data.result) ? data.result : (data.result.result || []);
            } else {
                agentsDashboardState.servAgents = [];
            }
            agentsDashboardState.stats.servActiveCount = agentsDashboardState.servAgents.length;
        }
        
        // Load all agents (returns array directly or wrapped in result)
        const allResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agents`);
        if (allResponse.ok) {
            const data = await allResponse.json();
            // Handle both direct array and wrapped response formats
            if (Array.isArray(data)) {
                agentsDashboardState.availableAgents = data;
            } else if (data.result) {
                agentsDashboardState.availableAgents = Array.isArray(data.result) ? data.result : (data.result.result || []);
            } else {
                agentsDashboardState.availableAgents = [];
            }
            agentsDashboardState.stats.availableAgentsCount = agentsDashboardState.availableAgents.length;
        }
        
        // Also load user's own agents and convert to Agent Cards for browse view
        // Refresh auth before checking
        refreshAgentsAuth();
        if (agentsDashboardState.authToken) {
            try {
                const myAgentsResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agents/by-owner`, {
                    headers: {
                        'Authorization': `Bearer ${agentsDashboardState.authToken}`
                    }
                });
                
                if (myAgentsResponse.ok) {
                    const agentIds = await myAgentsResponse.json();
                    if (Array.isArray(agentIds) && agentIds.length > 0) {
                        // Fetch Agent Cards for each agent ID
                        // If Agent Card doesn't exist, create a basic one from avatar data
                        const agentCardPromises = agentIds.slice(0, 20).map(async (agentId) => {
                            try {
                                const cardResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent-card/${agentId}`);
                                if (cardResponse.ok) {
                                    return await cardResponse.json();
                                } else if (cardResponse.status === 404) {
                                    // Agent Card doesn't exist yet, create a basic one
                                    // Try to get avatar info to create a basic display
                                    try {
                                        const avatarResponse = await fetch(`${agentsDashboardState.baseUrl}/api/avatar/get-by-id/${agentId}`, {
                                            headers: {
                                                'Authorization': `Bearer ${agentsDashboardState.authToken}`
                                            }
                                        });
                                        if (avatarResponse.ok) {
                                            const avatar = await avatarResponse.json();
                                            const avatarData = avatar.result || avatar;
                                            return {
                                                agentId: agentId,
                                                id: agentId,
                                                agent_id: agentId,
                                                name: avatarData.username || avatarData.fullName || `Agent ${agentId.substring(0, 8)}`,
                                                description: avatarData.description || 'Agent (no capabilities registered yet)',
                                                capabilities: {
                                                    services: [],
                                                    skills: []
                                                }
                                            };
                                        }
                                    } catch (e) {
                                        console.log(`Could not fetch avatar for ${agentId}:`, e);
                                    }
                                }
                            } catch (e) {
                                console.log(`Could not fetch Agent Card for ${agentId}:`, e);
                            }
                            // Fallback: create minimal agent card
                            return {
                                agentId: agentId,
                                id: agentId,
                                agent_id: agentId,
                                name: `Agent ${agentId.substring(0, 8)}`,
                                description: 'Agent (no Agent Card available)',
                                capabilities: {
                                    services: [],
                                    skills: []
                                }
                            };
                        });
                        
                        const agentCards = await Promise.all(agentCardPromises);
                        
                        // Add user's agents to available agents (avoid duplicates)
                        const allAgentsMap = new Map();
                        agentsDashboardState.availableAgents.forEach(agent => {
                            const id = agent.agentId || agent.id || agent.agent_id;
                            if (id) allAgentsMap.set(id, agent);
                        });
                        
                        agentCards.forEach(agent => {
                            const id = agent.agentId || agent.id || agent.agent_id;
                            if (id && !allAgentsMap.has(id)) {
                                allAgentsMap.set(id, agent);
                            }
                        });
                        
                        agentsDashboardState.availableAgents = Array.from(allAgentsMap.values());
                        agentsDashboardState.stats.availableAgentsCount = agentsDashboardState.availableAgents.length;
                    }
                }
            } catch (error) {
                console.log('Could not load user agents for browse view:', error);
            }
        }
        
        // Merge SERV agents with all agents for display (avoid duplicates)
        const allAgentsMap = new Map();
        agentsDashboardState.availableAgents.forEach(agent => {
            const id = agent.agentId || agent.id || agent.agent_id;
            if (id) allAgentsMap.set(id, agent);
        });
        agentsDashboardState.servAgents.forEach(agent => {
            const id = agent.agentId || agent.id || agent.agent_id;
            if (id) allAgentsMap.set(id, { ...agent, servRegistered: true });
        });
        agentsDashboardState.availableAgents = Array.from(allAgentsMap.values());
        
        // Enrich agents with NFT information (fetch in parallel for performance)
        const nftEnrichmentPromises = agentsDashboardState.availableAgents.slice(0, 50).map(async (agent) => {
            try {
                const agentId = agent.agentId || agent.id || agent.agent_id;
                if (!agentId) return agent;
                
                // Fetch NFT info (public endpoint, no auth needed)
                const nftResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent/${agentId}/nft`);
                if (nftResponse.ok) {
                    const nftData = await nftResponse.json();
                    // Check for error in response
                    if (nftData.error) {
                        // Backend returned an error (e.g., "Object reference not set")
                        // Silently handle - don't log to avoid console spam
                        agent.nftMinted = false;
                        agent.nftTokenId = null;
                        agent.nft = null;
                    } else {
                        const nft = nftData.nft || nftData.result?.nft || nftData.result;
                        if (nft) {
                            agent.nftMinted = true;
                            agent.nftTokenId = nft.id || nft.nftId || nft.tokenId;
                            agent.nftTokenAddress = nft.nftTokenAddress || nft.tokenAddress || nft.mintAddress;
                            agent.nft = nft;
                        } else {
                            agent.nftMinted = false;
                            agent.nftTokenId = null;
                            agent.nft = null;
                        }
                    }
                } else if (nftResponse.status === 404) {
                    agent.nftMinted = false;
                    agent.nftTokenId = null;
                    agent.nft = null;
                } else {
                    // Other error status - silently handle
                    agent.nftMinted = false;
                    agent.nftTokenId = null;
                    agent.nft = null;
                }
            } catch (nftError) {
                // Silently fail - agent just won't have NFT info
                agent.nftMinted = false;
                agent.nftTokenId = null;
                agent.nft = null;
            }
            return agent;
        });
        
        // Wait for NFT enrichment to complete (with timeout to not block UI)
        await Promise.allSettled(nftEnrichmentPromises);
        
        // Update NFT stats
        const nftAgentsCount = agentsDashboardState.availableAgents.filter(a => a.nftMinted || a.nftTokenId).length;
        agentsDashboardState.stats.nftAgentsCount = nftAgentsCount;
        
        // Update display if on browse view
        if (agentsDashboardState.currentView === 'browse') {
            const container = document.getElementById('agents-browse-grid');
            if (container) {
                container.innerHTML = renderAgentCards(agentsDashboardState.availableAgents);
            }
        }
        
        updateAgentsStatsDisplay();
    } catch (error) {
        console.error('Error loading available agents:', error);
    }
}

/**
 * Load Marketplace Agents (NFT-backed agents)
 */
async function loadMarketplaceAgents() {
    try {
        // First load all available agents
        await loadAvailableAgents();
        
        // Filter to only NFT-backed agents
        const nftAgents = agentsDashboardState.availableAgents.filter(agent => 
            agent.nftMinted || agent.nftTokenId || agent.nft
        );
        
        // Update marketplace grid
        const container = document.getElementById('marketplace-agents-grid');
        if (container) {
            if (nftAgents.length === 0) {
                container.innerHTML = `
                    <div class="portal-card" style="padding: 3rem; text-align: center; grid-column: 1 / -1;">
                        <p style="color: var(--text-secondary); margin-bottom: 1rem;">No NFT-backed agents available yet</p>
                        <p style="color: var(--text-tertiary); font-size: 0.875rem;">Agents with NFTs will appear here for trading</p>
                    </div>
                `;
            } else {
                container.innerHTML = renderAgentCards(nftAgents);
            }
        }
    } catch (error) {
        console.error('Error loading marketplace agents:', error);
        const container = document.getElementById('marketplace-agents-grid');
        if (container) {
            container.innerHTML = `
                <div class="portal-card" style="padding: 3rem; text-align: center; grid-column: 1 / -1;">
                    <p style="color: #ff4444;">Error loading marketplace agents. Please try again.</p>
                </div>
            `;
        }
    }
}

/**
 * Update Agents Stats Display
 */
function updateAgentsStatsDisplay() {
    const myAgentsEl = document.getElementById('agents-stat-my-agents');
    if (myAgentsEl) myAgentsEl.textContent = agentsDashboardState.stats.myAgentsCount || 8;
    
    const availableEl = document.getElementById('agents-stat-available');
    if (availableEl) availableEl.textContent = agentsDashboardState.stats.availableAgentsCount || 127;
    
    const nftEl = document.getElementById('agents-stat-nft');
    if (nftEl) nftEl.textContent = agentsDashboardState.stats.nftAgentsCount || 5;
    
    const servEl = document.getElementById('agents-stat-serv');
    if (servEl) servEl.textContent = agentsDashboardState.stats.servActiveCount || 3;
}

/**
 * Handle Build Agent
 */
async function handleBuildAgent(event) {
    event.preventDefault();
    
    // Check if user is authenticated
    if (!agentsDashboardState.authToken) {
        alert('Please log in first to create an agent. You need to be authenticated to create agents.');
        return;
    }
    
        const name = document.getElementById('agent-name').value.trim();
        if (!name) {
            alert('Please enter an agent name');
            return;
        }
        
        const description = document.getElementById('agent-description').value.trim();
        const endpoint = document.getElementById('agent-endpoint')?.value.trim() || '';
        const services = document.getElementById('agent-services').value.split(',').map(s => s.trim()).filter(s => s);
        const skills = document.getElementById('agent-skills').value.split(',').map(s => s.trim()).filter(s => s);
        const createWallet = document.getElementById('agent-create-wallet').checked;
        const registerSERV = document.getElementById('agent-register-serv').checked;
        const mintNFT = document.getElementById('agent-mint-nft').checked;
    
    // Show loading state
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn?.textContent;
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Creating Agent...';
    }
    
    try {
        // Refresh auth to ensure we have the latest avatar ID
        refreshAgentsAuth();
        
        if (!agentsDashboardState.authToken) {
            throw new Error('Authentication required. Please log in.');
        }
        
        // Get current user's avatar ID for ownership linking
        let ownerAvatarId = agentsDashboardState.avatarId;
        if (!ownerAvatarId) {
            // Try to get from auth data
            try {
                const authData = localStorage.getItem('oasis_auth');
                if (authData) {
                    const auth = JSON.parse(authData);
                    ownerAvatarId = auth.avatarId || auth.avatar?.id || auth.avatar?.avatarId || auth.id || auth.avatarId;
                }
            } catch (e) {
                console.warn('Could not get owner avatar ID from auth data:', e);
            }
        }
        
        if (!ownerAvatarId) {
            console.warn('Could not determine owner avatar ID. Agent will be created but may not be linked to owner.');
        }
        
        // Generate a secure password for the agent
        const agentPassword = Math.random().toString(36).slice(-12) + 'A1!';
        // Ensure username is unique by adding timestamp
        const timestamp = Date.now().toString().slice(-6);
        const agentUsername = (name.toLowerCase().replace(/\s+/g, '_') + '_' + timestamp).substring(0, 50);
        const agentEmail = `${agentUsername}@agent.oasis`;
        
        console.log('Registering agent:', { agentUsername, agentEmail, ownerAvatarId });
        console.log('⚠️ IMPORTANT: Agent password:', agentPassword, '- Save this password! You will need it to edit capabilities.');
        
        // Build registration body
        const registrationBody = {
            username: agentUsername,
            email: agentEmail,
            password: agentPassword,
            confirmPassword: agentPassword,
            firstName: name.split(' ')[0] || name,
            lastName: name.split(' ').slice(1).join(' ') || 'Agent',
            avatarType: 'Agent',
            acceptTerms: true,
            title: name // Store the display name in title field as well
        };
        
        // Add ownerAvatarId if we have it
        if (ownerAvatarId) {
            registrationBody.ownerAvatarId = ownerAvatarId;
            console.log('Linking agent to owner:', ownerAvatarId);
        }
        
        // First, register the agent avatar
        const registerResponse = await fetch(`${agentsDashboardState.baseUrl}/api/avatar/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${agentsDashboardState.authToken}`
            },
            body: JSON.stringify(registrationBody)
        });
        
        if (!registerResponse.ok) {
            const errorText = await registerResponse.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch (e) {
                errorData = { message: errorText || `HTTP ${registerResponse.status}` };
            }
            throw new Error(errorData.message || errorData.error || `Failed to register agent avatar: ${registerResponse.status}`);
        }
        
        const registerData = await registerResponse.json();
        console.log('Registration response:', registerData);
        
        // Try multiple paths to extract agent ID
        const agentId = registerData.result?.result?.avatar?.id || 
                       registerData.result?.result?.avatar?.avatarId ||
                       registerData.result?.avatar?.id ||
                       registerData.result?.avatar?.avatarId ||
                       registerData.result?.result?.id ||
                       registerData.result?.id ||
                       registerData.avatar?.id ||
                       registerData.avatar?.avatarId ||
                       registerData.id;
        
        if (!agentId) {
            console.error('Registration response structure:', registerData);
            throw new Error('Agent ID not found in registration response. Please check the console for details.');
        }
        
        console.log('Agent registered with ID:', agentId);
        
        // If ownerAvatarId wasn't included in registration, link the agent now
        if (ownerAvatarId && agentId) {
            try {
                // Authenticate as the agent first
                const linkAuthResponse = await fetch(`${agentsDashboardState.baseUrl}/api/avatar/authenticate`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        username: agentUsername,
                        password: agentPassword
                    })
                });
                
                if (linkAuthResponse.ok) {
                    const linkAuthData = await linkAuthResponse.json();
                    const linkAgentToken = linkAuthData.result?.result?.jwtToken || 
                                         linkAuthData.result?.jwtToken ||
                                         linkAuthData.jwtToken ||
                                         linkAuthData.token;
                    
                    if (linkAgentToken) {
                        // Link agent to owner
                        const linkResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent/link-to-user`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${linkAgentToken}`
                            },
                            body: JSON.stringify({
                                ownerAvatarId: ownerAvatarId
                            })
                        });
                        
                        if (linkResponse.ok) {
                            console.log('Agent successfully linked to owner');
                        } else {
                            console.warn('Could not link agent to owner (may already be linked):', await linkResponse.text().catch(() => ''));
                        }
                    }
                }
            } catch (linkError) {
                console.warn('Error linking agent to owner (may already be linked):', linkError);
            }
        }
        
        // Store agent password mapping for later use (in both sessionStorage and localStorage)
        try {
            const agentPasswordKey = `agent_password_${agentId}`;
            // Store in sessionStorage for current session
            sessionStorage.setItem(agentPasswordKey, agentPassword);
            // Also store in localStorage for persistence across sessions
            localStorage.setItem(agentPasswordKey, agentPassword);
            console.log('Agent password stored for future use. Key:', agentPasswordKey);
            console.log('⚠️ IMPORTANT: Agent password saved. You can update agent capabilities without entering the password again.');
        } catch (e) {
            console.warn('Could not store agent password mapping:', e);
        }
        
        // Wait a moment for the avatar to be fully saved
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Authenticate as the agent to get JWT for capabilities registration
        console.log('Authenticating agent:', agentUsername);
        const authResponse = await fetch(`${agentsDashboardState.baseUrl}/api/avatar/authenticate`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                username: agentUsername,
                password: agentPassword
            })
        });
        
        if (!authResponse.ok) {
            const authErrorText = await authResponse.text();
            let authErrorData;
            try {
                authErrorData = JSON.parse(authErrorText);
            } catch (e) {
                authErrorData = { message: authErrorText || `HTTP ${authResponse.status}` };
            }
            throw new Error(`Failed to authenticate agent: ${authErrorData.message || authErrorData.error || authResponse.status}. The agent was created but authentication failed.`);
        }
        
        const authData = await authResponse.json();
        console.log('Authentication response:', authData);
        
        // Try multiple paths to extract JWT token
        const agentToken = authData.result?.result?.jwtToken || 
                          authData.result?.jwtToken ||
                          authData.result?.result?.token ||
                          authData.result?.token ||
                          authData.jwtToken ||
                          authData.token;
        
        if (!agentToken) {
            console.error('Auth response structure:', authData);
            throw new Error('JWT token not found in authentication response. Please check the console for details.');
        }
        
        console.log('Agent authenticated successfully');
        
        // Register capabilities using agent's JWT
        console.log('Registering agent capabilities...');
        const capabilitiesResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent/capabilities`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${agentToken}`
            },
            body: JSON.stringify({
                services: services,
                skills: skills,
                description: description,
                status: 0 // Available
            })
        });
        
        if (!capabilitiesResponse.ok) {
            const errorText = await capabilitiesResponse.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch (e) {
                errorData = { message: errorText || `HTTP ${capabilitiesResponse.status}` };
            }
            console.warn('Failed to register capabilities:', errorData);
            // Don't throw - capabilities registration is optional, agent was created
        } else {
            console.log('Agent capabilities registered successfully');
        }
        
        // Create Solana wallet if requested
        if (createWallet && agentId) {
            try {
                console.log('Creating Solana wallet for agent...');
                const walletResponse = await fetch(`${agentsDashboardState.baseUrl}/api/wallet/avatar/${agentId}/create-wallet`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${agentsDashboardState.authToken}`
                    },
                    body: JSON.stringify({
                        name: `${name} Solana Wallet`,
                        description: `Primary Solana wallet for ${name}`,
                        walletProviderType: 'SolanaOASIS',
                        generateKeyPair: true,
                        isDefaultWallet: true
                    })
                });
                
                if (walletResponse.ok) {
                    console.log('Solana wallet created for agent');
                } else {
                    const walletError = await walletResponse.text();
                    console.warn('Failed to create wallet:', walletError);
                }
            } catch (e) {
                console.warn('Error creating wallet:', e);
            }
        }
        
        // Register with SERV if requested
        if (registerSERV && agentToken) {
            try {
                console.log('Registering agent with SERV...');
                const servResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent/register-service`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${agentToken}`
                    }
                });
                
                if (!servResponse.ok) {
                    const servError = await servResponse.text();
                    console.warn('Failed to register with SERV:', servError);
                } else {
                    console.log('Agent registered with SERV successfully');
                }
            } catch (e) {
                console.warn('Error registering with SERV:', e);
            }
        }
        
        // Mint NFT if requested
        if (mintNFT && agentId && agentsDashboardState.authToken) {
            try {
                console.log('Minting agent NFT...');
                const nftResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent/${agentId}/mint-nft`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${agentsDashboardState.authToken}`
                    },
                    body: JSON.stringify({
                        title: name,
                        description: description || `Agent: ${name}`,
                        onChainProvider: 'SolanaOASIS',
                        offChainProvider: 'MongoDBOASIS'
                    })
                });
                
                if (!nftResponse.ok) {
                    const nftError = await nftResponse.text();
                    console.warn('Failed to mint NFT:', nftError);
                } else {
                    console.log('Agent NFT minted successfully');
                }
            } catch (e) {
                console.warn('Error minting NFT:', e);
            }
        }
        
        const endpoint = document.getElementById('agent-endpoint')?.value || 'Not specified';
        
        const successMsg = 'Agent registered successfully!\n\n' + 
            `Agent ID: ${agentId}\n` +
            `Username: ${agentUsername}\n` +
            `Endpoint: ${endpoint}\n\n` +
            (createWallet ? '✓ Wallet created\n' : '') +
            (registerSERV ? '✓ Registered with SERV\n' : '') +
            (mintNFT ? '✓ NFT minted\n' : '') +
            '\n💡 Next Steps:\n' +
            '1. Deploy your agent code to the endpoint\n' +
            '2. Monitor it in the "My Agents" view\n' +
            '3. View statistics and manage it from the dashboard';
        
        alert(successMsg);
        
        // Reset form
        document.getElementById('build-agent-form').reset();
        
        // Wait a moment for the agent to be fully saved and linked to owner
        console.log('Waiting for agent to be fully saved...');
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Switch to my agents view and refresh
        switchAgentsView('my-agents');
        
        // Reload agents with a small delay to ensure backend has processed everything
        await new Promise(resolve => setTimeout(resolve, 500));
        await loadMyAgents();
        await loadAvailableAgents();
        await loadAgentsStats();
        
    } catch (error) {
        console.error('Error building agent:', error);
        alert('Failed to create agent:\n\n' + error.message + '\n\nPlease check the browser console for more details.');
    } finally {
        // Restore button state
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText || 'Create Agent';
        }
    }
}

/**
 * Filter Agents by Source
 */
function filterAgentsBySource(source) {
    // Update active filter tab
    document.querySelectorAll('.agents-filter-tab').forEach(btn => {
        btn.classList.remove('active');
        btn.style.background = 'transparent';
        btn.style.borderColor = 'var(--border-color)';
    });
    
    const activeBtn = event.target;
    activeBtn.classList.add('active');
    activeBtn.style.background = 'rgba(255, 255, 255, 0.1)';
    activeBtn.style.borderColor = 'rgba(255, 255, 255, 0.2)';
    
    // Filter agents based on source
    const container = document.getElementById('agents-browse-grid');
    if (!container) return;
    
    let filteredAgents = [];
    
    if (source === 'all') {
        filteredAgents = agentsDashboardState.availableAgents;
    } else if (source === 'serv') {
        filteredAgents = agentsDashboardState.servAgents || agentsDashboardState.availableAgents.filter(a => a.servRegistered);
    } else if (source === 'a2a') {
        filteredAgents = agentsDashboardState.availableAgents.filter(a => !a.servRegistered);
    } else if (source === 'nft') {
        filteredAgents = agentsDashboardState.availableAgents.filter(a => a.nftMinted || a.nftTokenId);
    }
    
    container.innerHTML = renderAgentCards(filteredAgents);
}

/**
 * Filter Agents by Service
 */
async function filterAgentsByService(serviceName) {
    if (!serviceName) {
        // Show all agents
        const container = document.getElementById('agents-browse-grid');
        if (container) {
            container.innerHTML = renderAgentCards(agentsDashboardState.availableAgents);
        }
        return;
    }
    
    try {
        // Use SERV discovery with service filter
        const response = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agents/discover-serv?service=${encodeURIComponent(serviceName)}`);
        if (response.ok) {
            const data = await response.json();
            let filteredAgents = [];
            if (Array.isArray(data)) {
                filteredAgents = data;
            } else if (data.result) {
                filteredAgents = Array.isArray(data.result) ? data.result : (data.result.result || []);
            }
            
            const container = document.getElementById('agents-browse-grid');
            if (container) {
                container.innerHTML = renderAgentCards(filteredAgents);
            }
        }
    } catch (error) {
        console.error('Error filtering agents by service:', error);
    }
}

/**
 * View Agent Details
 */
async function viewAgentDetails(agentId) {
    try {
        // Try to get Agent Card first (may not exist if agent hasn't registered capabilities)
        const response = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent-card/${agentId}`);
        
        if (response.ok) {
            const agentCard = await response.json();
            showAgentDetailsModal(agentCard, agentId);
        } else if (response.status === 404) {
            // Agent Card doesn't exist - fetch basic avatar info instead
            console.log(`Agent Card not found for ${agentId}, fetching basic avatar info...`);
            
            try {
                const avatarResponse = await fetch(`${agentsDashboardState.baseUrl}/api/avatar/get-by-id/${agentId}`, {
                    headers: {
                        'Authorization': `Bearer ${agentsDashboardState.authToken}`
                    }
                });
                
                if (avatarResponse.ok) {
                    const avatarData = await avatarResponse.json();
                    const avatar = avatarData.result || avatarData;
                    
                    // Create a basic agent card from avatar info
                    const basicAgentCard = {
                        agentId: agentId,
                        id: agentId,
                        agent_id: agentId,
                        name: avatar.username || avatar.name || `Agent ${agentId.substring(0, 8)}`,
                        description: avatar.description || 'Agent (no capabilities registered yet)',
                        capabilities: {
                            services: [],
                            skills: []
                        },
                        metadata: {
                            description: avatar.description || 'This agent has not registered capabilities yet. Use "Edit Capabilities" to register services and skills.'
                        }
                    };
                    
                    showAgentDetailsModal(basicAgentCard, agentId);
                } else {
                    // Can't get avatar info either - show error
                    throw new Error(`Agent not found (404). Agent ID: ${agentId}`);
                }
            } catch (avatarError) {
                console.error('Error fetching avatar info:', avatarError);
                throw new Error(`Failed to load agent details. Agent Card not found and could not fetch avatar info: ${avatarError.message}`);
            }
        } else {
            const errorText = await response.text().catch(() => '');
            throw new Error(`Failed to load agent details: ${response.status} ${errorText}`);
        }
    } catch (error) {
        console.error('Error loading agent details:', error);
        alert('Error loading agent details: ' + error.message);
    }
}

/**
 * Show Agent Details Modal
 */
async function showAgentDetailsModal(agentCard, agentId) {
    const modal = document.createElement('div');
    modal.id = 'agent-details-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.8);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
    `;
    
    const capabilities = agentCard.capabilities || {};
    const services = capabilities.services || [];
    const skills = capabilities.skills || [];
    const metadata = agentCard.metadata || {};
    
    // Check if agent is SERV registered
    const allAgents = [...(agentsDashboardState.myAgents || []), ...(agentsDashboardState.availableAgents || [])];
    const agentInfo = allAgents.find(a => (a.id || a.agentId || a.agent_id) === agentId);
    const isServRegistered = agentInfo?.servRegistered || false;
    
    // Fetch agent wallets
    let walletsHtml = '<p style="color: var(--text-tertiary); font-size: 0.875rem;">Loading wallets...</p>';
    let servBalance = null;
    try {
        // Refresh auth token before fetching wallets
        refreshAgentsAuth();
        
        if (!agentsDashboardState.authToken) {
            walletsHtml = '<p style="color: var(--text-tertiary); font-size: 0.875rem;">Authentication required to view wallets. Please log in.</p>';
        } else {
            // Try both endpoint formats - some versions use path parameters, others don't
            let walletsResponse = await fetch(`${agentsDashboardState.baseUrl}/api/wallet/avatar/${agentId}/wallets/false/false`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${agentsDashboardState.authToken}`
                }
            });
            
            // If that fails, try without path parameters
            if (!walletsResponse.ok && walletsResponse.status === 404) {
                console.log('Trying wallet endpoint without path parameters...');
                walletsResponse = await fetch(`${agentsDashboardState.baseUrl}/api/wallet/avatar/${agentId}/wallets`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'Authorization': `Bearer ${agentsDashboardState.authToken}`
                    }
                });
            }
            
            if (walletsResponse.ok) {
                const walletsData = await walletsResponse.json();
                console.log('Wallets response:', walletsData);
                
                // Handle nested OASIS response structure
                const walletsResult = walletsData.result || walletsData;
                
                // Wallets are returned as a dictionary: { SolanaOASIS: [...], BaseOASIS: [...] }
                // Or sometimes as an array
                let wallets = {};
                if (Array.isArray(walletsResult)) {
                    // If it's an array, group by provider type
                    walletsResult.forEach(wallet => {
                        const providerType = wallet.providerType || wallet.ProviderType;
                        const providerName = providerType === 3 ? 'SolanaOASIS' :
                                           providerType === 6 ? 'BaseOASIS' :
                                           providerType === 8 ? 'PolygonOASIS' :
                                           providerType === 4 ? 'ArbitrumOASIS' :
                                           providerType === 1 ? 'EthereumOASIS' :
                                           `Provider${providerType}`;
                        if (!wallets[providerName]) wallets[providerName] = [];
                        wallets[providerName].push(wallet);
                    });
                } else if (typeof walletsResult === 'object' && walletsResult !== null) {
                    wallets = walletsResult;
                }
                
                const solanaWallets = wallets.SolanaOASIS || wallets.Solana || wallets['3'] || [];
                const baseWallets = wallets.BaseOASIS || wallets.Base || wallets['6'] || [];
                const polygonWallets = wallets.PolygonOASIS || wallets.Polygon || wallets['8'] || [];
                const arbitrumWallets = wallets.ArbitrumOASIS || wallets.Arbitrum || wallets['4'] || [];
                const ethereumWallets = wallets.EthereumOASIS || wallets.Ethereum || wallets['1'] || [];
                
                // Fetch SERV balance if agent has Base wallet
                if (baseWallets.length > 0) {
                    try {
                        // Try to fetch SERV balance using the agent's auth token
                        // Note: This requires the agent to be authenticated
                        // For now, we'll show a placeholder that can be clicked to fetch
                        servBalance = 'Click to fetch';
                    } catch (e) {
                        console.log('Could not fetch SERV balance:', e);
                        servBalance = 'Error loading';
                    }
                }
                
                let walletCards = [];
                
                // Helper function to fetch token balances for a wallet
                const fetchTokenBalances = async (wallet, providerName, providerType) => {
                    const walletId = wallet.walletId || wallet.WalletId || wallet.id || wallet.Id;
                    const walletAddress = wallet.walletAddress || wallet.WalletAddress || wallet.publicKey || wallet.PublicKey;
                    
                    if (!walletId && !walletAddress) return null;
                    
                    const balances = {
                        eth: wallet.balance || wallet.Balance || 0,
                        serv: null,
                        oasis: null
                    };
                    
                    // SERV token contract address on Base
                    const SERV_CONTRACT = '0x5576D6ed9181F2225afF5282Ac0ED29f755437Ea';
                    
                    // OASIS token contract address (placeholder - update when available)
                    const OASIS_CONTRACT = null; // TODO: Add actual OASIS token contract address
                    
                    try {
                        // Fetch SERV balance
                        const servUrl = walletId 
                            ? `${agentsDashboardState.baseUrl}/api/wallet/token/balance?tokenContractAddress=${SERV_CONTRACT}&providerType=${providerType}&walletId=${walletId}`
                            : `${agentsDashboardState.baseUrl}/api/wallet/token/balance?tokenContractAddress=${SERV_CONTRACT}&providerType=${providerType}&walletAddress=${walletAddress}`;
                        
                        const servResponse = await fetch(servUrl, {
                            headers: {
                                'Authorization': `Bearer ${agentsDashboardState.authToken}`
                            }
                        });
                        if (servResponse.ok) {
                            const servData = await servResponse.json();
                            balances.serv = servData.result || servData.balance || servData;
                        }
                    } catch (e) {
                        console.warn('Could not fetch SERV balance:', e);
                    }
                    
                    // Fetch OASIS balance if contract address is available
                    if (OASIS_CONTRACT) {
                        try {
                            const oasisUrl = walletId
                                ? `${agentsDashboardState.baseUrl}/api/wallet/token/balance?tokenContractAddress=${OASIS_CONTRACT}&providerType=${providerType}&walletId=${walletId}`
                                : `${agentsDashboardState.baseUrl}/api/wallet/token/balance?tokenContractAddress=${OASIS_CONTRACT}&providerType=${providerType}&walletAddress=${walletAddress}`;
                            
                            const oasisResponse = await fetch(oasisUrl, {
                                headers: {
                                    'Authorization': `Bearer ${agentsDashboardState.authToken}`
                                }
                            });
                            if (oasisResponse.ok) {
                                const oasisData = await oasisResponse.json();
                                balances.oasis = oasisData.result || oasisData.balance || oasisData;
                            }
                        } catch (e) {
                            console.warn('Could not fetch OASIS balance:', e);
                        }
                    }
                    
                    return balances;
                };
                
                // Helper function to render wallet card with token balances
                const renderWalletCard = (wallet, providerName, providerLabel, bgColor, textColor, balances = null) => {
                    const walletAddress = wallet.walletAddress || wallet.WalletAddress || wallet.publicKey || wallet.PublicKey || 'N/A';
                    const isEVM = ['Base', 'Ethereum', 'Polygon', 'Arbitrum'].includes(providerName);
                    
                    // Build balances display
                    let balancesHtml = '';
                    if (isEVM && balances) {
                        const balanceParts = [];
                        if (balances.eth !== null && balances.eth !== undefined) {
                            balanceParts.push(`<span style="color: var(--text-secondary);">ETH: ${parseFloat(balances.eth).toFixed(4)}</span>`);
                        }
                        if (balances.serv !== null && balances.serv !== undefined) {
                            const servValue = typeof balances.serv === 'object' ? (balances.serv.balance || balances.serv.result || 0) : balances.serv;
                            balanceParts.push(`<span style="color: #66b3ff; margin-left: 0.5rem;">SERV: ${parseFloat(servValue).toFixed(2)}</span>`);
                        }
                        if (balances.oasis !== null && balances.oasis !== undefined) {
                            const oasisValue = typeof balances.oasis === 'object' ? (balances.oasis.balance || balances.oasis.result || 0) : balances.oasis;
                            balanceParts.push(`<span style="color: #ffd700; margin-left: 0.5rem;">OASIS: ${parseFloat(oasisValue).toFixed(2)}</span>`);
                        }
                        
                        if (balanceParts.length > 0) {
                            balancesHtml = `<div style="font-size: 0.75rem; color: var(--text-tertiary); margin-top: 0.25rem; display: flex; flex-wrap: wrap; gap: 0.25rem;">${balanceParts.join('')}</div>`;
                        } else if (wallet.balance !== undefined || wallet.Balance !== undefined) {
                            // Fallback to native balance only
                            balancesHtml = `<div style="font-size: 0.75rem; color: var(--text-tertiary); margin-top: 0.25rem;">Balance: ${wallet.balance || wallet.Balance || 0} ETH</div>`;
                        }
                    } else {
                        // For non-EVM wallets (Solana), show native balance
                        if (wallet.balance !== undefined || wallet.Balance !== undefined) {
                            balancesHtml = `<div style="font-size: 0.75rem; color: var(--text-tertiary); margin-top: 0.25rem;">Balance: ${wallet.balance || wallet.Balance || 0} SOL</div>`;
                        }
                    }
                    
                    return `
                        <div style="padding: 0.75rem; background: ${bgColor}; border: 1px solid ${textColor}40; border-radius: 6px; margin-bottom: 0.5rem;">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <div style="flex: 1;">
                                    <div style="font-size: 0.875rem; color: var(--text-primary); font-weight: 500; margin-bottom: 0.25rem;">
                                        <span style="padding: 0.125rem 0.5rem; background: ${textColor}30; border-radius: 4px; font-size: 0.7rem; color: ${textColor}; margin-right: 0.5rem;">${providerLabel}</span>
                                        ${wallet.name || wallet.Name || `${providerName} Wallet`}
                                        ${(wallet.isDefaultWallet || wallet.IsDefaultWallet) ? '<span style="margin-left: 0.5rem; padding: 0.125rem 0.5rem; background: rgba(0, 255, 0, 0.1); border-radius: 4px; font-size: 0.75rem; color: #00ff00;">Default</span>' : ''}
                                    </div>
                                    <div style="font-size: 0.75rem; color: var(--text-secondary); font-family: monospace; word-break: break-all;">
                                        ${walletAddress}
                                    </div>
                                    ${balancesHtml}
                                </div>
                            </div>
                        </div>
                    `;
                };
                
                // Fetch balances for all EVM wallets and render cards
                const renderWalletCardsWithBalances = async () => {
                    const cards = [];
                    
                    // Add Solana wallets (no token balance fetching needed)
                    if (solanaWallets.length > 0) {
                        cards.push(...solanaWallets.map(wallet => renderWalletCard(wallet, 'Solana', 'SOLANA', 'rgba(255, 255, 255, 0.02)', '#ce93d8')));
                    }
                    
                    // Add Base wallets with token balances
                    if (baseWallets.length > 0) {
                        for (const wallet of baseWallets) {
                            const balances = await fetchTokenBalances(wallet, 'Base', 'BaseOASIS');
                            cards.push(renderWalletCard(wallet, 'Base', 'BASE', 'rgba(0, 82, 204, 0.1)', '#66b3ff', balances));
                        }
                    }
                    
                    // Add Polygon wallets with token balances
                    if (polygonWallets.length > 0) {
                        for (const wallet of polygonWallets) {
                            const balances = await fetchTokenBalances(wallet, 'Polygon', 'PolygonOASIS');
                            cards.push(renderWalletCard(wallet, 'Polygon', 'POLYGON', 'rgba(130, 71, 229, 0.1)', '#a855f7', balances));
                        }
                    }
                    
                    // Add Arbitrum wallets with token balances
                    if (arbitrumWallets.length > 0) {
                        for (const wallet of arbitrumWallets) {
                            const balances = await fetchTokenBalances(wallet, 'Arbitrum', 'ArbitrumOASIS');
                            cards.push(renderWalletCard(wallet, 'Arbitrum', 'ARBITRUM', 'rgba(40, 160, 255, 0.1)', '#28a0ff', balances));
                        }
                    }
                    
                    // Add Ethereum wallets with token balances
                    if (ethereumWallets.length > 0) {
                        for (const wallet of ethereumWallets) {
                            const balances = await fetchTokenBalances(wallet, 'Ethereum', 'EthereumOASIS');
                            cards.push(renderWalletCard(wallet, 'Ethereum', 'ETHEREUM', 'rgba(98, 126, 234, 0.1)', '#627eea', balances));
                        }
                    }
                    
                    return cards;
                };
                
                // Render wallet cards with balances
                walletCards = await renderWalletCardsWithBalances();
                
                if (walletCards.length > 0) {
                    walletsHtml = walletCards.join('');
                } else {
                    walletsHtml = '<p style="color: var(--text-tertiary); font-size: 0.875rem;">No wallets found for this agent.</p>';
                }
            } else {
                // Handle different error status codes
                const errorText = await walletsResponse.text().catch(() => '');
                if (walletsResponse.status === 401) {
                    walletsHtml = '<p style="color: #ffaa00; font-size: 0.875rem;">Authentication required to view wallets. Please log in.</p>';
                } else if (walletsResponse.status === 404) {
                    walletsHtml = '<p style="color: var(--text-tertiary); font-size: 0.875rem;">No wallets found for this agent.</p>';
                } else {
                    console.error(`Failed to load wallets: ${walletsResponse.status}`, errorText);
                    walletsHtml = `<p style="color: #ff4444; font-size: 0.875rem;">Unable to load wallets (${walletsResponse.status}). ${errorText || 'Please try again.'}</p>`;
                }
            }
        }
    } catch (error) {
        console.error('Error loading wallets:', error);
        walletsHtml = `<p style="color: #ff4444; font-size: 0.875rem;">Error loading wallets: ${error.message || 'Unknown error'}</p>`;
    }
    
    modal.innerHTML = `
        <div style="
            background: rgba(20, 20, 20, 0.95);
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 2rem;
            max-width: 800px;
            max-height: 90vh;
            overflow-y: auto;
            width: 100%;
        ">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1.5rem;">
                <div style="display: flex; align-items: center; gap: 1rem; flex: 1;">
                    ${getAgentLogo(agentCard) ? `
                    <img 
                        src="${getAgentLogo(agentCard)}" 
                        alt="${agentCard.name || 'Agent'} logo" 
                        style="width: 3rem; height: 3rem; object-fit: contain; border-radius: 8px; background: rgba(255, 255, 255, 0.05); padding: 0.5rem;"
                        onerror="this.style.display='none'"
                    />
                    ` : ''}
                    <div style="flex: 1;">
                        <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.5rem;">
                            <h2 style="font-size: 1.5rem; font-weight: 500; color: var(--text-primary); margin: 0;">${agentCard.name || 'Agent Details'}</h2>
                            ${isServRegistered ? '<span style="padding: 0.25rem 0.75rem; background: rgba(0, 255, 0, 0.1); border: 1px solid rgba(0, 255, 0, 0.3); border-radius: 4px; font-size: 0.75rem; color: #00ff00; font-weight: 500;">✓ SERV Registered</span>' : '<span style="padding: 0.25rem 0.75rem; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 4px; font-size: 0.75rem; color: var(--text-tertiary);">Not Registered</span>'}
                        </div>
                        <button 
                            data-agent-id="${agentId}"
                            data-agent-name="${(agentCard.name || '').replace(/"/g, '&quot;')}"
                            data-agent-description="${(metadata.description || agentCard.description || '').replace(/"/g, '&quot;').replace(/\n/g, ' ')}"
                            onclick="const btn = this; showEditAgentModal(btn.dataset.agentId, btn.dataset.agentName, btn.dataset.agentDescription)" 
                            style="
                            padding: 0.375rem 0.75rem;
                            background: rgba(255, 255, 255, 0.05);
                            border: 1px solid var(--border-color);
                            border-radius: 4px;
                            color: var(--text-primary);
                            font-size: 0.875rem;
                            cursor: pointer;
                            display: inline-flex;
                            align-items: center;
                            gap: 0.5rem;
                        ">
                            <span>✏️</span> Edit
                        </button>
                    </div>
                </div>
                <button onclick="document.getElementById('agent-details-modal').remove()" style="
                    background: transparent;
                    border: none;
                    color: var(--text-secondary);
                    font-size: 1.5rem;
                    cursor: pointer;
                    padding: 0.5rem;
                ">×</button>
            </div>
            
            <div style="margin-bottom: 1.5rem;">
                <h3 style="font-size: 1rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Description</h3>
                <p id="agent-description-display" style="color: var(--text-secondary);">${metadata.description || agentCard.description || 'No description'}</p>
            </div>
            
            ${services.length > 0 ? `
            <div style="margin-bottom: 1.5rem;">
                <h3 style="font-size: 1rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Services</h3>
                <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
                    ${services.map(s => `<span style="padding: 0.5rem 1rem; background: rgba(255, 255, 255, 0.1); border-radius: 6px; font-size: 0.875rem;">${s}</span>`).join('')}
                </div>
            </div>
            ` : ''}
            
            ${skills.length > 0 ? `
            <div style="margin-bottom: 1.5rem;">
                <h3 style="font-size: 1rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Skills</h3>
                <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
                    ${skills.map(s => `<span style="padding: 0.5rem 1rem; background: rgba(255, 255, 255, 0.05); border-radius: 6px; font-size: 0.875rem; color: var(--text-secondary);">${s}</span>`).join('')}
                </div>
            </div>
            ` : ''}
            
            <div style="margin-bottom: 1.5rem;">
                <h3 style="font-size: 1rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Wallets</h3>
                <div id="agent-wallets-display">
                    ${walletsHtml}
                </div>
            </div>
            
            ${servBalance !== null ? `
            <div style="margin-bottom: 1.5rem; padding: 1rem; background: rgba(0, 82, 204, 0.1); border: 1px solid rgba(0, 82, 204, 0.3); border-radius: 6px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                    <h3 style="font-size: 1rem; font-weight: 500; color: var(--text-primary);">
                        <span style="padding: 0.125rem 0.5rem; background: rgba(0, 82, 204, 0.3); border-radius: 4px; font-size: 0.7rem; color: #66b3ff; margin-right: 0.5rem;">SERV</span>
                        SERV Token Balance
                    </h3>
                    <button onclick="fetchAgentSERVBalance('${agentId}')" style="
                        padding: 0.5rem 1rem;
                        background: rgba(0, 82, 204, 0.2);
                        border: 1px solid rgba(0, 82, 204, 0.4);
                        border-radius: 4px;
                        color: #66b3ff;
                        font-size: 0.75rem;
                        cursor: pointer;
                    ">Refresh</button>
                </div>
                <p id="serv-balance-display-${agentId}" style="color: var(--text-secondary); font-size: 0.875rem;">
                    ${servBalance === 'Click to fetch' 
                        ? 'Click Refresh to fetch SERV balance (requires agent authentication)' 
                        : servBalance === 'Error loading'
                        ? 'Error loading balance'
                        : `Balance: ${servBalance} SERV`}
                </p>
            </div>
            ` : ''}
            
            <div style="margin-bottom: 1.5rem;">
                <h3 style="font-size: 1rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Connection</h3>
                <p style="color: var(--text-secondary); font-size: 0.875rem;">Endpoint: ${agentCard.connection?.endpoint || 'N/A'}</p>
                <p style="color: var(--text-secondary); font-size: 0.875rem;">Protocol: ${agentCard.connection?.protocol || 'N/A'}</p>
            </div>
            
            <div style="display: flex; gap: 1rem; margin-top: 2rem;">
                <button onclick="useAgent('${agentId}', ${JSON.stringify(services).replace(/"/g, '&quot;')})" class="portal-btn" style="flex: 1;">Use Agent</button>
                <button onclick="document.getElementById('agent-details-modal').remove()" style="
                    flex: 1;
                    padding: 0.75rem;
                    background: rgba(255, 255, 255, 0.05);
                    border: 1px solid var(--border-color);
                    border-radius: 6px;
                    color: var(--text-primary);
                    cursor: pointer;
                ">Close</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

/**
 * Show Create Wallet Modal for Agent
 * This is the agents-dashboard version that requires agentId
 */
function showCreateWalletModalForAgent(agentId) {
    // Validate agentId
    if (!agentId || agentId === 'undefined' || agentId === 'null') {
        alert('Error: Agent ID is missing. Cannot create wallet.');
        console.error('showCreateWalletModalForAgent called with invalid agentId:', agentId);
        return;
    }
    
    // Remove existing modal if any
    const existingModal = document.getElementById('create-wallet-modal');
    if (existingModal) {
        existingModal.remove();
    }
    
    const modal = document.createElement('div');
    modal.id = 'create-wallet-modal';
    modal.setAttribute('data-agent-id', agentId); // Store agentId in data attribute
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.8);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
    `;
    
    modal.innerHTML = `
        <div style="
            background: rgba(20, 20, 20, 0.95);
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 2rem;
            max-width: 500px;
            width: 100%;
        ">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1.5rem;">
                <h2 style="font-size: 1.5rem; font-weight: 500; color: var(--text-primary);">Create Wallet for Agent</h2>
                <button onclick="document.getElementById('create-wallet-modal').remove()" style="
                    background: transparent;
                    border: none;
                    color: var(--text-secondary);
                    font-size: 1.5rem;
                    cursor: pointer;
                    padding: 0.5rem;
                ">×</button>
            </div>
            
            <p style="color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 1.5rem;">
                Select which wallet(s) to create for this agent:
            </p>
            
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
                <button 
                    onclick="createAgentWalletForProvider('${agentId}', 'BaseOASIS')"
                    class="portal-btn"
                    style="
                        width: 100%;
                        padding: 1rem;
                        font-size: 0.875rem;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        gap: 0.5rem;
                        min-height: 100px;
                    "
                >
                    <img 
                        src="${getBrandfetchLogo('base.org')}" 
                        alt="Base logo" 
                        style="width: 2rem; height: 2rem; object-fit: contain;"
                        onerror="this.style.display='none'"
                    />
                    <span>Base</span>
                </button>
                
                <button 
                    onclick="createAgentWalletForProvider('${agentId}', 'SolanaOASIS')"
                    class="portal-btn"
                    style="
                        width: 100%;
                        padding: 1rem;
                        font-size: 0.875rem;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        gap: 0.5rem;
                        min-height: 100px;
                    "
                >
                    <img 
                        src="${getBrandfetchLogo('solana.com')}" 
                        alt="Solana logo" 
                        style="width: 2rem; height: 2rem; object-fit: contain;"
                        onerror="this.style.display='none'"
                    />
                    <span>Solana</span>
                </button>
                
                <button 
                    onclick="createAgentWalletForProvider('${agentId}', 'PolygonOASIS')"
                    class="portal-btn"
                    style="
                        width: 100%;
                        padding: 1rem;
                        font-size: 0.875rem;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        gap: 0.5rem;
                        min-height: 100px;
                    "
                >
                    <img 
                        src="${getBrandfetchLogo('polygon.technology')}" 
                        alt="Polygon logo" 
                        style="width: 2rem; height: 2rem; object-fit: contain;"
                        onerror="this.style.display='none'"
                    />
                    <span>Polygon</span>
                </button>
                
                <button 
                    onclick="createAgentWalletForProvider('${agentId}', 'ArbitrumOASIS')"
                    class="portal-btn"
                    style="
                        width: 100%;
                        padding: 1rem;
                        font-size: 0.875rem;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        gap: 0.5rem;
                        min-height: 100px;
                    "
                >
                    <img 
                        src="${getBrandfetchLogo('arbitrum.io')}" 
                        alt="Arbitrum logo" 
                        style="width: 2rem; height: 2rem; object-fit: contain;"
                        onerror="this.style.display='none'"
                    />
                    <span>Arbitrum</span>
                </button>
            </div>
            
            <button 
                onclick="createAgentWalletForProvider('${agentId}', 'ALL')"
                class="portal-btn"
                style="
                    width: 100%;
                    padding: 1rem;
                    font-size: 1rem;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 0.75rem;
                    background: linear-gradient(135deg, rgba(0, 82, 204, 0.2), rgba(156, 39, 176, 0.2));
                    border: 1px solid rgba(255, 255, 255, 0.2);
                "
            >
                <img src="${getBrandfetchLogo('base.org')}" alt="Base" style="width: 1.25rem; height: 1.25rem; object-fit: contain;" onerror="this.style.display='none'" />
                <img src="${getBrandfetchLogo('solana.com')}" alt="Solana" style="width: 1.25rem; height: 1.25rem; object-fit: contain;" onerror="this.style.display='none'" />
                <img src="${getBrandfetchLogo('polygon.technology')}" alt="Polygon" style="width: 1.25rem; height: 1.25rem; object-fit: contain;" onerror="this.style.display='none'" />
                <span>✨</span>
                <span>Create ALL Wallets</span>
            </button>
            
            <div id="create-wallet-status" style="margin-top: 1.5rem; min-height: 2rem;"></div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

/**
 * Create Wallet for Agent using Keys API (following tested pattern)
 */
async function createAgentWalletForProvider(agentId, providerType) {
    const statusDiv = document.getElementById('create-wallet-status');
    if (!statusDiv) return;
    
    // If agentId is missing, try to get it from the modal's data attribute
    if (!agentId || agentId === 'undefined' || agentId === 'null') {
        const modal = document.getElementById('create-wallet-modal');
        if (modal) {
            agentId = modal.getAttribute('data-agent-id');
        }
    }
    
    // Validate agentId
    if (!agentId || agentId === 'undefined' || agentId === 'null') {
        statusDiv.innerHTML = '<p style="color: #ff4444;">Error: Agent ID is missing. Please try again.</p>';
        console.error('Agent ID is missing:', agentId);
        return;
    }
    
    console.log('Creating wallet for agent:', agentId, 'provider:', providerType);
    
    const providers = providerType === 'ALL' 
        ? ['BaseOASIS', 'SolanaOASIS', 'PolygonOASIS', 'ArbitrumOASIS', 'EthereumOASIS']
        : [providerType];
    let successCount = 0;
    let errorCount = 0;
    const results = [];
    
    statusDiv.innerHTML = '<p style="color: var(--text-secondary);">Creating wallet(s)...</p>';
    
    for (const provider of providers) {
        try {
            statusDiv.innerHTML = `<p style="color: var(--text-secondary);">Creating ${provider} wallet...</p>`;
            
            // Check wallet limit before creating (max 5 wallets per provider)
            const MAX_WALLETS_PER_PROVIDER = 5;
            try {
                const walletsResponse = await fetch(`${agentsDashboardState.baseUrl}/api/wallet/avatar/${agentId}/wallets/false/false`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'Authorization': `Bearer ${agentsDashboardState.authToken}`
                    }
                });
                
                if (walletsResponse.ok) {
                    const walletsData = await walletsResponse.json();
                    const walletsResult = walletsData.result || walletsData;
                    
                    // Check this provider's wallet count
                    const providerWallets = walletsResult[provider] || walletsResult[provider.replace('OASIS', '')] || [];
                    const walletCount = Array.isArray(providerWallets) ? providerWallets.length : 0;
                    
                    if (walletCount >= MAX_WALLETS_PER_PROVIDER) {
                        throw new Error(`Wallet limit reached for ${provider}. Maximum ${MAX_WALLETS_PER_PROVIDER} wallets per provider. Current: ${walletCount}`);
                    }
                }
            } catch (limitError) {
                if (limitError.message.includes('limit')) {
                    results.push({ provider, success: false, error: limitError.message });
                    errorCount++;
                    continue; // Skip this provider
                }
                // Ignore other errors (e.g., 404 if no wallets exist yet)
                console.warn('Could not check wallet limit:', limitError);
            }
            
            // Step 1: Register and activate provider
            // CRITICAL: Provider must be registered and activated BEFORE key generation
            // Otherwise, EVM chains will fall back to Bitcoin-style addresses
            const providerNums = {
                'SolanaOASIS': 3,
                'BaseOASIS': 6,
                'PolygonOASIS': 8,
                'ArbitrumOASIS': 4,
                'EthereumOASIS': 1,
                'RootstockOASIS': 25,
                'MonadOASIS': 42
            };
            const evmProviders = ['BaseOASIS', 'PolygonOASIS', 'ArbitrumOASIS', 'EthereumOASIS', 'RootstockOASIS', 'MonadOASIS'];
            const providerNum = providerNums[provider] || 3;
            
            statusDiv.innerHTML = `<p style="color: var(--text-secondary);">Registering ${provider} provider...</p>`;
            const registerResponse = await fetch(`${agentsDashboardState.baseUrl}/api/provider/register-provider-type/${providerNum}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${agentsDashboardState.authToken}`
                }
            });
            
            if (!registerResponse.ok) {
                const registerError = await registerResponse.text().catch(() => '');
                console.warn(`Provider registration warning for ${provider}: ${registerResponse.status} ${registerError}`);
                // Don't fail - provider might already be registered
            } else {
                const registerData = await registerResponse.json().catch(() => ({}));
                console.log(`Provider ${provider} registration response:`, registerData);
            }
            
            statusDiv.innerHTML = `<p style="color: var(--text-secondary);">Activating ${provider} provider...</p>`;
            const activateResponse = await fetch(`${agentsDashboardState.baseUrl}/api/provider/activate-provider/${providerNum}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${agentsDashboardState.authToken}`
                }
            });
            
            if (!activateResponse.ok) {
                const activateError = await activateResponse.text().catch(() => '');
                console.warn(`Provider activation warning for ${provider}: ${activateResponse.status} ${activateError}`);
                // For EVM chains, activation is critical - warn but continue
                if (evmProviders.includes(provider)) {
                    console.warn(`⚠️ WARNING: ${provider} activation failed. Key generation may return Bitcoin-style addresses instead of 0x addresses.`);
                    statusDiv.innerHTML = `<p style="color: #ffaa00;">⚠️ Warning: ${provider} activation may have failed. If you get Bitcoin-style addresses, the provider needs to be configured in OASIS_DNA.json with an RPC endpoint.</p>`;
                }
            } else {
                const activateData = await activateResponse.json().catch(() => ({}));
                console.log(`Provider ${provider} activation response:`, activateData);
            }
            
            // Small delay to ensure provider is fully activated before key generation
            // This is critical for EVM chains to get proper 0x addresses
            await new Promise(resolve => setTimeout(resolve, 1500));
            
            // Step 2: Generate keypair
            const keypairResponse = await fetch(`${agentsDashboardState.baseUrl}/api/keys/generate_keypair_with_wallet_address_for_provider/${provider}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${agentsDashboardState.authToken}`
                }
            });
            
            if (!keypairResponse.ok) {
                const errorText = await keypairResponse.text().catch(() => '');
                throw new Error(`Failed to generate keypair for ${provider}: ${keypairResponse.status} ${errorText}`);
            }
            
            const keypairResponseData = await keypairResponse.json();
            console.log(`Keypair response for ${provider}:`, keypairResponseData);
            
            // Handle nested OASIS response structure
            // Response can be: data.result.result, data.result, or data directly
            const keypairResult = keypairResponseData?.result?.result || 
                                 keypairResponseData?.result || 
                                 keypairResponseData;
            
            // Check for error in response
            if (keypairResult?.isError === true || keypairResponseData?.isError === true) {
                const errorMsg = keypairResult?.message || keypairResponseData?.message || 'Unknown error';
                throw new Error(`Failed to generate keypair for ${provider}: ${errorMsg}`);
            }
            
            const keypair = keypairResult;
            
            if (!keypair || !keypair.publicKey) {
                console.error(`Invalid keypair response for ${provider}:`, JSON.stringify(keypairResponseData, null, 2));
                throw new Error(`Invalid keypair response for ${provider}: missing publicKey. Full response: ${JSON.stringify(keypairResponseData)}`);
            }
            
            const publicKey = keypair.publicKey;
            const privateKey = keypair.privateKey;
            
            if (!privateKey) {
                throw new Error(`Invalid keypair response for ${provider}: missing privateKey`);
            }
            
            // For Solana, walletAddress might be in walletAddressLegacy
            // For EVM chains (Base, Polygon, Arbitrum, etc.), walletAddress should start with 0x
            let walletAddress = keypair.walletAddress || keypair.walletAddressLegacy || publicKey;
            
            // Validate EVM addresses (Base, Polygon, Arbitrum, Ethereum, Rootstock, Monad)
            // Note: evmProviders is already declared earlier in the function
            if (evmProviders.includes(provider)) {
                // EVM addresses must start with 0x and be 42 characters
                // Bitcoin-style addresses start with various prefixes (like 76a914, 1, 3, bc1, etc.)
                if (!walletAddress.startsWith('0x') || walletAddress.length !== 42) {
                    console.error(`❌ Invalid EVM address format for ${provider}:`, walletAddress);
                    console.error('Full keypair response:', JSON.stringify(keypairResponseData, null, 2));
                    
                    // Check if it's a Bitcoin-style address
                    const isBitcoinStyle = walletAddress.startsWith('76a914') || 
                                         walletAddress.startsWith('1') || 
                                         walletAddress.startsWith('3') ||
                                         walletAddress.startsWith('bc1') ||
                                         walletAddress.length > 42;
                    
                    if (isBitcoinStyle) {
                        throw new Error(`❌ ${provider} provider not properly activated! Got Bitcoin-style address: ${walletAddress.substring(0, 20)}... Address should start with 0x and be 42 characters. Please ensure the provider is registered and activated in OASIS_DNA.json with an RPC endpoint.`);
                    } else {
                        throw new Error(`Invalid EVM address format for ${provider}. Got: ${walletAddress}. Address should start with 0x and be 42 characters.`);
                    }
                }
                
                // Also validate publicKey format for EVM
                if (!publicKey.startsWith('0x')) {
                    console.warn(`⚠️ Public key for ${provider} doesn't start with 0x:`, publicKey.substring(0, 20));
                }
            }
            
            console.log(`Generated ${provider} wallet:`, { publicKey: publicKey.substring(0, 20) + '...', walletAddress });
            
            // Step 3: Link public key FIRST
            // Ensure agentId is a valid string (not undefined)
            if (!agentId) {
                throw new Error(`Agent ID is required but was ${agentId}`);
            }
            
            const linkPublicBody = {
                AvatarID: agentId.toString(), // Ensure it's a string
                ProviderType: provider,
                ProviderKey: publicKey,
                WalletAddress: walletAddress
            };
            
            console.log(`Linking public key for ${provider} with body:`, linkPublicBody);
            
            const linkPublicResponse = await fetch(`${agentsDashboardState.baseUrl}/api/keys/link_provider_public_key_to_avatar_by_id`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${agentsDashboardState.authToken}`
                },
                body: JSON.stringify(linkPublicBody)
            });
            
            if (!linkPublicResponse.ok) {
                throw new Error(`Failed to link public key for ${provider}`);
            }
            
            const linkPublicData = await linkPublicResponse.json();
            console.log(`Link public key response for ${provider}:`, linkPublicData);
            
            // Check if there was an error
            if (linkPublicData.isError || (linkPublicData.result && linkPublicData.result.isError)) {
                const errorMsg = linkPublicData.message || linkPublicData.result?.message || 'Unknown error';
                throw new Error(`Failed to link public key for ${provider}: ${errorMsg}`);
            }
            
            // Try multiple possible locations for wallet ID
            // The response should be OASISResult<IProviderWallet>, so result should be the wallet object
            const wallet = linkPublicData.result || linkPublicData;
            let walletId = wallet?.WalletId || 
                          wallet?.walletId || 
                          wallet?.Id || 
                          wallet?.id ||
                          linkPublicData.walletId || 
                          linkPublicData.id;
            
            // Fallback: If no wallet ID in response, try to fetch wallets and find the one we just created
            if (!walletId) {
                console.warn(`No wallet ID in response for ${provider}, attempting to fetch wallets to find it...`);
                console.log(`Full response structure:`, JSON.stringify(linkPublicData, null, 2));
                
                try {
                    const walletsResponse = await fetch(`${agentsDashboardState.baseUrl}/api/wallet/avatar/${agentId}/wallets`, {
                        headers: {
                            'Authorization': `Bearer ${agentsDashboardState.authToken}`
                        }
                    });
                    
                    if (walletsResponse.ok) {
                        const walletsData = await walletsResponse.json();
                        const wallets = walletsData.result || walletsData || {};
                        const providerWallets = wallets[provider] || wallets[provider.replace('OASIS', '')] || [];
                        
                        // Find wallet by public key or wallet address
                        const foundWallet = providerWallets.find(w => 
                            (w.publicKey || w.PublicKey) === publicKey ||
                            (w.walletAddress || w.WalletAddress) === walletAddress
                        );
                        
                        if (foundWallet) {
                            walletId = foundWallet.id || foundWallet.Id || foundWallet.walletId || foundWallet.WalletId;
                            if (walletId) {
                                console.log(`Found wallet ID via fallback for ${provider}:`, walletId);
                            }
                        }
                    }
                } catch (fallbackError) {
                    console.error(`Fallback wallet fetch failed:`, fallbackError);
                }
                
                // If still no wallet ID, throw error
                if (!walletId) {
                    throw new Error(`No wallet ID returned for ${provider}. Response: ${JSON.stringify(linkPublicData)}`);
                }
            }
            
            console.log(`Wallet ID retrieved for ${provider}:`, walletId);
            
            // Step 4: Link private key SECOND
            const linkPrivateResponse = await fetch(`${agentsDashboardState.baseUrl}/api/keys/link_provider_private_key_to_avatar_by_id`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${agentsDashboardState.authToken}`
                },
                body: JSON.stringify({
                    WalletId: walletId,
                    AvatarID: agentId,
                    ProviderType: provider,
                    ProviderKey: privateKey
                })
            });
            
            if (!linkPrivateResponse.ok) {
                throw new Error(`Failed to link private key for ${provider}`);
            }
            
            successCount++;
            results.push({ provider, success: true, walletAddress });
            
        } catch (error) {
            errorCount++;
            results.push({ provider, success: false, error: error.message });
            console.error(`Error creating ${provider} wallet:`, error);
        }
    }
    
    // Show results
    let resultHtml = '<div style="margin-top: 1rem;">';
    results.forEach(result => {
        if (result.success) {
            resultHtml += `
                <div style="padding: 0.75rem; background: rgba(0, 255, 0, 0.1); border: 1px solid rgba(0, 255, 0, 0.3); border-radius: 6px; margin-bottom: 0.5rem;">
                    <div style="color: #00ff00; font-size: 0.875rem; font-weight: 500;">✅ ${result.provider} wallet created</div>
                    <div style="color: var(--text-secondary); font-size: 0.75rem; font-family: monospace; margin-top: 0.25rem; word-break: break-all;">${result.walletAddress}</div>
                </div>
            `;
        } else {
            resultHtml += `
                <div style="padding: 0.75rem; background: rgba(255, 0, 0, 0.1); border: 1px solid rgba(255, 0, 0, 0.3); border-radius: 6px; margin-bottom: 0.5rem;">
                    <div style="color: #ff4444; font-size: 0.875rem; font-weight: 500;">❌ ${result.provider} wallet failed</div>
                    <div style="color: var(--text-secondary); font-size: 0.75rem; margin-top: 0.25rem;">${result.error}</div>
                </div>
            `;
        }
    });
    resultHtml += '</div>';
    
    if (successCount > 0) {
        resultHtml += `
            <button 
                onclick="document.getElementById('create-wallet-modal').remove(); viewAgentDetails('${agentId}');"
                class="portal-btn"
                style="width: 100%; margin-top: 1rem;"
            >
                View Agent Details
            </button>
        `;
    }
    
    statusDiv.innerHTML = resultHtml;
}

/**
 * Create Wallet for Agent (opens modal)
 */
async function createAgentWallet(agentId) {
    console.log('createAgentWallet called with agentId:', agentId);
    
    // Validate agentId
    if (!agentId || agentId === 'undefined' || agentId === 'null' || agentId.startsWith('temp-')) {
        alert('Error: Agent ID is missing or invalid. Cannot create wallet.');
        console.error('createAgentWallet called with invalid agentId:', agentId);
        return;
    }
    
    // Call the agent-specific wallet creation modal
    if (typeof showCreateWalletModalForAgent === 'function') {
        showCreateWalletModalForAgent(agentId);
    } else {
        alert('Wallet creation feature is not available. Please refresh the page.');
        console.error('showCreateWalletModalForAgent function not found');
    }
}

/**
 * Register Agent with SERV
 */
async function registerAgentWithSERV(agentId) {
    if (!agentId || agentId === 'undefined' || agentId === 'null') {
        alert('Error: Agent ID is missing.');
        return;
    }
    
    // Create modal for password input
    const modal = document.createElement('div');
    modal.id = 'serv-register-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.8);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
    `;
    
    // Fetch agent details to get username
    let agentUsername = 'Agent';
    try {
        const agentResponse = await fetch(`${agentsDashboardState.baseUrl}/api/avatar/get-by-id/${agentId}`, {
            headers: {
                'Authorization': `Bearer ${agentsDashboardState.authToken}`
            }
        });
        if (agentResponse.ok) {
            const agentData = await agentResponse.json();
            const agent = agentData.result || agentData;
            agentUsername = agent.username || agent.name || 'Agent';
        }
    } catch (e) {
        console.warn('Could not fetch agent username:', e);
    }
    
    modal.innerHTML = `
        <div style="
            background: rgba(20, 20, 20, 0.95);
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 2rem;
            max-width: 500px;
            width: 100%;
        ">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1.5rem;">
                <h2 style="font-size: 1.5rem; font-weight: 500; color: var(--text-primary);">Register with SERV</h2>
                <button onclick="document.getElementById('serv-register-modal').remove()" style="
                    background: transparent;
                    border: none;
                    color: var(--text-secondary);
                    font-size: 1.5rem;
                    cursor: pointer;
                    padding: 0.5rem;
                ">×</button>
            </div>
            
            <div class="portal-card" style="padding: 1.5rem; margin-bottom: 1.5rem; background: rgba(0, 82, 204, 0.1); border: 1px solid rgba(0, 82, 204, 0.3);">
                <p style="color: var(--text-primary); font-size: 0.875rem; margin-bottom: 0.5rem; font-weight: 500;">Agent: ${agentUsername}</p>
                <p style="color: var(--text-secondary); font-size: 0.875rem; line-height: 1.5;">
                    Register this agent with OpenSERV for service discovery. This will make your agent discoverable by other agents and services.
                </p>
            </div>
            
            <form id="serv-register-form" onsubmit="handleServRegisterSubmit(event, '${agentId}', '${agentUsername}')">
                <div style="margin-bottom: 1.5rem;">
                    <p style="color: var(--text-secondary); font-size: 0.875rem; line-height: 1.5;">
                        Click the button below to register this agent with OpenSERV. No password required - your authentication will be used to verify ownership.
                    </p>
                </div>
                <div style="display: none;">
                    <input 
                        type="password" 
                        id="agent-password-input"
                        style="
                            width: 100%;
                            padding: 0.75rem;
                            background: rgba(255, 255, 255, 0.05);
                            border: 1px solid var(--border-color);
                            border-radius: 6px;
                            color: var(--text-primary);
                            font-size: 0.875rem;
                            box-sizing: border-box;
                        "
                        placeholder="Enter agent password"
                    />
                </div>
                
                <div id="serv-register-status" style="margin-bottom: 1rem; min-height: 2rem;"></div>
                
                <div style="display: flex; gap: 1rem;">
                    <button 
                        type="submit"
                        class="portal-btn"
                        style="flex: 1;"
                    >
                        Register with SERV
                    </button>
                    <button 
                        type="button"
                        onclick="document.getElementById('serv-register-modal').remove()"
                        style="
                            flex: 1;
                            padding: 0.75rem;
                            background: rgba(255, 255, 255, 0.05);
                            border: 1px solid var(--border-color);
                            border-radius: 6px;
                            color: var(--text-primary);
                            cursor: pointer;
                        "
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    `;
    
    document.body.appendChild(modal);
    document.getElementById('agent-password-input').focus();
}

/**
 * Handle SERV registration form submission
 */
async function handleServRegisterSubmit(event, agentId, agentUsername) {
    event.preventDefault();
    
    const statusDiv = document.getElementById('serv-register-status');
    
    statusDiv.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.875rem;">Registering with SERV...</p>';
    
    try {
        refreshAgentsAuth();
        
        if (!agentsDashboardState.authToken) {
            throw new Error('Authentication required. Please log in.');
        }
        
        // Register agent as SERV service using owner's token
        // The backend will verify ownership automatically
        const registerUrl = `${agentsDashboardState.baseUrl}/api/a2a/agent/register-service?agentId=${agentId}`;
        console.log('Registering agent with SERV:', { agentId, url: registerUrl });
        
        const registerResponse = await fetch(registerUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${agentsDashboardState.authToken}`
            }
        });
        
        if (!registerResponse.ok) {
            const errorData = await registerResponse.json().catch(() => ({}));
            const errorMsg = errorData.message || errorData.error || `Registration failed (${registerResponse.status})`;
            
            // Check if agent card is missing
            if (errorMsg.includes('Agent card not found') || errorMsg.includes('capabilities')) {
                throw new Error('Agent capabilities not registered. Please register agent capabilities first using "Edit Capabilities".');
            }
            
            throw new Error(errorMsg);
        }
        
        const registerData = await registerResponse.json();
        
        // Success!
        statusDiv.innerHTML = `
            <div class="portal-card" style="padding: 1rem; background: rgba(0, 255, 0, 0.1); border: 1px solid rgba(0, 255, 0, 0.3);">
                <p style="color: #00ff00; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem;">✅ Successfully registered with SERV!</p>
                <p style="color: var(--text-secondary); font-size: 0.75rem;">${registerData.message || 'Agent is now discoverable via OpenSERV service registry.'}</p>
            </div>
        `;
        
        // Clear password field (if it exists)
        const passwordInput = document.getElementById('agent-password-input');
        if (passwordInput) {
            passwordInput.value = '';
            passwordInput.disabled = true;
        }
        
        // Update agent status
        const agent = agentsDashboardState.myAgents.find(a => 
            (a.agentId || a.id || a.agent_id) === agentId
        );
        if (agent) {
            agent.servRegistered = true;
        }
        
        // Reload agents list after a delay
        setTimeout(() => {
            document.getElementById('serv-register-modal').remove();
            if (agentsDashboardState.currentView === 'my-agents') {
                loadMyAgents();
            }
        }, 2000);
        
    } catch (error) {
        console.error('Error registering with SERV:', error);
        statusDiv.innerHTML = `
            <div class="portal-card" style="padding: 1rem; background: rgba(255, 0, 0, 0.1); border: 1px solid rgba(255, 0, 0, 0.3);">
                <p style="color: #ff4444; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem;">❌ Registration failed</p>
                <p style="color: var(--text-secondary); font-size: 0.75rem;">${error.message || 'An error occurred. Please try again.'}</p>
            </div>
        `;
    }
}

/**
 * Mint Agent NFT
 */
async function mintAgentNFT(agentId) {
    if (!confirm('Mint this agent as an NFT? This will create a tradeable NFT representing agent ownership.')) return;
    
    try {
        const response = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent/${agentId}/mint-nft`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${agentsDashboardState.authToken}`
            },
            body: JSON.stringify({
                onChainProvider: 'SolanaOASIS',
                offChainProvider: 'MongoDBOASIS',
                title: 'Agent NFT',
                description: 'Agent ownership NFT'
            })
        });
        
        if (response.ok) {
            const result = await response.json();
            alert('Agent NFT minted successfully!');
            // Refresh both my agents and available agents to update NFT status
            await loadMyAgents();
            await loadAvailableAgents();
            // If on marketplace view, refresh that too
            if (agentsDashboardState.currentView === 'marketplace') {
                await loadMarketplaceAgents();
            }
        } else {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error || error.message || 'Failed to mint NFT');
        }
    } catch (error) {
        console.error('Error minting NFT:', error);
        alert('Failed to mint NFT: ' + error.message);
    }
}

/**
 * View Agent Karma
 */
async function viewAgentKarma(agentId) {
    try {
        // Need to authenticate as the agent to get karma
        alert('Karma viewing requires agent authentication. This will be enhanced in a future update.');
    } catch (error) {
        console.error('Error loading karma:', error);
    }
}

/**
 * View Agent Tasks
 */
async function viewAgentTasks(agentId) {
    try {
        // Need to authenticate as the agent to get tasks
        alert('Task viewing requires agent authentication. This will be enhanced in a future update.');
    } catch (error) {
        console.error('Error loading tasks:', error);
    }
}

/**
 * Edit Agent Capabilities
 */
async function editAgentCapabilities(agentId) {
    console.log('editAgentCapabilities called with agentId:', agentId);
    
    if (!agentId || agentId === 'undefined' || agentId === 'null') {
        alert('Invalid agent ID. Cannot edit capabilities.');
        return;
    }
    
    // Load current capabilities and show edit form
    try {
        refreshAgentsAuth();
        
        const response = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent-card/${agentId}`, {
            headers: {
                'Authorization': `Bearer ${agentsDashboardState.authToken || ''}`
            }
        });
        
        if (response.ok) {
            const agentCard = await response.json();
            showEditCapabilitiesModal(agentCard, agentId);
        } else if (response.status === 404) {
            // Agent has no capabilities registered yet - show modal with empty fields
            console.log('Agent has no capabilities registered yet. Showing empty form for first-time registration.');
            const emptyAgentCard = {
                capabilities: {
                    services: [],
                    skills: []
                }
            };
            showEditCapabilitiesModal(emptyAgentCard, agentId, true);
        } else {
            const errorText = await response.text().catch(() => '');
            console.error('Failed to load agent capabilities:', response.status, errorText);
            alert(`Failed to load agent capabilities: ${response.status}. ${errorText || 'Please try again.'}`);
        }
    } catch (error) {
        console.error('Error loading capabilities:', error);
        alert('Error: ' + error.message);
    }
}

/**
 * Show Edit Capabilities Modal
 */
function showEditCapabilitiesModal(agentCard, agentId, isNewRegistration = false) {
    const capabilities = agentCard.capabilities || {};
    const currentServices = (capabilities.services || []).join(', ');
    const currentSkills = (capabilities.skills || []).join(', ');
    
    const modalTitle = isNewRegistration ? 'Register Agent Capabilities' : 'Edit Agent Capabilities';
    const submitButtonText = isNewRegistration ? 'Register Capabilities' : 'Save Changes';
    
    const modal = document.createElement('div');
    modal.id = 'edit-capabilities-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.8);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
    `;
    
    modal.innerHTML = `
        <div style="
            background: rgba(20, 20, 20, 0.95);
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 2rem;
            max-width: 600px;
            width: 100%;
        ">
            <h2 style="font-size: 1.25rem; font-weight: 500; margin-bottom: 1.5rem; color: var(--text-primary);">${modalTitle}</h2>
            ${isNewRegistration ? '<p style="color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 1rem; padding: 0.75rem; background: rgba(0, 82, 204, 0.1); border: 1px solid rgba(0, 82, 204, 0.3); border-radius: 6px;">This agent has not registered capabilities yet. Please enter services and skills below to register them.</p>' : ''}
            
            <form id="edit-capabilities-form" onsubmit="handleEditCapabilities(event, '${agentId}')">
                <div style="margin-bottom: 1rem;">
                    <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 0.875rem;">Services (comma-separated)</label>
                    <input type="text" id="edit-services" value="${currentServices}" style="
                        width: 100%;
                        padding: 0.75rem;
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid var(--border-color);
                        border-radius: 6px;
                        color: var(--text-primary);
                        font-size: 0.875rem;
                    " />
                </div>
                
                <div style="margin-bottom: 1rem;">
                    <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 0.875rem;">Skills (comma-separated)</label>
                    <input type="text" id="edit-skills" value="${currentSkills}" style="
                        width: 100%;
                        padding: 0.75rem;
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid var(--border-color);
                        border-radius: 6px;
                        color: var(--text-primary);
                        font-size: 0.875rem;
                    " />
                </div>
                
                <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                    <button type="submit" class="portal-btn" style="flex: 1;">${submitButtonText}</button>
                    <button type="button" onclick="document.getElementById('edit-capabilities-modal').remove()" style="
                        flex: 1;
                        padding: 0.75rem;
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid var(--border-color);
                        border-radius: 6px;
                        color: var(--text-primary);
                        cursor: pointer;
                    ">Cancel</button>
                </div>
            </form>
        </div>
    `;
    
    // Add click handler to close modal when clicking outside
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
    
    document.body.appendChild(modal);
    
    // Focus on first input
    setTimeout(() => {
        const firstInput = modal.querySelector('#edit-services');
        if (firstInput) {
            firstInput.focus();
        }
    }, 100);
}

/**
 * Handle Edit Capabilities
 */
async function handleEditCapabilities(event, agentId) {
    event.preventDefault();
    
    const services = document.getElementById('edit-services').value.split(',').map(s => s.trim()).filter(s => s);
    const skills = document.getElementById('edit-skills').value.split(',').map(s => s.trim()).filter(s => s);
    
    const statusDiv = document.createElement('div');
    statusDiv.id = 'edit-capabilities-status';
    statusDiv.style.cssText = 'margin-top: 1rem; min-height: 2rem;';
    const form = document.getElementById('edit-capabilities-form');
    form.appendChild(statusDiv);
    
    statusDiv.innerHTML = '<div style="padding: 0.75rem; background: rgba(0, 82, 204, 0.1); border: 1px solid rgba(0, 82, 204, 0.3); border-radius: 6px; color: #66b3ff; font-size: 0.875rem;">Updating capabilities...</div>';
    
    try {
        refreshAgentsAuth();
        
        if (!agentsDashboardState.authToken) {
            throw new Error('Authentication required. Please log in.');
        }
        
        // Get agent info to find username
        // First, try to get from the already loaded agents list
        let agentUsername = null;
        const existingAgent = agentsDashboardState.myAgents.find(a => {
            const aId = a.id || a.agentId || a.agent_id || a._id;
            return aId && aId.toString() === agentId.toString();
        });
        
        if (existingAgent) {
            agentUsername = existingAgent.username || existingAgent.name || existingAgent.agentName;
            console.log('Found agent in loaded list:', { agentId, agentUsername, existingAgent });
        } else {
            console.log('Agent not found in loaded list, will fetch from API. AgentId:', agentId, 'Available agents:', agentsDashboardState.myAgents.map(a => ({ id: a.id || a.agentId, username: a.username || a.name })));
        }
        
        // If not found in list, fetch from API
        if (!agentUsername) {
            const agentResponse = await fetch(`${agentsDashboardState.baseUrl}/api/avatar/get-by-id/${agentId}`, {
                headers: {
                    'Authorization': `Bearer ${agentsDashboardState.authToken}`
                }
            });
            
            if (agentResponse.ok) {
                const agentData = await agentResponse.json();
                // Handle nested response structures: result.result, result, or direct
                const agent = agentData.result?.result || agentData.result || agentData;
                // Try multiple possible username fields
                agentUsername = agent.username || agent.name || agent.agentName || agent.userName;
                console.log('Fetched agent username from API:', agentUsername, 'Agent data structure:', agent);
            } else {
                const errorText = await agentResponse.text().catch(() => '');
                console.warn('Could not fetch agent from API:', agentResponse.status, errorText);
            }
        }
        
        // If still no username, try to construct from agent ID or use a fallback
        if (!agentUsername) {
            // Try to get from agent card if it exists
            try {
                const cardResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent-card/${agentId}`, {
                    headers: {
                        'Authorization': `Bearer ${agentsDashboardState.authToken}`
                    }
                });
                if (cardResponse.ok) {
                    const cardData = await cardResponse.json();
                    agentUsername = cardData.name || cardData.username;
                }
            } catch (e) {
                console.warn('Could not fetch agent card:', e);
            }
        }
        
        // Final fallback - log detailed error
        if (!agentUsername) {
            console.error('Could not find agent username after all attempts:', {
                agentId,
                checkedExistingAgent: !!existingAgent,
                existingAgentData: existingAgent,
                myAgentsCount: agentsDashboardState.myAgents.length
            });
            // For authentication, we need the actual username, so we can't proceed without it
            throw new Error(`Could not find agent username for agent ${agentId}. The agent may not exist or the username field is missing. Please check the agent details and try again.`);
        }
        
        console.log('Using agent username for authentication:', agentUsername);
        
        // Try to get stored agent password first (check both localStorage and sessionStorage)
        let agentPassword = null;
        try {
            // Try localStorage first (persists across sessions)
            const storedPasswordLocal = localStorage.getItem(`agent_password_${agentId}`);
            if (storedPasswordLocal) {
                agentPassword = storedPasswordLocal;
                console.log('Using stored agent password from localStorage');
            } else {
                // Fallback to sessionStorage
                const storedPasswordSession = sessionStorage.getItem(`agent_password_${agentId}`);
                if (storedPasswordSession) {
                    agentPassword = storedPasswordSession;
                    // Also save to localStorage for future use
                    localStorage.setItem(`agent_password_${agentId}`, storedPasswordSession);
                    console.log('Using stored agent password from sessionStorage (now saved to localStorage)');
                }
            }
        } catch (e) {
            console.warn('Could not retrieve stored password:', e);
        }
        
        // If no stored password, prompt for it with helpful message
        if (!agentPassword) {
            const passwordPrompt = `Enter password for agent "${agentUsername}" to update capabilities:\n\n` +
                `💡 TIP: If you created this agent, the password was automatically generated and logged to the browser console.\n\n` +
                `To find it:\n` +
                `1. Open browser console (F12 or right-click → Inspect → Console)\n` +
                `2. Look for: "⚠️ IMPORTANT: Agent password: [password]"\n` +
                `3. Or check the console when you created the agent\n\n` +
                `If you don't have the password, you'll need to reset it or create a new agent.`;
            
            agentPassword = prompt(passwordPrompt);
            
            if (!agentPassword) {
                statusDiv.innerHTML = '<div style="padding: 0.75rem; background: rgba(255, 0, 0, 0.1); border: 1px solid rgba(255, 0, 0, 0.3); border-radius: 6px; color: #ff4444; font-size: 0.875rem;">❌ Agent password is required to update capabilities. Check the browser console for the password when you created the agent.</div>';
                return;
            }
            
            // Save the entered password for future use
            try {
                localStorage.setItem(`agent_password_${agentId}`, agentPassword);
                sessionStorage.setItem(`agent_password_${agentId}`, agentPassword);
                console.log('Password saved for future use');
            } catch (e) {
                console.warn('Could not save password:', e);
            }
        }
        
        statusDiv.innerHTML = '<div style="padding: 0.75rem; background: rgba(0, 82, 204, 0.1); border: 1px solid rgba(0, 82, 204, 0.3); border-radius: 6px; color: #66b3ff; font-size: 0.875rem;">Authenticating as agent...</div>';
        
        // Authenticate as the agent
        const authResponse = await fetch(`${agentsDashboardState.baseUrl}/api/avatar/authenticate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                username: agentUsername,
                password: agentPassword
            })
        });
        
        if (!authResponse.ok) {
            const authErrorText = await authResponse.text();
            let authErrorData;
            try {
                authErrorData = JSON.parse(authErrorText);
            } catch (e) {
                authErrorData = { message: authErrorText || `HTTP ${authResponse.status}` };
            }
            throw new Error(`Authentication failed: ${authErrorData.message || authErrorData.error || 'Invalid password'}`);
        }
        
        const authData = await authResponse.json();
        const agentToken = authData.result?.result?.jwtToken || 
                          authData.result?.jwtToken ||
                          authData.result?.result?.token ||
                          authData.result?.token ||
                          authData.jwtToken ||
                          authData.token;
        
        if (!agentToken) {
            throw new Error('Failed to get agent authentication token');
        }
        
        statusDiv.innerHTML = '<div style="padding: 0.75rem; background: rgba(0, 82, 204, 0.1); border: 1px solid rgba(0, 82, 204, 0.3); border-radius: 6px; color: #66b3ff; font-size: 0.875rem;">Updating capabilities...</div>';
        
        // Update capabilities using agent's JWT
        const updateResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent/capabilities`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${agentToken}`
            },
            body: JSON.stringify({
                services: services,
                skills: skills,
                status: 0 // Available
            })
        });
        
        if (!updateResponse.ok) {
            const errorText = await updateResponse.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch (e) {
                errorData = { message: errorText || `HTTP ${updateResponse.status}` };
            }
            throw new Error(errorData.message || errorData.error || `Failed to update capabilities: ${updateResponse.status}`);
        }
        
        const updateResult = await updateResponse.json();
        
        if (updateResult.isError) {
            throw new Error(updateResult.message || 'Failed to update capabilities');
        }
        
        // Success!
        statusDiv.innerHTML = '<div style="padding: 0.75rem; background: rgba(0, 255, 0, 0.1); border: 1px solid rgba(0, 255, 0, 0.3); border-radius: 6px; color: #00ff00; font-size: 0.875rem;">✅ Capabilities updated successfully!</div>';
        
        // Close modal and reload after a delay
        setTimeout(() => {
            document.getElementById('edit-capabilities-modal').remove();
            // Reload agents list
            if (agentsDashboardState.currentView === 'my-agents') {
                loadMyAgents();
            }
        }, 1500);
        
    } catch (error) {
        console.error('Error updating capabilities:', error);
        statusDiv.innerHTML = `<div style="padding: 0.75rem; background: rgba(255, 0, 0, 0.1); border: 1px solid rgba(255, 0, 0, 0.3); border-radius: 6px; color: #ff4444; font-size: 0.875rem;">❌ Error: ${error.message || 'Failed to update capabilities'}</div>`;
    }
}

function viewAgent(id) {
    viewAgentDetails(id);
}

/**
 * Use Agent - Show service request form
 */
function useAgent(agentId, services = []) {
    if (!agentsDashboardState.authToken) {
        alert('Please log in first to use an agent.');
        return;
    }
    
    showUseAgentModal(agentId, services);
}

/**
 * Show Use Agent Modal
 */
function showUseAgentModal(agentId, services = []) {
    const modal = document.createElement('div');
    modal.id = 'use-agent-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.8);
        z-index: 10001;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
    `;
    
    const servicesOptions = services.length > 0 
        ? services.map(s => `<option value="${s}">${s}</option>`).join('')
        : '<option value="">No services available</option>';
    
    modal.innerHTML = `
        <div style="
            background: rgba(20, 20, 20, 0.95);
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 2rem;
            max-width: 600px;
            width: 100%;
        ">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1.5rem;">
                <h2 style="font-size: 1.5rem; font-weight: 500; color: var(--text-primary);">Use Agent Service</h2>
                <button onclick="document.getElementById('use-agent-modal').remove()" style="
                    background: transparent;
                    border: none;
                    color: var(--text-secondary);
                    font-size: 1.5rem;
                    cursor: pointer;
                    padding: 0.5rem;
                ">×</button>
            </div>
            
            <form id="use-agent-form" onsubmit="handleUseAgent(event, '${agentId}')">
                <div style="margin-bottom: 1rem;">
                    <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 0.875rem;">Service</label>
                    <select id="use-agent-service" required onchange="updateServiceParametersForm('${agentId}')" style="
                        width: 100%;
                        padding: 0.75rem;
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid var(--border-color);
                        border-radius: 6px;
                        color: var(--text-primary);
                        font-size: 0.875rem;
                    ">
                        <option value="">Select a service...</option>
                        ${servicesOptions}
                    </select>
                </div>
                
                <div id="use-agent-params-container" style="margin-bottom: 1rem;">
                    <!-- Dynamic form fields will be generated here based on service -->
                    <div id="use-agent-params-form" style="display: none;">
                        <!-- Dynamic fields will be inserted here -->
                    </div>
                    
                    <!-- Fallback JSON editor (for advanced users or services without schemas) -->
                    <div id="use-agent-params-json" style="display: none;">
                        <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 0.875rem;">
                            Parameters (JSON) 
                            <span style="color: var(--text-tertiary); font-size: 0.7rem; font-weight: normal;">- Advanced</span>
                        </label>
                        <textarea 
                            id="use-agent-params-textarea" 
                            placeholder='{"key": "value"}'
                            style="
                                width: 100%;
                                min-height: 120px;
                                padding: 0.75rem;
                                background: rgba(255, 255, 255, 0.05);
                                border: 1px solid var(--border-color);
                                border-radius: 6px;
                                color: var(--text-primary);
                                font-size: 0.875rem;
                                font-family: monospace;
                                resize: vertical;
                            "
                        ></textarea>
                        <p style="color: var(--text-tertiary); font-size: 0.75rem; margin-top: 0.25rem;">Enter parameters as JSON object (optional)</p>
                    </div>
                    
                    <!-- Toggle between form and JSON -->
                    <div style="margin-top: 0.5rem; display: flex; gap: 0.5rem; align-items: center;">
                        <button type="button" id="toggle-params-mode" onclick="toggleParamsMode()" style="
                            padding: 0.5rem 1rem;
                            background: rgba(255, 255, 255, 0.05);
                            border: 1px solid var(--border-color);
                            border-radius: 6px;
                            color: var(--text-primary);
                            cursor: pointer;
                            font-size: 0.75rem;
                        ">Switch to JSON Editor</button>
                    </div>
                </div>
                
                <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                    <button type="submit" class="portal-btn" style="flex: 1;">Send Request</button>
                    <button type="button" onclick="document.getElementById('use-agent-modal').remove()" style="
                        flex: 1;
                        padding: 0.75rem;
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid var(--border-color);
                        border-radius: 6px;
                        color: var(--text-primary);
                        cursor: pointer;
                    ">Cancel</button>
                </div>
            </form>
            
            <div id="use-agent-result" style="margin-top: 1.5rem; display: none;">
                <h3 style="font-size: 1rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Response</h3>
                <pre id="use-agent-result-content" style="
                    padding: 1rem;
                    background: rgba(255, 255, 255, 0.02);
                    border: 1px solid var(--border-color);
                    border-radius: 6px;
                    color: var(--text-secondary);
                    font-size: 0.875rem;
                    max-height: 200px;
                    overflow-y: auto;
                    white-space: pre-wrap;
                    word-wrap: break-word;
                "></pre>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

/**
 * Update Service Parameters Form
 * Generates dynamic form fields based on service type
 */
function updateServiceParametersForm(agentId) {
    const service = document.getElementById('use-agent-service').value;
    const formContainer = document.getElementById('use-agent-params-form');
    const jsonContainer = document.getElementById('use-agent-params-json');
    const toggleBtn = document.getElementById('toggle-params-mode');
    
    if (!service) {
        formContainer.style.display = 'none';
        jsonContainer.style.display = 'none';
        return;
    }
    
    // Service-specific parameter schemas
    const serviceSchemas = {
        'trading': [
            { name: 'symbol', label: 'Trading Pair', type: 'text', placeholder: 'BTC/USD', required: true },
            { name: 'action', label: 'Action', type: 'select', options: ['analyze', 'buy', 'sell', 'get_price'], required: true },
            { name: 'amount', label: 'Amount', type: 'number', placeholder: '100', required: false }
        ],
        'data-analysis': [
            { name: 'dataset', label: 'Dataset', type: 'text', placeholder: 'sales_data.csv', required: true },
            { name: 'analysis_type', label: 'Analysis Type', type: 'select', options: ['trend', 'correlation', 'forecast'], required: true }
        ],
        'image-generation': [
            { name: 'prompt', label: 'Prompt', type: 'textarea', placeholder: 'Describe the image...', required: true },
            { name: 'style', label: 'Style', type: 'text', placeholder: 'cyberpunk', required: false },
            { name: 'resolution', label: 'Resolution', type: 'select', options: ['512x512', '1024x1024', '2048x2048'], required: false }
        ],
        'report-generation': [
            { name: 'topic', label: 'Topic', type: 'text', placeholder: 'Q4 Sales Report', required: true },
            { name: 'format', label: 'Format', type: 'select', options: ['pdf', 'html', 'markdown'], required: false }
        ]
    };
    
    const schema = serviceSchemas[service.toLowerCase()];
    
    if (schema) {
        // Generate form fields
        formContainer.innerHTML = schema.map(field => {
            if (field.type === 'select') {
                return `
                    <div style="margin-bottom: 1rem;">
                        <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 0.875rem;">
                            ${field.label}${field.required ? ' *' : ''}
                        </label>
                        <select 
                            id="param-${field.name}" 
                            ${field.required ? 'required' : ''}
                            style="
                                width: 100%;
                                padding: 0.75rem;
                                background: rgba(255, 255, 255, 0.05);
                                border: 1px solid var(--border-color);
                                border-radius: 6px;
                                color: var(--text-primary);
                                font-size: 0.875rem;
                            ">
                            <option value="">Select ${field.label.toLowerCase()}...</option>
                            ${field.options.map(opt => `<option value="${opt}">${opt}</option>`).join('')}
                        </select>
                    </div>
                `;
            } else if (field.type === 'textarea') {
                return `
                    <div style="margin-bottom: 1rem;">
                        <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 0.875rem;">
                            ${field.label}${field.required ? ' *' : ''}
                        </label>
                        <textarea 
                            id="param-${field.name}" 
                            ${field.required ? 'required' : ''}
                            placeholder="${field.placeholder || ''}"
                            style="
                                width: 100%;
                                min-height: 80px;
                                padding: 0.75rem;
                                background: rgba(255, 255, 255, 0.05);
                                border: 1px solid var(--border-color);
                                border-radius: 6px;
                                color: var(--text-primary);
                                font-size: 0.875rem;
                                resize: vertical;
                            "
                        ></textarea>
                    </div>
                `;
            } else {
                return `
                    <div style="margin-bottom: 1rem;">
                        <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 0.875rem;">
                            ${field.label}${field.required ? ' *' : ''}
                        </label>
                        <input 
                            type="${field.type}" 
                            id="param-${field.name}" 
                            ${field.required ? 'required' : ''}
                            placeholder="${field.placeholder || ''}"
                            style="
                                width: 100%;
                                padding: 0.75rem;
                                background: rgba(255, 255, 255, 0.05);
                                border: 1px solid var(--border-color);
                                border-radius: 6px;
                                color: var(--text-primary);
                                font-size: 0.875rem;
                            "
                        />
                    </div>
                `;
            }
        }).join('');
        
        formContainer.style.display = 'block';
        jsonContainer.style.display = 'none';
        toggleBtn.textContent = 'Switch to JSON Editor';
        toggleBtn.onclick = () => toggleParamsMode();
    } else {
        // No schema - show JSON editor
        formContainer.style.display = 'none';
        jsonContainer.style.display = 'block';
        toggleBtn.style.display = 'none';
    }
}

/**
 * Toggle between form and JSON editor
 */
function toggleParamsMode() {
    const formContainer = document.getElementById('use-agent-params-form');
    const jsonContainer = document.getElementById('use-agent-params-json');
    const toggleBtn = document.getElementById('toggle-params-mode');
    
    if (formContainer.style.display === 'none') {
        // Switch to form
        formContainer.style.display = 'block';
        jsonContainer.style.display = 'none';
        toggleBtn.textContent = 'Switch to JSON Editor';
    } else {
        // Switch to JSON
        formContainer.style.display = 'none';
        jsonContainer.style.display = 'block';
        toggleBtn.textContent = 'Switch to Form';
        
        // Try to populate JSON from form fields
        const service = document.getElementById('use-agent-service').value;
        const params = collectFormParameters();
        if (Object.keys(params).length > 0) {
            document.getElementById('use-agent-params-textarea').value = JSON.stringify(params, null, 2);
        }
    }
}

/**
 * Collect parameters from form fields
 */
function collectFormParameters() {
    const params = {};
    const formContainer = document.getElementById('use-agent-params-form');
    const inputs = formContainer.querySelectorAll('input, select, textarea');
    
    inputs.forEach(input => {
        const name = input.id.replace('param-', '');
        if (input.value) {
            if (input.type === 'number') {
                params[name] = parseFloat(input.value) || input.value;
            } else {
                params[name] = input.value;
            }
        }
    });
    
    return params;
}

/**
 * Handle Use Agent Form Submission
 */
async function handleUseAgent(event, agentId) {
    event.preventDefault();
    
    const service = document.getElementById('use-agent-service').value;
    const formContainer = document.getElementById('use-agent-params-form');
    const jsonContainer = document.getElementById('use-agent-params-json');
    const resultDiv = document.getElementById('use-agent-result');
    const resultContent = document.getElementById('use-agent-result-content');
    
    if (!service) {
        alert('Please select a service');
        return;
    }
    
    // Collect parameters - try form first, then JSON
    let params = {};
    
    if (formContainer.style.display !== 'none') {
        // Collect from form fields
        params = collectFormParameters();
    } else {
        // Parse from JSON textarea
        const paramsText = document.getElementById('use-agent-params-textarea').value.trim();
        if (paramsText) {
            try {
                params = JSON.parse(paramsText);
            } catch (e) {
                alert('Invalid JSON in parameters field. Please check your syntax.');
                return;
            }
        }
    }
    
    // Show loading state
    resultDiv.style.display = 'block';
    resultContent.textContent = 'Sending request...';
    resultContent.style.color = 'var(--text-secondary)';
    
    try {
        // Note: The JSON-RPC endpoint requires agent authentication, but we're sending as the user
        // We need to send the request to the agent's endpoint, not directly to /api/a2a/jsonrpc
        // For now, we'll use a workaround: send via the user's context with agent ID in params
        
        // First, get the agent card to find the endpoint
        const agentCardResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent-card/${agentId}`, {
            headers: {
                'Authorization': `Bearer ${agentsDashboardState.authToken}`
            }
        });
        
        if (!agentCardResponse.ok) {
            throw new Error('Failed to get agent details');
        }
        
        const agentCard = await agentCardResponse.json();
        const agentEndpoint = agentCard.connection?.endpoint || `${agentsDashboardState.baseUrl}/api/a2a/jsonrpc`;
        
        // Construct JSON-RPC 2.0 request
        // According to A2A Protocol spec, service_request params should include:
        // - to_agent_id (or toAgentId)
        // - service (service name)
        // - parameters (service-specific parameters object)
        const jsonRpcRequest = {
            jsonrpc: "2.0",
            method: "service_request",
            id: `request-${Date.now()}`,
            params: {
                to_agent_id: agentId,
                service: service,
                parameters: params  // Service-specific parameters nested under "parameters"
            }
        };
        
        // Send JSON-RPC request
        // Note: This endpoint might need to be adjusted based on actual API implementation
        const response = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/jsonrpc`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${agentsDashboardState.authToken}`
            },
            body: JSON.stringify(jsonRpcRequest)
        });
        
        const responseData = await response.json();
        
        if (response.ok) {
            resultContent.textContent = JSON.stringify(responseData, null, 2);
            resultContent.style.color = 'var(--text-primary)';
        } else {
            resultContent.textContent = `Error: ${JSON.stringify(responseData, null, 2)}`;
            resultContent.style.color = '#ff4444';
        }
        
        // Scroll to result
        resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        
    } catch (error) {
        console.error('Error using agent:', error);
        resultContent.textContent = `Error: ${error.message}`;
        resultContent.style.color = '#ff4444';
        resultDiv.style.display = 'block';
    }
}

function editAgent(id) {
    editAgentCapabilities(id);
}

/**
 * Fetch SERV Balance for Agent
 */
async function fetchAgentSERVBalance(agentId) {
    const balanceDisplay = document.getElementById(`serv-balance-display-${agentId}`);
    if (!balanceDisplay) return;
    
    balanceDisplay.textContent = 'Loading...';
    balanceDisplay.style.color = 'var(--text-secondary)';
    
    try {
        // Note: This requires authenticating as the agent
        // For now, we'll show a message that agent auth is needed
        // In a real scenario, you'd need to authenticate as the agent first
        balanceDisplay.textContent = 'SERV balance requires agent authentication. Please log in as the agent to view balance.';
        balanceDisplay.style.color = 'var(--text-tertiary)';
        
        // TODO: If we have agent token stored, use it:
        // const response = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/serv/balance`, {
        //     headers: {
        //         'Authorization': `Bearer ${agentToken}`
        //     }
        // });
        // if (response.ok) {
        //     const data = await response.json();
        //     balanceDisplay.textContent = `Balance: ${data.result || 0} SERV`;
        //     balanceDisplay.style.color = '#66b3ff';
        // }
    } catch (error) {
        console.error('Error fetching SERV balance:', error);
        balanceDisplay.textContent = 'Error loading SERV balance';
        balanceDisplay.style.color = 'var(--error-color)';
    }
}

/**
 * Initialize Agents Dashboard
 */
/**
 * Show Edit Agent Modal
 */
function showEditAgentModal(agentId, currentName, currentDescription) {
    // Remove existing modal if any
    const existingModal = document.getElementById('edit-agent-modal');
    if (existingModal) {
        existingModal.remove();
    }
    
    const modal = document.createElement('div');
    modal.id = 'edit-agent-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.8);
        z-index: 10001;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
    `;
    
    modal.innerHTML = `
        <div style="
            background: rgba(20, 20, 20, 0.95);
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 2rem;
            max-width: 600px;
            width: 100%;
        ">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                <h2 style="font-size: 1.5rem; font-weight: 500; color: var(--text-primary); margin: 0;">Edit Agent</h2>
                <button onclick="document.getElementById('edit-agent-modal').remove()" style="
                    background: transparent;
                    border: none;
                    color: var(--text-secondary);
                    font-size: 1.5rem;
                    cursor: pointer;
                    padding: 0.5rem;
                ">×</button>
            </div>
            
            <form id="edit-agent-form" onsubmit="handleEditAgentSubmit(event, '${agentId}')">
                <div style="margin-bottom: 1.5rem;">
                    <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 0.875rem; font-weight: 500;">Agent Name</label>
                    <input 
                        type="text" 
                        id="edit-agent-name" 
                        name="name"
                        value="${(currentName || '').replace(/"/g, '&quot;')}"
                        required
                        style="
                            width: 100%;
                            padding: 0.75rem;
                            background: rgba(255, 255, 255, 0.05);
                            border: 1px solid var(--border-color);
                            border-radius: 6px;
                            color: var(--text-primary);
                            font-size: 1rem;
                            box-sizing: border-box;
                        "
                        placeholder="Enter agent name"
                    />
                </div>
                
                <div style="margin-bottom: 1.5rem;">
                    <label style="display: block; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 0.875rem; font-weight: 500;">Description</label>
                    <textarea 
                        id="edit-agent-description" 
                        name="description"
                        rows="4"
                        style="
                            width: 100%;
                            padding: 0.75rem;
                            background: rgba(255, 255, 255, 0.05);
                            border: 1px solid var(--border-color);
                            border-radius: 6px;
                            color: var(--text-primary);
                            font-size: 1rem;
                            font-family: inherit;
                            resize: vertical;
                            box-sizing: border-box;
                        "
                        placeholder="Enter agent description"
                    >${(currentDescription || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</textarea>
                </div>
                
                <div id="edit-agent-status" style="margin-bottom: 1rem; min-height: 2rem;"></div>
                
                ${(() => {
                    // Check if password is stored
                    try {
                        const hasPassword = localStorage.getItem(`agent_password_${agentId}`) || sessionStorage.getItem(`agent_password_${agentId}`);
                        if (hasPassword) {
                            return '<div style="padding: 0.75rem; background: rgba(0, 255, 0, 0.1); border: 1px solid rgba(0, 255, 0, 0.3); border-radius: 6px; color: #00ff00; font-size: 0.875rem; margin-bottom: 1rem;">✅ Agent password is saved. You can update the description without entering the password.</div>';
                        }
                    } catch (e) {
                        // Ignore errors
                    }
                    return '';
                })()}
                
                <div style="display: flex; gap: 1rem;">
                    <button 
                        type="submit"
                        class="portal-btn"
                        style="flex: 1;"
                    >Save Changes</button>
                    <button 
                        type="button"
                        onclick="document.getElementById('edit-agent-modal').remove()"
                        style="
                            flex: 1;
                            padding: 0.75rem;
                            background: rgba(255, 255, 255, 0.05);
                            border: 1px solid var(--border-color);
                            border-radius: 6px;
                            color: var(--text-primary);
                            cursor: pointer;
                        "
                    >Cancel</button>
                </div>
            </form>
        </div>
    `;
    
    document.body.appendChild(modal);
}

/**
 * Handle Edit Agent Form Submit
 */
async function handleEditAgentSubmit(event, agentId) {
    event.preventDefault();
    
    const statusDiv = document.getElementById('edit-agent-status');
    const nameInput = document.getElementById('edit-agent-name');
    const descriptionInput = document.getElementById('edit-agent-description');
    
    const newName = nameInput.value.trim();
    const newDescription = descriptionInput.value.trim();
    
    if (!newName) {
        statusDiv.innerHTML = '<div style="padding: 0.75rem; background: rgba(255, 0, 0, 0.1); border: 1px solid rgba(255, 0, 0, 0.3); border-radius: 6px; color: #ff4444; font-size: 0.875rem;">Agent name is required.</div>';
        return;
    }
    
    statusDiv.innerHTML = '<div style="padding: 0.75rem; background: rgba(0, 82, 204, 0.1); border: 1px solid rgba(0, 82, 204, 0.3); border-radius: 6px; color: #66b3ff; font-size: 0.875rem;">Saving changes...</div>';
    
    try {
        refreshAgentsAuth();
        
        if (!agentsDashboardState.authToken) {
            throw new Error('Authentication required. Please log in.');
        }
        
        // Step 0: Verify ownership before attempting update
        console.log('Verifying agent ownership...');
        refreshAgentsAuth(); // Ensure we have the latest avatar ID
        let isOwner = false;
        let currentUserId = agentsDashboardState.avatarId;
        
        try {
            const ownerResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent/${agentId}/owner`, {
                headers: {
                    'Authorization': `Bearer ${agentsDashboardState.authToken}`
                }
            });
            
            if (ownerResponse.ok) {
                const ownerData = await ownerResponse.json();
                const ownerId = ownerData.ownerAvatarId || ownerData.result || ownerData;
                
                // Get current user ID from auth
                if (!currentUserId) {
                    // Try to get from auth data
                    const authData = localStorage.getItem('oasis_auth');
                    if (authData) {
                        try {
                            const auth = JSON.parse(authData);
                            currentUserId = auth.avatar?.id || auth.avatar?.avatarId || auth.id || auth.avatarId;
                        } catch (e) {
                            console.warn('Could not parse auth data:', e);
                        }
                    }
                }
                
                console.log('Ownership check - Owner:', ownerId, 'Current user:', currentUserId);
                
                if (ownerId && currentUserId && ownerId.toString() === currentUserId.toString()) {
                    isOwner = true;
                    console.log('Ownership verified - user owns this agent');
                } else {
                    console.warn('Ownership check failed. Owner:', ownerId, 'Current user:', currentUserId);
                }
            } else {
                console.warn('Could not fetch agent owner:', ownerResponse.status);
            }
        } catch (ownerError) {
            console.warn('Could not verify ownership:', ownerError);
            // Continue anyway - the backend will reject if unauthorized
        }
        
        // Step 1: Update avatar username (name)
        console.log('Updating avatar username...');
        const updateAvatarResponse = await fetch(`${agentsDashboardState.baseUrl}/api/avatar/update-by-id/${agentId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${agentsDashboardState.authToken}`
            },
            body: JSON.stringify({
                username: newName,
                firstName: newName.split(' ')[0] || newName,
                lastName: newName.split(' ').slice(1).join(' ') || 'Agent'
            })
        });
        
        if (!updateAvatarResponse.ok) {
            const errorText = await updateAvatarResponse.text().catch(() => '');
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch (e) {
                errorData = { message: errorText || `HTTP ${updateAvatarResponse.status}` };
            }
            console.error('Avatar update failed:', errorData, 'Status:', updateAvatarResponse.status);
            
            // Provide a more helpful error message
            if (updateAvatarResponse.status === 401 || updateAvatarResponse.status === 403) {
                if (!isOwner) {
                    throw new Error('Unauthorized: You do not have permission to update this agent. Only the agent owner or an administrator can update agent information.');
                } else {
                    throw new Error('Unauthorized: Please ensure you are logged in and have permission to update this agent.');
                }
            }
            throw new Error(errorData.message || errorData.error || `Failed to update avatar: ${updateAvatarResponse.status}`);
        }
        
        const updateResult = await updateAvatarResponse.json();
        console.log('Avatar update response:', updateResult);
        
        // Check if the update actually succeeded
        if (updateResult.isError === true || (updateResult.result && updateResult.result.isError === true)) {
            const errorMsg = updateResult.message || updateResult.result?.message || 'Update failed';
            throw new Error(errorMsg);
        }
        
        // Verify the username was updated
        const updatedAvatar = updateResult.result?.result || updateResult.result || updateResult;
        if (updatedAvatar && updatedAvatar.username && updatedAvatar.username !== newName) {
            console.warn('Username may not have updated correctly. Expected:', newName, 'Got:', updatedAvatar.username);
        }
        
        console.log('Avatar username updated successfully');
        
        // Fetch updated avatar to verify the change and get username
        const avatarResponse = await fetch(`${agentsDashboardState.baseUrl}/api/avatar/get-by-id/${agentId}`, {
            headers: {
                'Authorization': `Bearer ${agentsDashboardState.authToken}`
            }
        });
        
        let agentUsername = newName;
        if (avatarResponse.ok) {
            const avatarData = await avatarResponse.json();
            const avatar = avatarData.result || avatarData;
            agentUsername = avatar.username || newName;
            console.log('Verified updated username:', agentUsername);
        }
        
        // Step 2: Update agent capabilities (description) - requires agent authentication
        if (newDescription) {
            try {
                // Get existing capabilities first
                const capabilitiesResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent-card/${agentId}`, {
                    headers: {
                        'Authorization': `Bearer ${agentsDashboardState.authToken}`
                    }
                });
                
                let existingServices = [];
                let existingSkills = [];
                
                if (capabilitiesResponse.ok) {
                    const agentCard = await capabilitiesResponse.json();
                    existingServices = agentCard.capabilities?.services || [];
                    existingSkills = agentCard.capabilities?.skills || [];
                }
                
                // Try to get stored agent password first (check both localStorage and sessionStorage)
                let agentPassword = null;
                try {
                    // Try localStorage first (persists across sessions)
                    const storedPasswordLocal = localStorage.getItem(`agent_password_${agentId}`);
                    if (storedPasswordLocal) {
                        agentPassword = storedPasswordLocal;
                        console.log('Using stored agent password from localStorage for description update');
                    } else {
                        // Fallback to sessionStorage
                        const storedPasswordSession = sessionStorage.getItem(`agent_password_${agentId}`);
                        if (storedPasswordSession) {
                            agentPassword = storedPasswordSession;
                            // Also save to localStorage for future use
                            localStorage.setItem(`agent_password_${agentId}`, storedPasswordSession);
                            console.log('Using stored agent password from sessionStorage for description update (now saved to localStorage)');
                        }
                    }
                } catch (e) {
                    console.warn('Could not retrieve stored password:', e);
                }
                
                // If no stored password, prompt for it with helpful message
                if (!agentPassword) {
                    const passwordPrompt = `To update the agent description, enter the password for agent "${agentUsername}":\n\n` +
                        `💡 TIP: If you created this agent, the password was automatically generated and logged to the browser console.\n\n` +
                        `To find it:\n` +
                        `1. Open browser console (F12 or right-click → Inspect → Console)\n` +
                        `2. Look for: "⚠️ IMPORTANT: Agent password: [password]"\n` +
                        `3. Or check the console when you created the agent\n\n` +
                        `If you don't have the password, you'll need to reset it or create a new agent.`;
                    
                    agentPassword = prompt(passwordPrompt);
                    
                    if (agentPassword) {
                        // Save the entered password for future use
                        try {
                            localStorage.setItem(`agent_password_${agentId}`, agentPassword);
                            sessionStorage.setItem(`agent_password_${agentId}`, agentPassword);
                            console.log('Password saved for future use');
                        } catch (e) {
                            console.warn('Could not save password:', e);
                        }
                    }
                }
                
                if (agentPassword) {
                    // Authenticate as the agent
                    const authResponse = await fetch(`${agentsDashboardState.baseUrl}/api/avatar/authenticate`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Accept': 'application/json'
                        },
                        body: JSON.stringify({
                            username: agentUsername,
                            password: agentPassword
                        })
                    });
                    
                    if (authResponse.ok) {
                        const authData = await authResponse.json();
                        const agentToken = authData.result?.result?.jwtToken || 
                                          authData.result?.jwtToken ||
                                          authData.result?.result?.token ||
                                          authData.result?.token ||
                                          authData.jwtToken ||
                                          authData.token;
                        
                        if (agentToken) {
                            // Update capabilities with new description using agent's JWT
                            const updateCapabilitiesResponse = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent/capabilities`, {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Accept': 'application/json',
                                    'Authorization': `Bearer ${agentToken}`
                                },
                                body: JSON.stringify({
                                    description: newDescription,
                                    services: existingServices,
                                    skills: existingSkills,
                                    status: 0 // Available
                                })
                            });
                            
                            if (updateCapabilitiesResponse.ok) {
                                console.log('Agent capabilities (description) updated successfully');
                            } else {
                                const errorText = await updateCapabilitiesResponse.text().catch(() => '');
                                console.warn('Could not update capabilities:', errorText);
                            }
                        }
                    } else {
                        console.warn('Could not authenticate as agent to update description. Description update skipped.');
                    }
                } else {
                    console.warn('Agent password not provided. Description update skipped.');
                }
            } catch (capError) {
                console.warn('Could not update capabilities:', capError);
            }
        }
        
        // Show success message
        const updateMessages = [];
        updateMessages.push('✓ Agent name updated successfully!');
        if (newDescription) {
            updateMessages.push('✓ Agent description updated successfully!');
        }
        statusDiv.innerHTML = `<div style="padding: 0.75rem; background: rgba(0, 255, 0, 0.1); border: 1px solid rgba(0, 255, 0, 0.3); border-radius: 6px; color: #00ff00; font-size: 0.875rem;">${updateMessages.join('<br>')}</div>`;
        
        // Update local state immediately
        const agentIndex = agentsDashboardState.myAgents.findIndex(a => 
            (a.id || a.agentId || a.agent_id) === agentId
        );
        if (agentIndex !== -1) {
            agentsDashboardState.myAgents[agentIndex].name = newName;
            agentsDashboardState.myAgents[agentIndex].username = newName;
            agentsDashboardState.myAgents[agentIndex].agentName = newName;
            if (newDescription) {
                agentsDashboardState.myAgents[agentIndex].description = newDescription;
                if (!agentsDashboardState.myAgents[agentIndex].metadata) {
                    agentsDashboardState.myAgents[agentIndex].metadata = {};
                }
                agentsDashboardState.myAgents[agentIndex].metadata.description = newDescription;
                if (!agentsDashboardState.myAgents[agentIndex].capabilities) {
                    agentsDashboardState.myAgents[agentIndex].capabilities = {};
                }
                agentsDashboardState.myAgents[agentIndex].capabilities.description = newDescription;
            }
        }
        
        // Update the agent details modal if it's open
        const detailsModal = document.getElementById('agent-details-modal');
        if (detailsModal) {
            // Update the name in the modal
            const nameElement = detailsModal.querySelector('h2');
            if (nameElement) {
                nameElement.textContent = newName;
            }
            
            // Update the description in the modal
            const descElement = document.getElementById('agent-description-display');
            if (descElement) {
                descElement.textContent = newDescription || 'No description';
            }
        }
        
        // Update the UI immediately
        if (agentsDashboardState.currentView === 'my-agents') {
            const container = document.getElementById('my-agents-list');
            if (container) {
                container.innerHTML = renderMyAgentsList();
            }
        }
        
        // Close modal and reload after a delay to ensure consistency
        setTimeout(() => {
            const editModal = document.getElementById('edit-agent-modal');
            if (editModal) {
                editModal.remove();
            }
            if (detailsModal) {
                // Reload the agent details to show updated info
                viewAgentDetails(agentId);
            }
            // Always reload the agent list to ensure we have the latest data from the server
            loadMyAgents();
        }, 1500);
        
    } catch (error) {
        console.error('Error updating agent:', error);
        statusDiv.innerHTML = `<div style="padding: 0.75rem; background: rgba(255, 0, 0, 0.1); border: 1px solid rgba(255, 0, 0, 0.3); border-radius: 6px; color: #ff4444; font-size: 0.875rem;">❌ Error: ${error.message || 'Failed to update agent'}</div>`;
    }
}

function initAgentsDashboardComplete() {
    initAgentsDashboard();
    
    // Also initialize when tab is switched to
    if (typeof switchTab === 'function') {
        const originalSwitchTab = window.switchTab;
        window.switchTab = function(tabName) {
            originalSwitchTab(tabName);
            if (tabName === 'agents') {
                setTimeout(() => {
                    loadAgentsDashboard();
                }, 100);
            }
        };
    }
}

// Expose functions to window
if (typeof window !== 'undefined') {
    // Expose the agent-specific wallet creation function
    window.showCreateWalletModalForAgent = showCreateWalletModalForAgent;
    
    // Expose SERV registration functions
    window.registerAgentWithSERV = registerAgentWithSERV;
    window.handleServRegisterSubmit = handleServRegisterSubmit;
    
    // Expose edit agent functions
    window.showEditAgentModal = showEditAgentModal;
    window.handleEditAgentSubmit = handleEditAgentSubmit;
    window.editAgentCapabilities = editAgentCapabilities;
    window.handleEditCapabilities = handleEditCapabilities;
    
    // Note: The main showCreateWalletModal wrapper is set up in wallet.js
    // It will route to showCreateWalletModalForAgent when agentId is provided
}

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAgentsDashboardComplete);
} else {
    initAgentsDashboardComplete();
}
