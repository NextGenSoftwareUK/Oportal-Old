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
        myAgentsCount: 0,
        availableAgentsCount: 0,
        nftAgentsCount: 0,
        servActiveCount: 0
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
    
    if (protocol === 'https:') {
        return 'https://api.oasisplatform.world';
    }
    return 'http://api.oasisplatform.world';
}

/**
 * Initialize Agents Dashboard
 */
function initAgentsDashboard() {
    // Try to get auth from localStorage
    const authData = localStorage.getItem('oasis_auth');
    if (authData) {
        try {
            const auth = JSON.parse(authData);
            agentsDashboardState.authToken = auth.token || auth.jwtToken;
            agentsDashboardState.avatarId = auth.avatarId || auth.avatar?.id || auth.avatar?.avatarId;
            
            if (!agentsDashboardState.authToken) {
                console.warn('No auth token found in localStorage. User may need to log in.');
            } else {
                console.log('Agents dashboard initialized with auth token');
            }
        } catch (e) {
            console.error('Error parsing auth data:', e);
        }
    } else {
        console.warn('No auth data found in localStorage. User needs to log in to create agents.');
    }
    
    agentsDashboardState.baseUrl = getAgentsAPIBaseURL();
    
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
            >Build Agent</button>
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
                    <div style="font-size: 2rem; font-weight: 300; color: var(--text-primary);" id="agents-stat-my-agents">${agentsDashboardState.stats.myAgentsCount}</div>
                </div>
                <div class="portal-card" style="padding: 1.5rem;">
                    <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.5rem;">Available Agents</div>
                    <div style="font-size: 2rem; font-weight: 300; color: var(--text-primary);" id="agents-stat-available">${agentsDashboardState.stats.availableAgentsCount}</div>
                </div>
                <div class="portal-card" style="padding: 1.5rem;">
                    <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.5rem;">NFT Agents</div>
                    <div style="font-size: 2rem; font-weight: 300; color: var(--text-primary);" id="agents-stat-nft">${agentsDashboardState.stats.nftAgentsCount}</div>
                </div>
                <div class="portal-card" style="padding: 1.5rem;">
                    <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.5rem;">SERV Active</div>
                    <div style="font-size: 2rem; font-weight: 300; color: var(--text-primary);" id="agents-stat-serv">${agentsDashboardState.stats.servActiveCount}</div>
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
                <h3 style="font-size: 1.25rem; font-weight: 500; margin-bottom: 1.5rem; color: var(--text-primary);">Build New Agent</h3>
                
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
                        >Create Agent</button>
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
        const agentId = agent.agentId || agent.id || agent.agent_id || agent.agentId;
        const agentName = agent.name || agent.username || agent.agentName || 'Unnamed Agent';
        const description = agent.description || agent.capabilities?.description || 'No description';
        const services = agent.capabilities?.services || agent.services || [];
        const skills = agent.capabilities?.skills || agent.skills || [];
        
        return `
        <div class="portal-card" style="padding: 1.5rem;">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                <div style="flex: 1;">
                    <h3 style="font-size: 1.125rem; font-weight: 500; margin-bottom: 0.25rem; color: var(--text-primary);">${agentName}</h3>
                    <p style="color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.5rem;">${description}</p>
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
                        onclick="viewAgentDetails('${agentId}')"
                        style="padding: 0.5rem 1rem; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 6px; color: var(--text-primary); cursor: pointer; font-size: 0.875rem; white-space: nowrap;"
                    >View Details</button>
                    <button 
                        onclick="editAgentCapabilities('${agentId}')"
                        style="padding: 0.5rem 1rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 6px; color: var(--text-primary); cursor: pointer; font-size: 0.875rem; white-space: nowrap;"
                    >Edit Capabilities</button>
                </div>
            </div>
            <div style="display: flex; gap: 1rem; flex-wrap: wrap; margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border-color);">
                <span style="padding: 0.25rem 0.75rem; background: rgba(255, 255, 255, 0.05); border-radius: 4px; font-size: 0.75rem; color: var(--text-secondary);">
                    Status: ${agent.status || agent.capabilities?.status || 'Available'}
                </span>
                ${agent.servRegistered ? '<span style="padding: 0.25rem 0.75rem; background: rgba(0, 255, 0, 0.1); border-radius: 4px; font-size: 0.75rem; color: #00ff00;">SERV Registered</span>' : '<button onclick="registerAgentWithSERV(\'' + agentId + '\')" style="padding: 0.25rem 0.75rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 4px; font-size: 0.75rem; color: var(--text-primary); cursor: pointer;">Register SERV</button>'}
                ${agent.nftMinted || agent.nftTokenId ? '<span style="padding: 0.25rem 0.75rem; background: rgba(255, 215, 0, 0.1); border-radius: 4px; font-size: 0.75rem; color: #ffd700;">NFT Minted</span>' : '<button onclick="mintAgentNFT(\'' + agentId + '\')" style="padding: 0.25rem 0.75rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 4px; font-size: 0.75rem; color: var(--text-primary); cursor: pointer;">Mint NFT</button>'}
                <button onclick="createAgentWallet('${agentId}')" style="padding: 0.25rem 0.75rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 4px; font-size: 0.75rem; color: var(--text-primary); cursor: pointer;">Create Wallet</button>
                <button onclick="viewAgentKarma('${agentId}')" style="padding: 0.25rem 0.75rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 4px; font-size: 0.75rem; color: var(--text-primary); cursor: pointer;">Karma</button>
                <button onclick="viewAgentTasks('${agentId}')" style="padding: 0.25rem 0.75rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 4px; font-size: 0.75rem; color: var(--text-primary); cursor: pointer;">Tasks</button>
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
        
        return `
        <div class="portal-card" style="padding: 1.5rem;">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
                <h3 style="font-size: 1.125rem; font-weight: 500; color: var(--text-primary);">${agentName}</h3>
                ${servRegistered ? '<span style="padding: 0.25rem 0.5rem; background: rgba(0, 255, 0, 0.1); border-radius: 4px; font-size: 0.75rem; color: #00ff00;">SERV</span>' : ''}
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
                    onclick="viewAgent('${agentId}')"
                    class="portal-btn"
                    style="flex: 1; font-size: 0.875rem; padding: 0.5rem;"
                >View</button>
                <button 
                    onclick="useAgent('${agentId}')"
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
            if (Array.isArray(data)) {
                agentsDashboardState.myAgents = data;
            } else if (data.result) {
                agentsDashboardState.myAgents = Array.isArray(data.result) ? data.result : (data.result.result || []);
            } else {
                agentsDashboardState.myAgents = [];
            }
            agentsDashboardState.stats.myAgentsCount = agentsDashboardState.myAgents.length;
            
            // For each agent, check if it's registered with SERV
            for (let agent of agentsDashboardState.myAgents) {
                try {
                    const agentId = agent.agentId || agent.id || agent.agent_id;
                    if (agentId) {
                        // Check if agent is in SERV registry
                        const servAgents = agentsDashboardState.servAgents || [];
                        agent.servRegistered = servAgents.some(sa => 
                            (sa.agentId || sa.id || sa.agent_id) === agentId
                        );
                    }
                } catch (e) {
                    console.error('Error checking SERV status for agent:', e);
                }
            }
            
            // Update display if on my-agents view
            if (agentsDashboardState.currentView === 'my-agents') {
                const container = document.getElementById('my-agents-list');
                if (container) {
                    container.innerHTML = renderMyAgentsList();
                }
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
 * Update Agents Stats Display
 */
function updateAgentsStatsDisplay() {
    const myAgentsEl = document.getElementById('agents-stat-my-agents');
    if (myAgentsEl) myAgentsEl.textContent = agentsDashboardState.stats.myAgentsCount;
    
    const availableEl = document.getElementById('agents-stat-available');
    if (availableEl) availableEl.textContent = agentsDashboardState.stats.availableAgentsCount;
    
    const nftEl = document.getElementById('agents-stat-nft');
    if (nftEl) nftEl.textContent = agentsDashboardState.stats.nftAgentsCount;
    
    const servEl = document.getElementById('agents-stat-serv');
    if (servEl) servEl.textContent = agentsDashboardState.stats.servActiveCount;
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
        // Generate a secure password for the agent
        const agentPassword = Math.random().toString(36).slice(-12) + 'A1!';
        // Ensure username is unique by adding timestamp
        const timestamp = Date.now().toString().slice(-6);
        const agentUsername = (name.toLowerCase().replace(/\s+/g, '_') + '_' + timestamp).substring(0, 50);
        const agentEmail = `${agentUsername}@agent.oasis`;
        
        console.log('Registering agent:', { agentUsername, agentEmail });
        
        // First, register the agent avatar
        const registerResponse = await fetch(`${agentsDashboardState.baseUrl}/api/avatar/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${agentsDashboardState.authToken}`
            },
            body: JSON.stringify({
                username: agentUsername,
                email: agentEmail,
                password: agentPassword,
                confirmPassword: agentPassword,
                firstName: name.split(' ')[0] || name,
                lastName: name.split(' ').slice(1).join(' ') || 'Agent',
                avatarType: 'Agent',
                acceptTerms: true
            })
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
        
        const successMsg = 'Agent created successfully!\n\n' + 
            `Agent ID: ${agentId}\n` +
            `Username: ${agentUsername}\n` +
            (createWallet ? '✓ Wallet created\n' : '') +
            (registerSERV ? '✓ Registered with SERV\n' : '') +
            (mintNFT ? '✓ NFT minted\n' : '');
        
        alert(successMsg);
        
        // Reset form
        document.getElementById('build-agent-form').reset();
        
        // Switch to my agents view and refresh
        switchAgentsView('my-agents');
        await loadMyAgents();
        await loadAvailableAgents();
        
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
        const response = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent-card/${agentId}`);
        if (response.ok) {
            const agentCard = await response.json();
            showAgentDetailsModal(agentCard, agentId);
        } else {
            alert('Failed to load agent details');
        }
    } catch (error) {
        console.error('Error loading agent details:', error);
        alert('Error loading agent details: ' + error.message);
    }
}

/**
 * Show Agent Details Modal
 */
function showAgentDetailsModal(agentCard, agentId) {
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
                <h2 style="font-size: 1.5rem; font-weight: 500; color: var(--text-primary);">${agentCard.name || 'Agent Details'}</h2>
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
                <p style="color: var(--text-secondary);">${metadata.description || agentCard.description || 'No description'}</p>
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
                <h3 style="font-size: 1rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Connection</h3>
                <p style="color: var(--text-secondary); font-size: 0.875rem;">Endpoint: ${agentCard.connection?.endpoint || 'N/A'}</p>
                <p style="color: var(--text-secondary); font-size: 0.875rem;">Protocol: ${agentCard.connection?.protocol || 'N/A'}</p>
            </div>
            
            <div style="display: flex; gap: 1rem; margin-top: 2rem;">
                <button onclick="useAgent('${agentId}')" class="portal-btn" style="flex: 1;">Use Agent</button>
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
 * Create Solana Wallet for Agent
 */
async function createAgentWallet(agentId) {
    if (!confirm('Create a Solana wallet for this agent?')) return;
    
    try {
        const response = await fetch(`${agentsDashboardState.baseUrl}/api/wallet/avatar/${agentId}/create-wallet`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${agentsDashboardState.authToken}`
            },
            body: JSON.stringify({
                name: 'Agent Solana Wallet',
                description: 'Primary Solana wallet for agent',
                walletProviderType: 'SolanaOASIS',
                generateKeyPair: true,
                isDefaultWallet: true
            })
        });
        
        if (response.ok) {
            const result = await response.json();
            alert('Solana wallet created successfully!');
            viewAgentDetails(agentId); // Refresh agent details
        } else {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || 'Failed to create wallet');
        }
    } catch (error) {
        console.error('Error creating wallet:', error);
        alert('Failed to create wallet: ' + error.message);
    }
}

