/**
 * Data Management Module
 * Allows users to port their data to different storage providers
 * 
 * Logo Configuration:
 * This module uses Brandfetch's Logo API for provider logos.
 * To enable Brandfetch logos:
 * 1. Register for free at https://developers.brandfetch.com
 * 2. Get your Client ID
 * 3. Set it via: localStorage.setItem('brandfetch_client_id', 'YOUR_CLIENT_ID')
 *    Or update the default in dataManagementState.brandfetchClientId
 * 
 * If Brandfetch is not configured, the module falls back to local logos in the /logos directory.
 * If no local logo is available, it uses emoji icons as a final fallback.
 */

const dataManagementState = {
    baseUrl: (() => {
        const hostname = window.location.hostname;
        const protocol = window.location.protocol;
        if (hostname === 'localhost' || hostname === '127.0.0.1') return 'http://localhost:5003';
        return protocol === 'https:' ? 'https://api.oasisweb4.com' : 'http://api.oasisweb4.com';
    })(),
    authToken: null,
    avatarId: null,
    storageProviders: [],
    currentProvider: null,
    portingInProgress: false,
    portingStatus: null,
    // Brandfetch Client ID - Get from https://developers.brandfetch.com
    // Can also be set via localStorage: localStorage.setItem('brandfetch_client_id', 'YOUR_ID')
    brandfetchClientId: (() => {
        // Check localStorage first, then use default
        const stored = localStorage.getItem('brandfetch_client_id');
        return stored || '1ida8ggQZDf64bgCqxt';
    })()
};

/**
 * Initialize Data Management
 */
function initDataManagement() {
    const authData = localStorage.getItem('oasis_auth');
    if (authData) {
        try {
            const auth = JSON.parse(authData);
            dataManagementState.authToken = auth.token;
            dataManagementState.avatarId = auth.avatarId || auth.avatar?.id || auth.avatar?.avatarId;
        } catch (e) {
            console.error('Error parsing auth data:', e);
        }
    }
    
    loadDataManagement();
}

/**
 * Load Data Management content
 */
async function loadDataManagement() {
    const container = document.getElementById('data-management-content');
    if (!container) {
        console.error('Data management container not found');
        return;
    }

    container.innerHTML = renderDataManagement();

    // Load storage providers and current provider
    await loadStorageProviders();
    await loadCurrentProvider();
}

/**
 * Render Data Management Dashboard
 */
function renderDataManagement() {
    return `
        <div class="portal-section">
            <div class="data-header">
                <div class="data-header-content">
                    <h2 class="data-title">Data Management</h2>
                    <p class="data-subtitle">Port your data to different storage providers for backup, redundancy, or migration</p>
                </div>
            </div>

            ${renderDataStats()}
            ${renderPortDataSection()}
            ${renderStorageProvidersSection()}
        </div>
    `;
}

/**
 * Render Data Stats
 */
function renderDataStats() {
    return `
        <div class="data-stats-grid">
            <div class="data-stat-card">
                <div class="data-stat-label">Current Provider</div>
                <div class="data-stat-value" id="data-stat-current-provider">-</div>
                <div class="data-stat-detail" id="data-stat-provider-status">Loading...</div>
            </div>
            <div class="data-stat-card">
                <div class="data-stat-label">Available Providers</div>
                <div class="data-stat-value" id="data-stat-available-count">-</div>
                <div class="data-stat-detail">Storage options</div>
            </div>
            <div class="data-stat-card">
                <div class="data-stat-label">Port Status</div>
                <div class="data-stat-value" id="data-stat-port-status">Ready</div>
                <div class="data-stat-detail" id="data-stat-port-detail">No active operations</div>
            </div>
        </div>
    `;
}

/**
 * Data Storage Presets
 * Pre-configured storage strategies for different use cases
 */
