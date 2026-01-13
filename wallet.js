/**
 * Wallet Management Module - Multi-chain wallet management interface
 * Implements comprehensive wallet functionality for the OASIS Portal
 */

const walletState = {
    baseUrl: null,
    authToken: null,
    avatarId: null,
    wallets: {},
    supportedChains: [],
    selectedWallet: null,
    loading: false,
    error: null
};

/**
 * Get API Base URL
 */
function getWalletAPIBaseURL() {
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;
    
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return 'https://localhost:5004';  // Local API runs on HTTPS port 5004
    }
    
    if (protocol === 'https:') {
        return 'https://api.oasisplatform.world';
    }
    return 'http://api.oasisplatform.world';
}

/**
 * Initialize Wallet Module
 */
function initWalletModule() {
    const authData = localStorage.getItem('oasis_auth');
    if (authData) {
        try {
            const auth = JSON.parse(authData);
            walletState.authToken = auth.token;
            walletState.avatarId = auth.avatarId || auth.avatar?.id || auth.avatar?.avatarId;
        } catch (e) {
            console.error('Error parsing auth data:', e);
        }
    }
    
    walletState.baseUrl = getWalletAPIBaseURL();
    
    loadWalletDashboard();
}

/**
 * Load Wallet Dashboard
 */
async function loadWalletDashboard() {
    const container = document.getElementById('tab-wallets');
    if (!container) {
        console.warn('Wallet tab container not found');
        return;
    }

    // Update container to include content area
    if (!container.querySelector('#wallet-content')) {
        const contentDiv = document.createElement('div');
        contentDiv.id = 'wallet-content';
        container.appendChild(contentDiv);
    }

    const contentDiv = container.querySelector('#wallet-content');
    
    // Always render the dashboard UI first
    contentDiv.innerHTML = renderWalletDashboard();

    // Load data (these will update the UI as they complete)
    try {
        await loadSupportedChains();
    } catch (error) {
        console.error('Error loading supported chains:', error);
        // Continue anyway - we'll show empty state
    }
    
    try {
        await loadWallets();
    } catch (error) {
        console.error('Error loading wallets:', error);
        // Error handling is done in loadWallets, UI will show empty state
    }
    
    try {
        await loadPortfolioValue();
    } catch (error) {
        console.error('Error loading portfolio value:', error);
        // Continue anyway - portfolio value is optional
    }
}

/**
 * Render Wallet Dashboard
 */
function renderWalletDashboard() {
    return `
        <div class="portal-section">
            <div style="margin-bottom: 2rem;">
                <h2 style="
                    font-size: 1.5rem;
                    font-weight: 300;
                    color: var(--text-primary);
                    margin-bottom: 0.5rem;
                ">Multi-Chain Wallets</h2>
                <p style="
                    font-size: 0.875rem;
                    color: var(--text-secondary);
                ">Manage your wallets across all supported blockchains</p>
            </div>

            ${renderWalletOverview()}
            ${renderWalletActions()}
            ${renderWalletsList()}
            ${renderWalletDetails()}
        </div>
    `;
}

/**
 * Render Wallet Overview (Portfolio Stats)
 */
function renderWalletOverview() {
    return `
        <div class="portal-section" style="margin-bottom: 2rem;">
            <h3 style="
                font-size: 1rem;
                font-weight: 500;
                color: var(--text-primary);
                margin-bottom: 1rem;
            ">Portfolio Overview</h3>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-label">Total Wallets</div>
                    <div class="stat-value" id="wallet-total-count">0</div>
                    <div class="stat-detail">Across all chains</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Portfolio Value</div>
                    <div class="stat-value" id="wallet-portfolio-value">$0.00</div>
                    <div class="stat-detail" id="wallet-portfolio-detail">Loading...</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Active Chains</div>
                    <div class="stat-value" id="wallet-active-chains">0</div>
                    <div class="stat-detail">Blockchains with wallets</div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Render Wallet Actions (Create, Import, etc.)
 */
function renderWalletActions() {
    return `
        <div class="portal-section" style="margin-bottom: 2rem;">
            <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
                <button class="portal-btn portal-btn-primary" onclick="showCreateWalletModal()">
                    <span>+</span> Create Wallet
                </button>
                <button class="portal-btn portal-btn-secondary" onclick="showImportWalletModal()">
                    <span>📥</span> Import Wallet
                </button>
                <button class="portal-btn portal-btn-secondary" onclick="refreshWallets()">
                    <span>🔄</span> Refresh
                </button>
            </div>
        </div>
    `;
}

/**
 * Render Wallets List
 */
function renderWalletsList() {
    return `
        <div class="portal-section" style="margin-bottom: 2rem;">
            <h3 style="
                font-size: 1rem;
                font-weight: 500;
                color: var(--text-primary);
                margin-bottom: 1rem;
            ">Your Wallets</h3>
            <div id="wallets-list-container">
                <div class="portal-card" style="padding: 2rem; min-height: 200px;">
                    <div class="loading-spinner" style="display: none;" id="wallets-loading">
                        <div class="spinner"></div>
                        <p>Loading wallets...</p>
                    </div>
                    <div id="wallets-list-content">
                        <div style="text-align: center; padding: 2rem;">
                            <div style="font-size: 2rem; margin-bottom: 1rem;">🔐</div>
                            <p style="color: var(--text-secondary);">Loading wallets...</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Render Wallet Details (Selected Wallet Info)
 */
function renderWalletDetails() {
    return `
        <div class="portal-section" id="wallet-details-section" style="display: none;">
            <h3 style="
                font-size: 1rem;
                font-weight: 500;
                color: var(--text-primary);
                margin-bottom: 1rem;
            ">Wallet Details</h3>
            <div class="portal-card" id="wallet-details-content">
                <!-- Wallet details will be loaded here -->
            </div>
        </div>
    `;
}

/**
 * Load Supported Chains
 */
async function loadSupportedChains() {
    try {
        const response = await fetch(`${walletState.baseUrl}/api/wallet/supported-chains`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`Failed to load supported chains: ${response.status}`);
        }

        const result = await response.json();
        if (result.isError) {
            throw new Error(result.message || 'Failed to load supported chains');
        }

        walletState.supportedChains = result.result || [];
        console.log('Supported chains loaded:', walletState.supportedChains);
    } catch (error) {
        console.error('Error loading supported chains:', error);
        // Use default list if API fails
        walletState.supportedChains = [
            'Solana', 'Base', 'Polygon', 'Rootstock', 'Monad', 
            'Arbitrum', 'Ethereum', 'Bitcoin', 'Zcash', 'Aztec'
        ];
        console.log('Using default supported chains list');
    }
}

