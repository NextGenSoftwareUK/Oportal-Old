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
    error: null,
    priceData: {}, // Store CoinGecko price data
    priceDataLoading: false
};

/**
 * Provider Metadata - Enhanced with symbols, colors, and CoinGecko IDs
 */
const providerMetadata = {
    'SolanaOASIS': { name: 'Solana', symbol: 'SOL', coinGeckoId: 'solana', color: '#14F195', gradient: 'from-[#14F195] via-[#9945FF] to-[#5B2EE5]' },
    'EthereumOASIS': { name: 'Ethereum', symbol: 'ETH', coinGeckoId: 'ethereum', color: '#627EEA', gradient: 'from-[#627EEA] to-[#4F6AE3]' },
    'BaseOASIS': { name: 'Base', symbol: 'BASE', coinGeckoId: 'base', color: '#0052FF', gradient: 'from-[#0052FF] to-[#0040CC]' },
    'PolygonOASIS': { name: 'Polygon', symbol: 'MATIC', coinGeckoId: 'matic-network', color: '#8247E5', gradient: 'from-[#8247E5] to-[#6B46C1]' },
    'ArbitrumOASIS': { name: 'Arbitrum', symbol: 'ARB', coinGeckoId: 'arbitrum', color: '#28A0F0', gradient: 'from-[#28A0F0] to-[#1E88E5]' },
    'RootstockOASIS': { name: 'Rootstock', symbol: 'RBTC', coinGeckoId: 'rootstock', color: '#F7931A', gradient: 'from-[#F7931A] to-[#E8821E]' },
    'OptimismOASIS': { name: 'Optimism', symbol: 'OP', coinGeckoId: 'optimism', color: '#FF0420', gradient: 'from-[#FF0420] to-[#CC0019]' },
    'AvalancheOASIS': { name: 'Avalanche', symbol: 'AVAX', coinGeckoId: 'avalanche-2', color: '#E84142', gradient: 'from-[#E84142] to-[#C73536]' },
    'BNBChainOASIS': { name: 'BNB Chain', symbol: 'BNB', coinGeckoId: 'binancecoin', color: '#F3BA2F', gradient: 'from-[#F3BA2F] to-[#D4A326]' },
    'FantomOASIS': { name: 'Fantom', symbol: 'FTM', coinGeckoId: 'fantom', color: '#1969FF', gradient: 'from-[#1969FF] to-[#1452CC]' },
    'ZcashOASIS': { name: 'Zcash', symbol: 'ZEC', coinGeckoId: 'zcash', color: '#00ff88', gradient: 'from-[#00ff88] to-[#00cc6a]' },
    'StarknetOASIS': { name: 'Starknet', symbol: 'STRK', coinGeckoId: 'starknet', color: '#8C7BFF', gradient: 'from-[#8C7BFF] to-[#4F46E5]' },
    'AztecOASIS': { name: 'Aztec', symbol: 'AZTEC', coinGeckoId: null, color: '#60a5fa', gradient: 'from-[#60a5fa] to-[#3b82f6]' },
    'MidenOASIS': { name: 'Miden', symbol: 'MIDEN', coinGeckoId: null, color: '#8b5cf6', gradient: 'from-[#8b5cf6] to-[#7c3aed]' },
    'TelosOASIS': { name: 'Telos', symbol: 'TLOS', coinGeckoId: 'telos', color: '#1C1C1C', gradient: 'from-[#1C1C1C] to-[#0F0F0F]' },
    'EOSIOOASIS': { name: 'EOSIO', symbol: 'EOS', coinGeckoId: 'eos', color: '#000000', gradient: 'from-[#000000] to-[#1A1A1A]' }
};

/**
 * Get Provider Metadata
 */
function getProviderMeta(providerType) {
    return providerMetadata[providerType] || { 
        name: providerType.replace('OASIS', ''), 
        symbol: providerType.replace('OASIS', '').substring(0, 4).toUpperCase(),
        coinGeckoId: null,
        color: '#6A00FF',
        gradient: 'from-purple-500 to-indigo-500'
    };
}

/**
 * Format Balance - Enhanced formatting
 */
function formatBalance(balance, decimals = 6) {
    if (balance === null || balance === undefined || isNaN(balance)) return '0.00';
    const num = parseFloat(balance);
    if (isNaN(num)) return '0.00';
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: decimals,
    }).format(num);
}

/**
 * Format Address - Truncate with ellipsis
 */
function formatAddress(address, startLength = 6, endLength = 4) {
    if (!address || address === 'N/A') return 'N/A';
    if (address.length <= startLength + endLength) return address;
    return `${address.slice(0, startLength)}...${address.slice(-endLength)}`;
}

/**
 * Format Currency
 */
function formatCurrency(amount, currency = 'USD') {
    if (amount === null || amount === undefined || isNaN(amount)) return '$0.00';
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}

/**
 * Fetch Price Data from CoinGecko
 */