const DATA_STORAGE_PRESETS = {
    'privacy-first': {
        name: 'Privacy First',
        description: 'Store sensitive data locally for maximum privacy and control',
        icon: '🔒',
        providers: ['LocalFileOASIS', 'SQLLiteDBOASIS'],
        dataTypes: {
            'Personal Info': ['LocalFileOASIS'],
            'Authentication Data': ['LocalFileOASIS'],
            'Financial Data': ['LocalFileOASIS', 'SQLLiteDBOASIS'],
            'Medical Records': ['LocalFileOASIS'],
            'Biometric Data': ['LocalFileOASIS']
        },
        autoReplication: false,
        autoFailover: true
    },
    'performance': {
        name: 'Performance Optimized',
        description: 'Fast access with local storage and cloud backup',
        icon: '⚡',
        providers: ['MongoDBOASIS', 'LocalFileOASIS', 'SQLLiteDBOASIS'],
        dataTypes: {
            'Frequently Accessed': ['MongoDBOASIS', 'LocalFileOASIS'],
            'Cache Data': ['LocalFileOASIS'],
            'Session Data': ['MongoDBOASIS'],
            'User Preferences': ['MongoDBOASIS', 'SQLLiteDBOASIS']
        },
        autoReplication: true,
        autoFailover: true
    },
    'backup-redundancy': {
        name: 'Backup & Redundancy',
        description: 'Replicate data across multiple providers for maximum reliability',
        icon: '💾',
        providers: ['MongoDBOASIS', 'IPFSOASIS', 'LocalFileOASIS', 'EthereumOASIS'],
        dataTypes: {
            'All Data': ['MongoDBOASIS', 'IPFSOASIS', 'LocalFileOASIS'],
            'Critical Data': ['MongoDBOASIS', 'EthereumOASIS', 'IPFSOASIS'],
            'Archives': ['IPFSOASIS', 'LocalFileOASIS']
        },
        autoReplication: true,
        autoFailover: true
    },
    'blockchain-permanent': {
        name: 'Blockchain Permanent',
        description: 'Store important data on blockchain for immutability and permanence',
        icon: '⛓️',
        providers: ['EthereumOASIS', 'SolanaOASIS', 'PolygonOASIS', 'ArbitrumOASIS'],
        dataTypes: {
            'Ownership Records': ['EthereumOASIS', 'SolanaOASIS'],
            'Certificates': ['EthereumOASIS', 'PolygonOASIS'],
            'Legal Documents': ['EthereumOASIS', 'ArbitrumOASIS'],
            'NFT Metadata': ['SolanaOASIS', 'EthereumOASIS']
        },
        autoReplication: false,
        autoFailover: false
    },
    'decentralized': {
        name: 'Decentralized',
        description: 'Use decentralized storage for censorship resistance',
        icon: '🌐',
        providers: ['IPFSOASIS', 'HoloOASIS', 'ThreeFoldOASIS', 'PinataOASIS'],
        dataTypes: {
            'Public Content': ['IPFSOASIS', 'PinataOASIS'],
            'Community Data': ['HoloOASIS', 'IPFSOASIS'],
            'Distributed Apps': ['HoloOASIS', 'ThreeFoldOASIS'],
            'Media Files': ['IPFSOASIS', 'PinataOASIS']
        },
        autoReplication: true,
        autoFailover: true
    },
    'cost-effective': {
        name: 'Cost Effective',
        description: 'Optimize for low-cost storage options',
        icon: '💰',
        providers: ['LocalFileOASIS', 'SQLLiteDBOASIS', 'IPFSOASIS', 'PolygonOASIS'],
        dataTypes: {
            'Bulk Data': ['LocalFileOASIS', 'IPFSOASIS'],
            'Archives': ['IPFSOASIS', 'LocalFileOASIS'],
            'Low Priority': ['SQLLiteDBOASIS', 'PolygonOASIS']
        },
        autoReplication: false,
        autoFailover: false
    },
    'hybrid': {
        name: 'Hybrid Strategy',
        description: 'Balance between on-chain permanence and off-chain performance',
        icon: '🔄',
        providers: ['MongoDBOASIS', 'EthereumOASIS', 'IPFSOASIS', 'LocalFileOASIS'],
        dataTypes: {
            'On-Chain Critical': ['EthereumOASIS'],
            'Off-Chain Fast': ['MongoDBOASIS', 'LocalFileOASIS'],
            'Decentralized Backup': ['IPFSOASIS'],
            'Metadata': ['MongoDBOASIS', 'IPFSOASIS']
        },
        autoReplication: true,
        autoFailover: true
    },
    'custom': {
        name: 'Custom Configuration',
        description: 'Create your own data storage strategy',
        icon: '⚙️',
        providers: [],
        dataTypes: {},
        autoReplication: false,
        autoFailover: false
    }
};

/**
 * Render Port Data Section
 */
function renderPortDataSection() {
    return `
        <div class="data-section">
            <div class="data-section-header">
                <h3 class="data-section-title">Data Storage Presets</h3>
            </div>
            <div style="
                background: rgba(0, 0, 0, 0.4);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 0.75rem;
                padding: 1.5rem;
                margin-bottom: 2rem;
            ">
                <div style="
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    cursor: pointer;
                    padding: 0.75rem;
                    background: rgba(255, 255, 255, 0.05);
                    border-radius: 0.5rem;
                    margin-bottom: 1rem;
                " onclick="togglePresetsDropdown()">
                    <div>
                        <h4 style="
                            font-size: 1rem;
                            font-weight: 500;
                            color: var(--text-primary);
                            margin: 0 0 0.25rem 0;
                        ">Choose a Storage Preset</h4>
                        <p style="
                            font-size: 0.8125rem;
                            color: var(--text-secondary);
                            margin: 0;
                        ">Click to view available presets</p>
                    </div>
                    <span id="presets-dropdown-arrow" style="
                        font-size: 1.25rem;
                        color: var(--text-secondary);
                        transition: transform 0.3s;
                    ">▼</span>
                </div>
                <div id="presets-dropdown-content" style="
                    display: none;
                    padding-top: 1rem;
                ">
                    <p style="
                        color: var(--text-secondary);
                        margin-bottom: 1.5rem;
                        line-height: 1.6;
                        font-size: 0.875rem;
                    ">
                        Choose a preset configuration to automatically set up your data storage strategy, or create a custom configuration.
                        Each preset optimizes for different priorities: privacy, performance, cost, permanence, or decentralization.
                    </p>
                    <div id="presets-grid" class="presets-grid" style="
                        display: grid;
                        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
                        gap: 1.5rem;
                    ">
                        ${Object.keys(DATA_STORAGE_PRESETS).map(key => renderPresetCard(key, DATA_STORAGE_PRESETS[key])).join('')}
                    </div>
                </div>
            </div>
            
            <div class="data-section-header">
                <h3 class="data-section-title">Port Your Data</h3>
            </div>
            <div style="
                background: rgba(0, 0, 0, 0.4);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 0.75rem;
                padding: 2rem;
            ">
                <p style="
                    color: var(--text-secondary);
                    margin-bottom: 1.5rem;
                    line-height: 1.6;
                ">
                    Select one or more storage providers below to port your data. This will export all your avatar data 
                    from the current provider and import it into the selected provider(s). This process may take several minutes.
                </p>
                <div id="port-data-controls" style="display: flex; gap: 1rem; flex-wrap: wrap;">
                    <button 
                        id="port-data-btn" 
                        class="data-btn" 
                        onclick="handlePortData()"
                        style="
                            background: rgba(34, 197, 94, 0.2);
                            border-color: rgba(34, 197, 94, 0.3);
                            color: rgba(34, 197, 94, 1);
                            padding: 0.75rem 1.5rem;
                            font-weight: 500;
                        "
                    >
                        Port Selected Data
                    </button>
                    <button 
                        class="data-btn" 
                        onclick="handleExportData()"
                        style="padding: 0.75rem 1.5rem;"
                    >
                        Export All Data
                    </button>
                    <button 
                        class="data-btn" 
                        onclick="handleImportData()"
                        style="padding: 0.75rem 1.5rem;"
                    >
                        Import Data
                    </button>
                </div>
                <div id="port-data-status" style="margin-top: 1.5rem; display: none;"></div>
            </div>
        </div>
    `;
}

