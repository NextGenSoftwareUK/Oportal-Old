/**
 * NFT Gallery Component
 * Reusable component for displaying NFT collections in Dashboard and NFTs tab
 */

const nftGalleryState = {
    nfts: [],
    loading: false,
    error: null,
    avatarId: null,
    authToken: null,
    baseUrl: null
};

/**
 * Initialize NFT Gallery
 */
function initNFTGallery() {
    refreshNFTGalleryAuth();
    
    // Get base URL
    if (typeof oasisAPI !== 'undefined' && oasisAPI.baseURL) {
        nftGalleryState.baseUrl = oasisAPI.baseURL;
    } else {
        const hostname = window.location.hostname;
        const protocol = window.location.protocol;
        if (hostname === 'localhost' || hostname === '127.0.0.1') {
            nftGalleryState.baseUrl = 'https://localhost:5004';
        } else {
            nftGalleryState.baseUrl = protocol === 'https:' ? 'https://api.oasisweb4.com' : 'http://api.oasisweb4.com';
        }
    }
}

/**
 * Refresh auth token from multiple sources
 */
function refreshNFTGalleryAuth() {
    // Try authStore first (from api/auth.js)
    if (typeof authStore !== 'undefined' && authStore.getAuthToken) {
        const token = authStore.getAuthToken();
        const avatarId = authStore.getAvatarId();
        if (token) {
            nftGalleryState.authToken = token;
        }
        if (avatarId) {
            nftGalleryState.avatarId = avatarId;
        }
    }
    
    // Try oasisAPI
    if (typeof oasisAPI !== 'undefined' && oasisAPI.getAuthHeaders) {
        const headers = oasisAPI.getAuthHeaders();
        if (headers && headers.Authorization) {
            nftGalleryState.authToken = headers.Authorization.replace('Bearer ', '');
        }
    }
    
    // Fallback to localStorage
    const authData = localStorage.getItem('oasis_auth');
    if (authData) {
        try {
            const auth = JSON.parse(authData);
            if (!nftGalleryState.authToken && auth.token) {
                nftGalleryState.authToken = auth.token;
            }
            if (!nftGalleryState.avatarId) {
                nftGalleryState.avatarId = auth.avatarId || auth.avatar?.id || auth.avatar?.avatarId;
            }
        } catch (e) {
            console.error('Error parsing auth data:', e);
        }
    }
}

/**
 * Load NFTs for the authenticated avatar
 */
async function loadNFTs(limit = null) {
    // Refresh auth before loading
    refreshNFTGalleryAuth();
    
    if (!nftGalleryState.avatarId) {
        console.warn('No avatar ID found, cannot load NFTs');
        nftGalleryState.nfts = [];
        return;
    }

    nftGalleryState.loading = true;
    nftGalleryState.error = null;

    try {
        // Use oasisAPI if available (handles auth automatically)
        let response;
        if (typeof oasisAPI !== 'undefined' && oasisAPI.request) {
            response = await oasisAPI.request(`/api/nft/load-all-nfts-for_avatar/${nftGalleryState.avatarId}`, {
                method: 'GET'
            });
            
            if (response.isError) {
                throw new Error(response.message || 'Failed to load NFTs');
            }
            
            const data = response;
            let nfts = data.result || [];
            
            // Sort by creation date (newest first)
            nfts.sort((a, b) => {
                const dateA = new Date(a.createdDate || a.created || 0);
                const dateB = new Date(b.createdDate || b.created || 0);
                return dateB - dateA;
            });

            // Apply limit if specified
            if (limit && limit > 0) {
                nfts = nfts.slice(0, limit);
            }

            nftGalleryState.nfts = nfts;
        } else {
            // Fallback to direct fetch
            const headers = {
                'Content-Type': 'application/json'
            };
            if (nftGalleryState.authToken) {
                headers['Authorization'] = `Bearer ${nftGalleryState.authToken}`;
            }

            const fetchResponse = await fetch(`${nftGalleryState.baseUrl}/api/nft/load-all-nfts-for_avatar/${nftGalleryState.avatarId}`, {
                headers: headers
            });

            if (!fetchResponse.ok) {
                throw new Error(`Failed to load NFTs: ${fetchResponse.statusText}`);
            }

            const data = await fetchResponse.json();
            let nfts = data.result || [];
            
            // Sort by creation date (newest first)
            nfts.sort((a, b) => {
                const dateA = new Date(a.createdDate || a.created || 0);
                const dateB = new Date(b.createdDate || b.created || 0);
                return dateB - dateA;
            });

            // Apply limit if specified
            if (limit && limit > 0) {
                nfts = nfts.slice(0, limit);
            }

            nftGalleryState.nfts = nfts;
        }
    } catch (error) {
        console.error('Error loading NFTs:', error);
        nftGalleryState.error = error.message;
        nftGalleryState.nfts = [];
    } finally {
        nftGalleryState.loading = false;
    }
}

/**
 * Get blockchain explorer URL for a transaction
 */