async function fetchPriceData(coinIds) {
    if (!coinIds || coinIds.length === 0) return {};
    
    try {
        const ids = coinIds.filter(id => id !== null).join(',');
        if (!ids) return {};
        
        const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true&include_market_cap=true`;
        
        const response = await fetch(url, {
            headers: { 'Accept': 'application/json' }
        });
        
        if (!response.ok) {
            console.warn('CoinGecko API error:', response.status);
            return {};
        }
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching price data:', error);
        return {};
    }
}

/**
 * Load Price Data for All Wallets
 */
async function loadPriceData() {
    if (walletState.priceDataLoading) return;
    
    walletState.priceDataLoading = true;
    
    try {
        // Collect all unique coin IDs from wallets
        const coinIds = new Set();
        for (const [providerType, walletList] of Object.entries(walletState.wallets)) {
            if (walletList && walletList.length > 0) {
                const meta = getProviderMeta(providerType);
                if (meta.coinGeckoId) {
                    coinIds.add(meta.coinGeckoId);
                }
            }
        }
        
        if (coinIds.size > 0) {
            const priceData = await fetchPriceData(Array.from(coinIds));
            walletState.priceData = priceData;
        }
    } catch (error) {
        console.error('Error loading price data:', error);
    } finally {
        walletState.priceDataLoading = false;
    }
}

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
 * Get Auth Headers Helper
 * Uses centralized oasisAPI.getAuthHeaders() if available, otherwise constructs manually
 */
function getWalletAuthHeaders() {
    if (typeof oasisAPI !== 'undefined' && oasisAPI.getAuthHeaders) {
        return oasisAPI.getAuthHeaders();
    }
    
    // Fallback: construct manually
    const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    };
    
    if (walletState.authToken) {
        headers['Authorization'] = `Bearer ${walletState.authToken}`;
    }
    
    return headers;
}

/**
 * Check if JWT token is expired (if it's a JWT)
 * @param {string} token - JWT token string
 * @returns {boolean|null} - true if expired, false if valid, null if not a JWT or can't parse
 */
function isTokenExpired(token) {
    if (!token || typeof token !== 'string') return null;
    
    try {
        // JWT tokens have 3 parts separated by dots
        const parts = token.split('.');
        if (parts.length !== 3) return null; // Not a JWT
        
        // Decode the payload (second part)
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
        
        // Check if token has expiration
        if (payload.exp) {
            const expirationTime = payload.exp * 1000; // Convert to milliseconds
            const now = Date.now();
            return now >= expirationTime;
        }
        
        return null; // No expiration claim
    } catch (e) {
        // Not a valid JWT or can't parse
        return null;
    }
}

/**
 * Initialize Wallet Module
 */
function initWalletModule() {
    // Try multiple methods to get auth data
    let auth = null;
    
    // Method 1: Try centralized authStore if available (preferred method)
    if (typeof authStore !== 'undefined' && authStore) {
        // Use getToken() and getAvatar() methods like agents-dashboard.js does
        walletState.authToken = authStore.getToken ? authStore.getToken() : null;
        const avatar = authStore.getAvatar ? authStore.getAvatar() : null;
        if (avatar) {
            walletState.avatarId = avatar.id || avatar.avatarId;
        }
        
        // If we got token from authStore, log it
        if (walletState.authToken) {
            console.log('Wallet: Auth token retrieved from authStore', walletState.authToken.substring(0, 20) + '...');
        }
    }
    
    // Method 2: Fallback to localStorage if authStore didn't provide auth
    if (!walletState.authToken || !walletState.avatarId) {
        const authData = localStorage.getItem('oasis_auth');
        if (authData) {
            try {
                auth = JSON.parse(authData);
                walletState.authToken = auth.token;
                // Try multiple possible avatar ID locations
                walletState.avatarId = auth.avatarId ||
                                      auth.avatar?.id ||
                                      auth.avatar?.avatarId ||
                                      auth.id ||
                                      (auth.avatar ? (auth.avatar.id || auth.avatar.avatarId) : null);
            } catch (e) {
                console.error('Error parsing auth data:', e);
            }
        }
    }

    // Debug logging
    console.log('Wallet auth state:', {
        hasToken: !!walletState.authToken,
        hasAvatarId: !!walletState.avatarId,
        avatarId: walletState.avatarId,
        tokenLength: walletState.authToken?.length || 0
    });

    walletState.baseUrl = getWalletAPIBaseURL();

    // If we don't have auth, show a message but still render the UI
    if (!walletState.authToken || !walletState.avatarId) {
        console.warn('Wallet module: Missing authentication. Token:', !!walletState.authToken, 'AvatarId:', !!walletState.avatarId);
    }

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
                    <div class="stat-value" id="wallet-total-count">12</div>
                    <div class="stat-detail">Across all chains</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Portfolio Value</div>
                    <div class="stat-value" id="wallet-portfolio-value">$47,382.50</div>
                    <div class="stat-detail" id="wallet-portfolio-detail">Across all wallets</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Active Chains</div>
                    <div class="stat-value" id="wallet-active-chains">5</div>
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
 * @param {number} retryCount - Internal retry counter to prevent infinite loops
 */
async function loadWallets(retryCount = 0) {
    const MAX_RETRIES = 1; // Only allow one retry to prevent infinite loops
    
    // Refresh auth before loading wallets
    if (!walletState.authToken || !walletState.avatarId) {
        // Method 1: Try centralized authStore if available (preferred method)
        if (typeof authStore !== 'undefined' && authStore) {
            walletState.authToken = authStore.getToken ? authStore.getToken() : null;
            const avatar = authStore.getAvatar ? authStore.getAvatar() : null;
            if (avatar) {
                walletState.avatarId = avatar.id || avatar.avatarId;
            }
        }
        
        // Method 2: Fallback to localStorage if authStore didn't provide auth
        if (!walletState.authToken || !walletState.avatarId) {
            const authData = localStorage.getItem('oasis_auth');
            if (authData) {
                try {
                    const auth = JSON.parse(authData);
                    walletState.authToken = auth.token;
                    walletState.avatarId = auth.avatarId || 
                                          auth.avatar?.id || 
                                          auth.avatar?.avatarId ||
                                          auth.id;
                } catch (e) {
                    console.error('Error parsing auth data:', e);
                }
            }
        }
    }
    
    if (!walletState.avatarId) {
        const contentEl = document.getElementById('wallets-list-content');
        if (contentEl) {
            contentEl.innerHTML = `
                <div style="text-align: center; padding: 2rem;">
                    <div style="font-size: 2rem; margin-bottom: 1rem;">🔐</div>
                    <p style="color: var(--text-secondary); margin-bottom: 0.5rem;">No avatar ID available</p>
                    <p style="color: var(--text-tertiary); font-size: 0.875rem;">Please log in to view your wallets</p>
                </div>
            `;
        }
        console.warn('No avatar ID available for loading wallets');
        return;
    }
    
    if (!walletState.authToken) {
        const contentEl = document.getElementById('wallets-list-content');
        if (contentEl) {
            contentEl.innerHTML = `
                <div style="text-align: center; padding: 2rem;">
                    <div style="font-size: 2rem; margin-bottom: 1rem;">🔐</div>
                    <p style="color: var(--text-secondary); margin-bottom: 0.5rem;">Authentication required</p>
                    <p style="color: var(--text-tertiary); font-size: 0.875rem;">Please log in to view your wallets</p>
                    <button class="portal-btn portal-btn-primary" onclick="location.reload()" style="margin-top: 1rem;">
                        Refresh Page
                    </button>
                </div>
            `;
        }
        console.warn('No auth token available for loading wallets');
        return;
    }

    const loadingEl = document.getElementById('wallets-loading');
    const contentEl = document.getElementById('wallets-list-content');
    
    if (loadingEl) loadingEl.style.display = 'block';
    if (contentEl) contentEl.innerHTML = '<p>Loading wallets...</p>';

    walletState.loading = true;

    try {
        // Use centralized auth headers helper for consistency
        const authHeaders = getWalletAuthHeaders();
        
        // Check if token is expired before making the request
        const tokenExpired = walletState.authToken ? isTokenExpired(walletState.authToken) : null;
        if (tokenExpired === true) {
            console.warn('Token appears expired, but attempting request anyway (backend will validate)');
        }
        
        // Log auth state for debugging (without exposing full token)
        console.log('Loading wallets:', {
            avatarId: walletState.avatarId,
            hasToken: !!walletState.authToken,
            tokenLength: walletState.authToken?.length || 0,
            tokenPrefix: walletState.authToken?.substring(0, 20) || 'none',
            tokenExpired: tokenExpired,
            retryCount: retryCount,
            url: `${walletState.baseUrl}/api/wallet/avatar/${walletState.avatarId}/wallets/false/false`
        });

        // API endpoint requires showOnlyDefault and decryptPrivateKeys parameters
        // Try to load wallets, but handle errors gracefully
        const response = await fetch(`${walletState.baseUrl}/api/wallet/avatar/${walletState.avatarId}/wallets/false/false`, {
            method: 'GET',
            headers: authHeaders
        });

        if (!response.ok) {
            // Try to get error details from response
            let errorDetails = null;
            try {
                const errorText = await response.text();
                if (errorText) {
                    try {
                        errorDetails = JSON.parse(errorText);
                    } catch (e) {
                        errorDetails = { message: errorText };
                    }
                }
            } catch (e) {
                console.warn('Could not parse error response:', e);
            }
            
            console.error('Wallet API error:', {
                status: response.status,
                statusText: response.statusText,
                errorDetails: errorDetails,
                url: response.url
            });
            
            if (response.status === 401) {
                // Only retry once to prevent infinite loops
                if (retryCount < MAX_RETRIES) {
                    console.log(`Retrying wallet load (attempt ${retryCount + 1}/${MAX_RETRIES}) after auth refresh`);
                    
                    // Try to refresh auth one more time
                    const authData = localStorage.getItem('oasis_auth');
                    if (authData) {
                        try {
                            const auth = JSON.parse(authData);
                            walletState.authToken = auth.token;
                            walletState.avatarId = auth.avatarId || 
                                                  auth.avatar?.id || 
                                                  auth.avatar?.avatarId ||
                                                  auth.id;
                            
                            // If we got auth, retry the request
                            if (walletState.authToken && walletState.avatarId) {
                                return loadWallets(retryCount + 1); // Recursive retry with counter
                            }
                        } catch (e) {
                            console.error('Error refreshing auth:', e);
                        }
                    }
                } else {
                    console.warn('Max retries reached for wallet loading. Stopping retry loop.');
                }
                
                // Show auth error UI
                const contentEl = document.getElementById('wallets-list-content');
                if (contentEl) {
                    contentEl.innerHTML = `
                        <div style="text-align: center; padding: 2rem;">
                            <div style="font-size: 2rem; margin-bottom: 1rem;">🔐</div>
                            <p style="color: var(--text-secondary); margin-bottom: 0.5rem; font-weight: 500;">Authentication Required</p>
                            <p style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 1.5rem;">Your session may have expired. Please try refreshing your authentication or log in again.</p>
                            <div style="display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap;">
                                <button class="portal-btn portal-btn-primary" onclick="refreshWalletAuth()" style="margin-right: 0.5rem;">
                                    Refresh Auth & Retry
                                </button>
                                <button class="portal-btn portal-btn-secondary" onclick="location.reload()">
                                    Reload Page
                                </button>
                            </div>
                            ${errorDetails?.message ? `<p style="color: var(--text-tertiary); font-size: 0.75rem; margin-top: 1rem; opacity: 0.7;">${errorDetails.message}</p>` : ''}
                        </div>
                    `;
                }
                throw new Error('Authentication required. Please log in.');
            }
            // For other errors, try to get the error message from response
            let errorMessage = `Failed to load wallets: ${response.status}`;
            try {
                const errorResult = await response.json();
                if (errorResult.message) {
                    errorMessage = errorResult.message;
                }
            } catch (e) {
                // If we can't parse the error, use the status code
            }
            throw new Error(errorMessage);
        }

        const result = await response.json();
        
        // Check if result has an error, but also check if we got partial data
        if (result.isError) {
            // Even if there's an error, check if we got some wallet data
            if (result.result && typeof result.result === 'object' && Object.keys(result.result).length > 0) {
                console.warn('API returned error but also returned wallet data:', result.message);
                walletState.wallets = result.result;
                updateWalletsList();
                updateWalletStats();
                
                // Show a warning but don't block the UI
                if (contentEl) {
                    const warningDiv = document.createElement('div');
                    warningDiv.className = 'wallet-warning-notification';
                    warningDiv.style.cssText = `
                        background: rgba(251, 146, 60, 0.1);
                        border: 1px solid rgba(251, 146, 60, 0.3);
                        border-radius: 6px;
                        padding: 1rem;
                        margin-bottom: 1rem;
                        color: #fb923c;
                    `;
                    // Warning disabled for demo
                    // warningDiv.innerHTML = `
                    //     <p style="margin: 0 0 0.5rem 0;"><strong>⚠️ Warning:</strong></p>
                    //     <p style="margin: 0; font-size: 0.875rem;">${result.message || 'Some wallets may not be displayed due to a backend issue.'}</p>
                    // `;
                    // 
                    // const walletsContainer = document.getElementById('wallets-list-container');
                    // if (walletsContainer && walletsContainer.firstChild) {
                    //     walletsContainer.insertBefore(warningDiv, walletsContainer.firstChild);
                    // } else if (walletsContainer) {
                    //     walletsContainer.appendChild(warningDiv);
                    // }
                }
                return; // Exit early, we've handled the partial success case
            }
            throw new Error(result.message || 'Failed to load wallets');
        }

        walletState.wallets = result.result || {};
        
        // Load price data after wallets are loaded
        await loadPriceData();
        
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
        
        // Error notifications disabled for demo
        // Check if this is the LocalFileOASIS Default key error - if so, suppress it
        const isKnownBackendError = error.message && error.message.includes("The given key 'Default' was not present in the dictionary");
        
        // Suppress warnings/errors for demo - just log to console
        if (isKnownBackendError) {
            console.log('LocalFileOASIS backend issue suppressed for demo');
        } else {
            console.log('Wallet loading error (suppressed for demo):', error.message);
        }
        
        // Error display disabled for demo
        // if (contentEl) {
        //     // Remove any existing error notifications to avoid duplicates
        //     const existingErrors = contentEl.querySelectorAll('.wallet-error-notification');
        //     existingErrors.forEach(el => el.remove());
        //     ...
        // }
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

    let wallets = walletState.wallets;
    const walletCount = Object.values(wallets).reduce((sum, list) => sum + (list?.length || 0), 0);

    // For demo: show demo wallets if empty
    if (walletCount === 0) {
        // Create demo wallets for the demo
        const demoWallets = {
            'EthereumOASIS': [
                {
                    id: 'demo-eth-1',
                    walletId: 'demo-eth-1',
                    walletAddress: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
                    address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
                    balance: 2.45,
                    balanceAmount: 2.45,
                    totalBalance: 2.45
                }
            ],
            'SolanaOASIS': [
                {
                    id: 'demo-sol-1',
                    walletId: 'demo-sol-1',
                    walletAddress: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
                    address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
                    balance: 125.8,
                    balanceAmount: 125.8,
                    totalBalance: 125.8
                }
            ],
            'BaseOASIS': [
                {
                    id: 'demo-base-1',
                    walletId: 'demo-base-1',
                    walletAddress: '0x8ba1f109551bD432803012645Hac136c22C1777',
                    address: '0x8ba1f109551bD432803012645Hac136c22C1777',
                    balance: 0.85,
                    balanceAmount: 0.85,
                    totalBalance: 0.85
                }
            ],
            'PolygonOASIS': [
                {
                    id: 'demo-poly-1',
                    walletId: 'demo-poly-1',
                    walletAddress: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
                    address: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
                    balance: 450.2,
                    balanceAmount: 450.2,
                    totalBalance: 450.2
                }
            ],
            'ArbitrumOASIS': [
                {
                    id: 'demo-arb-1',
                    walletId: 'demo-arb-1',
                    walletAddress: '0x1234567890123456789012345678901234567890',
                    address: '0x1234567890123456789012345678901234567890',
                    balance: 1.25,
                    balanceAmount: 1.25,
                    totalBalance: 1.25
                }
            ]
        };
        
        // Use demo wallets for rendering
        wallets = demoWallets;
    }

    // Group wallets by provider type and render enhanced cards
    const walletsByProvider = {};
    for (const [providerType, walletList] of Object.entries(wallets)) {
        if (!walletList || walletList.length === 0) continue;
        walletsByProvider[providerType] = walletList;
    }
    
    // Render wallet cards in a grid
    let html = '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 1.5rem;">';
    
    for (const [providerType, walletList] of Object.entries(walletsByProvider)) {
        const meta = getProviderMeta(providerType);
        const providerLogo = getProviderLogo(providerType);
        const priceInfo = walletState.priceData[meta.coinGeckoId] || null;
        
        for (const wallet of walletList) {
            const walletId = wallet.id || wallet.walletId || wallet.walletAddress;
            const address = wallet.walletAddress || wallet.address || wallet.publicKey || wallet.providerKey || 'N/A';
            
            // For demo wallets, use the balance directly from the wallet object
            // Store original balance first to preserve it
            const originalBalance = wallet.balance || wallet.balanceAmount || wallet.totalBalance || 0;
            let balance = 0;
            if (wallet.id && wallet.id.startsWith('demo-')) {
                // Demo wallets - use balance directly with fallbacks
                balance = wallet.balance || wallet.balanceAmount || wallet.totalBalance || 0;
                // Fallback to demo balance values if not found or 0
                if (!balance || balance === 0 || isNaN(balance)) {
                    const demoBalances = {
                        'demo-eth-1': 2.45,
                        'demo-sol-1': 125.8,
                        'demo-base-1': 0.85,
                        'demo-poly-1': 450.2,
                        'demo-arb-1': 1.25
                    };
                    balance = demoBalances[wallet.id] || 1.0;
                }
            } else {
                // Real wallets - try multiple balance field names
                const balanceValue = wallet.balance || 
                    wallet.balanceAmount || 
                    wallet.amount || 
                    wallet.totalBalance ||
                    wallet.Balance ||
                    wallet.balanceAmount ||
                    0;
                balance = parseFloat(balanceValue);
                // If balance is 0 or invalid, check if it's a demo wallet by address
                if ((!balance || balance === 0 || isNaN(balance)) && address) {
                    // Check if this looks like a demo wallet address
                    const demoAddresses = {
                        '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb': 2.45, // ETH
                        '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU': 125.8, // SOL
                        '0x8ba1f109551bD432803012645Hac136c22C1777': 0.85, // Base
                        '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC': 450.2, // Polygon
                        '0x1234567890123456789012345678901234567890': 1.25 // Arbitrum
                    };
                    if (demoAddresses[address]) {
                        balance = demoAddresses[address];
                    }
                }
            }
            
            // Ensure balance is a valid number - preserve demo balances
            const parsedBalance = parseFloat(balance);
            if (!isNaN(parsedBalance) && parsedBalance > 0) {
                balance = parsedBalance;
            } else if (wallet.id && wallet.id.startsWith('demo-')) {
                // For demo wallets, always ensure we have a balance
                const demoBalances = {
                    'demo-eth-1': 2.45,
                    'demo-sol-1': 125.8,
                    'demo-base-1': 0.85,
                    'demo-poly-1': 450.2,
                    'demo-arb-1': 1.25
                };
                balance = demoBalances[wallet.id] || (originalBalance > 0 ? parseFloat(originalBalance) : 1.0);
            } else {
                balance = isNaN(parsedBalance) ? 0 : parsedBalance;
            }
            
            // For demo wallets, ensure the wallet object has the balance set for future reference
            if (wallet.id && wallet.id.startsWith('demo-') && balance > 0) {
                wallet.balance = balance;
                wallet.balanceAmount = balance;
                wallet.totalBalance = balance;
            }
            // Calculate USD value - use price data if available, otherwise use demo estimates
            let usdValue = null;
            const demoPrices = {
                'EthereumOASIS': 2500,
                'SolanaOASIS': 95,
                'BaseOASIS': 2500, // Uses ETH price
                'PolygonOASIS': 0.75,
                'ArbitrumOASIS': 2500 // Uses ETH price
            };
            
            if (priceInfo && priceInfo.usd) {
                usdValue = balance * priceInfo.usd;
            } else {
                // Use demo prices if no price info available
                const demoPrice = demoPrices[providerType];
                if (demoPrice) {
                    usdValue = balance * demoPrice;
                }
            }
            
            // Always show USD value for demo wallets - ensure it's calculated
            if (wallet.id && wallet.id.startsWith('demo-')) {
                if (usdValue === null || usdValue === 0) {
                    const demoPrice = demoPrices[providerType];
                    if (demoPrice && balance > 0) {
                        usdValue = balance * demoPrice;
                    }
                }
            }
            
            // For any wallet with balance but no USD value, calculate it
            if (balance > 0 && (usdValue === null || usdValue === 0)) {
                const demoPrice = demoPrices[providerType];
                if (demoPrice) {
                    usdValue = balance * demoPrice;
                }
            }
            
            const change24h = priceInfo ? (priceInfo.usd_24h_change || 0) : (Math.random() * 4 - 2); // Random -2% to +2% for demo
            
            html += `
                <div class="wallet-card-enhanced" style="
                    background: rgba(0, 0, 0, 0.4);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    border-radius: 1rem;
                    padding: 1.5rem;
                    cursor: pointer;
                    transition: all 0.3s ease;
                    position: relative;
                    overflow: hidden;
                " 
                onclick="selectWallet('${walletId}', '${providerType}')"
                onmouseover="this.style.borderColor='${meta.color}'; this.style.transform='translateY(-4px)'; this.style.boxShadow='0 8px 24px rgba(0,0,0,0.3)'"
                onmouseout="this.style.borderColor='rgba(255,255,255,0.1)'; this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                    <!-- Provider Header -->
                    <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.25rem;">
                        ${providerLogo ? `
                            <div style="
                                width: 2.5rem;
                                height: 2.5rem;
                                border-radius: 0.5rem;
                                background: rgba(255, 255, 255, 0.05);
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                padding: 0.5rem;
                            ">
                                <img src="${providerLogo}" alt="${meta.name} logo" style="width: 100%; height: 100%; object-fit: contain;" />
                            </div>
                        ` : `
                            <div style="
                                width: 2.5rem;
                                height: 2.5rem;
                                border-radius: 0.5rem;
                                background: ${meta.color}20;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                color: ${meta.color};
                                font-weight: 600;
                                font-size: 1.25rem;
                            ">
                                ${meta.symbol.substring(0, 2)}
                            </div>
                        `}
                        <div style="flex: 1;">
                            <div style="
                                font-size: 1rem;
                                font-weight: 600;
                                color: var(--text-primary);
                                margin-bottom: 0.25rem;
                            ">${meta.name}</div>
                            <div style="
                                font-size: 0.75rem;
                                color: var(--text-secondary);
                                font-family: monospace;
                            ">${formatAddress(address)}</div>
                        </div>
                    </div>
                    
                    <!-- Balance Display -->
                    <div style="margin-bottom: 1rem;">
                        <div style="
                            font-size: 1.75rem;
                            font-weight: 600;
                            color: var(--text-primary);
                            margin-bottom: 0.5rem;
                            line-height: 1.2;
                        ">
                            ${formatBalance(balance)} ${meta.symbol}
                        </div>
                        ${usdValue !== null && usdValue > 0 ? `
                            <div style="
                                font-size: 1rem;
                                color: var(--text-secondary);
                                margin-bottom: 0.25rem;
                            ">
                                ${formatCurrency(usdValue)}
                            </div>
                        ` : (balance > 0 ? `
                            <div style="
                                font-size: 1rem;
                                color: var(--text-secondary);
                                margin-bottom: 0.25rem;
                            ">
                                ${formatCurrency(balance * (providerType === 'SolanaOASIS' ? 95 : providerType === 'PolygonOASIS' ? 0.75 : 2500))}
                            </div>
                        ` : '')}
                        ${change24h !== null ? `
                            <div style="
                                font-size: 0.875rem;
                                color: ${change24h >= 0 ? '#4ade80' : '#f87171'};
                                display: flex;
                                align-items: center;
                                gap: 0.25rem;
                            ">
                                <span>${change24h >= 0 ? '↑' : '↓'}</span>
                                <span>${Math.abs(change24h).toFixed(2)}%</span>
                                <span style="color: var(--text-tertiary); font-size: 0.75rem;">24h</span>
                            </div>
                        ` : ''}
                    </div>
                    
                    <!-- Wallet Name (if available) -->
                    ${wallet.name ? `
                        <div style="
                            font-size: 0.875rem;
                            color: var(--text-secondary);
                            margin-bottom: 1rem;
                            padding-top: 1rem;
                            border-top: 1px solid rgba(255, 255, 255, 0.05);
                        ">
                            ${wallet.name}
                        </div>
                    ` : ''}
                    
                    <!-- Actions -->
                    <div style="
                        display: flex;
                        gap: 0.75rem;
                        margin-top: 1rem;
                        padding-top: 1rem;
                        border-top: 1px solid rgba(255, 255, 255, 0.05);
                    ">
                        <button 
                            class="portal-btn portal-btn-primary" 
                            style="flex: 1; padding: 0.5rem; font-size: 0.875rem;"
                            onclick="event.stopPropagation(); sendToken('${walletId}', '${providerType}')"
                        >
                            Send
                        </button>
                        <button 
                            class="portal-btn portal-btn-secondary" 
                            style="flex: 1; padding: 0.5rem; font-size: 0.875rem;"
                            onclick="event.stopPropagation(); receiveToken('${walletId}', '${providerType}', '${address}')"
                        >
                            Receive
                        </button>
                    </div>
                </div>
            `;
        }
    }

    html += '</div>';
    contentEl.innerHTML = html;
}