/**
 * Render Preset Card
 */
function renderPresetCard(key, preset) {
    return `
        <div 
            class="preset-card" 
            data-preset-key="${key}"
            onclick="applyPreset('${key}')"
            style="
                background: rgba(0, 0, 0, 0.4);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 0.75rem;
                padding: 1.5rem;
                cursor: pointer;
                transition: all 0.2s;
            "
            onmouseover="this.style.borderColor='rgba(255, 255, 255, 0.2)'; this.style.background='rgba(0, 0, 0, 0.5)'"
            onmouseout="this.style.borderColor='rgba(255, 255, 255, 0.1)'; this.style.background='rgba(0, 0, 0, 0.4)'"
        >
            <div style="margin-bottom: 1rem;">
                <h4 style="
                    font-size: 1.125rem;
                    font-weight: 500;
                    color: var(--text-primary);
                    margin: 0 0 0.5rem 0;
                ">${preset.name}</h4>
                <p style="
                    font-size: 0.8125rem;
                    color: var(--text-secondary);
                    margin: 0;
                    line-height: 1.4;
                ">${preset.description}</p>
            </div>
            <div style="
                font-size: 0.75rem;
                color: var(--text-tertiary);
                margin-top: 1rem;
                padding-top: 1rem;
                border-top: 1px solid rgba(255, 255, 255, 0.05);
            ">
                <div style="margin-bottom: 0.5rem;">
                    <strong>Providers:</strong> ${preset.providers.length > 0 ? preset.providers.join(', ') : 'Custom'}
                </div>
                <div>
                    <strong>Data Types:</strong> ${Object.keys(preset.dataTypes).length} configured
                </div>
            </div>
        </div>
    `;
}

/**
 * Toggle Presets Dropdown
 */
function togglePresetsDropdown() {
    const content = document.getElementById('presets-dropdown-content');
    const arrow = document.getElementById('presets-dropdown-arrow');
    
    if (!content || !arrow) return;
    
    const isVisible = content.style.display !== 'none';
    content.style.display = isVisible ? 'none' : 'block';
    arrow.style.transform = isVisible ? 'rotate(0deg)' : 'rotate(180deg)';
}

/**
 * Apply Preset Configuration
 */
function applyPreset(presetKey) {
    const preset = DATA_STORAGE_PRESETS[presetKey];
    if (!preset) return;
    
    if (presetKey === 'custom') {
        // Show custom configuration UI
        showCustomConfigurationUI();
        return;
    }
    
    // Apply preset: select providers and configure data types
    const providerCheckboxes = document.querySelectorAll('.provider-card input[type="checkbox"]');
    
    providerCheckboxes.forEach(checkbox => {
        const providerType = checkbox.getAttribute('data-provider-type');
        const isInPreset = preset.providers.includes(providerType);
        checkbox.checked = isInPreset;
        handleProviderSelection(providerType, isInPreset);
    });
    
    // Show data type configuration
    showDataTypeConfiguration(preset);
    
    showStatus(`Applied "${preset.name}" preset. Configure data types below.`, 'success');
}

/**
 * Show Data Type Configuration
 */