function getExplorerUrl(chain, txHash, tokenAddress = null) {
    if (!txHash && !tokenAddress) return null;

    const explorers = {
        'Solana': {
            tx: (hash) => `https://solscan.io/tx/${hash}`,
            token: (address) => `https://solscan.io/token/${address}`
        },
        'Ethereum': {
            tx: (hash) => `https://etherscan.io/tx/${hash}`,
            token: (address) => `https://etherscan.io/token/${address}`
        },
        'Polygon': {
            tx: (hash) => `https://polygonscan.com/tx/${hash}`,
            token: (address) => `https://polygonscan.com/token/${address}`
        },
        'Arbitrum': {
            tx: (hash) => `https://arbiscan.io/tx/${hash}`,
            token: (address) => `https://arbiscan.io/token/${address}`
        },
        'Base': {
            tx: (hash) => `https://basescan.org/tx/${hash}`,
            token: (address) => `https://basescan.org/token/${address}`
        },
        'Optimism': {
            tx: (hash) => `https://optimistic.etherscan.io/tx/${hash}`,
            token: (address) => `https://optimistic.etherscan.io/token/${address}`
        },
        'Avalanche': {
            tx: (hash) => `https://snowtrace.io/tx/${hash}`,
            token: (address) => `https://snowtrace.io/token/${address}`
        },
        'BNB Chain': {
            tx: (hash) => `https://bscscan.com/tx/${hash}`,
            token: (address) => `https://bscscan.com/token/${address}`
        },
        'Fantom': {
            tx: (hash) => `https://ftmscan.com/tx/${hash}`,
            token: (address) => `https://ftmscan.com/token/${address}`
        }
    };

    const chainExplorer = explorers[chain];
    if (!chainExplorer) return null;

    if (tokenAddress && chainExplorer.token) {
        return chainExplorer.token(tokenAddress);
    }
    if (txHash && chainExplorer.tx) {
        return chainExplorer.tx(txHash);
    }
    return null;
}

/**
 * Get chain name from provider
 * Handles both string and object formats
 */
function getChainName(provider) {
    // If provider is an object, extract the name or value
    if (provider && typeof provider === 'object') {
        provider = provider.name || provider.value || provider.toString();
    }
    
    // If still an object, try to get string representation
    if (provider && typeof provider === 'object') {
        provider = String(provider);
    }
    
    // If it's "[object Object]", try to get a meaningful value
    if (provider === '[object Object]' || !provider) {
        return 'Unknown';
    }
    
    const chainMap = {
        'SolanaOASIS': 'Solana',
        'EthereumOASIS': 'Ethereum',
        'PolygonOASIS': 'Polygon',
        'ArbitrumOASIS': 'Arbitrum',
        'BaseOASIS': 'Base',
        'OptimismOASIS': 'Optimism',
        'AvalancheOASIS': 'Avalanche',
        'BNBChainOASIS': 'BNB Chain',
        'FantomOASIS': 'Fantom'
    };
    
    const providerStr = String(provider);
    return chainMap[providerStr] || providerStr || 'Unknown';
}

/**
 * Get chain logo URL (uses Brandfetch with fallback to local logos)
 */
function getChainLogo(chainName) {
    const brandfetchClientId = '1ida8ggQZDf64bgCqxt';
    
    // Map chain names to Brandfetch identifiers
    const brandfetchMap = {
        'Solana': 'crypto/SOL',
        'Ethereum': 'crypto/ETH',
        'Polygon': 'polygon.technology',
        'Arbitrum': 'arbitrum.io',
        'Base': 'base.org',
        'Optimism': 'optimism.io',
        'Avalanche': 'avax.network',
        'BNB Chain': 'bnbchain.org',
        'Fantom': 'fantom.foundation'
    };
    
    // Map chain names to local logo paths
    const localLogoMap = {
        'Solana': 'logos/solana.svg',
        'Ethereum': 'logos/ethereum.svg',
        'Polygon': 'logos/polygon.svg',
        'Arbitrum': 'logos/arbitrum.png',
        'Base': 'logos/base.png',
        'Optimism': 'logos/optimism.png',
        'Avalanche': 'logos/avalanche.svg',
        'BNB Chain': 'logos/bnb.svg',
        'Fantom': 'logos/fantom.svg'
    };
    
    // Try Brandfetch first
    const identifier = brandfetchMap[chainName];
    if (identifier && brandfetchClientId) {
        let url;
        if (identifier.startsWith('crypto/')) {
            const ticker = identifier.replace('crypto/', '');
            url = `https://cdn.brandfetch.io/crypto/${ticker}/icon?c=${brandfetchClientId}&h=48&w=48`;
        } else {
            url = `https://cdn.brandfetch.io/${identifier}/icon?c=${brandfetchClientId}&h=48&w=48`;
        }
        return url;
    }
    
    // Fallback to local logos
    return localLogoMap[chainName] || null;
}

/**
 * Render NFT card
 */