/**
 * Load Wallets for Avatar
 */
async function loadWallets() {
    if (!walletState.avatarId) {
        console.warn('No avatar ID available');
        return;
    }

    const loadingEl = document.getElementById('wallets-loading');
    const contentEl = document.getElementById('wallets-list-content');
    
    if (loadingEl) loadingEl.style.display = 'block';
    if (contentEl) contentEl.innerHTML = '<p>Loading wallets...</p>';

    walletState.loading = true;

    try {
        // API endpoint requires showOnlyDefault and decryptPrivateKeys parameters
        const response = await fetch(`${walletState.baseUrl}/api/wallet/avatar/${walletState.avatarId}/wallets/false/false`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${walletState.authToken}`
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                throw new Error('Authentication required. Please log in.');
            }
            throw new Error(`Failed to load wallets: ${response.status}`);
        }

        const result = await response.json();
        if (result.isError) {
            throw new Error(result.message || 'Failed to load wallets');
        }

        walletState.wallets = result.result || {};
        
        // Update UI
        updateWalletsList();
        updateWalletStats();

    } catch (error) {
        console.error('Error loading wallets:', error);
        walletState.error = error.message;
        
        // Show empty state with error message, but still show the UI
        walletState.wallets = {};
        updateWalletsList();
        updateWalletStats();
        
        // Show error notification but don't block the UI
        if (contentEl) {
            const errorDiv = document.createElement('div');
            errorDiv.className = 'wallet-error-notification';
            errorDiv.style.cssText = `
                background: rgba(255, 68, 68, 0.1);
                border: 1px solid rgba(255, 68, 68, 0.3);
                border-radius: 6px;
                padding: 1rem;
                margin-bottom: 1rem;
                color: #ff4444;
            `;
            errorDiv.innerHTML = `
                <p style="margin: 0 0 0.5rem 0;"><strong>⚠️ Error loading wallets:</strong></p>
                <p style="margin: 0 0 0.5rem 0; font-size: 0.875rem;">${error.message}</p>
                <button class="portal-btn portal-btn-secondary" onclick="loadWallets()" style="margin-top: 0.5rem;">
                    Retry
                </button>
            `;
            
            // Insert error at the top of the wallets list
            const walletsContainer = document.getElementById('wallets-list-container');
            if (walletsContainer && walletsContainer.firstChild) {
                walletsContainer.insertBefore(errorDiv, walletsContainer.firstChild);
            } else if (walletsContainer) {
                walletsContainer.insertBefore(errorDiv, walletsContainer.firstChild);
            }
        }
    } finally {
        walletState.loading = false;
        if (loadingEl) loadingEl.style.display = 'none';
    }
}

/**
 * Update Wallets List UI
 */
function updateWalletsList() {
    const contentEl = document.getElementById('wallets-list-content');
    if (!contentEl) return;

    const wallets = walletState.wallets;
    const walletCount = Object.values(wallets).reduce((sum, list) => sum + (list?.length || 0), 0);

    if (walletCount === 0) {
        // Define supported blockchains with their provider types and display names
        const supportedBlockchains = [
            { providerType: 'BaseOASIS', name: 'Base', domain: 'base.org' },
            { providerType: 'SolanaOASIS', name: 'Solana', domain: 'solana.com' },
            { providerType: 'PolygonOASIS', name: 'Polygon', domain: 'polygon.technology' },
            { providerType: 'ArbitrumOASIS', name: 'Arbitrum', domain: 'arbitrum.io' },
            { providerType: 'EthereumOASIS', name: 'Ethereum', domain: 'ethereum.org' }
        ];
        
        contentEl.innerHTML = `
            <div class="portal-card" style="padding: 3rem; text-align: center;">
                <h3 style="
                    font-size: 1.5rem;
                    font-weight: 500;
                    color: var(--text-primary);
                    margin-bottom: 0.5rem;
                ">No Wallets Yet</h3>
                <p style="
                    color: var(--text-secondary);
                    margin-bottom: 2.5rem;
                    max-width: 500px;
                    margin-left: auto;
                    margin-right: auto;
                ">
                    Click on a blockchain logo below to create your first wallet
                </p>
                <div style="
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
                    gap: 1.5rem;
                    max-width: 800px;
                    margin: 0 auto;
                ">
                    ${supportedBlockchains.map(blockchain => `
                        <button 
                            onclick="createWalletForProvider('${blockchain.providerType}')"
                            style="
                                padding: 2rem 1.5rem;
                                background: rgba(255, 255, 255, 0.03);
                                border: 2px solid var(--border-color);
                                border-radius: 12px;
                                cursor: pointer;
                                transition: all 0.3s ease;
                                display: flex;
                                flex-direction: column;
                                align-items: center;
                                justify-content: center;
                                gap: 1rem;
                                min-height: 180px;
                            "
                            onmouseover="this.style.borderColor='var(--accent-color, #00d4ff)'; this.style.background='rgba(0, 212, 255, 0.1)'; this.style.transform='translateY(-4px)'"
                            onmouseout="this.style.borderColor='var(--border-color)'; this.style.background='rgba(255, 255, 255, 0.03)'; this.style.transform='translateY(0)'"
                        >
                            <img 
                                src="${getBrandfetchLogo(blockchain.domain)}" 
                                alt="${blockchain.name} logo" 
                                style="
                                    width: 4rem; 
                                    height: 4rem; 
                                    object-fit: contain;
                                    filter: brightness(1.1);
                                "
                            />
                            <span style="
                                font-size: 1rem;
                                font-weight: 500;
                                color: var(--text-primary);
                            ">${blockchain.name}</span>
                        </button>
                    `).join('')}
                </div>
            </div>
        `;
        return;
    }

    let html = '<div style="display: grid; gap: 1rem;">';
    
    // Group wallets by provider type
    for (const [providerType, walletList] of Object.entries(wallets)) {
        if (!walletList || walletList.length === 0) continue;

        const providerDisplayName = getProviderDisplayName(providerType);
        const providerLogo = getProviderLogo(providerType);
        
        html += `
            <div class="portal-card" style="padding: 1.5rem;">
                <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem;">
                    ${providerLogo ? `<img src="${providerLogo}" alt="${providerDisplayName} logo" style="width: 1.5rem; height: 1.5rem; object-fit: contain;" />` : ''}
                    <h4 style="
                        font-size: 0.875rem;
                        font-weight: 600;
                        color: var(--text-primary);
                        text-transform: uppercase;
                        letter-spacing: 0.05em;
                        margin: 0;
                    ">${providerDisplayName}</h4>
                </div>
                <div style="display: grid; gap: 1rem;">
        `;

        for (const wallet of walletList) {
            const walletId = wallet.id || wallet.walletId;
            const address = wallet.address || wallet.publicKey || 'N/A';
            const balance = wallet.balance || '0';
            
            html += `
                <div class="wallet-item" style="
                    padding: 1rem;
                    border: 1px solid var(--border-color, rgba(255,255,255,0.1));
                    border-radius: 8px;
                    cursor: pointer;
                    transition: all 0.2s;
                " onclick="selectWallet('${walletId}', '${providerType}')" 
                   onmouseover="this.style.borderColor='var(--accent-color, #00d4ff)'"
                   onmouseout="this.style.borderColor='var(--border-color, rgba(255,255,255,0.1))'">
                    <div style="display: flex; justify-content: space-between; align-items: start;">
                        <div style="flex: 1;">
                            <div style="font-weight: 500; color: var(--text-primary); margin-bottom: 0.5rem;">
                                ${wallet.name || 'Unnamed Wallet'}
                            </div>
                            <div style="font-size: 0.75rem; color: var(--text-secondary); font-family: monospace; word-break: break-all;">
                                ${address}
                            </div>
                        </div>
                        <div style="text-align: right;">
                            <div style="font-weight: 600; color: var(--text-primary); margin-bottom: 0.25rem;">
                                ${formatBalance(balance)}
                            </div>
                            <button class="portal-btn portal-btn-small" onclick="event.stopPropagation(); sendToken('${walletId}', '${providerType}')">
                                Send
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        html += `
                </div>
            </div>
        `;
    }

    html += '</div>';
    contentEl.innerHTML = html;
}

/**
 * Update Wallet Stats
 */
function updateWalletStats() {
    const wallets = walletState.wallets;
    const totalCount = Object.values(wallets).reduce((sum, list) => sum + (list?.length || 0), 0);
    const activeChains = Object.keys(wallets).length;

    const countEl = document.getElementById('wallet-total-count');
    const chainsEl = document.getElementById('wallet-active-chains');
    
    if (countEl) countEl.textContent = totalCount;
    if (chainsEl) chainsEl.textContent = activeChains;
    
    // Also update dashboard stat if it exists
    const dashboardStatEl = document.getElementById('statWallets');
    if (dashboardStatEl) {
        dashboardStatEl.textContent = totalCount;
    }
}

/**
 * Get Wallet Count for Dashboard
 * This function can be called from loadPortalData to update dashboard stats
 */
async function getWalletCount() {
    if (!walletState.avatarId) return 0;
    
    try {
        // API requires path parameters: /api/wallet/avatar/{id}/wallets/{showOnlyDefault}/{decryptPrivateKeys}
        const response = await fetch(`${walletState.baseUrl}/api/wallet/avatar/${walletState.avatarId}/wallets/false/false`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${walletState.authToken}`
            }
        });

        if (!response.ok) {
            return 0;
        }

        const result = await response.json();
        if (result.isError) {
            return 0;
        }

        const wallets = result.result || {};
        const totalCount = Object.values(wallets).reduce((sum, list) => sum + (list?.length || 0), 0);
        return totalCount;
    } catch (error) {
        console.error('Error getting wallet count:', error);
        return 0;
    }
}

/**
 * Load Portfolio Value
 */
async function loadPortfolioValue() {
    if (!walletState.avatarId) return;

    try {
        const response = await fetch(`${walletState.baseUrl}/api/wallet/avatar/${walletState.avatarId}/portfolio/value`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${walletState.authToken}`
            }
        });

        if (!response.ok) {
            throw new Error(`Failed to load portfolio value: ${response.status}`);
        }

        const result = await response.json();
        if (result.isError) {
            throw new Error(result.message || 'Failed to load portfolio value');
        }

        const portfolio = result.result;
        const valueEl = document.getElementById('wallet-portfolio-value');
        const detailEl = document.getElementById('wallet-portfolio-detail');

        if (valueEl && portfolio?.totalValueUSD) {
            valueEl.textContent = `$${formatNumber(portfolio.totalValueUSD)}`;
        }
        
        if (detailEl && portfolio?.lastUpdated) {
            detailEl.textContent = `Updated ${formatDate(portfolio.lastUpdated)}`;
        }

    } catch (error) {
        console.error('Error loading portfolio value:', error);
        const valueEl = document.getElementById('wallet-portfolio-value');
        if (valueEl) valueEl.textContent = 'N/A';
    }
}