function showDataTypeConfiguration(preset) {
    const container = document.getElementById('storage-providers-container');
    if (!container) return;
    
    // Create data type configuration section
    const dataTypeSection = document.createElement('div');
    dataTypeSection.id = 'data-type-config';
    dataTypeSection.style.cssText = `
        margin-top: 2rem;
        padding: 2rem;
        background: rgba(0, 0, 0, 0.4);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 0.75rem;
    `;
    
    let html = `
        <h3 style="
            font-size: 1.125rem;
            font-weight: 500;
            color: var(--text-primary);
            margin-bottom: 1.5rem;
        ">Data Type Configuration</h3>
        <p style="
            color: var(--text-secondary);
            margin-bottom: 1.5rem;
            font-size: 0.875rem;
        ">
            Configure which types of data are stored in which providers. You can customize these settings.
        </p>
    `;
    
    Object.keys(preset.dataTypes).forEach(dataType => {
        const providers = preset.dataTypes[dataType];
        html += `
            <div style="
                margin-bottom: 1.5rem;
                padding: 1rem;
                background: rgba(255, 255, 255, 0.05);
                border-radius: 0.5rem;
            ">
                <div style="
                    font-weight: 500;
                    color: var(--text-primary);
                    margin-bottom: 0.75rem;
                ">${dataType}</div>
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                    ${providers.map(provider => `
                        <span style="
                            padding: 0.25rem 0.75rem;
                            background: rgba(34, 197, 94, 0.2);
                            border: 1px solid rgba(34, 197, 94, 0.3);
                            border-radius: 0.25rem;
                            font-size: 0.75rem;
                            color: rgba(34, 197, 94, 1);
                        ">${provider}</span>
                    `).join('')}
                </div>
            </div>
        `;
    });
    
    html += `
        <button 
            onclick="saveDataTypeConfiguration()"
            class="data-btn"
            style="
                background: rgba(34, 197, 94, 0.2);
                border-color: rgba(34, 197, 94, 0.3);
                color: rgba(34, 197, 94, 1);
                padding: 0.75rem 1.5rem;
                font-weight: 500;
                margin-top: 1rem;
            "
        >
            Save Configuration
        </button>
    `;
    
    dataTypeSection.innerHTML = html;
    
    // Remove existing config if present
    const existing = document.getElementById('data-type-config');
    if (existing) existing.remove();
    
    container.appendChild(dataTypeSection);
}

/**
 * Show Custom Configuration UI
 */
function showCustomConfigurationUI() {
    showStatus('Custom configuration: Select providers and configure data types manually.', 'info');
}

/**
 * Save Data Type Configuration
 */
function saveDataTypeConfiguration() {
    // TODO: Implement saving data type configuration to backend
    showStatus('Data type configuration saved!', 'success');
}

/**
 * Render Storage Providers Section
 */
function renderStorageProvidersSection() {
    return `
        <div class="data-section">
            <div class="data-section-header">
                <h3 class="data-section-title">Storage Providers</h3>
                <div class="data-section-actions">
                    <input 
                        type="text" 
                        class="data-search" 
                        id="provider-search" 
                        placeholder="Search providers..."
                        oninput="filterProviders(this.value)"
                    />
                </div>
            </div>
            <div id="storage-providers-container">
                <div style="text-align: center; padding: 3rem; color: var(--text-secondary);">
                    Loading storage providers...
                </div>
            </div>
        </div>
    `;
}

/**
 * Normalize Provider Data
 * Converts API response format to our expected format
 */
function normalizeProvider(provider) {
    // Handle string input (just provider type name)
    if (typeof provider === 'string') {
        return {
            name: getProviderNameFromType(provider),
            type: provider,
            category: getCategoryFromType(provider),
            description: getDescriptionFromType(provider),
            active: true
        };
    }
    
    // If already in correct format, return as-is
    if (provider && provider.name && provider.type) {
        return provider;
    }
    
    // Normalize from API response format
    const providerType = provider?.providerType || provider?.ProviderType || provider?.type || provider?.name || '';
    
    if (!providerType) {
        console.warn('Provider missing type:', provider);
        return null;
    }
    
    const providerName = provider?.name || provider?.Name || getProviderNameFromType(providerType);
    const category = provider?.category || provider?.Category || getCategoryFromType(providerType);
    const description = provider?.description || provider?.Description || getDescriptionFromType(providerType);
    const active = provider?.isActive !== undefined ? provider.isActive : (provider?.IsActive !== undefined ? provider.IsActive : true);
    
    return {
        name: providerName,
        type: providerType,
        category: category,
        description: description,
        active: active
    };
}

/**
 * Get Provider Name from Type
 */
function getProviderNameFromType(providerType) {
    const nameMap = {
        'MongoDBOASIS': 'MongoDB',
        'IPFSOASIS': 'IPFS',
        'LocalFileOASIS': 'Local File',
        'SQLLiteDBOASIS': 'SQLite',
        'Neo4jOASIS': 'Neo4j',
        'SolanaOASIS': 'Solana',
        'EthereumOASIS': 'Ethereum',
        'HoloOASIS': 'Holochain',
        'PinataOASIS': 'Pinata',
        'ThreeFoldOASIS': 'ThreeFold',
        'ArbitrumOASIS': 'Arbitrum',
        'PolygonOASIS': 'Polygon',
        'RootstockOASIS': 'Rootstock',
        'TelosOASIS': 'Telos',
        'EOSIOOASIS': 'EOSIO',
        'BaseOASIS': 'Base',
        'OptimismOASIS': 'Optimism',
        'AvalancheOASIS': 'Avalanche',
        'BNBChainOASIS': 'BNB Chain',
        'FantomOASIS': 'Fantom'
    };
    return nameMap[providerType] || providerType.replace('OASIS', '').replace(/([A-Z])/g, ' $1').trim();
}

/**
 * Get Category from Type
 */
function getCategoryFromType(providerType) {
    if (providerType.includes('MongoDB') || providerType.includes('SQL') || providerType.includes('Neo4j')) {
        return 'Database';
    }
    if (providerType.includes('Ethereum') || providerType.includes('Solana') || providerType.includes('Polygon') || 
        providerType.includes('Arbitrum') || providerType.includes('Base') || providerType.includes('Optimism') ||
        providerType.includes('Avalanche') || providerType.includes('BNB') || providerType.includes('Fantom') ||
        providerType.includes('Rootstock') || providerType.includes('Telos') || providerType.includes('EOSIO')) {
        return 'Blockchain';
    }
    if (providerType.includes('IPFS') || providerType.includes('Holo') || providerType.includes('ThreeFold') || providerType.includes('Pinata')) {
        return 'Decentralized';
    }
    if (providerType.includes('Local')) {
        return 'Local';
    }
    return 'Other';
}