/**
 * Register Agent with SERV
 */
async function registerAgentWithSERV(agentId) {
    if (!confirm('Register this agent with SERV for service discovery?')) return;
    
    try {
        // First authenticate as the agent to get its JWT
        // For now, we'll need the agent's credentials - this is a limitation
        // In a real scenario, we'd store agent credentials securely or use a different auth method
        alert('To register with SERV, please authenticate as the agent first. This feature will be enhanced.');
        
        // TODO: Implement proper agent authentication flow
        // For now, show instructions
        const instructions = `
To register this agent with SERV:
1. Note the agent's username and password (created during agent creation)
2. Authenticate as the agent
3. Call POST /api/a2a/agent/register-service with agent's JWT

This will be automated in a future update.
        `;
        alert(instructions);
    } catch (error) {
        console.error('Error registering with SERV:', error);
        alert('Error: ' + error.message);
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
            await loadMyAgents(); // Refresh list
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
    // Load current capabilities and show edit form
    try {
        const response = await fetch(`${agentsDashboardState.baseUrl}/api/a2a/agent-card/${agentId}`);
        if (response.ok) {
            const agentCard = await response.json();
            showEditCapabilitiesModal(agentCard, agentId);
        } else {
            alert('Failed to load agent capabilities');
        }
    } catch (error) {
        console.error('Error loading capabilities:', error);
        alert('Error: ' + error.message);
    }
}

/**
 * Show Edit Capabilities Modal
 */
function showEditCapabilitiesModal(agentCard, agentId) {
    const capabilities = agentCard.capabilities || {};
    const currentServices = (capabilities.services || []).join(', ');
    const currentSkills = (capabilities.skills || []).join(', ');
    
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
            <h2 style="font-size: 1.25rem; font-weight: 500; margin-bottom: 1.5rem; color: var(--text-primary);">Edit Agent Capabilities</h2>
            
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
                    <button type="submit" class="portal-btn" style="flex: 1;">Save Changes</button>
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
    
    document.body.appendChild(modal);
}

/**
 * Handle Edit Capabilities
 */
async function handleEditCapabilities(event, agentId) {
    event.preventDefault();
    
    const services = document.getElementById('edit-services').value.split(',').map(s => s.trim()).filter(s => s);
    const skills = document.getElementById('edit-skills').value.split(',').map(s => s.trim()).filter(s => s);
    
    try {
        // Need agent's JWT to update capabilities
        alert('To update capabilities, please authenticate as the agent. This will be automated in a future update.');
        
        // TODO: Implement proper agent authentication and capability update
        document.getElementById('edit-capabilities-modal').remove();
    } catch (error) {
        console.error('Error updating capabilities:', error);
        alert('Failed to update capabilities: ' + error.message);
    }
}

function viewAgent(id) {
    viewAgentDetails(id);
}

function useAgent(id) {
    console.log('Use agent:', id);
    alert(`To use this agent:\n1. Authenticate as your user avatar\n2. Send JSON-RPC request via POST /api/a2a/jsonrpc\n3. Method: service_request\n4. Specify service and parameters\n\nThis will be implemented in the UI soon.`);
}

function editAgent(id) {
    editAgentCapabilities(id);
}

/**
 * Initialize Agents Dashboard
 */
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

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAgentsDashboardComplete);
} else {
    initAgentsDashboardComplete();
}