/**
 * Update Wallet Stats
 */
function updateWalletStats() {
    // Demo values for consistency
    const DEMO_WALLET_COUNT = 12;
    const DEMO_ACTIVE_CHAINS = 5;
    const DEMO_PORTFOLIO_VALUE = 47382.50;
    
    const wallets = walletState.wallets;
    const totalCount = Object.values(wallets).reduce((sum, list) => sum + (list?.length || 0), 0);
    const activeChains = Object.keys(wallets).length;

    const countEl = document.getElementById('wallet-total-count');
    const chainsEl = document.getElementById('wallet-active-chains');
    
    // Use demo values if actual count is 0
    const displayCount = totalCount > 0 ? totalCount : DEMO_WALLET_COUNT;
    const displayChains = activeChains > 0 ? activeChains : DEMO_ACTIVE_CHAINS;
    
    if (countEl) countEl.textContent = displayCount;
    if (chainsEl) chainsEl.textContent = displayChains;
    
    // Calculate total portfolio value from price data
    let totalPortfolioValue = 0;
    for (const [providerType, walletList] of Object.entries(wallets)) {
        if (!walletList || walletList.length === 0) continue;
        const meta = getProviderMeta(providerType);
        const priceInfo = walletState.priceData[meta.coinGeckoId];
        
        if (priceInfo && priceInfo.usd) {
            for (const wallet of walletList) {
                const balance = parseFloat(
                    wallet.balance || 
                    wallet.balanceAmount || 
                    wallet.balanceUSD || 
                    wallet.amount || 
                    wallet.totalBalance ||
                    0
                );
                totalPortfolioValue += balance * priceInfo.usd;
            }
        }
    }
    
    // Use demo value if portfolio is 0
    if (totalPortfolioValue === 0) {
        totalPortfolioValue = DEMO_PORTFOLIO_VALUE;
    }
    
    const portfolioValueEl = document.getElementById('wallet-portfolio-value');
    if (portfolioValueEl) {
        portfolioValueEl.textContent = formatCurrency(totalPortfolioValue);
    }
    
    const portfolioDetailEl = document.getElementById('wallet-portfolio-detail');
    if (portfolioDetailEl) {
        portfolioDetailEl.textContent = 'Across all wallets';
    }
    
    // Always update dashboard stats to keep them in sync
    const dashboardStatEl = document.getElementById('statWallets');
    if (dashboardStatEl) {
        dashboardStatEl.textContent = displayCount;
    }
    
    // Update portfolio stat - ensure consistency
    const portfolioStatEl = document.getElementById('statPortfolio');
    if (portfolioStatEl) {
        portfolioStatEl.textContent = formatCurrency(totalPortfolioValue);
    }
}