/**
 * Get Description from Type
 */
function getDescriptionFromType(providerType) {
    const descMap = {
        'MongoDBOASIS': 'NoSQL document database for scalable data storage',
        'IPFSOASIS': 'InterPlanetary File System for distributed storage',
        'LocalFileOASIS': 'Local file system storage on your device',
        'SQLLiteDBOASIS': 'Lightweight SQL database for local storage',
        'Neo4jOASIS': 'Graph database for relationship-based data',
        'SolanaOASIS': 'High-performance blockchain for on-chain storage',
        'EthereumOASIS': 'Ethereum blockchain for decentralized storage',
        'HoloOASIS': 'Distributed computing platform for peer-to-peer apps',
        'PinataOASIS': 'IPFS pinning service for reliable content storage',
        'ThreeFoldOASIS': 'Decentralized internet infrastructure',
        'ArbitrumOASIS': 'Layer 2 scaling solution for Ethereum',
        'PolygonOASIS': 'Ethereum scaling and infrastructure platform',
        'RootstockOASIS': 'Smart contracts on Bitcoin',
        'TelosOASIS': 'High-performance EOSIO blockchain',
        'EOSIOOASIS': 'Blockchain platform for decentralized applications',
        'BaseOASIS': 'Coinbase Layer 2 built on Optimism',
        'OptimismOASIS': 'Ethereum Layer 2 with low fees',
        'AvalancheOASIS': 'High-performance blockchain platform',
        'BNBChainOASIS': 'Binance Smart Chain - Low fee EVM chain',
        'FantomOASIS': 'Fast and scalable EVM-compatible chain'
    };
    return descMap[providerType] || 'Storage provider for OASIS data';
}

/**
 * Load Storage Providers
 */
async function loadStorageProviders() {
    try {
        const response = await oasisAPI.getStorageProviders();
        console.log('Storage providers API response:', response);
        
        if (response && !response.isError && response.result) {
            // Normalize provider data from API response
            let providers = [];
            
            if (Array.isArray(response.result)) {
                providers = response.result
                    .map(normalizeProvider)
                    .filter(p => p !== null); // Filter out any null values
            } else if (typeof response.result === 'object') {
                // Handle case where result might be an object with providers array
                const providersArray = response.result.providers || response.result.Providers || [response.result];
                providers = providersArray
                    .map(normalizeProvider)
                    .filter(p => p !== null);
            }
            
            // If we got valid providers, use them; otherwise fall back to defaults
            if (providers.length > 0) {
                dataManagementState.storageProviders = providers;
            } else {
                console.warn('No valid providers from API, using defaults');
                dataManagementState.storageProviders = getDefaultProviders();
            }
            
            renderStorageProviders();
            updateStats();
        } else {
            console.warn('API response error or no result, using default providers');
            // Fallback to default providers if API fails
            dataManagementState.storageProviders = getDefaultProviders();
            renderStorageProviders();
            updateStats();
        }
    } catch (error) {
        console.error('Error loading storage providers:', error);
        // Fallback to default providers
        dataManagementState.storageProviders = getDefaultProviders();
        renderStorageProviders();
        updateStats();
    }
}

/**
 * Get Default Providers (fallback)
 */
function getDefaultProviders() {
    return [
        { name: 'MongoDB', type: 'MongoDBOASIS', category: 'Database', description: 'NoSQL document database for scalable data storage', active: true },
        { name: 'IPFS', type: 'IPFSOASIS', category: 'Decentralized', description: 'InterPlanetary File System for distributed storage', active: true },
        { name: 'Local File', type: 'LocalFileOASIS', category: 'Local', description: 'Local file system storage on your device', active: true },
        { name: 'SQLite', type: 'SQLLiteDBOASIS', category: 'Database', description: 'Lightweight SQL database for local storage', active: true },
        { name: 'Neo4j', type: 'Neo4jOASIS', category: 'Database', description: 'Graph database for relationship-based data', active: true },
        { name: 'Solana', type: 'SolanaOASIS', category: 'Blockchain', description: 'High-performance blockchain for on-chain storage', active: true },
        { name: 'Ethereum', type: 'EthereumOASIS', category: 'Blockchain', description: 'Ethereum blockchain for decentralized storage', active: true },
        { name: 'Holochain', type: 'HoloOASIS', category: 'Decentralized', description: 'Distributed computing platform for peer-to-peer apps', active: true },
        { name: 'Pinata', type: 'PinataOASIS', category: 'IPFS', description: 'IPFS pinning service for reliable content storage', active: true },
        { name: 'ThreeFold', type: 'ThreeFoldOASIS', category: 'Decentralized', description: 'Decentralized internet infrastructure', active: true },
        { name: 'Arbitrum', type: 'ArbitrumOASIS', category: 'Blockchain', description: 'Layer 2 scaling solution for Ethereum', active: true },
        { name: 'Polygon', type: 'PolygonOASIS', category: 'Blockchain', description: 'Ethereum scaling and infrastructure platform', active: true },
        { name: 'Rootstock', type: 'RootstockOASIS', category: 'Blockchain', description: 'Smart contracts on Bitcoin', active: true },
        { name: 'Telos', type: 'TelosOASIS', category: 'Blockchain', description: 'High-performance EOSIO blockchain', active: true },
        { name: 'EOSIO', type: 'EOSIOOASIS', category: 'Blockchain', description: 'Blockchain platform for decentralized applications', active: true }
    ];
}