function renderNFTCard(nft, compact = false) {
    const title = nft.title || nft.name || 'Unnamed NFT';
    const description = nft.description || '';
    const imageUrl = nft.imageUrl || nft.image || nft.thumbnailUrl || nft.thumbnail || '';
    const chain = getChainName(nft.onChainProvider || nft.provider);
    
    // Handle standard - might be an object
    let standard = nft.nftStandardType || nft.standard || 'Unknown';
    if (standard && typeof standard === 'object') {
        standard = standard.name || standard.value || standard.toString();
    }
    if (standard === '[object Object]' || !standard) {
        standard = 'Unknown';
    }
    standard = String(standard);
    const tokenAddress = nft.nftTokenAddress || nft.tokenAddress || nft.mintAddress || '';
    const txHash = nft.mintTransactionHash || nft.transactionHash || '';
    const createdDate = nft.createdDate || nft.created || nft.mintedDate || '';

    // Format date
    let dateStr = '';
    if (createdDate) {
        try {
            const date = new Date(createdDate);
            dateStr = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
        } catch (e) {
            dateStr = '';
        }
    }

    const explorerUrl = getExplorerUrl(chain, txHash, tokenAddress);
    
    // Get chain logo HTML
    const logoUrl = getChainLogo(chain);
    const chainLogoHtml = logoUrl 
        ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(chain)}" style="width: 1rem; height: 1rem; object-fit: contain;" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';" /><span style="display: none;">${escapeHtml(chain)}</span>`
        : `<span>${escapeHtml(chain)}</span>`;

    if (compact) {
        // Compact card for dashboard
        return `
            <div class="nft-gallery-card" style="cursor: pointer;" onclick="switchTab('nft-gallery')">
                <div class="nft-card-image" style="height: 120px;">
                    ${imageUrl ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(title)}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />` : ''}
                    <div style="display: ${imageUrl ? 'none' : 'flex'}; align-items: center; justify-content: center; height: 100%; color: var(--text-tertiary); font-size: 2rem;">
                        🖼️
                    </div>
                </div>
                <div class="nft-card-info" style="padding: 0.75rem;">
                    <div class="nft-card-title" style="font-size: 0.875rem; margin-bottom: 0.25rem;">${escapeHtml(title)}</div>
                    <div style="display: flex; gap: 0.5rem; align-items: center; font-size: 0.75rem; color: var(--text-tertiary);">
                        ${chainLogoHtml}
                        ${explorerUrl ? `<a href="${explorerUrl}" target="_blank" onclick="event.stopPropagation();" style="color: var(--text-secondary); text-decoration: none; margin-left: auto;">View →</a>` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    // Full card for NFTs tab
    const nftId = nft.id || nft.nftId || '';
    return `
        <div class="nft-gallery-card" id="nft-card-${nftId}" style="cursor: pointer;" onclick="showNFTDetails('${nftId || ''}')">
            <div class="nft-card-image">
                ${imageUrl ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(title)}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />` : ''}
                <div style="display: ${imageUrl ? 'none' : 'flex'}; align-items: center; justify-content: center; height: 100%; color: var(--text-tertiary); font-size: 3rem;">
                    🖼️
                </div>
                <div style="position: absolute; top: 0.75rem; right: 0.75rem; padding: 0.25rem 0.5rem; background: rgba(0, 0, 0, 0.7); border-radius: 0.25rem; font-size: 0.75rem; color: var(--text-primary); backdrop-filter: blur(4px); display: flex; align-items: center; gap: 0.375rem;">
                    ${chainLogoHtml}
                </div>
            </div>
            <div class="nft-card-info">
                <div class="nft-card-title">${escapeHtml(title)}</div>
                ${description ? `<div class="nft-card-description">${escapeHtml(description.substring(0, 100))}${description.length > 100 ? '...' : ''}</div>` : ''}
                <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--border-color);">
                    <div style="display: flex; justify-content: space-between; font-size: 0.75rem;">
                        <span style="color: var(--text-tertiary);">Standard:</span>
                        <span style="color: var(--text-secondary);">${escapeHtml(standard)}</span>
                    </div>
                    ${nftId ? `
                        <div style="display: flex; justify-content: flex-end; margin-top: 0.25rem;">
                            <button 
                                onclick="deleteNFT('${nftId}', '${escapeHtml(title)}', event); event.stopPropagation();"
                                style="
                                    background: transparent;
                                    border: none;
                                    color: rgba(255, 255, 255, 0.4);
                                    cursor: pointer;
                                    font-size: 0.875rem;
                                    padding: 0.25rem;
                                    width: 1.25rem;
                                    height: 1.25rem;
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    transition: all 0.2s;
                                    opacity: 0.5;
                                "
                                onmouseover="this.style.opacity='1'; this.style.color='rgba(255, 255, 255, 0.8)';"
                                onmouseout="this.style.opacity='0.5'; this.style.color='rgba(255, 255, 255, 0.4)';"
                                title="Delete NFT"
                            >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="3 6 5 6 21 6"></polyline>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                    <line x1="10" y1="11" x2="10" y2="17"></line>
                                    <line x1="14" y1="11" x2="14" y2="17"></line>
                                </svg>
                            </button>
                        </div>
                    ` : ''}
                    ${dateStr ? `<div style="display: flex; justify-content: space-between; font-size: 0.75rem;">
                        <span style="color: var(--text-tertiary);">Minted:</span>
                        <span style="color: var(--text-secondary);">${dateStr}</span>
                    </div>` : ''}
                    ${tokenAddress ? `<div style="display: flex; justify-content: space-between; font-size: 0.75rem;">
                        <span style="color: var(--text-tertiary);">Token:</span>
                        <code style="color: var(--text-secondary); font-size: 0.7rem; background: rgba(0, 0, 0, 0.3); padding: 0.125rem 0.25rem; border-radius: 0.25rem;">${escapeHtml(tokenAddress.substring(0, 8))}...${escapeHtml(tokenAddress.substring(tokenAddress.length - 6))}</code>
                    </div>` : ''}
                </div>
                <div style="display: flex; gap: 0.5rem; margin-top: 0.75rem;">
                    ${explorerUrl ? `
                        <a href="${explorerUrl}" target="_blank" class="btn-secondary" style="flex: 1; text-align: center; padding: 0.5rem; font-size: 0.875rem;" onclick="event.stopPropagation();">
                            View on Explorer
                        </a>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

/**
 * Render NFT gallery (full version for NFTs tab)
 */