/**
 * Select Wallet
 */
function selectWallet(walletId, providerType) {
    walletState.selectedWallet = { walletId, providerType };
    loadWalletDetails(walletId, providerType);
}

/**
 * Load Wallet Details
 */
async function loadWalletDetails(walletId, providerType) {
    const sectionEl = document.getElementById('wallet-details-section');
    const contentEl = document.getElementById('wallet-details-content');
    
    if (!sectionEl || !contentEl) return;

    sectionEl.style.display = 'block';
    contentEl.innerHTML = '<p>Loading wallet details...</p>';

    try {
        // Load wallet tokens
        const tokensResponse = await fetch(`${walletState.baseUrl}/api/wallet/avatar/${walletState.avatarId}/wallet/${walletId}/tokens`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${walletState.authToken}`
            }
        });

        // Load wallet analytics
        const analyticsResponse = await fetch(`${walletState.baseUrl}/api/wallet/avatar/${walletState.avatarId}/wallet/${walletId}/analytics`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${walletState.authToken}`
            }
        });

        let tokens = [];
        let analytics = null;

        if (tokensResponse.ok) {
            const tokensResult = await tokensResponse.json();
            if (!tokensResult.isError) {
                tokens = tokensResult.result || [];
            }
        }

        if (analyticsResponse.ok) {
            const analyticsResult = await analyticsResponse.json();
            if (!analyticsResult.isError) {
                analytics = analyticsResult.result;
            }
        }

        // Find wallet in state
        const wallet = findWalletById(walletId, providerType);

        contentEl.innerHTML = renderWalletDetailsContent(wallet, tokens, analytics);

    } catch (error) {
        console.error('Error loading wallet details:', error);
        contentEl.innerHTML = `
            <div style="color: var(--error-color, #ff4444); padding: 1rem;">
                <p><strong>Error loading wallet details:</strong></p>
                <p>${error.message}</p>
            </div>
        `;
    }
}