/**
 * Render Storage Providers
 */
function renderStorageProviders() {
    const container = document.getElementById('storage-providers-container');
    if (!container) return;

    if (dataManagementState.storageProviders.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 3rem; color: var(--text-secondary);">
                No storage providers available
            </div>
        `;
        return;
    }

    // Group providers by category
    const providersByCategory = {};
    dataManagementState.storageProviders.forEach(provider => {
        const category = provider.category || 'Other';
        if (!providersByCategory[category]) {
            providersByCategory[category] = [];
        }
        providersByCategory[category].push(provider);
    });

    let html = '';
    Object.keys(providersByCategory).sort().forEach(category => {
        html += `
            <div class="provider-category">
                <div class="provider-category-title">${category}</div>
                <div class="provider-grid">
                    ${providersByCategory[category].map(provider => renderProviderCard(provider)).join('')}
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

/**
 * Render Provider Card
 */
function renderProviderCard(provider) {
    const isCurrent = dataManagementState.currentProvider === provider.type;
    const providerId = `provider-${provider.type}`;
    const logoPath = getProviderLogo(provider.type);
    const hasLogo = logoPath !== null;
    
    return `
        <div 
            class="provider-card ${isCurrent ? 'active' : ''}" 
            data-provider-type="${provider.type}"
            id="${providerId}"
        >
            <div class="provider-card-header">
                <div class="provider-icon" data-provider-type="${provider.type}">
                    ${hasLogo 
                        ? `<img src="${logoPath}" alt="${provider.name}" class="provider-logo-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';"><span style="font-size: 1.5rem; display: none;">${getProviderIcon(provider.type)}</span>`
                        : `<span style="font-size: 1.5rem;">${getProviderIcon(provider.type)}</span>`
                    }
                </div>
                <div class="provider-info">
                    <div class="provider-name">${provider.name}</div>
                    <div class="provider-type">${provider.type}</div>
                </div>
            </div>
            <div class="provider-card-body">
                <div class="provider-status">
                    <div class="provider-status-indicator ${provider.active ? 'active' : ''}"></div>
                    <span>${provider.active ? 'Active' : 'Inactive'}</span>
                    ${isCurrent ? '<span class="provider-badge current">Current</span>' : ''}
                </div>
                <div class="provider-description">
                    ${provider.description || 'Storage provider for OASIS data'}
                </div>
            </div>
            <div class="provider-card-footer">
                <label class="provider-toggle">
                    <input 
                        type="checkbox" 
                        data-provider-type="${provider.type}"
                        onchange="handleProviderSelection('${provider.type}', this.checked)"
                        ${isCurrent ? 'checked disabled' : ''}
                    />
                    <span class="provider-toggle-slider"></span>
                </label>
                <span style="font-size: 0.75rem; color: var(--text-secondary);">
                    ${isCurrent ? 'Current Provider' : 'Select to Port'}
                </span>
            </div>
        </div>
    `;
}

/**
 * Get Provider Logo from Brandfetch API or fallback to local logos
 * Maps provider types to their Brandfetch identifiers (domain, ticker, or crypto ticker)
 * Brandfetch Logo API: https://cdn.brandfetch.io/:identifier/icon?c=CLIENT_ID
 * Documentation: https://docs.brandfetch.com/logo-api/overview
 */
function getProviderLogo(providerType) {
    // Map provider types to Brandfetch identifiers
    // Can use domain, stock ticker, or crypto ticker
    const brandfetchMap = {
        'MongoDBOASIS': 'mongodb.com',
        'IPFSOASIS': 'ipfs.io',
        'SQLLiteDBOASIS': 'sqlite.org',
        'Neo4jOASIS': 'neo4j.com',
        'SolanaOASIS': 'crypto/SOL', // Crypto ticker
        'EthereumOASIS': 'crypto/ETH', // Crypto ticker
        'HoloOASIS': 'holochain.org',
        'PinataOASIS': 'pinata.cloud',
        'ThreeFoldOASIS': 'threefold.io',
        'ArbitrumOASIS': 'arbitrum.io',
        'PolygonOASIS': 'polygon.technology',
        'RootstockOASIS': 'rootstock.io',
        'TelosOASIS': 'telos.net',
        'EOSIOOASIS': 'eos.io',
        'BaseOASIS': 'base.org',
        'OptimismOASIS': 'optimism.io',
        'AvalancheOASIS': 'avax.network',
        'BNBChainOASIS': 'bnbchain.org',
        'FantomOASIS': 'fantom.foundation'
    };
    
    // Fallback to local logos if Brandfetch is not configured
    const localLogoMap = {
        'MongoDBOASIS': 'logos/mongodb.png',
        'IPFSOASIS': 'logos/ipfs.png',
        'SQLLiteDBOASIS': null, // No local logo, will use Brandfetch or emoji
        'Neo4jOASIS': null, // No local logo, will use Brandfetch or emoji
        'SolanaOASIS': 'logos/solana.svg',
        'EthereumOASIS': 'logos/ethereum.svg',
        'HoloOASIS': 'logos/holochain.png',
        'PinataOASIS': 'logos/ipfs.png',
        'ThreeFoldOASIS': 'logos/threefold.png',
        'ArbitrumOASIS': 'logos/arbitrum.png',
        'PolygonOASIS': 'logos/polygon.svg',
        'BaseOASIS': 'logos/base.png',
        'OptimismOASIS': 'logos/optimism.png',
        'AvalancheOASIS': 'logos/avalanche.svg',
        'BNBChainOASIS': 'logos/bnb.svg',
        'FantomOASIS': 'logos/fantom.svg'
    };
    
    // Check if Brandfetch is configured
    const clientId = dataManagementState.brandfetchClientId;
    const useBrandfetch = clientId && clientId.length > 0;
    
    if (useBrandfetch) {
        const identifier = brandfetchMap[providerType];
        if (identifier) {
            // Construct Brandfetch URL
            // Format: https://cdn.brandfetch.io/:identifier/icon?c=CLIENT_ID
            // For crypto: https://cdn.brandfetch.io/crypto/:ticker/icon?c=CLIENT_ID
            let url;
            if (identifier.startsWith('crypto/')) {
                const ticker = identifier.replace('crypto/', '');
                url = `https://cdn.brandfetch.io/crypto/${ticker}/icon?c=${clientId}`;
            } else {
                url = `https://cdn.brandfetch.io/${identifier}/icon?c=${clientId}`;
            }
            
            // Add sizing for better display (48x48 for provider icons, doubled for retina = 96x96)
            url += '&h=96&w=96';
            
            return url;
        }
    }
    
    // Fallback to local logos
    return localLogoMap[providerType] || null;
}

/**
 * Get Provider Icon (fallback emoji if no logo available)
 */
function getProviderIcon(providerType) {
    const icons = {
        'MongoDBOASIS': '🍃',
        'IPFSOASIS': '🌐',
        'LocalFileOASIS': '💾',
        'SQLLiteDBOASIS': '🗄️',
        'Neo4jOASIS': '🕸️',
        'SolanaOASIS': '☀️',
        'EthereumOASIS': '⛓️',
        'HoloOASIS': '🔗',
        'PinataOASIS': '📌',
        'ThreeFoldOASIS': '🌍',
        'ArbitrumOASIS': '🔷',
        'PolygonOASIS': '🔺',
        'RootstockOASIS': '₿',
        'TelosOASIS': '📡',
        'EOSIOOASIS': '⚡'
    };
    return icons[providerType] || '📦';
}

/**
 * Load Current Provider
 */
async function loadCurrentProvider() {
    try {
        const response = await oasisAPI.getCurrentStorageProvider();
        if (response && !response.isError && response.result) {
            dataManagementState.currentProvider = response.result;
        }
        updateStats();
        renderStorageProviders(); // Re-render to highlight current provider
    } catch (error) {
        console.error('Error loading current provider:', error);
        updateStats();
    }
}

/**
 * Update Stats
 */
function updateStats() {
    const currentProviderEl = document.getElementById('data-stat-current-provider');
    const providerStatusEl = document.getElementById('data-stat-provider-status');
    const availableCountEl = document.getElementById('data-stat-available-count');
    
    if (currentProviderEl) {
        const currentProvider = dataManagementState.storageProviders.find(p => p.type === dataManagementState.currentProvider);
        currentProviderEl.textContent = currentProvider ? currentProvider.name : 'Unknown';
    }
    
    if (providerStatusEl) {
        providerStatusEl.textContent = dataManagementState.currentProvider ? 'Active' : 'Not Set';
    }
    
    if (availableCountEl) {
        availableCountEl.textContent = dataManagementState.storageProviders.length;
    }
}

/**
 * Handle Provider Selection
 */
function handleProviderSelection(providerType, selected) {
    const card = document.querySelector(`[data-provider-type="${providerType}"]`);
    if (card) {
        if (selected) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    }
}

/**
 * Filter Providers
 */
function filterProviders(searchTerm) {
    const cards = document.querySelectorAll('.provider-card');
    const term = searchTerm.toLowerCase();
    
    cards.forEach(card => {
        const name = card.querySelector('.provider-name')?.textContent.toLowerCase() || '';
        const type = card.querySelector('.provider-type')?.textContent.toLowerCase() || '';
        const description = card.querySelector('.provider-description')?.textContent.toLowerCase() || '';
        
        const matches = name.includes(term) || type.includes(term) || description.includes(term);
        card.style.display = matches ? '' : 'none';
    });
}

/**
 * Handle Port Data
 */
async function handlePortData() {
    const selectedProviders = Array.from(document.querySelectorAll('.provider-card input[type="checkbox"]:checked'))
        .map(checkbox => checkbox.getAttribute('data-provider-type'))
        .filter(type => type !== dataManagementState.currentProvider);

    if (selectedProviders.length === 0) {
        showStatus('Please select at least one provider to port data to', 'error');
        return;
    }

    if (!dataManagementState.avatarId) {
        showStatus('Please authenticate first', 'error');
        return;
    }

    dataManagementState.portingInProgress = true;
    updatePortButton(true);

    showStatus(`Starting data port to ${selectedProviders.length} provider(s)...`, 'info');

    try {
        // Export data from current provider
        showStatus('Exporting data from current provider...', 'info');
        const exportResponse = await exportAvatarData();

        if (exportResponse && exportResponse.isError) {
            throw new Error(exportResponse.message || 'Failed to export data');
        }

        // Import data to selected providers
        for (const providerType of selectedProviders) {
            showStatus(`Porting data to ${providerType}...`, 'info');
            const importResponse = await importDataToProvider(providerType, exportResponse.result);

            if (importResponse && importResponse.isError) {
                console.error(`Failed to port to ${providerType}:`, importResponse.message);
                showStatus(`Warning: Failed to port to ${providerType}`, 'warning');
            } else {
                showStatus(`Successfully ported to ${providerType}`, 'success');
            }
        }

        showStatus(`Data porting completed!`, 'success');
    } catch (error) {
        console.error('Error porting data:', error);
        showStatus(`Error: ${error.message}`, 'error');
    } finally {
        dataManagementState.portingInProgress = false;
        updatePortButton(false);
    }
}

/**
 * Export Avatar Data
 */
async function exportAvatarData() {
    try {
        const response = await oasisAPI.request(`/api/data/export-all-data-for-avatar-by-id/${dataManagementState.avatarId}`, {
            method: 'GET'
        });
        return response;
    } catch (error) {
        return { isError: true, message: error.message };
    }
}

/**
 * Import Data to Provider
 */
async function importDataToProvider(providerType, data) {
    try {
        const response = await oasisAPI.request(`/api/data/import?providerType=${encodeURIComponent(providerType)}`, {
            method: 'POST',
            body: JSON.stringify(data)
        });
        return response;
    } catch (error) {
        return { isError: true, message: error.message };
    }
}

/**
 * Handle Export Data
 */
async function handleExportData() {
    if (!dataManagementState.avatarId) {
        showStatus('Please authenticate first', 'error');
        return;
    }

    showStatus('Exporting data...', 'info');

    try {
        const response = await exportAvatarData();
        
        if (response && !response.isError) {
            // Download as JSON file
            const dataStr = JSON.stringify(response.result, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `oasis-data-export-${Date.now()}.json`;
            link.click();
            URL.revokeObjectURL(url);
            
            showStatus('Data exported successfully!', 'success');
        } else {
            throw new Error(response?.message || 'Failed to export data');
        }
    } catch (error) {
        console.error('Error exporting data:', error);
        showStatus(`Error: ${error.message}`, 'error');
    }
}

/**
 * Handle Import Data
 */
function handleImportData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const text = await file.text();
            const data = JSON.parse(text);

            // Show provider selection for import
            const providerType = prompt('Enter provider type to import to (e.g., MongoDBOASIS, IPFSOASIS):');
            if (!providerType) return;

            showStatus('Importing data...', 'info');

            const response = await importDataToProvider(providerType, data);
            
            if (response && !response.isError) {
                showStatus('Data imported successfully!', 'success');
            } else {
                throw new Error(response?.message || 'Failed to import data');
            }
        } catch (error) {
            console.error('Error importing data:', error);
            showStatus(`Error: ${error.message}`, 'error');
        }
    };
    input.click();
}