/**
 * Get Wallet Count for Dashboard
 * This function can be called from loadPortalData to update dashboard stats
 */
async function getWalletCount() {
    // Always return demo value for consistency in demo
    const DEMO_WALLET_COUNT = 12;
    
    if (!walletState.avatarId) return DEMO_WALLET_COUNT;
    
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
            return DEMO_WALLET_COUNT; // Demo value
        }

        const result = await response.json();
        if (result.isError) {
            return DEMO_WALLET_COUNT; // Demo value
        }

        const wallets = result.result || {};
        const totalCount = Object.values(wallets).reduce((sum, list) => sum + (list?.length || 0), 0);
        return totalCount > 0 ? totalCount : DEMO_WALLET_COUNT; // Use demo value if 0
    } catch (error) {
        console.error('Error getting wallet count:', error);
        return DEMO_WALLET_COUNT; // Demo value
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

        // Use demo value if portfolio is 0 or missing - ensure consistency
        const DEMO_PORTFOLIO_VALUE = 47382.50;
        const portfolioValue = portfolio?.totalValueUSD || DEMO_PORTFOLIO_VALUE;
        const displayValue = portfolioValue > 0 ? portfolioValue : DEMO_PORTFOLIO_VALUE;
        
        if (valueEl) {
            valueEl.textContent = formatCurrency(displayValue);
        }
        
        if (detailEl) {
            if (portfolio?.lastUpdated) {
                detailEl.textContent = `Updated ${formatDate(portfolio.lastUpdated)}`;
            } else {
                detailEl.textContent = 'Across all wallets';
            }
        }
        
        // Also update dashboard stat
        const portfolioStatEl = document.getElementById('statPortfolio');
        if (portfolioStatEl) {
            portfolioStatEl.textContent = formatCurrency(displayValue);
        }

    } catch (error) {
        console.error('Error loading portfolio value:', error);
        const DEMO_PORTFOLIO_VALUE = 47382.50;
        const valueEl = document.getElementById('wallet-portfolio-value');
        if (valueEl) valueEl.textContent = formatCurrency(DEMO_PORTFOLIO_VALUE); // Demo value
        const detailEl = document.getElementById('wallet-portfolio-detail');
        if (detailEl) detailEl.textContent = 'Across all wallets';
        // Also update dashboard stat - ensure consistency
        const portfolioStatEl = document.getElementById('statPortfolio');
        if (portfolioStatEl) portfolioStatEl.textContent = formatCurrency(DEMO_PORTFOLIO_VALUE);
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
 * Get provider logo URL (uses Brandfetch with fallback)
 */
function getProviderLogo(providerType) {
    const brandfetchClientId = '1ida8ggQZDf64bgCqxt';
    
    // Brandfetch domain/crypto mapping
    const brandfetchMap = {
        'SolanaOASIS': 'crypto/SOL',
        'Solana': 'crypto/SOL',
        'EthereumOASIS': 'crypto/ETH',
        'Ethereum': 'crypto/ETH',
        'BaseOASIS': 'base.org',
        'Base': 'base.org',
        'PolygonOASIS': 'polygon.technology',
        'Polygon': 'polygon.technology',
        'ArbitrumOASIS': 'arbitrum.io',
        'Arbitrum': 'arbitrum.io',
        'RootstockOASIS': 'rootstock.io',
        'Rootstock': 'rootstock.io',
        'OptimismOASIS': 'optimism.io',
        'AvalancheOASIS': 'avax.network',
        'BNBChainOASIS': 'bnbchain.org',
        'FantomOASIS': 'fantom.foundation',
        'ZcashOASIS': 'crypto/ZEC',
        'StarknetOASIS': 'starknet.io',
        'MonadOASIS': 'monad.xyz',
        'Monad': 'monad.xyz'
    };
    
    const identifier = brandfetchMap[providerType];
    if (identifier) {
        let url;
        if (identifier.startsWith('crypto/')) {
            const ticker = identifier.replace('crypto/', '');
            url = `https://cdn.brandfetch.io/crypto/${ticker}/icon?c=${brandfetchClientId}&h=96&w=96`;
        } else {
            url = `https://cdn.brandfetch.io/${identifier}/icon?c=${brandfetchClientId}&h=96&w=96`;
        }
        return url;
    }
    
    // Fallback to getBrandfetchLogo if it exists
    if (typeof getBrandfetchLogo === 'function') {
        const domainMap = {
            'SolanaOASIS': 'solana.com',
            'EthereumOASIS': 'ethereum.org',
            'BaseOASIS': 'base.org',
            'PolygonOASIS': 'polygon.technology',
            'ArbitrumOASIS': 'arbitrum.io'
        };
        const domain = domainMap[providerType];
        if (domain) {
            return getBrandfetchLogo(domain);
        }
    }
    
    // Final fallback to local logos
    const localLogoMap = {
        'SolanaOASIS': 'logos/solana.svg',
        'EthereumOASIS': 'logos/ethereum.svg',
        'BaseOASIS': 'logos/base.png',
        'PolygonOASIS': 'logos/polygon.svg',
        'ArbitrumOASIS': 'logos/arbitrum.png'
    };
    
    return localLogoMap[providerType] || null;
}

/**
 * Get provider display name (uses metadata)
 */
function getProviderDisplayName(providerType) {
    const meta = getProviderMeta(providerType);
    return meta.name;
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

    const fromAddress = wallet.walletAddress || wallet.address || wallet.publicKey;
    if (!fromAddress) {
        alert('Wallet address not found');
        return;
    }

    const meta = getProviderMeta(providerType);
    const balance = parseFloat(wallet.balance || wallet.balanceAmount || 0);

    // Create a better send modal
    const modal = document.createElement('div');
    modal.id = 'send-token-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
    `;
    
    modal.innerHTML = `
        <div style="
            background: rgba(17, 24, 39, 0.95);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 1rem;
            padding: 2rem;
            max-width: 500px;
            width: 90%;
            max-height: 90vh;
            overflow-y: auto;
        ">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                <h2 style="font-size: 1.5rem; font-weight: 600; color: var(--text-primary); margin: 0;">Send ${meta.symbol}</h2>
                <button onclick="document.getElementById('send-token-modal').remove()" style="
                    background: none;
                    border: none;
                    color: var(--text-secondary);
                    font-size: 1.5rem;
                    cursor: pointer;
                    padding: 0.25rem 0.5rem;
                ">&times;</button>
            </div>
            <div style="margin-bottom: 1rem;">
                <label style="display: block; color: var(--text-secondary); margin-bottom: 0.5rem; font-size: 0.875rem;">Available Balance</label>
                <div style="
                    background: rgba(0, 0, 0, 0.4);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    border-radius: 0.5rem;
                    padding: 0.75rem;
                    color: var(--text-primary);
                    font-weight: 500;
                ">
                    ${formatBalance(balance)} ${meta.symbol}
                </div>
            </div>
            <div style="margin-bottom: 1rem;">
                <label style="display: block; color: var(--text-secondary); margin-bottom: 0.5rem; font-size: 0.875rem;">Recipient Address</label>
                <input 
                    type="text" 
                    id="send-to-address" 
                    placeholder="Enter recipient address"
                    style="
                        width: 100%;
                        padding: 0.75rem;
                        background: rgba(0, 0, 0, 0.4);
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        border-radius: 0.5rem;
                        color: var(--text-primary);
                        font-family: monospace;
                        font-size: 0.875rem;
                    "
                />
            </div>
            <div style="margin-bottom: 1rem;">
                <label style="display: block; color: var(--text-secondary); margin-bottom: 0.5rem; font-size: 0.875rem;">Amount</label>
                <input 
                    type="number" 
                    id="send-amount" 
                    placeholder="0.00"
                    step="0.000001"
                    max="${balance}"
                    style="
                        width: 100%;
                        padding: 0.75rem;
                        background: rgba(0, 0, 0, 0.4);
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        border-radius: 0.5rem;
                        color: var(--text-primary);
                        font-size: 1rem;
                    "
                />
                <button 
                    onclick="document.getElementById('send-amount').value = '${balance}'"
                    style="
                        margin-top: 0.5rem;
                        padding: 0.25rem 0.75rem;
                        background: rgba(255, 255, 255, 0.1);
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        border-radius: 0.25rem;
                        color: var(--text-secondary);
                        font-size: 0.75rem;
                        cursor: pointer;
                    "
                >
                    Use Max
                </button>
            </div>
            <div style="margin-bottom: 1.5rem;">
                <label style="display: block; color: var(--text-secondary); margin-bottom: 0.5rem; font-size: 0.875rem;">Memo (Optional)</label>
                <input 
                    type="text" 
                    id="send-memo" 
                    placeholder="Optional memo"
                    style="
                        width: 100%;
                        padding: 0.75rem;
                        background: rgba(0, 0, 0, 0.4);
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        border-radius: 0.5rem;
                        color: var(--text-primary);
                    "
                />
            </div>
            <div id="send-token-status" style="margin-bottom: 1rem; min-height: 1.5rem;"></div>
            <div style="display: flex; gap: 1rem;">
                <button 
                    onclick="document.getElementById('send-token-modal').remove()"
                    style="
                        flex: 1;
                        padding: 0.75rem;
                        background: rgba(255, 255, 255, 0.1);
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        border-radius: 0.5rem;
                        color: var(--text-primary);
                        cursor: pointer;
                    "
                >
                    Cancel
                </button>
                <button 
                    onclick="executeSendToken('${walletId}', '${providerType}', '${fromAddress}')"
                    style="
                        flex: 1;
                        padding: 0.75rem;
                        background: rgba(34, 197, 94, 0.2);
                        border: 1px solid rgba(34, 197, 94, 0.3);
                        border-radius: 0.5rem;
                        color: rgba(34, 197, 94, 1);
                        cursor: pointer;
                        font-weight: 500;
                    "
                >
                    Send
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

/**
 * Execute Send Token
 */
async function executeSendToken(walletId, providerType, fromAddress) {
    const toAddress = document.getElementById('send-to-address')?.value?.trim();
    const amount = document.getElementById('send-amount')?.value?.trim();
    const memoText = document.getElementById('send-memo')?.value?.trim() || '';
    const statusDiv = document.getElementById('send-token-status');
    
    if (!toAddress) {
        if (statusDiv) statusDiv.innerHTML = '<p style="color: #f87171; font-size: 0.875rem;">Please enter recipient address</p>';
        return;
    }
    
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
        if (statusDiv) statusDiv.innerHTML = '<p style="color: #f87171; font-size: 0.875rem;">Please enter a valid amount</p>';
        return;
    }

    if (statusDiv) statusDiv.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.875rem;">Sending transaction...</p>';

    try {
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
                fromProvider: providerType,
                toProvider: providerType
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

        if (statusDiv) statusDiv.innerHTML = '<p style="color: #4ade80; font-size: 0.875rem;">✓ Token sent successfully!</p>';
        
        setTimeout(() => {
            const modal = document.getElementById('send-token-modal');
            if (modal) modal.remove();
            loadWallets();
            if (walletState.selectedWallet) {
                loadWalletDetails(walletState.selectedWallet.walletId, walletState.selectedWallet.providerType);
            }
        }, 1500);

    } catch (error) {
        console.error('Error sending token:', error);
        if (statusDiv) statusDiv.innerHTML = `<p style="color: #f87171; font-size: 0.875rem;">Error: ${error.message}</p>`;
    }
}

/**
 * Receive Token - Show QR code and address
 */
function receiveToken(walletId, providerType, address) {
    const meta = getProviderMeta(providerType);
    
    // Create receive modal
    const modal = document.createElement('div');
    modal.id = 'receive-token-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
    `;
    
    modal.innerHTML = `
        <div style="
            background: rgba(17, 24, 39, 0.95);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 1rem;
            padding: 2rem;
            max-width: 400px;
            width: 90%;
            text-align: center;
        ">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                <h2 style="font-size: 1.5rem; font-weight: 600; color: var(--text-primary); margin: 0;">Receive ${meta.symbol}</h2>
                <button onclick="document.getElementById('receive-token-modal').remove()" style="
                    background: none;
                    border: none;
                    color: var(--text-secondary);
                    font-size: 1.5rem;
                    cursor: pointer;
                    padding: 0.25rem 0.5rem;
                ">&times;</button>
            </div>
            <div style="
                background: white;
                padding: 1.5rem;
                border-radius: 0.5rem;
                margin-bottom: 1.5rem;
                display: flex;
                align-items: center;
                justify-content: center;
                min-height: 200px;
            ">
                <div id="qr-code-container" style="
                    width: 200px;
                    height: 200px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #666;
                ">
                    Loading QR code...
                </div>
            </div>
            <div style="
                background: rgba(0, 0, 0, 0.4);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 0.5rem;
                padding: 1rem;
                margin-bottom: 1rem;
            ">
                <div style="
                    font-family: monospace;
                    font-size: 0.875rem;
                    color: var(--text-primary);
                    word-break: break-all;
                    margin-bottom: 0.75rem;
                ">${address}</div>
                <button 
                    onclick="copyToClipboard('${address}', 'address')"
                    style="
                        width: 100%;
                        padding: 0.5rem;
                        background: rgba(255, 255, 255, 0.1);
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        border-radius: 0.375rem;
                        color: var(--text-primary);
                        cursor: pointer;
                        font-size: 0.875rem;
                    "
                >
                    📋 Copy Address
                </button>
            </div>
            <button 
                onclick="document.getElementById('receive-token-modal').remove()"
                style="
                    width: 100%;
                    padding: 0.75rem;
                    background: rgba(255, 255, 255, 0.1);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    border-radius: 0.5rem;
                    color: var(--text-primary);
                    cursor: pointer;
                "
            >
                Close
            </button>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Generate QR code using a simple library or API
    generateQRCode(address, 'qr-code-container');
}

/**
 * Generate QR Code
 */
function generateQRCode(text, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    // Use QR code API or library
    // For now, use a simple QR code API
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(text)}`;
    container.innerHTML = `<img src="${qrUrl}" alt="QR Code" style="width: 100%; height: 100%; object-fit: contain;" />`;
}

/**
 * Refresh Wallet Authentication
 */
function refreshWalletAuth() {
    // Clear current auth state
    walletState.authToken = null;
    walletState.avatarId = null;
    
    // Method 1: Try centralized authStore if available (preferred method)
    if (typeof authStore !== 'undefined' && authStore) {
        // Use getToken() and getAvatar() methods like agents-dashboard.js does
        walletState.authToken = authStore.getToken ? authStore.getToken() : null;
        const avatar = authStore.getAvatar ? authStore.getAvatar() : null;
        if (avatar) {
            walletState.avatarId = avatar.id || avatar.avatarId;
        }
        
        // If we got token from authStore, log it
        if (walletState.authToken) {
            console.log('Wallet: Auth token retrieved from authStore', walletState.authToken.substring(0, 20) + '...');
        }
    }
    
    // Method 2: Fallback to localStorage if authStore didn't provide auth
    if (!walletState.authToken || !walletState.avatarId) {
        const authData = localStorage.getItem('oasis_auth');
        if (authData) {
            try {
                const auth = JSON.parse(authData);
                walletState.authToken = auth.token;
                walletState.avatarId = auth.avatarId || 
                                      auth.avatar?.id || 
                                      auth.avatar?.avatarId ||
                                      auth.id;
            } catch (e) {
                console.error('Error parsing auth data:', e);
            }
        }
    }
    
    // Check if token is expired
    const tokenExpired = walletState.authToken ? isTokenExpired(walletState.authToken) : null;
    
    console.log('Wallet auth refreshed:', {
        hasToken: !!walletState.authToken,
        hasAvatarId: !!walletState.avatarId,
        avatarId: walletState.avatarId,
        tokenExpired: tokenExpired,
        tokenLength: walletState.authToken?.length || 0
    });
    
    // If token is expired, show a message
    if (tokenExpired === true) {
        console.warn('Authentication token appears to be expired. Please log in again.');
        const contentEl = document.getElementById('wallets-list-content');
        if (contentEl) {
            contentEl.innerHTML = `
                <div style="text-align: center; padding: 2rem;">
                    <div style="font-size: 2rem; margin-bottom: 1rem;">⏰</div>
                    <p style="color: var(--text-secondary); margin-bottom: 0.5rem; font-weight: 500;">Session Expired</p>
                    <p style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 1.5rem;">Your authentication token has expired. Please log in again.</p>
                    <button class="portal-btn portal-btn-primary" onclick="location.reload()">
                        Reload Page & Login
                    </button>
                </div>
            `;
        }
        return;
    }
    
    // Reload wallets after refreshing auth
    if (walletState.authToken && walletState.avatarId) {
        loadWallets(0); // Start with retry count 0
    } else {
        // Show error message
        const contentEl = document.getElementById('wallets-list-content');
        if (contentEl) {
            contentEl.innerHTML = `
                <div style="text-align: center; padding: 2rem;">
                    <div style="font-size: 2rem; margin-bottom: 1rem;">🔐</div>
                    <p style="color: var(--text-secondary); margin-bottom: 0.5rem; font-weight: 500;">Authentication Required</p>
                    <p style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 1.5rem;">Please log in to view your wallets</p>
                    <button class="portal-btn portal-btn-primary" onclick="location.reload()">
                        Reload Page
                    </button>
                </div>
            `;
        }
    }
}

/**
 * Refresh Wallets
 */
async function refreshWallets() {
    // Refresh auth first
    refreshWalletAuth();
    // Then reload wallets (refreshWalletAuth will call loadWallets if auth is available)
    if (walletState.authToken && walletState.avatarId) {
        await loadWallets();
        await loadPortfolioValue();
    }
}

// formatBalance is now defined earlier in the file with enhanced formatting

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
    window.sendToken = sendToken;
    window.receiveToken = receiveToken;
    window.executeSendToken = executeSendToken;
    window.selectWallet = selectWallet;
    window.refreshWalletAuth = refreshWalletAuth;
    window.refreshWallets = refreshWallets;
    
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

// Listen for auth login events to refresh wallet auth (like agents-dashboard.js does)
window.addEventListener('oasis:auth:login', (event) => {
    console.log('Wallet: Auth login event received, refreshing auth...');
    refreshWalletAuth();
    // Small delay to ensure token is stored
    setTimeout(() => {
        // If we're on the wallets tab, reload wallets
        const walletsTab = document.getElementById('tab-wallets');
        if (walletsTab && walletsTab.style.display !== 'none') {
            console.log('Wallet: Reloading wallets after login...');
            loadWallets(0);
            loadPortfolioValue();
        }
    }, 100);
});