function renderNFTGallery(containerId, showFilters = true) {
    const container = document.getElementById(containerId);
    if (!container) {
        console.error(`Container ${containerId} not found`);
        return;
    }

    if (nftGalleryState.loading) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="loading-spinner"></div>
                <p class="empty-state-text" style="margin-top: 1rem;">Loading NFTs...</p>
            </div>
        `;
        return;
    }

    if (nftGalleryState.error) {
        container.innerHTML = `
            <div class="empty-state">
                <div style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;">⚠️</div>
                <h3 style="color: var(--text-primary); margin-bottom: 0.5rem; font-weight: 500;">Error Loading NFTs</h3>
                <p class="empty-state-text">${escapeHtml(nftGalleryState.error)}</p>
                <button class="btn-primary" onclick="loadNFTs(); renderNFTGallery('${containerId}', ${showFilters});" style="margin-top: 1.5rem;">Retry</button>
            </div>
        `;
        return;
    }

    if (nftGalleryState.nfts.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;">🖼️</div>
                <h3 style="color: var(--text-primary); margin-bottom: 0.5rem; font-weight: 500;">No NFTs Yet</h3>
                <p class="empty-state-text">Create your first NFT using the Mint Studio below.</p>
                <button class="btn-primary" onclick="switchTab('nfts');" style="margin-top: 1.5rem;">Create NFT</button>
            </div>
        `;
        return;
    }

    // Get unique chains for filter
    const chains = [...new Set(nftGalleryState.nfts.map(nft => getChainName(nft.onChainProvider || nft.provider)))].sort();

    container.innerHTML = `
        ${showFilters && chains.length > 1 ? `
            <div style="margin-bottom: 1.5rem;">
                <div class="nft-gallery-filters" id="nft-gallery-filters">
                    <button class="filter-btn active" data-filter="all" onclick="filterNFTGallery('all', '${containerId}')">All (${nftGalleryState.nfts.length})</button>
                    ${chains.map(chain => {
                        const count = nftGalleryState.nfts.filter(nft => getChainName(nft.onChainProvider || nft.provider) === chain).length;
                        return `<button class="filter-btn" data-filter="${escapeHtml(chain)}" onclick="filterNFTGallery('${escapeHtml(chain)}', '${containerId}')">${escapeHtml(chain)} (${count})</button>`;
                    }).join('')}
                </div>
            </div>
        ` : ''}
        <div class="nft-gallery-grid" id="nft-gallery-grid-${containerId}">
            ${nftGalleryState.nfts.map(nft => renderNFTCard(nft, false)).join('')}
        </div>
    `;
}

/**
 * Render compact NFT preview (for Dashboard)
 */
function renderNFTPreview(containerId, limit = 6) {
    const container = document.getElementById(containerId);
    if (!container) {
        console.error(`Container ${containerId} not found`);
        return;
    }

    if (nftGalleryState.loading) {
        container.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                <div class="loading-spinner" style="margin: 0 auto;"></div>
                <p style="margin-top: 0.5rem; font-size: 0.875rem;">Loading NFTs...</p>
            </div>
        `;
        return;
    }

    if (nftGalleryState.error) {
        container.innerHTML = `
            <div class="empty-state">
                <p class="empty-state-text" style="font-size: 0.875rem;">${escapeHtml(nftGalleryState.error)}</p>
            </div>
        `;
        return;
    }

    const displayNFTs = nftGalleryState.nfts.slice(0, limit);
    const totalNFTs = nftGalleryState.nfts.length;

    if (displayNFTs.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p class="empty-state-text" style="font-size: 0.875rem;">No NFTs yet. <a href="#" onclick="switchTab('nfts'); return false;" style="color: var(--text-primary); text-decoration: underline;">Create one</a></p>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
            ${displayNFTs.map(nft => renderNFTCard(nft, true)).join('')}
        </div>
        ${totalNFTs > limit ? `
            <div style="text-align: center;">
                <a href="#" class="portal-card-link" onclick="switchTab('nft-gallery'); return false;">
                    View all ${totalNFTs} NFTs →
                </a>
            </div>
        ` : totalNFTs > 0 ? `
            <div style="text-align: center;">
                <a href="#" class="portal-card-link" onclick="switchTab('nft-gallery'); return false;">
                    View all NFTs →
                </a>
            </div>
        ` : ''}
    `;
}

/**
 * Filter NFT gallery by chain
 */
function filterNFTGallery(chain, containerId) {
    // Update filter buttons
    document.querySelectorAll('#nft-gallery-filters .filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-filter') === chain) {
            btn.classList.add('active');
        }
    });

    // Filter NFTs
    const filteredNFTs = chain === 'all' 
        ? nftGalleryState.nfts 
        : nftGalleryState.nfts.filter(nft => getChainName(nft.onChainProvider || nft.provider) === chain);

    // Update grid
    const grid = document.getElementById(`nft-gallery-grid-${containerId}`);
    if (grid) {
        if (filteredNFTs.length === 0) {
            grid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <p class="empty-state-text">No NFTs found for ${escapeHtml(chain)}</p>
                </div>
            `;
        } else {
            grid.innerHTML = filteredNFTs.map(nft => renderNFTCard(nft, false)).join('');
        }
    }
}

/**
 * Delete/Burn NFT
 */
async function deleteNFT(nftId, nftTitle, event) {
    if (event) {
        event.stopPropagation();
    }

    // Confirm deletion
    const confirmed = confirm(`Are you sure you want to delete "${nftTitle}"?\n\nThis will permanently remove the NFT from your collection. On-chain NFTs will be burned (this action cannot be undone).`);
    
    if (!confirmed) {
        return;
    }

    refreshNFTGalleryAuth();
    
    if (!nftGalleryState.authToken || !nftGalleryState.avatarId) {
        alert('You must be logged in to delete NFTs.');
        return;
    }

    // Show loading state
    const card = document.getElementById(`nft-card-${nftId}`);
    if (card) {
        card.style.opacity = '0.5';
        card.style.pointerEvents = 'none';
    }

    try {
        // Try to delete via data API (NFTs are stored as holons)
        const baseUrl = nftGalleryState.baseUrl;
        let response;
        
        if (typeof oasisAPI !== 'undefined' && oasisAPI.request) {
            // Use oasisAPI for authenticated requests
            response = await oasisAPI.request(`/api/data/delete-holon/${nftId}`, {
                method: 'DELETE'
            });
        } else {
            // Fallback to direct fetch
            response = await fetch(`${baseUrl}/api/data/delete-holon/${nftId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${nftGalleryState.authToken}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: response.statusText }));
                throw new Error(errorData.message || 'Failed to delete NFT');
            }
            
            response = await response.json();
        }

        // Check if deletion was successful
        if (response.isError === false || (response.result && response.result.success !== false)) {
            // Remove from local state
            nftGalleryState.nfts = nftGalleryState.nfts.filter(nft => {
                const id = nft.id || nft.nftId || '';
                return id !== nftId;
            });

            // Remove card from UI
            if (card) {
                card.style.transition = 'opacity 0.3s';
                card.style.opacity = '0';
                setTimeout(() => {
                    card.remove();
                    // Reload gallery to refresh count
                    const container = document.querySelector('[id^="nft-gallery-grid-"]');
                    if (container) {
                        const containerId = container.id.replace('nft-gallery-grid-', '');
                        renderNFTGallery(containerId, true);
                    }
                }, 300);
            }

            // Show success message
            const successMsg = document.createElement('div');
            successMsg.style.cssText = `
                position: fixed;
                top: 2rem;
                right: 2rem;
                padding: 1rem 1.5rem;
                background: rgba(34, 197, 94, 0.9);
                color: white;
                border-radius: 0.5rem;
                z-index: 10000;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                animation: slideIn 0.3s ease-out;
            `;
            successMsg.textContent = `✓ NFT "${nftTitle}" deleted successfully`;
            document.body.appendChild(successMsg);
            
            setTimeout(() => {
                successMsg.style.animation = 'slideOut 0.3s ease-out';
                setTimeout(() => successMsg.remove(), 300);
            }, 3000);
        } else {
            throw new Error(response.message || 'Failed to delete NFT');
        }
    } catch (error) {
        console.error('Error deleting NFT:', error);
        
        // Restore card
        if (card) {
            card.style.opacity = '1';
            card.style.pointerEvents = 'auto';
        }

        alert(`Failed to delete NFT: ${error.message || 'Unknown error'}`);
    }
}