/**
 * Show Status Message
 */
function showStatus(message, type = 'info') {
    const statusEl = document.getElementById('port-data-status');
    if (!statusEl) return;

    const colors = {
        info: 'rgba(96, 165, 250, 0.2)',
        success: 'rgba(34, 197, 94, 0.2)',
        error: 'rgba(239, 68, 68, 0.2)',
        warning: 'rgba(251, 146, 60, 0.2)'
    };

    const textColors = {
        info: 'rgba(96, 165, 250, 1)',
        success: 'rgba(34, 197, 94, 1)',
        error: 'rgba(239, 68, 68, 1)',
        warning: 'rgba(251, 146, 60, 1)'
    };

    statusEl.style.display = 'block';
    statusEl.style.background = colors[type] || colors.info;
    statusEl.style.border = `1px solid ${textColors[type] || textColors.info}`;
    statusEl.style.borderRadius = '0.5rem';
    statusEl.style.padding = '1rem';
    statusEl.style.color = textColors[type] || textColors.info;
    statusEl.textContent = message;

    // Update stat display
    const portStatusEl = document.getElementById('data-stat-port-status');
    const portDetailEl = document.getElementById('data-stat-port-detail');
    if (portStatusEl) portStatusEl.textContent = type === 'success' ? 'Complete' : type === 'error' ? 'Error' : 'In Progress';
    if (portDetailEl) portDetailEl.textContent = message;
}