/**
 * Find Wallet by ID
 */
function findWalletById(walletId, providerType) {
    const wallets = walletState.wallets[providerType] || [];
    return wallets.find(w => (w.id || w.walletId) === walletId);
}

/**
 * Render Wallet Details Content
 */
function renderWalletDetailsContent(wallet, tokens, analytics) {
    const address = wallet?.address || wallet?.publicKey || 'N/A';
    
    return `
        <div style="padding: 1.5rem;">
            <div style="margin-bottom: 2rem;">
                <h4 style="font-size: 1.125rem; font-weight: 500; color: var(--text-primary); margin-bottom: 0.5rem;">
                    ${wallet?.name || 'Wallet Details'}
                </h4>
                <div style="font-size: 0.75rem; color: var(--text-secondary); font-family: monospace; word-break: break-all;">
                    ${address}
                </div>
            </div>

            ${tokens.length > 0 ? renderWalletTokens(tokens) : '<p style="color: var(--text-secondary);">No tokens found</p>'}

            ${analytics ? renderWalletAnalytics(analytics) : ''}
        </div>
    `;
}

/**
 * Render Wallet Tokens
 */
function renderWalletTokens(tokens) {
    return `
        <div style="margin-bottom: 2rem;">
            <h5 style="font-size: 0.875rem; font-weight: 500; color: var(--text-primary); margin-bottom: 1rem;">
                Tokens
            </h5>
            <div style="display: grid; gap: 0.75rem;">
                ${tokens.map(token => `
                    <div style="
                        padding: 1rem;
                        border: 1px solid var(--border-color, rgba(255,255,255,0.1));
                        border-radius: 8px;
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                    ">
                        <div>
                            <div style="font-weight: 500; color: var(--text-primary);">
                                ${token.symbol || 'N/A'}
                            </div>
                            <div style="font-size: 0.75rem; color: var(--text-secondary);">
                                ${token.name || ''}
                            </div>
                        </div>
                        <div style="text-align: right;">
                            <div style="font-weight: 600; color: var(--text-primary);">
                                ${formatBalance(token.amount || '0')}
                            </div>
                            <div style="font-size: 0.75rem; color: var(--text-secondary);">
                                $${formatNumber(token.usdValue || 0)}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

/**
 * Render Wallet Analytics
 */
function renderWalletAnalytics(analytics) {
    return `
        <div>
            <h5 style="font-size: 0.875rem; font-weight: 500; color: var(--text-primary); margin-bottom: 1rem;">
                Analytics
            </h5>
            <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));">
                <div class="stat-card">
                    <div class="stat-label">Total Transactions</div>
                    <div class="stat-value">${analytics.totalTransactions || 0}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Total Volume</div>
                    <div class="stat-value">$${formatNumber(analytics.totalVolume || 0)}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Avg Transaction</div>
                    <div class="stat-value">$${formatNumber(analytics.averageTransaction || 0)}</div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Show Create Wallet Modal (for Wallet Tab)
 * This is the wallet-specific version that doesn't require agentId
 */
function showCreateWalletModalForWallet() {
    if (!walletState.avatarId) {
        alert('Please log in to create a wallet');
        return;
    }

    // Remove existing modal if any
    const existingModal = document.getElementById('create-wallet-modal');
    if (existingModal) {
        existingModal.remove();
    }

    // Create modal
    const modal = document.createElement('div');
    modal.id = 'create-wallet-modal';
    modal.className = 'wallet-modal-overlay';
    modal.setAttribute('data-avatar-id', walletState.avatarId);
    document.body.appendChild(modal);

    modal.innerHTML = renderCreateWalletModal();
    modal.style.display = 'flex';

    // Attach event listeners
    attachCreateWalletModalListeners();
}

/**
 * Alias for backward compatibility
 */
function showCreateWalletModal() {
    return showCreateWalletModalForWallet();
}

/**
 * Render Create Wallet Modal
 */
function renderCreateWalletModal() {
    return `
        <div class="wallet-modal-content">
            <div class="wallet-modal-header">
                <h2>Create Multi-Chain Wallet</h2>
                <button class="wallet-modal-close" onclick="closeCreateWalletModal()">&times;</button>
            </div>
            
            <div class="wallet-modal-body">
                ${renderWalletMethodSelection({})}
                <div id="create-wallet-status" style="margin-top: 1.5rem; min-height: 2rem;"></div>
            </div>
            
            <div class="wallet-modal-footer">
                <button class="portal-btn portal-btn-secondary" onclick="closeCreateWalletModal()">Cancel</button>
            </div>
        </div>
    `;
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
 * Get provider logo URL (uses Brandfetch)
 */
function getProviderLogo(providerType) {
    // Map provider types to Brandfetch domains
    const domainMap = {
        'SolanaOASIS': 'solana.com',
        'Solana': 'solana.com',
        'BaseOASIS': 'base.org',
        'Base': 'base.org',
        'PolygonOASIS': 'polygon.technology',
        'Polygon': 'polygon.technology',
        'ArbitrumOASIS': 'arbitrum.io',
        'Arbitrum': 'arbitrum.io',
        'EthereumOASIS': 'ethereum.org',
        'Ethereum': 'ethereum.org',
        'RootstockOASIS': 'rootstock.io',
        'Rootstock': 'rootstock.io',
        'MonadOASIS': 'monad.xyz',
        'Monad': 'monad.xyz'
    };
    
    const domain = domainMap[providerType];
    if (domain) {
        return getBrandfetchLogo(domain);
    }
    
    // Fallback to Ethereum logo
    return getBrandfetchLogo('ethereum.org');
}

/**
 * Get provider display name
 */
function getProviderDisplayName(providerType) {
    const nameMap = {
        'SolanaOASIS': 'Solana',
        'BaseOASIS': 'Base',
        'PolygonOASIS': 'Polygon',
        'ArbitrumOASIS': 'Arbitrum',
        'EthereumOASIS': 'Ethereum',
        'RootstockOASIS': 'Rootstock',
        'MonadOASIS': 'Monad'
    };
    return nameMap[providerType] || providerType;
}

/**
 * Render Wallet Method Selection with Provider Buttons
 */
function renderWalletMethodSelection(state) {
    const providers = [
        { value: 'SolanaOASIS', label: 'Solana', numeric: 3 },
        { value: 'BaseOASIS', label: 'Base', numeric: 6 },
        { value: 'PolygonOASIS', label: 'Polygon', numeric: 8 },
        { value: 'ArbitrumOASIS', label: 'Arbitrum', numeric: 4 },
        { value: 'EthereumOASIS', label: 'Ethereum', numeric: 1 },
        { value: 'RootstockOASIS', label: 'Rootstock', numeric: 25 },
        { value: 'MonadOASIS', label: 'Monad', numeric: 42 }
    ];

    return `
        <div class="wallet-method-selection">
            <p class="wallet-modal-description" style="text-align: center; margin-bottom: 1.5rem;">
                Select which blockchain wallet(s) to create:
            </p>
            
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
                ${providers.map(provider => `
                    <button 
                        onclick="createWalletForProvider('${provider.value}')"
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
                            src="${getProviderLogo(provider.value)}" 
                            alt="${provider.label} logo" 
                            style="width: 2rem; height: 2rem; object-fit: contain;"
                            onerror="this.style.display='none'"
                        />
                        <span>${provider.label}</span>
                    </button>
                `).join('')}
            </div>
            
            <button 
                onclick="createWalletForProvider('ALL')"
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
                    margin-top: 1rem;
                "
            >
                <img src="${getBrandfetchLogo('base.org')}" alt="Base" style="width: 1.25rem; height: 1.25rem; object-fit: contain;" />
                <img src="${getBrandfetchLogo('solana.com')}" alt="Solana" style="width: 1.25rem; height: 1.25rem; object-fit: contain;" />
                <img src="${getBrandfetchLogo('polygon.technology')}" alt="Polygon" style="width: 1.25rem; height: 1.25rem; object-fit: contain;" />
                <span>✨</span>
                <span>Create ALL Wallets</span>
            </button>
            
            <div id="create-wallet-status" style="margin-top: 1.5rem; min-height: 2rem;"></div>
        </div>
    `;
}

/**
 * Render Wallet Generate Step
 */
function renderWalletGenerateStep(state) {
    const providerName = getProviderDisplayName(state.providerType);
    
    return `
        <div class="wallet-generate-step">
            <h3>Generate Keypair for ${providerName}</h3>
            <p class="wallet-modal-description">Click the button below to generate a new keypair. Your keys will be displayed for you to save.</p>
            
            ${state.publicKey ? renderGeneratedKeys(state) : ''}
            
            <div class="wallet-action-buttons">
                ${!state.publicKey ? `
                    <button class="portal-btn portal-btn-primary" onclick="generateWalletKeypair()" ${state.isLoading ? 'disabled' : ''}>
                        ${state.isLoading ? 'Generating...' : 'Generate Keypair'}
                    </button>
                ` : `
                    <button class="portal-btn portal-btn-primary" onclick="createWalletFromKeys()" ${state.isLoading ? 'disabled' : ''}>
                        ${state.isLoading ? 'Creating Wallet...' : 'Create Wallet'}
                    </button>
                `}
            </div>
        </div>
    `;
}

/**
 * Render Wallet Import Step
 */
function renderWalletImportStep(state) {
    const providerName = getProviderDisplayName(state.providerType);
    
    return `
        <div class="wallet-import-step">
            <h3>Import Keys for ${providerName}</h3>
            <p class="wallet-modal-description">Enter your existing private and public keys to link them to your avatar.</p>
            
            <div class="wallet-form-group">
                <label class="wallet-form-label">Public Key *</label>
                <input 
                    type="text" 
                    id="wallet-import-public-key" 
                    class="wallet-form-input" 
                    placeholder="Enter public key"
                    value="${state.publicKey || ''}"
                    onchange="updateWalletFormField('publicKey', this.value)"
                />
            </div>
            
            <div class="wallet-form-group">
                <label class="wallet-form-label">Private Key *</label>
                <div class="wallet-form-input-group">
                    <input 
                        type="${state.showPrivateKey ? 'text' : 'password'}" 
                        id="wallet-import-private-key" 
                        class="wallet-form-input" 
                        placeholder="Enter private key"
                        value="${state.privateKey || ''}"
                        onchange="updateWalletFormField('privateKey', this.value)"
                    />
                    <button class="wallet-form-toggle" onclick="togglePrivateKeyVisibility()">
                        ${state.showPrivateKey ? '👁️' : '👁️‍🗨️'}
                    </button>
                </div>
            </div>
            
            <div class="wallet-form-group">
                <label class="wallet-form-label">Wallet Address (Optional)</label>
                <input 
                    type="text" 
                    id="wallet-import-address" 
                    class="wallet-form-input" 
                    placeholder="Enter wallet address (optional)"
                    value="${state.walletAddress || ''}"
                    onchange="updateWalletFormField('walletAddress', this.value)"
                />
                <small class="wallet-form-help">Leave empty to use public key as address</small>
            </div>
            
            <div class="wallet-action-buttons">
                <button class="portal-btn portal-btn-primary" onclick="createWalletFromKeys()" ${state.isLoading ? 'disabled' : ''}>
                    ${state.isLoading ? 'Creating Wallet...' : 'Create Wallet'}
                </button>
            </div>
        </div>
    `;
}

/**
 * Render Generated Keys Display
 */
function renderGeneratedKeys(state) {
    return `
        <div class="wallet-generated-keys">
            <div class="wallet-key-display">
                <label class="wallet-key-label">Public Key</label>
                <div class="wallet-key-value">
                    <code>${state.publicKey}</code>
                    <button class="wallet-key-copy" onclick="copyToClipboard('${state.publicKey}', 'public')">📋</button>
                </div>
            </div>
            
            <div class="wallet-key-display">
                <label class="wallet-key-label">Private Key</label>
                <div class="wallet-key-value">
                    <code>${state.showPrivateKey ? state.privateKey : '•'.repeat(64)}</code>
                    <div class="wallet-key-actions">
                        <button class="wallet-key-copy" onclick="copyToClipboard('${state.privateKey}', 'private')">📋</button>
                        <button class="wallet-key-toggle" onclick="togglePrivateKeyVisibility()">
                            ${state.showPrivateKey ? '👁️ Hide' : '👁️ Show'}
                        </button>
                    </div>
                </div>
                <small class="wallet-key-warning">⚠️ Save this private key securely. You won't be able to see it again!</small>
            </div>
            
            ${state.walletAddress ? `
                <div class="wallet-key-display">
                    <label class="wallet-key-label">Wallet Address</label>
                    <div class="wallet-key-value">
                        <code>${state.walletAddress}</code>
                        <button class="wallet-key-copy" onclick="copyToClipboard('${state.walletAddress}', 'address')">📋</button>
                    </div>
                </div>
            ` : ''}
        </div>
    `;
}


/**
 * Attach Create Wallet Modal Listeners
 */
function attachCreateWalletModalListeners() {
    // Close on overlay click
    const modal = document.getElementById('create-wallet-modal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeCreateWalletModal();
            }
        });
    }
}

/**
 * Close Create Wallet Modal
 */
function closeCreateWalletModal() {
    const modal = document.getElementById('create-wallet-modal');
    if (modal) {
        modal.style.display = 'none';
    }
    walletState.createWalletModal = null;
}

/**
 * Select Wallet Method
 */
function selectWalletMethod(method) {
    if (!walletState.createWalletModal) {
        walletState.createWalletModal = { step: 'method', providerType: 'SolanaOASIS' };
    }
    walletState.createWalletModal.step = method;
    walletState.createWalletModal.error = null;
    updateCreateWalletModal();
}

/**
 * Go Back to Method Selection
 */
function goBackToMethodSelection() {
    if (walletState.createWalletModal) {
        walletState.createWalletModal.step = 'method';
        walletState.createWalletModal.error = null;
        updateCreateWalletModal();
    }
}

/**
 * Update Wallet Provider Type
 */
function updateWalletProviderType(providerType) {
    if (walletState.createWalletModal) {
        walletState.createWalletModal.providerType = providerType;
    }
}

/**
 * Update Wallet Form Field
 */
function updateWalletFormField(field, value) {
    if (walletState.createWalletModal) {
        walletState.createWalletModal[field] = value;
    }
}

/**
 * Toggle Private Key Visibility
 */
function togglePrivateKeyVisibility() {
    if (walletState.createWalletModal) {
        walletState.createWalletModal.showPrivateKey = !walletState.createWalletModal.showPrivateKey;
        updateCreateWalletModal();
    }
}

/**
 * Copy to Clipboard
 */
async function copyToClipboard(text, type) {
    try {
        await navigator.clipboard.writeText(text);
        // Show temporary feedback
        const buttons = document.querySelectorAll('.wallet-key-copy');
        buttons.forEach(button => {
            if (button.textContent.includes('📋')) {
                const originalText = button.textContent;
                button.textContent = '✓ Copied';
                setTimeout(() => {
                    button.textContent = originalText;
                }, 2000);
            }
        });
    } catch (error) {
        alert('Failed to copy to clipboard');
    }
}

/**
 * Update Create Wallet Modal
 */
function updateCreateWalletModal() {
    const modal = document.getElementById('create-wallet-modal');
    if (modal) {
        modal.innerHTML = renderCreateWalletModal();
        attachCreateWalletModalListeners();
    }
}

/**
 * Generate Wallet Keypair
 */
async function generateWalletKeypair() {
    if (!walletState.createWalletModal || !walletState.avatarId) {
        return;
    }

    // Check if keysAPI is available
    if (typeof keysAPI === 'undefined') {
        alert('Keys API not loaded. Please refresh the page.');
        return;
    }

    const state = walletState.createWalletModal;
    state.isLoading = true;
    state.error = null;
    updateCreateWalletModal();

    try {
        // Step 1: Register and activate provider (optional - provider might already be registered)
        // Note: zypherpunk doesn't do this, but it's good practice per the guide
        try {
            const providerResult = await keysAPI.registerAndActivateProvider(state.providerType);
            if (providerResult.isError) {
                console.warn('Provider registration/activation warning:', providerResult.message);
                // Continue anyway - provider might already be registered
            }
        } catch (providerError) {
            console.warn('Provider registration/activation failed (continuing anyway):', providerError);
            // Continue - provider might already be registered
        }

        // Step 2: Generate keypair
        const keypairResult = await keysAPI.generateKeypair(state.providerType);
        
        if (keypairResult.isError) {
            throw new Error(keypairResult.message || 'Failed to generate keypair');
        }

        if (keypairResult.result) {
            state.privateKey = keypairResult.result.privateKey || '';
            state.publicKey = keypairResult.result.publicKey || '';
            state.walletAddress = keypairResult.result.walletAddress || 
                                  keypairResult.result.walletAddressLegacy || 
                                  state.publicKey;
        }

    } catch (error) {
        state.error = error.message || 'Failed to generate keypair';
        console.error('Error generating keypair:', error);
    } finally {
        state.isLoading = false;
        updateCreateWalletModal();
    }
}

/**
 * Create Wallet for Provider (called from provider buttons)
 */
async function createWalletForProvider(providerType) {
    if (!walletState.avatarId) {
        alert('Please log in to create a wallet');
        return;
    }

    // Check if we're in a modal or need to create a status div
    let statusDiv = document.getElementById('create-wallet-status');
    const walletsContent = document.getElementById('wallets-list-content');
    
    // If no status div exists (clicked from blockchain logos), create one in the wallets list
    if (!statusDiv && walletsContent) {
        const statusContainer = document.createElement('div');
        statusContainer.id = 'create-wallet-status';
        statusContainer.style.cssText = `
            margin: 1rem 0;
            padding: 1rem;
            background: rgba(0, 0, 0, 0.4);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 0.5rem;
        `;
        walletsContent.insertBefore(statusContainer, walletsContent.firstChild);
        statusDiv = statusContainer;
    }
    
    if (!statusDiv) {
        // Fallback: open the modal
        showCreateWalletModal();
        // Wait a bit for modal to render, then call again
        setTimeout(() => {
            const modalStatusDiv = document.getElementById('create-wallet-status');
            if (modalStatusDiv) {
                createWalletForProviderInternal(providerType, modalStatusDiv);
            }
        }, 100);
        return;
    }
    
    createWalletForProviderInternal(providerType, statusDiv);
}

/**
 * Internal function to create wallet for provider
 */
async function createWalletForProviderInternal(providerType, statusDiv) {

    const providers = providerType === 'ALL' 
        ? ['BaseOASIS', 'SolanaOASIS', 'PolygonOASIS', 'ArbitrumOASIS', 'EthereumOASIS']
        : [providerType];
    
    let successCount = 0;
    let errorCount = 0;
    const results = [];

    statusDiv.innerHTML = '<p style="color: var(--text-secondary);">Creating wallet(s)...</p>';

    for (const provider of providers) {
        try {
            statusDiv.innerHTML = `<p style="color: var(--text-secondary);">Creating ${getProviderDisplayName(provider)} wallet...</p>`;

            // Step 1: Register and activate provider
            const providerNums = {
                'SolanaOASIS': 3,
                'BaseOASIS': 6,
                'PolygonOASIS': 8,
                'ArbitrumOASIS': 4,
                'EthereumOASIS': 1,
                'RootstockOASIS': 25,
                'MonadOASIS': 42
            };
            const providerNum = providerNums[provider] || 3;

            try {
                await keysAPI.registerProvider(providerNum);
                await new Promise(resolve => setTimeout(resolve, 500));
                await keysAPI.activateProvider(providerNum);
            } catch (providerError) {
                console.warn(`Provider registration/activation warning for ${provider}:`, providerError);
                // Continue anyway - provider might already be registered
            }

            // Step 2: Generate keypair
            const keypairResult = await keysAPI.generateKeypair(provider);
            
            if (keypairResult.isError || !keypairResult.result) {
                throw new Error(keypairResult.message || `Failed to generate keypair for ${provider}`);
            }

            const { privateKey, publicKey, walletAddress } = keypairResult.result;
            const finalWalletAddress = walletAddress || keypairResult.result.walletAddressLegacy || publicKey;

            // Step 3: Link keys (this handles the correct order: public first, then private)
            const linkResult = await keysAPI.linkKeys({
                avatarId: walletState.avatarId,
                providerType: provider,
                privateKey: privateKey,
                publicKey: publicKey,
                walletAddress: finalWalletAddress
            });

            if (linkResult.isError) {
                throw new Error(linkResult.message || `Failed to link keys for ${provider}`);
            }

            successCount++;
            results.push({ provider, success: true, walletId: linkResult.result?.walletId });

        } catch (error) {
            errorCount++;
            results.push({ provider, success: false, error: error.message });
            console.error(`Error creating ${provider} wallet:`, error);
        }
    }

    // Show results
    const isInModal = document.getElementById('create-wallet-modal') !== null;
    
    if (successCount > 0) {
        statusDiv.innerHTML = `
            <div style="color: #4ade80; margin-bottom: 0.5rem;">
                ✅ Successfully created ${successCount} wallet(s)!
            </div>
            ${errorCount > 0 ? `<div style="color: #ff4444; font-size: 0.875rem;">⚠️ ${errorCount} wallet(s) failed to create</div>` : ''}
            <button 
                class="portal-btn portal-btn-primary" 
                onclick="${isInModal ? 'closeCreateWalletModal(); ' : ''}loadWallets();"
                style="margin-top: 1rem; width: 100%;"
            >
                ${isInModal ? 'Close & ' : ''}Refresh
            </button>
        `;
        
        // Auto-refresh wallets after a short delay
        setTimeout(() => {
            loadWallets();
        }, 1000);
    } else {
        statusDiv.innerHTML = `
            <div style="color: #ff4444; margin-bottom: 0.5rem;">
                ❌ Failed to create wallet(s)
            </div>
            <div style="font-size: 0.875rem; color: var(--text-secondary);">
                ${results.map(r => `${getProviderDisplayName(r.provider)}: ${r.error || 'Unknown error'}`).join('<br>')}
            </div>
            <button 
                class="portal-btn portal-btn-secondary" 
                onclick="document.getElementById('create-wallet-status').innerHTML = '';"
                style="margin-top: 1rem; width: 100%;"
            >
                Try Again
            </button>
        `;
    }
}

/**
 * Create Wallet From Keys
 */
async function createWalletFromKeys() {
    if (!walletState.createWalletModal || !walletState.avatarId) {
        return;
    }

    // Check if keysAPI is available
    if (typeof keysAPI === 'undefined') {
        alert('Keys API not loaded. Please refresh the page.');
        return;
    }

    const state = walletState.createWalletModal;
    
    // Validate required fields
    if (!state.publicKey || !state.publicKey.trim()) {
        state.error = 'Public key is required';
        updateCreateWalletModal();
        return;
    }

    if (!state.privateKey || !state.privateKey.trim()) {
        state.error = 'Private key is required';
        updateCreateWalletModal();
        return;
    }

    state.isLoading = true;
    state.error = null;
    updateCreateWalletModal();

    try {
        // Step 1: Register and activate provider (optional - provider might already be registered)
        // Note: zypherpunk doesn't do this, but it's good practice per the guide
        try {
            const providerResult = await keysAPI.registerAndActivateProvider(state.providerType);
            if (providerResult.isError) {
                console.warn('Provider registration/activation warning:', providerResult.message);
                // Continue anyway - provider might already be registered
            }
        } catch (providerError) {
            console.warn('Provider registration/activation failed (continuing anyway):', providerError);
            // Continue - provider might already be registered
        }

        // Step 2: Link keys (this handles the correct order: public first for Solana/EVM, then private)
        const linkResult = await keysAPI.linkKeys({
            avatarId: walletState.avatarId,
            providerType: state.providerType,
            privateKey: state.privateKey.trim(),
            publicKey: state.publicKey.trim(),
            walletAddress: state.walletAddress.trim() || undefined
        });

        if (linkResult.isError) {
            throw new Error(linkResult.message || 'Failed to create wallet');
        }

        // Success!
        alert('Wallet created successfully!');
        closeCreateWalletModal();
        await loadWallets();

    } catch (error) {
        state.error = error.message || 'Failed to create wallet';
        console.error('Error creating wallet:', error);
    } finally {
        state.isLoading = false;
        updateCreateWalletModal();
    }
}

/**
 * Create Wallet (Legacy method - kept for backward compatibility)
 * @deprecated Use showCreateWalletModal() instead
 */
async function createWallet(providerType, name, description = '') {
    // Redirect to new modal-based wallet creation
    showCreateWalletModal();
}

/**
 * Show Import Wallet Modal
 */
function showImportWalletModal() {
    const keyType = prompt('Import type:\n1. Private Key\n2. Public Key\n\nEnter 1 or 2:');
    if (!keyType) return;

    const key = prompt('Enter the key:');
    if (!key) return;

    const providerType = prompt('Enter provider type (e.g., Ethereum, Solana):');
    if (!providerType) return;

    importWallet(keyType === '1' ? 'private' : 'public', key, providerType);
}

/**
 * Import Wallet
 */
async function importWallet(keyType, key, providerType) {
    if (!walletState.avatarId) {
        alert('Please log in to import a wallet');
        return;
    }

    try {
        const endpoint = keyType === 'private' 
            ? `avatar/${walletState.avatarId}/import/private-key`
            : `avatar/${walletState.avatarId}/import/public-key`;

        const providerTypeEnum = providerType.toUpperCase().replace(/\s+/g, '');

        const response = await fetch(`${walletState.baseUrl}/api/wallet/${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${walletState.authToken}`
            },
            body: JSON.stringify({
                key: key,
                providerToImportTo: providerTypeEnum
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: `HTTP ${response.status}` }));
            throw new Error(errorData.message || errorData.error || `Failed to import wallet: ${response.status}`);
        }

        const result = await response.json();
        if (result.isError) {
            throw new Error(result.message || 'Failed to import wallet');
        }

        alert('Wallet imported successfully!');
        await loadWallets();

    } catch (error) {
        console.error('Error importing wallet:', error);
        alert(`Error importing wallet: ${error.message}`);
    }
}

/**
 * Send Token
 */
async function sendToken(walletId, providerType) {
    // Find the wallet to get its address
    const wallet = findWalletById(walletId, providerType);
    if (!wallet) {
        alert('Wallet not found');
        return;
    }

    const fromAddress = wallet.address || wallet.publicKey;
    if (!fromAddress) {
        alert('Wallet address not found');
        return;
    }

    const toAddress = prompt('Enter recipient address:');
    if (!toAddress) return;

    const amount = prompt('Enter amount:');
    if (!amount || isNaN(parseFloat(amount))) {
        alert('Invalid amount');
        return;
    }

    const memoText = prompt('Enter memo (optional):') || '';

    try {
        // Map provider type string to ProviderType enum value
        // The API should accept the provider type as a string or number
        const providerTypeValue = providerType; // Send as-is, API should handle conversion

        const response = await fetch(`${walletState.baseUrl}/api/wallet/send_token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${walletState.authToken}`
            },
            body: JSON.stringify({
                fromWalletAddress: fromAddress,
                toWalletAddress: toAddress,
                amount: parseFloat(amount),
                memoText: memoText,
                fromProvider: providerTypeValue,
                toProvider: providerTypeValue
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: `HTTP ${response.status}` }));
            throw new Error(errorData.message || errorData.error || `Failed to send token: ${response.status}`);
        }

        const result = await response.json();
        if (result.isError) {
            throw new Error(result.message || 'Failed to send token');
        }

        alert('Token sent successfully!');
        await loadWallets();
        if (walletState.selectedWallet) {
            await loadWalletDetails(walletState.selectedWallet.walletId, walletState.selectedWallet.providerType);
        }

    } catch (error) {
        console.error('Error sending token:', error);
        alert(`Error sending token: ${error.message}`);
    }
}

/**
 * Refresh Wallets
 */
async function refreshWallets() {
    await loadWallets();
    await loadPortfolioValue();
}

/**
 * Format Balance
 */
function formatBalance(balance) {
    if (!balance || balance === '0') return '0';
    const num = parseFloat(balance);
    if (isNaN(num)) return balance;
    return num.toLocaleString('en-US', { maximumFractionDigits: 6 });
}

/**
 * Format Number
 */
function formatNumber(num) {
    if (!num) return '0';
    const n = parseFloat(num);
    if (isNaN(n)) return num.toString();
    return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Format Date
 */
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    try {
        const date = new Date(dateString);
        return date.toLocaleString();
    } catch (e) {
        return dateString;
    }
}

// Expose wallet-specific functions to window
if (typeof window !== 'undefined') {
    // Store the wallet version with a specific name
    window.showCreateWalletModalForWallet = showCreateWalletModalForWallet;
    window.createWalletForProvider = createWalletForProvider;
    window.closeCreateWalletModal = closeCreateWalletModal;
    
    // Create a smart wrapper that checks if agentId is provided
    // If no agentId, use wallet version; if agentId provided, use agents version
    const walletShowCreateWalletModal = showCreateWalletModalForWallet;
    window.showCreateWalletModal = function(agentId) {
        // If called without agentId (or undefined/null), use wallet version
        if (!agentId || agentId === 'undefined' || agentId === 'null' || agentId === undefined) {
            return walletShowCreateWalletModal();
        }
        // If agentId is provided, check if agents dashboard version exists
        // This will be set by agents-dashboard.js when it loads
        if (typeof window.showCreateWalletModalForAgent === 'function') {
            return window.showCreateWalletModalForAgent(agentId);
        }
        // Fallback: if agents version doesn't exist yet, use wallet version
        console.warn('showCreateWalletModal called with agentId but agents version not loaded, using wallet version');
        return walletShowCreateWalletModal();
    };
}

// Initialize when tab is switched
if (typeof switchTab === 'function') {
    const originalSwitchTab = switchTab;
    window.switchTab = function(tab) {
        originalSwitchTab(tab);
        if (tab === 'wallets') {
            initWalletModule();
        }
    };
} else {
    // Fallback: initialize on page load if wallets tab is active
    document.addEventListener('DOMContentLoaded', () => {
        const walletsTab = document.getElementById('tab-wallets');
        if (walletsTab && walletsTab.style.display !== 'none') {
            initWalletModule();
        }
    });
}