/**
 * Show NFT Details Modal
 */
function showNFTDetails(nftId) {
    if (!nftId) return;
    
    // Find NFT in state
    const nft = nftGalleryState.nfts.find(n => (n.id || n.nftId) === nftId);
    if (!nft) {
        alert('NFT not found');
        return;
    }
    
    const title = nft.title || nft.name || 'Unnamed NFT';
    const description = nft.description || '';
    const imageUrl = nft.imageUrl || nft.image || nft.thumbnailUrl || nft.thumbnail || '';
    const chain = getChainName(nft.onChainProvider || nft.provider);
    const tokenAddress = nft.nftTokenAddress || nft.tokenAddress || nft.mintAddress || '';
    const txHash = nft.mintTransactionHash || nft.transactionHash || '';
    const createdDate = nft.createdDate || nft.created || nft.mintedDate || '';
    const sendTxHash = nft.sendNFTTransactionHash || nft.sendTransactionHash || '';
    
    // Get provider type for sending
    let providerType = 'SolanaOASIS';
    const provider = nft.onChainProvider || nft.provider;
    if (provider) {
        const providerStr = typeof provider === 'object' ? (provider.name || provider.value || '') : String(provider);
        if (providerStr.includes('Solana')) providerType = 'SolanaOASIS';
        else if (providerStr.includes('Ethereum')) providerType = 'EthereumOASIS';
        else if (providerStr.includes('Polygon')) providerType = 'PolygonOASIS';
        else if (providerStr.includes('Arbitrum')) providerType = 'ArbitrumOASIS';
        else if (providerStr.includes('Base')) providerType = 'BaseOASIS';
    }
    
    // Format date
    let dateStr = '';
    if (createdDate) {
        try {
            const date = new Date(createdDate);
            dateStr = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        } catch (e) {
            dateStr = '';
        }
    }
    
    const explorerUrl = getExplorerUrl(chain, txHash, tokenAddress);
    const logoUrl = getChainLogo(chain);
    
    // Get wallet address (from NFT or current avatar)
    const fromWalletAddress = nft.oasismintWalletAddress || nft.mintWalletAddress || nft.walletAddress || '';
    
    // Get additional NFT data
    const metadata = nft.metaData || nft.metadata || {};
    const traits = metadata.attributes || metadata.traits || [];
    const price = nft.price || metadata.price || null;
    const symbol = nft.symbol || metadata.symbol || '';
    const ownerAddress = nft.ownerAddress || fromWalletAddress || '';
    const standard = nft.nftStandardType || nft.standard || 'Unknown';
    const standardStr = typeof standard === 'object' ? (standard.name || standard.value || 'Unknown') : String(standard);
    
    // Create modal
    const modal = document.createElement('div');
    modal.id = 'nft-details-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.95);
        z-index: 10000;
        overflow-y: auto;
        padding: 0;
    `;
    
    modal.innerHTML = `
        <div style="
            min-height: 100vh;
            background: rgba(17, 24, 39, 0.98);
            position: relative;
        ">
            <!-- Header -->
            <div style="
                position: sticky;
                top: 0;
                background: rgba(17, 24, 39, 0.98);
                border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                padding: 1rem 2rem;
                display: flex;
                justify-content: space-between;
                align-items: center;
                z-index: 10;
                backdrop-filter: blur(10px);
            ">
                <h1 style="color: var(--text-primary); font-size: 1.25rem; font-weight: 600; margin: 0;">${escapeHtml(title)}</h1>
                <button 
                    onclick="document.getElementById('nft-details-modal').remove()"
                    style="
                        background: rgba(255, 255, 255, 0.1);
                        border: none;
                        border-radius: 50%;
                        width: 2.5rem;
                        height: 2.5rem;
                        color: var(--text-primary);
                        cursor: pointer;
                        font-size: 1.5rem;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        transition: all 0.2s;
                    "
                    onmouseover="this.style.background='rgba(255, 255, 255, 0.2)';"
                    onmouseout="this.style.background='rgba(255, 255, 255, 0.1)';"
                >&times;</button>
            </div>
            
            <!-- Main Content -->
            <div style="
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 2rem;
                padding: 2rem;
                max-width: 1400px;
                margin: 0 auto;
            ">
                <!-- Left Column: Image -->
                <div style="position: sticky; top: 5rem; height: fit-content;">
                    <div style="
                        background: rgba(0, 0, 0, 0.4);
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        border-radius: 1rem;
                        padding: 1rem;
                        margin-bottom: 1rem;
                    ">
                        ${imageUrl ? `
                            <img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(title)}" style="
                                width: 100%;
                                height: auto;
                                border-radius: 0.5rem;
                                display: block;
                            " />
                        ` : `
                            <div style="
                                width: 100%;
                                aspect-ratio: 1;
                                background: rgba(0, 0, 0, 0.4);
                                border-radius: 0.5rem;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                font-size: 6rem;
                                color: var(--text-tertiary);
                            ">🖼️</div>
                        `}
                    </div>
                    
                    ${explorerUrl ? `
                        <a href="${explorerUrl}" target="_blank" class="btn-secondary" style="width: 100%; text-align: center; padding: 0.75rem; display: block;">
                            View on Explorer →
                        </a>
                    ` : ''}
                </div>
                
                <!-- Right Column: Details -->
                <div>
                    <!-- Title and Collection Info -->
                    <div style="margin-bottom: 2rem;">
                        <h2 style="color: var(--text-primary); font-size: 2rem; font-weight: 700; margin: 0 0 0.5rem 0;">${escapeHtml(title)}</h2>
                        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1rem;">
                            ${logoUrl ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(chain)}" style="width: 1.5rem; height: 1.5rem; object-fit: contain;" />` : ''}
                            <span style="color: var(--text-secondary); font-size: 1rem;">${escapeHtml(chain)}</span>
                            <span style="color: var(--text-tertiary); font-size: 0.875rem;">•</span>
                            <span style="color: var(--text-secondary); font-size: 0.875rem; background: rgba(255, 255, 255, 0.1); padding: 0.25rem 0.5rem; border-radius: 0.25rem;">${escapeHtml(standardStr)}</span>
                            ${nftId ? `<span style="color: var(--text-tertiary); font-size: 0.875rem;">• TOKEN #${escapeHtml(String(nftId).substring(0, 8))}</span>` : ''}
                        </div>
                        ${description ? `<p style="color: var(--text-secondary); font-size: 1rem; line-height: 1.6; margin: 0;">${escapeHtml(description)}</p>` : ''}
                    </div>
                    
                    <!-- Ownership -->
                    ${ownerAddress ? `
                        <div style="
                            background: rgba(0, 0, 0, 0.4);
                            border: 1px solid rgba(255, 255, 255, 0.1);
                            border-radius: 0.5rem;
                            padding: 1rem;
                            margin-bottom: 1.5rem;
                        ">
                            <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 0.5rem;">Owned by</div>
                            <code style="color: var(--text-primary); font-size: 0.875rem; font-family: monospace; word-break: break-all;">
                                ${escapeHtml(ownerAddress)}
                            </code>
                        </div>
                    ` : ''}
                    
                    <!-- Price Info (if available) -->
                    ${price !== null ? `
                        <div style="
                            background: rgba(0, 0, 0, 0.4);
                            border: 1px solid rgba(255, 255, 255, 0.1);
                            border-radius: 0.5rem;
                            padding: 1.5rem;
                            margin-bottom: 1.5rem;
                        ">
                            <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 0.5rem;">Price</div>
                            <div style="color: var(--text-primary); font-size: 1.5rem; font-weight: 600;">
                                ${escapeHtml(String(price))} ${symbol ? escapeHtml(symbol) : ''}
                            </div>
                        </div>
                    ` : ''}
                    
                    <!-- Tabs -->
                    <div style="margin-bottom: 1.5rem;">
                        <div style="display: flex; gap: 0.5rem; border-bottom: 1px solid rgba(255, 255, 255, 0.1);">
                            <button 
                                onclick="switchNFTDetailsTab('details')"
                                class="nft-details-tab active"
                                data-tab="details"
                                style="
                                    background: transparent;
                                    border: none;
                                    color: var(--text-primary);
                                    padding: 0.75rem 1.5rem;
                                    cursor: pointer;
                                    font-size: 0.875rem;
                                    border-bottom: 2px solid var(--text-primary);
                                    margin-bottom: -1px;
                                "
                            >Details</button>
                            <button 
                                onclick="switchNFTDetailsTab('send')"
                                class="nft-details-tab"
                                data-tab="send"
                                style="
                                    background: transparent;
                                    border: none;
                                    color: var(--text-secondary);
                                    padding: 0.75rem 1.5rem;
                                    cursor: pointer;
                                    font-size: 0.875rem;
                                    border-bottom: 2px solid transparent;
                                    margin-bottom: -1px;
                                    transition: all 0.2s;
                                "
                                onmouseover="this.style.color='var(--text-primary)';"
                                onmouseout="this.style.color='var(--text-secondary)';"
                            >Send</button>
                            ${traits.length > 0 ? `
                                <button 
                                    onclick="switchNFTDetailsTab('traits')"
                                    class="nft-details-tab"
                                    data-tab="traits"
                                    style="
                                        background: transparent;
                                        border: none;
                                        color: var(--text-secondary);
                                        padding: 0.75rem 1.5rem;
                                        cursor: pointer;
                                        font-size: 0.875rem;
                                        border-bottom: 2px solid transparent;
                                        margin-bottom: -1px;
                                        transition: all 0.2s;
                                    "
                                    onmouseover="this.style.color='var(--text-primary)';"
                                    onmouseout="this.style.color='var(--text-secondary)';"
                                >Traits (${traits.length})</button>
                            ` : ''}
                        </div>
                    </div>
                    
                    <!-- Tab Content: Details -->
                    <div id="nft-tab-details" class="nft-tab-content" style="display: block;">
                        <div style="
                            background: rgba(0, 0, 0, 0.4);
                            border: 1px solid rgba(255, 255, 255, 0.1);
                            border-radius: 0.5rem;
                            padding: 1.5rem;
                        ">
                            <h3 style="color: var(--text-primary); margin-bottom: 1.5rem; font-size: 1.125rem; font-weight: 600;">Information</h3>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                                ${dateStr ? `
                                    <div>
                                        <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 0.25rem;">Minted</div>
                                        <div style="color: var(--text-primary); font-size: 0.875rem;">${escapeHtml(dateStr)}</div>
                                    </div>
                                ` : ''}
                                ${standardStr ? `
                                    <div>
                                        <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 0.25rem;">Standard</div>
                                        <div style="color: var(--text-primary); font-size: 0.875rem;">${escapeHtml(standardStr)}</div>
                                    </div>
                                ` : ''}
                                ${chain ? `
                                    <div>
                                        <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 0.25rem;">Blockchain</div>
                                        <div style="color: var(--text-primary); font-size: 0.875rem;">${escapeHtml(chain)}</div>
                                    </div>
                                ` : ''}
                                ${providerType ? `
                                    <div>
                                        <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 0.25rem;">Provider</div>
                                        <div style="color: var(--text-primary); font-size: 0.875rem;">${escapeHtml(providerType)}</div>
                                    </div>
                                ` : ''}
                            </div>
                            
                            ${tokenAddress ? `
                                <div style="margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid rgba(255, 255, 255, 0.1);">
                                    <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 0.5rem;">Token Address</div>
                                    <code style="
                                        color: var(--text-primary);
                                        font-size: 0.875rem;
                                        font-family: monospace;
                                        background: rgba(0, 0, 0, 0.4);
                                        padding: 0.5rem;
                                        border-radius: 0.25rem;
                                        display: block;
                                        word-break: break-all;
                                    ">${escapeHtml(tokenAddress)}</code>
                                </div>
                            ` : ''}
                            
                            ${fromWalletAddress ? `
                                <div style="margin-top: 1rem;">
                                    <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 0.5rem;">Wallet Address</div>
                                    <code style="
                                        color: var(--text-primary);
                                        font-size: 0.875rem;
                                        font-family: monospace;
                                        background: rgba(0, 0, 0, 0.4);
                                        padding: 0.5rem;
                                        border-radius: 0.25rem;
                                        display: block;
                                        word-break: break-all;
                                    ">${escapeHtml(fromWalletAddress)}</code>
                                </div>
                            ` : ''}
                            
                            ${txHash ? `
                                <div style="margin-top: 1rem;">
                                    <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 0.5rem;">Mint Transaction</div>
                                    <code style="
                                        color: var(--text-primary);
                                        font-size: 0.875rem;
                                        font-family: monospace;
                                        background: rgba(0, 0, 0, 0.4);
                                        padding: 0.5rem;
                                        border-radius: 0.25rem;
                                        display: block;
                                        word-break: break-all;
                                    ">${escapeHtml(txHash)}</code>
                                </div>
                            ` : ''}
                            
                            ${sendTxHash ? `
                                <div style="margin-top: 1rem;">
                                    <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: 0.5rem;">Send Transaction</div>
                                    <code style="
                                        color: var(--text-primary);
                                        font-size: 0.875rem;
                                        font-family: monospace;
                                        background: rgba(0, 0, 0, 0.4);
                                        padding: 0.5rem;
                                        border-radius: 0.25rem;
                                        display: block;
                                        word-break: break-all;
                                    ">${escapeHtml(sendTxHash)}</code>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                    
                    <!-- Tab Content: Send -->
                    <div id="nft-tab-send" class="nft-tab-content" style="display: none;">
                        <div style="
                            background: rgba(0, 0, 0, 0.4);
                            border: 1px solid rgba(255, 255, 255, 0.1);
                            border-radius: 0.5rem;
                            padding: 1.5rem;
                        ">
                            <h3 style="color: var(--text-primary); margin-bottom: 1rem; font-size: 1.125rem; font-weight: 600;">Send NFT</h3>
                            <div style="display: flex; flex-direction: column; gap: 1rem;">
                                <div>
                                    <label style="display: block; color: var(--text-secondary); margin-bottom: 0.5rem; font-size: 0.875rem;">Recipient Address</label>
                                    <input 
                                        type="text" 
                                        id="nft-send-to-address" 
                                        placeholder="Enter wallet address or avatar ID"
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
                                <div>
                                    <label style="display: block; color: var(--text-secondary); margin-bottom: 0.5rem; font-size: 0.875rem;">Memo (Optional)</label>
                                    <input 
                                        type="text" 
                                        id="nft-send-memo" 
                                        placeholder="Optional memo text"
                                        style="
                                            width: 100%;
                                            padding: 0.75rem;
                                            background: rgba(0, 0, 0, 0.4);
                                            border: 1px solid rgba(255, 255, 255, 0.1);
                                            border-radius: 0.5rem;
                                            color: var(--text-primary);
                                            font-size: 0.875rem;
                                        "
                                    />
                                </div>
                                <div id="nft-send-status" style="min-height: 1.5rem;"></div>
                                <button 
                                    onclick="sendNFT('${nftId}', '${escapeHtml(fromWalletAddress)}', '${escapeHtml(providerType)}')"
                                    class="btn-primary"
                                    style="width: 100%; padding: 0.75rem; font-size: 1rem;"
                                >
                                    Send NFT
                                </button>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Tab Content: Traits -->
                    ${traits.length > 0 ? `
                        <div id="nft-tab-traits" class="nft-tab-content" style="display: none;">
                            <div style="
                                background: rgba(0, 0, 0, 0.4);
                                border: 1px solid rgba(255, 255, 255, 0.1);
                                border-radius: 0.5rem;
                                padding: 1.5rem;
                            ">
                                <h3 style="color: var(--text-primary); margin-bottom: 1.5rem; font-size: 1.125rem; font-weight: 600;">Traits</h3>
                                <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem;">
                                    ${traits.map(trait => {
                                        const traitType = trait.trait_type || trait.name || 'Unknown';
                                        const traitValue = trait.value || '';
                                        return `
                                            <div style="
                                                background: rgba(0, 0, 0, 0.4);
                                                border: 1px solid rgba(255, 255, 255, 0.1);
                                                border-radius: 0.5rem;
                                                padding: 1rem;
                                            ">
                                                <div style="color: var(--text-tertiary); font-size: 0.75rem; margin-bottom: 0.5rem; text-transform: uppercase;">${escapeHtml(traitType)}</div>
                                                <div style="color: var(--text-primary); font-size: 1rem; font-weight: 500;">${escapeHtml(String(traitValue))}</div>
                                            </div>
                                        `;
                                    }).join('')}
                                </div>
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Close on overlay click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

/**
 * Switch NFT Details Tab
 */
function switchNFTDetailsTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.nft-tab-content').forEach(content => {
        content.style.display = 'none';
    });
    
    // Remove active class from all tabs
    document.querySelectorAll('.nft-details-tab').forEach(tab => {
        tab.classList.remove('active');
        tab.style.color = 'var(--text-secondary)';
        tab.style.borderBottomColor = 'transparent';
    });
    
    // Show selected tab content
    const content = document.getElementById(`nft-tab-${tabName}`);
    if (content) {
        content.style.display = 'block';
    }
    
    // Activate selected tab
    const tab = document.querySelector(`[data-tab="${tabName}"]`);
    if (tab) {
        tab.classList.add('active');
        tab.style.color = 'var(--text-primary)';
        tab.style.borderBottomColor = 'var(--text-primary)';
    }
}