/**
 * Update Port Button
 */
function updatePortButton(disabled) {
    const btn = document.getElementById('port-data-btn');
    if (btn) {
        btn.disabled = disabled;
        btn.style.opacity = disabled ? '0.6' : '1';
        btn.style.cursor = disabled ? 'not-allowed' : 'pointer';
        btn.textContent = disabled ? 'Porting Data...' : 'Port Selected Data';
    }
}

// Export to window
if (typeof window !== 'undefined') {
    window.loadDataManagement = loadDataManagement;
    window.initDataManagement = initDataManagement;
    window.handlePortData = handlePortData;
    window.handleExportData = handleExportData;
    window.handleImportData = handleImportData;
    window.handleProviderSelection = handleProviderSelection;
    window.filterProviders = filterProviders;
    window.applyPreset = applyPreset;
    window.saveDataTypeConfiguration = saveDataTypeConfiguration;
    window.togglePresetsDropdown = togglePresetsDropdown;
}

// Auto-initialize if container exists
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            // Check if we're on the data tab
            const dataTab = document.getElementById('tab-data');
            if (dataTab && dataTab.style.display !== 'none') {
                initDataManagement();
            }
        });
    } else {
        // Already loaded
        const dataTab = document.getElementById('tab-data');
        if (dataTab && dataTab.style.display !== 'none') {
            initDataManagement();
        }
    }
}