/**
 * Send NFT to another address
 */
async function sendNFT(nftId, fromWalletAddress, providerType) {
    const toAddress = document.getElementById('nft-send-to-address')?.value?.trim();
    const memoText = document.getElementById('nft-send-memo')?.value?.trim() || '';
    const statusDiv = document.getElementById('nft-send-status');
    
    if (!toAddress) {
        if (statusDiv) statusDiv.innerHTML = '<p style="color: #f87171; font-size: 0.875rem;">Please enter recipient address</p>';
        return;
    }
    
    if (!fromWalletAddress) {
        if (statusDiv) statusDiv.innerHTML = '<p style="color: #f87171; font-size: 0.875rem;">Source wallet address not found</p>';
        return;
    }
    
    refreshNFTGalleryAuth();
    
    if (!nftGalleryState.authToken || !nftGalleryState.avatarId) {
        if (statusDiv) statusDiv.innerHTML = '<p style="color: #f87171; font-size: 0.875rem;">You must be logged in to send NFTs</p>';
        return;
    }
    
    if (statusDiv) statusDiv.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.875rem;">Sending NFT...</p>';
    
    try {
        const baseUrl = nftGalleryState.baseUrl;
        let response;
        
        const requestBody = {
            FromWalletAddress: fromWalletAddress,
            ToWalletAddress: toAddress,
            FromProvider: providerType,
            ToProvider: providerType,
            Amount: 1,
            MemoText: memoText,
            WaitTillNFTSent: false
        };
        
        if (typeof oasisAPI !== 'undefined' && oasisAPI.request) {
            response = await oasisAPI.request('/api/nft/send-nft', {
                method: 'POST',
                body: JSON.stringify(requestBody)
            });
        } else {
            const fetchResponse = await fetch(`${baseUrl}/api/nft/send-nft`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${nftGalleryState.authToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });
            
            if (!fetchResponse.ok) {
                const errorData = await fetchResponse.json().catch(() => ({ message: fetchResponse.statusText }));
                throw new Error(errorData.message || 'Failed to send NFT');
            }
            
            response = await fetchResponse.json();
        }
        
        if (response.isError) {
            throw new Error(response.message || 'Failed to send NFT');
        }
        
        const txHash = response.result?.sendNFTTransactionHash || response.result?.transactionHash || response.transactionHash;
        
        if (statusDiv) {
            statusDiv.innerHTML = `
                <div style="color: #4ade80; font-size: 0.875rem; margin-bottom: 0.5rem;">
                    ✓ NFT sent successfully!
                </div>
                ${txHash ? `
                    <div style="font-size: 0.75rem; color: var(--text-secondary); word-break: break-all;">
                        Transaction: ${txHash}
                    </div>
                ` : ''}
            `;
        }
        
        // Close modal after a delay
        setTimeout(() => {
            const modal = document.getElementById('nft-details-modal');
            if (modal) modal.remove();
            // Reload NFTs to refresh the list
            loadNFTs();
        }, 2000);
        
    } catch (error) {
        console.error('Error sending NFT:', error);
        if (statusDiv) {
            statusDiv.innerHTML = `<p style="color: #f87171; font-size: 0.875rem;">Error: ${escapeHtml(error.message || 'Failed to send NFT')}</p>`;
        }
    }
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize on load
if (typeof window !== 'undefined') {
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initNFTGallery);
    } else {
        initNFTGallery();
    }

    // Export functions
    window.loadNFTs = loadNFTs;
    window.renderNFTGallery = renderNFTGallery;
    window.renderNFTPreview = renderNFTPreview;
    window.filterNFTGallery = filterNFTGallery;
    window.deleteNFT = deleteNFT;
    window.showNFTDetails = showNFTDetails;
    window.sendNFT = sendNFT;
    window.switchNFTDetailsTab = switchNFTDetailsTab;
    window.nftGalleryState = nftGalleryState;
}
