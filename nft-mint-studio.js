/**
 * NFT Mint Studio - Vanilla JavaScript Implementation
 * Direct integration into OASIS Portal (converted from React)
 */

// Supported Blockchain Chains for NFT Minting
// Logo paths match the logos/ directory (as used in oracle.js and bridge.js)
const SUPPORTED_CHAINS = [
    {
        id: 'solana',
        name: 'Solana',
        logo: 'logos/solana.svg',
        standard: 'SPL',
        wallet: 'Phantom',
        provider: 'SolanaOASIS',
        gasEstimate: '$0.01-0.05',
        status: 'available',
        description: 'High-performance blockchain with low fees',
        configOptions: ['Metaplex Standard', 'Collection with Verified Creator', 'Editioned Series', 'Compressed NFT (Bubblegum)'],
        providerMapping: {
            onChain: 'SolanaOASIS',
            offChain: 'MongoDBOASIS',
            nftOffChainMetaType: 'OASIS',
            nftStandardType: 'SPL'
        }
    },
    {
        id: 'ethereum',
        name: 'Ethereum',
        logo: 'logos/ethereum.svg',
        standard: 'ERC-721',
        wallet: 'MetaMask',
        provider: 'EthereumOASIS',
        gasEstimate: '$5-50',
        status: 'available',
        description: 'The original smart contract platform',
        configOptions: ['ERC-721 Standard', 'ERC-1155', 'Custom Contract'],
        providerMapping: {
            onChain: 'EthereumOASIS',
            offChain: 'MongoDBOASIS',
            nftOffChainMetaType: 'OASIS',
            nftStandardType: 'ERC721'
        }
    },
    {
        id: 'polygon',
        name: 'Polygon',
        logo: 'logos/polygon.svg',
        standard: 'ERC-721',
        wallet: 'MetaMask',
        provider: 'PolygonOASIS',
        gasEstimate: '$0.01-0.10',
        status: 'available',
        description: 'Ethereum scaling solution with low fees',
        configOptions: ['ERC-721 Standard', 'ERC-1155'],
        providerMapping: {
            onChain: 'PolygonOASIS',
            offChain: 'MongoDBOASIS',
            nftOffChainMetaType: 'OASIS',
            nftStandardType: 'ERC721'
        }
    },
    {
        id: 'arbitrum',
        name: 'Arbitrum',
        logo: 'logos/arbitrum.png',
        standard: 'ERC-721',
        wallet: 'MetaMask',
        provider: 'ArbitrumOASIS',
        gasEstimate: '$0.50-5',
        status: 'available',
        description: 'Ethereum Layer 2 with faster transactions',
        configOptions: ['ERC-721 Standard', 'ERC-1155'],
        providerMapping: {
            onChain: 'ArbitrumOASIS',
            offChain: 'MongoDBOASIS',
            nftOffChainMetaType: 'OASIS',
            nftStandardType: 'ERC721'
        }
    },
    {
        id: 'base',
        name: 'Base',
        logo: 'logos/base.png',
        standard: 'ERC-721',
        wallet: 'MetaMask',
        provider: 'BaseOASIS',
        gasEstimate: '$0.10-2',
        status: 'available',
        description: 'Coinbase Layer 2 built on Optimism',
        configOptions: ['ERC-721 Standard', 'ERC-1155'],
        providerMapping: {
            onChain: 'BaseOASIS',
            offChain: 'MongoDBOASIS',
            nftOffChainMetaType: 'OASIS',
            nftStandardType: 'ERC721'
        }
    },
    {
        id: 'optimism',
        name: 'Optimism',
        logo: 'logos/optimism-ethereum-op-logo.png',
        standard: 'ERC-721',
        wallet: 'MetaMask',
        provider: 'OptimismOASIS',
        gasEstimate: '$0.50-3',
        status: 'available',
        description: 'Ethereum Layer 2 with low fees',
        configOptions: ['ERC-721 Standard', 'ERC-1155'],
        providerMapping: {
            onChain: 'OptimismOASIS',
            offChain: 'MongoDBOASIS',
            nftOffChainMetaType: 'OASIS',
            nftStandardType: 'ERC721'
        }
    },
    {
        id: 'avalanche',
        name: 'Avalanche',
        logo: 'logos/avalanche.svg',
        standard: 'ERC-721',
        wallet: 'MetaMask',
        provider: 'AvalancheOASIS',
        gasEstimate: '$0.20-1',
        status: 'available',
        description: 'High-performance blockchain platform',
        configOptions: ['ERC-721 Standard', 'ERC-1155'],
        providerMapping: {
            onChain: 'AvalancheOASIS',
            offChain: 'MongoDBOASIS',
            nftOffChainMetaType: 'OASIS',
            nftStandardType: 'ERC721'
        }
    },
    {
        id: 'bnb-chain',
        name: 'BNB Chain',
        logo: 'logos/bnb.svg',
        standard: 'ERC-721',
        wallet: 'MetaMask',
        provider: 'BNBChainOASIS',
        gasEstimate: '$0.05-0.50',
        status: 'available',
        description: 'Binance Smart Chain - Low fee EVM chain',
        configOptions: ['ERC-721 Standard', 'ERC-1155'],
        providerMapping: {
            onChain: 'BNBChainOASIS',
            offChain: 'MongoDBOASIS',
            nftOffChainMetaType: 'OASIS',
            nftStandardType: 'ERC721'
        }
    },
    {
        id: 'fantom',
        name: 'Fantom',
        logo: 'logos/fantom.svg',
        standard: 'ERC-721',
        wallet: 'MetaMask',
        provider: 'FantomOASIS',
        gasEstimate: '$0.01-0.20',
        status: 'available',
        description: 'Fast and scalable EVM-compatible chain',
        configOptions: ['ERC-721 Standard', 'ERC-1155'],
        providerMapping: {
            onChain: 'FantomOASIS',
            offChain: 'MongoDBOASIS',
            nftOffChainMetaType: 'OASIS',
            nftStandardType: 'ERC721'
        }
    }
];

// NFT Mint Studio State
const nftMintStudioState = {
    loading: false,
    mode: 'form', // 'form' or 'ai'
    activeStep: 'chain-selection', // Start with chain selection
    selectedChain: null, // Selected chain object
    configPreset: null, // Chain-specific preset
    authToken: null,
    avatarId: null,
    providerStates: [], // Will be populated based on selected chain
    providerLoading: [],
    assetDraft: {
        title: 'MetaBrick Test NFT',
        description: 'Test NFT minted via OASIS Portal',
        symbol: 'MBRICK',
        jsonUrl: '',
        imageUrl: '',
        thumbnailUrl: '',
        sendToAddress: '85ArqfA2fy8spGcMGsSW7cbEJAWj26vewmmoG2bwkgT9',
        recipientLabel: 'Primary Recipient',
        imageFileName: null,
        thumbnailFileName: null,
        imageData: null,
        thumbnailData: null,
        imageUploading: false,
        thumbnailUploading: false,
        metadataUploading: false
    },
    x402Config: {
        enabled: false,
        paymentEndpoint: '',
        revenueModel: 'equal', // 'equal' | 'weighted' | 'creator-split'
        treasuryWallet: '',
        preAuthorizeDistributions: false,
        metadata: {
            contentType: 'other',
            distributionFrequency: 'realtime',
            revenueSharePercentage: 100,
            creatorSplitPercentage: 50
        }
    },
    mintReady: false
};

/**
 * Get API base URL - uses oasisAPI if available, otherwise detects from hostname
 */
function getNFTMintStudioBaseURL() {
    // Use oasisAPI if available
    if (typeof oasisAPI !== 'undefined' && oasisAPI.baseURL) {
        return oasisAPI.baseURL;
    }
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;
    if (hostname === 'localhost' || hostname === '127.0.0.1') return 'http://localhost:5003';
    return protocol === 'https:' ? 'https://api.oasisweb4.com' : 'http://api.oasisweb4.com';
}

// All possible wizard steps (always show all, but disable future ones)
const ALL_WIZARD_STEPS = [
    { id: 'chain-selection', title: 'Select Chain', description: 'Choose the blockchain to mint your NFT on.' },
    { id: 'auth', title: 'Authenticate & Providers', description: 'Login and activate providers for minting.' },
    { id: 'assets', title: 'Assets & Metadata', description: 'Upload artwork, thumbnails, and JSON metadata.' },
    { id: 'x402-revenue', title: 'x402 Revenue Sharing', description: 'Enable automatic payment distribution to NFT holders.' },
    { id: 'mint', title: 'Review & Mint', description: 'Generate payload and mint your NFT.' }
];

// Dynamic wizard steps - returns all steps, with chain-specific titles when chain is selected
function getWizardSteps(selectedChain) {
    if (!selectedChain) {
        // No chain selected - only show chain selection step as enabled
        return ALL_WIZARD_STEPS.map((step, index) => ({
            ...step,
            enabled: index === 0 // Only first step enabled
        }));
    }

    // Chain selected - customize step titles and all steps are available
    return [
        { ...ALL_WIZARD_STEPS[0], enabled: true },
        { ...ALL_WIZARD_STEPS[1], title: 'Authenticate & Providers', description: `Login and activate ${selectedChain.provider} + MongoDBOASIS.`, enabled: true },
        { ...ALL_WIZARD_STEPS[2], enabled: true },
        { ...ALL_WIZARD_STEPS[3], enabled: true },
        { ...ALL_WIZARD_STEPS[4], title: 'Review & Mint', description: `Generate payload and mint your NFT on ${selectedChain.name}.`, enabled: true }
    ];
}

/**
 * Load NFT Mint Studio into the portal
 */
async function loadNFTMintStudio() {
    const container = document.getElementById('nft-mint-studio-content');
    if (!container) {
        console.error('NFT Mint Studio container not found');
        return;
    }

    nftMintStudioState.loading = true;
    container.innerHTML = renderLoadingState();

    try {
        renderNFTMintStudio(container);
        nftMintStudioState.loading = false;
    } catch (error) {
        console.error('Error loading NFT Mint Studio:', error);
        container.innerHTML = renderErrorState(error.message);
        nftMintStudioState.loading = false;
    }
}

/**
 * Render the main NFT Mint Studio UI
 */
function renderNFTMintStudio(container) {
    // If AI mode is active, render AI assistant
    if (nftMintStudioState.mode === 'ai') {
        if (typeof renderAINFTAssistant === 'function') {
            container.innerHTML = renderAINFTAssistant();
            if (typeof initAINFTAssistant === 'function') {
                initAINFTAssistant();
            }
            // Attach mode toggle listeners after AI assistant is rendered
            setTimeout(() => {
                if (typeof attachModeToggleListenersForAI === 'function') {
                    attachModeToggleListenersForAI();
                }
            }, 100);
        } else {
            container.innerHTML = `
                <div class="portal-section">
                    <div class="portal-card">
                        <p style="color: var(--text-secondary);">AI NFT Assistant is loading...</p>
                    </div>
                </div>
            `;
        }
        return;
    }

    // Render form mode (existing wizard)
    container.innerHTML = `
        <div class="portal-section">
            <div class="portal-section-header">
                <div>
                    <h2 class="portal-section-title">NFT Mint Studio</h2>
                    <p class="portal-section-subtitle">Multi-chain NFT minting platform powered by OASIS</p>
                </div>
                <div style="display: flex; gap: 0.5rem; align-items: center;">
                    <span style="font-size: 0.875rem; color: var(--text-secondary);">
                        ${(() => {
                            const url = getNFTMintStudioBaseURL();
                            if (url.includes('localhost') || url.includes('127.0.0.1')) {
                                return 'Local API';
                            }
                            return 'Production API';
                        })()}
                    </span>
                </div>
            </div>
        </div>

        <div class="portal-section">
            ${renderModeToggle()}
        </div>

        <div class="portal-section">
            ${renderSessionSummary()}
        </div>

        <div class="portal-section">
            ${renderWizardShell()}
        </div>
    `;

    // Attach event listeners
    attachWizardListeners();
    attachModeToggleListeners();
}

/**
 * Render mode toggle
 */
function renderModeToggle() {
    const isFormMode = nftMintStudioState.mode === 'form';
    const isAIMode = nftMintStudioState.mode === 'ai';

    return `
        <div class="portal-card" style="padding: 1rem;">
            <div style="display: flex; gap: 0.5rem; align-items: center;">
                <span style="
                    font-size: 0.75rem;
                    color: var(--text-tertiary);
                    text-transform: uppercase;
                    letter-spacing: 0.05em;
                    margin-right: 0.5rem;
                ">Mode:</span>
                <button
                    type="button"
                    id="mode-toggle-form"
                    class="mode-toggle-btn"
                    data-mode="form"
                    style="
                        padding: 0.5rem 1rem;
                        background: ${isFormMode ? 'rgba(255, 255, 255, 0.1)' : 'transparent'};
                        border: 1px solid ${isFormMode ? 'var(--border-color)' : 'var(--border-color)'};
                        border-radius: 0.375rem;
                        color: ${isFormMode ? 'var(--text-primary)' : 'var(--text-secondary)'};
                        font-size: 0.875rem;
                        cursor: pointer;
                        transition: all 0.2s;
                    "
                >
                    Form Mode
                </button>
                <button
                    type="button"
                    id="mode-toggle-ai"
                    class="mode-toggle-btn"
                    data-mode="ai"
                    style="
                        padding: 0.5rem 1rem;
                        background: ${isAIMode ? 'rgba(255, 255, 255, 0.1)' : 'transparent'};
                        border: 1px solid ${isAIMode ? 'var(--border-color)' : 'var(--border-color)'};
                        border-radius: 0.375rem;
                        color: ${isAIMode ? 'var(--text-primary)' : 'var(--text-secondary)'};
                        font-size: 0.875rem;
                        cursor: pointer;
                        transition: all 0.2s;
                    "
                >
                    AI Mode
                </button>
            </div>
        </div>
    `;
}

/**
 * Attach mode toggle listeners
 */
function attachModeToggleListeners() {
    // Use event delegation on the container for better reliability
    const container = document.getElementById('nft-mint-studio-content');
    if (!container) return;
    
    // Remove old listeners by cloning
    const formBtn = document.getElementById('mode-toggle-form');
    const aiBtn = document.getElementById('mode-toggle-ai');
    
    if (formBtn) {
        formBtn.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            switchNFTMode('form');
        };
    }
    
    if (aiBtn) {
        aiBtn.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            switchNFTMode('ai');
        };
    }
}

/**
 * Attach mode toggle listeners for AI mode
 */
function attachModeToggleListenersForAI() {
    const formBtn = document.getElementById('ai-mode-toggle-form');
    const aiBtn = document.getElementById('ai-mode-toggle-ai');
    
    if (formBtn) {
        formBtn.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            switchNFTMode('form');
        };
    }
    
    if (aiBtn) {
        aiBtn.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            switchNFTMode('ai');
        };
    }
}

/**
 * Switch NFT mode
 */
function switchNFTMode(mode) {
    console.log('switchNFTMode called with mode:', mode);
    if (mode !== 'form' && mode !== 'ai') {
        console.error('Invalid mode:', mode);
        return;
    }

    nftMintStudioState.mode = mode;
    const container = document.getElementById('nft-mint-studio-content');
    if (container) {
        console.log('Rendering NFT Mint Studio with mode:', mode);
        renderNFTMintStudio(container);
    } else {
        console.error('nft-mint-studio-content container not found');
    }
}

/**
 * Render session summary
 */
function renderSessionSummary() {
    // Don't show summary on chain selection step
    if (nftMintStudioState.activeStep === 'chain-selection') {
        return '';
    }

    if (!nftMintStudioState.selectedChain) {
        return '';
    }

    const chain = nftMintStudioState.selectedChain;
    const providerActive = nftMintStudioState.providerStates.every(p => p.state === 'active');
    const statusBadge = providerActive && nftMintStudioState.mintReady 
        ? '<span style="border: 1px solid rgba(34, 197, 94, 0.6); background: rgba(20, 118, 96, 0.25); color: rgba(34, 197, 94, 1); padding: 0.25rem 0.75rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em;">Ready To Mint</span>'
        : '<span style="border: 1px solid rgba(239, 68, 68, 0.6); background: rgba(120, 35, 50, 0.2); color: rgba(239, 68, 68, 1); padding: 0.25rem 0.75rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em;">Pending Configuration</span>';

    return `
        <div class="portal-card" style="display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; font-size: 0.6875rem;">
            <span style="font-size: 0.5625rem; text-transform: uppercase; letter-spacing: 0.16em; color: var(--text-tertiary);">Session Summary</span>
            <div style="display: flex; align-items: center; gap: 0.75rem;">
                <span style="color: var(--text-primary); font-size: 0.75rem; font-weight: 500;">Chain</span>
                <span style="color: var(--text-secondary);">${chain.name}</span>
            </div>
            <div style="display: flex; align-items: center; gap: 0.75rem;">
                <span style="color: var(--text-primary); font-size: 0.75rem; font-weight: 500;">Standard</span>
                <span style="color: var(--text-secondary);">${chain.standard}</span>
            </div>
            <div style="display: flex; align-items: center; gap: 0.75rem;">
                <span style="color: var(--text-primary); font-size: 0.75rem; font-weight: 500;">Config</span>
                <span style="color: var(--text-secondary);">${nftMintStudioState.configPreset || 'Not selected'}</span>
            </div>
            <div style="display: flex; align-items: center; gap: 0.75rem;">
                <span style="color: var(--text-primary); font-size: 0.75rem; font-weight: 500;">Provider</span>
                <span style="color: var(--text-secondary);">${chain.provider}</span>
            </div>
            <div style="display: flex; align-items: center; gap: 0.75rem;">
                <span style="color: var(--text-primary); font-size: 0.75rem; font-weight: 500;">x402</span>
                <span style="color: ${nftMintStudioState.x402Config.enabled ? 'rgba(34, 197, 94, 1)' : 'var(--text-secondary)'};">
                    ${nftMintStudioState.x402Config.enabled ? 'Enabled ✓' : 'Disabled'}
                </span>
            </div>
            ${statusBadge}
        </div>
    `;
}

/**
 * Render wizard shell with steps
 */
function renderWizardShell() {
    const steps = getWizardSteps(nftMintStudioState.selectedChain);
    const activeStepIndex = steps.findIndex(s => s.id === nftMintStudioState.activeStep);
    const flowTitle = nftMintStudioState.selectedChain 
        ? `${nftMintStudioState.selectedChain.name} Mint Flow`
        : 'NFT Mint Flow';
    const flowDescription = nftMintStudioState.selectedChain
        ? `Configure ${nftMintStudioState.selectedChain.provider} + MongoDBOASIS, upload your assets, and mint.`
        : 'Select a blockchain to begin minting your NFT.';
    
    return `
        <div class="portal-card" style="position: relative; overflow: hidden; padding: 2rem;">
            <div style="position: absolute; inset: 0; background: radial-gradient(circle at top left, rgba(255, 255, 255, 0.05), transparent 70%); pointer-events: none;"></div>
            <div style="display: grid; grid-template-columns: 280px 1fr; gap: 2.5rem; position: relative;">
                <aside style="display: flex; flex-direction: column; gap: 1.5rem;">
                    <div>
                        <h2 style="font-size: 1.125rem; font-weight: 500; color: var(--text-primary); margin-bottom: 0.5rem;">${flowTitle}</h2>
                        <p style="font-size: 0.875rem; color: var(--text-secondary); line-height: 1.6;">
                            ${flowDescription}
                        </p>
                    </div>
                    <ol style="display: flex; flex-direction: column; gap: 0.75rem; list-style: none; padding: 0; margin: 0;">
                        ${steps.map((step, index) => {
                            const isActive = step.id === nftMintStudioState.activeStep;
                            const isPast = activeStepIndex > index;
                            const isEnabled = step.enabled !== false; // Default to enabled if not specified
                            const canClick = (isPast || isActive) && isEnabled;
                            return `
                                <li>
                                    <button 
                                        type="button"
                                        class="wizard-step-btn"
                                        data-step="${step.id}"
                                        ${!canClick ? 'disabled' : ''}
                                        style="
                                            width: 100%;
                                            display: flex;
                                            align-items: center;
                                            gap: 0.75rem;
                                            padding: 0.75rem 1rem;
                                            border-radius: 0.5rem;
                                            border: 1px solid ${isActive ? 'rgba(255, 255, 255, 0.2)' : 'transparent'};
                                            background: ${isActive ? 'rgba(255, 255, 255, 0.04)' : 'rgba(255, 255, 255, 0.02)'};
                                            color: ${isActive ? 'var(--text-primary)' : canClick ? 'var(--text-secondary)' : 'var(--text-tertiary)'};
                                            text-align: left;
                                            cursor: ${canClick ? 'pointer' : 'not-allowed'};
                                            opacity: ${canClick ? '1' : '0.4'};
                                            transition: all 0.2s;
                                            font-family: inherit;
                                        "
                                        ${canClick ? `
                                        onmouseover="this.style.borderColor='rgba(255, 255, 255, 0.2)'; this.style.background='rgba(255, 255, 255, 0.04)'; this.style.color='var(--text-primary)';"
                                        onmouseout="
                                            const isActive = '${step.id}' === '${nftMintStudioState.activeStep}';
                                            this.style.borderColor = isActive ? 'rgba(255, 255, 255, 0.2)' : 'transparent';
                                            this.style.background = isActive ? 'rgba(255, 255, 255, 0.04)' : 'rgba(255, 255, 255, 0.02)';
                                            this.style.color = isActive ? 'var(--text-primary)' : 'var(--text-secondary)';
                                        "
                                        ` : ''}
                                    >
                                        <span style="
                                            display: flex;
                                            align-items: center;
                                            justify-content: center;
                                            width: 24px;
                                            height: 24px;
                                            border-radius: 50%;
                                            font-size: 0.75rem;
                                            font-weight: 500;
                                            background: ${isActive ? 'var(--text-primary)' : isPast && isEnabled ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.1)'};
                                            color: ${isActive ? 'var(--bg-primary)' : canClick ? 'var(--text-secondary)' : 'var(--text-tertiary)'};
                                        ">${index + 1}</span>
                                        <div>
                                            <p style="font-weight: 500; line-height: 1.3; margin: 0; font-size: 0.875rem;">${step.title}</p>
                                            <p style="font-size: 0.75rem; color: var(--text-tertiary); margin: 0; margin-top: 0.125rem;">${step.description}</p>
                                        </div>
                                    </button>
                                </li>
                            `;
                        }).join('')}
                    </ol>
                </aside>
                <section class="portal-card" style="min-height: 460px;">
                    <div id="wizard-step-content">
                        ${renderCurrentStep()}
                    </div>
                    <div style="margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid var(--border-color);">
                        ${renderWizardFooter()}
                    </div>
                </section>
            </div>
        </div>
    `;
}

/**
 * Render current step content
 */
function renderCurrentStep() {
    switch (nftMintStudioState.activeStep) {
        case 'chain-selection':
            return renderChainSelectionStep();
        case 'auth':
            return renderAuthStep();
        case 'assets':
            return renderAssetsStep();
        case 'x402-revenue':
            return renderX402Step();
        case 'mint':
            return renderMintStep();
        default:
            return '<p>Unknown step</p>';
    }
}

/**
 * Render Chain Selection Step - styled like Universal Asset Bridge
 */
function renderChainSelectionStep() {
    return `
        <div style="display: flex; flex-direction: column; gap: 2rem;">
            <div>
                <h3 style="font-size: 1.5rem; font-weight: 500; color: var(--text-primary); margin-bottom: 0.5rem;">Select Your Blockchain</h3>
                <p style="font-size: 0.875rem; color: var(--text-secondary);">
                    Choose the blockchain where you want to mint your NFT. Each chain has different fees, speeds, and NFT standards.
                </p>
            </div>

            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.25rem;">
                ${SUPPORTED_CHAINS.map(chain => {
                    const isSelected = nftMintStudioState.selectedChain?.id === chain.id;
                    return `
                        <button
                            type="button"
                            class="chain-selection-card trading-template-card"
                            data-chain="${chain.id}"
                            style="
                                position: relative;
                                flex-direction: column;
                                align-items: center;
                                text-align: center;
                                border: 1px solid ${isSelected ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.1)'};
                            "
                            onclick="selectChain('${chain.id}')"
                        >
                            <div class="trading-template-icon" style="
                                width: 40px;
                                height: 40px;
                                background: rgba(255, 255, 255, 0.05);
                                border-radius: 0.5rem;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                flex-shrink: 0;
                            ">
                                <img 
                                    src="${chain.logo}" 
                                    alt="${chain.name}"
                                    style="
                                        width: 32px; 
                                        height: 32px; 
                                        object-fit: contain;
                                        background: transparent !important;
                                        background-color: transparent !important;
                                        filter: none;
                                        padding: 0;
                                        margin: 0;
                                    "
                                    onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
                                />
                                <span style="display: none; font-size: 1.5rem; align-items: center; justify-content: center; color: rgba(255, 255, 255, 0.9);">${getChainEmoji(chain)}</span>
                            </div>
                            ${isSelected ? `
                                <div style="
                                    position: absolute;
                                    top: 0.5rem;
                                    right: 0.5rem;
                                    width: 20px;
                                    height: 20px;
                                    border-radius: 50%;
                                    background: var(--accent-color);
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    color: #041321;
                                    font-size: 0.75rem;
                                    font-weight: 600;
                                ">✓</div>
                            ` : ''}
                        </button>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

/**
 * Get chain emoji fallback
 */
function getChainEmoji(chain) {
    const icons = {
        'solana': '◎',
        'ethereum': 'Ξ',
        'polygon': '⬟',
        'arbitrum': '⟠',
        'base': 'BASE'
    };
    return icons[chain.id] || chain.name.charAt(0);
}

/**
 * Select a chain and initialize its flow
 */
function selectChain(chainId) {
    const chain = SUPPORTED_CHAINS.find(c => c.id === chainId);
    if (!chain) {
        console.error('Chain not found:', chainId);
        return;
    }

    nftMintStudioState.selectedChain = chain;
    nftMintStudioState.configPreset = chain.configOptions[0] || null;

    // Initialize provider states for selected chain
    nftMintStudioState.providerStates = [
        {
            id: chain.id,
            label: chain.provider,
            description: `Handles on-chain mint + transfer on ${chain.name}`,
            registerEndpoint: `/api/provider/register-provider-type/${chain.provider}`,
            activateEndpoint: `/api/provider/activate-provider/${chain.provider}`,
            state: 'idle'
        },
        {
            id: 'mongo',
            label: 'MongoDBOASIS',
            description: 'Stores off-chain metadata JSON for NFTs',
            registerEndpoint: '/api/provider/register-provider-type/MongoDBOASIS',
            activateEndpoint: '/api/provider/activate-provider/MongoDBOASIS',
            state: 'idle'
        }
    ];

    // Move to auth step (chain-config removed)
    nftMintStudioState.activeStep = 'auth';
    updateWizardStep();
}


/**
 * Render Authentication step
 */
function renderAuthStep() {
    // Refresh auth before rendering
    refreshNFTMintStudioAuth();
    const isAuthenticated = !!nftMintStudioState.authToken;
    
    return `
        <div style="display: flex; flex-direction: column; gap: 2rem;">
            <div>
                <h3 style="font-size: 1.25rem; font-weight: 500; color: var(--text-primary); margin-bottom: 0.5rem;">Activate Providers</h3>
                ${isAuthenticated ? `
                    <div style="padding: 1rem; background: rgba(34, 197, 94, 0.1); border: 1px solid rgba(34, 197, 94, 0.3); border-radius: 0.5rem; margin-bottom: 1rem;">
                        <div style="display: flex; align-items: center; gap: 0.5rem; color: rgba(34, 197, 94, 1); font-size: 0.875rem;">
                            <span>✓</span>
                            <span>Authenticated as ${nftMintStudioState.avatarId ? 'Avatar ' + nftMintStudioState.avatarId.substring(0, 8) + '...' : 'User'}</span>
                        </div>
                    </div>
                ` : `
                    <div style="padding: 1rem; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 0.5rem; margin-bottom: 1rem;">
                        <p style="color: rgba(239, 68, 68, 1); font-size: 0.875rem; margin: 0;">
                            Please log in to the portal first using the authentication in the top right corner.
                        </p>
                    </div>
                `}
                <p style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 1rem;">
                    Activate ${nftMintStudioState.selectedChain ? nftMintStudioState.selectedChain.provider : 'chain'} and MongoDBOASIS providers. Both must show Active before minting.
                </p>
                ${renderProviderTogglePanel()}
            </div>
        </div>
    `;
}

/**
 * Refresh auth from portal's existing auth
 */
function refreshNFTMintStudioAuth() {
    // Try authStore first (from api/auth.js)
    if (typeof authStore !== 'undefined') {
        if (authStore.getAuthToken) {
            const token = authStore.getAuthToken();
            if (token) {
                nftMintStudioState.authToken = token;
            }
        }
        if (authStore.getAvatarId) {
            const avatarId = authStore.getAvatarId();
            if (avatarId) {
                nftMintStudioState.avatarId = avatarId;
            }
        }
    }
    
    // Try oasisAPI
    if (typeof oasisAPI !== 'undefined' && oasisAPI.getAuthHeaders) {
        const headers = oasisAPI.getAuthHeaders();
        if (headers && headers.Authorization) {
            nftMintStudioState.authToken = headers.Authorization.replace('Bearer ', '');
        }
    }
    
    // Fallback to localStorage
    const authData = localStorage.getItem('oasis_auth');
    if (authData) {
        try {
            const auth = JSON.parse(authData);
            if (!nftMintStudioState.authToken && auth.token) {
                nftMintStudioState.authToken = auth.token;
            }
            if (!nftMintStudioState.avatarId) {
                nftMintStudioState.avatarId = auth.avatarId || auth.avatar?.id || auth.avatar?.avatarId;
            }
        } catch (e) {
            console.error('Error parsing auth data:', e);
        }
    }
}

/**
 * Render credentials panel
 */
function renderCredentialsPanel() {
    // Refresh auth before checking
    refreshNFTMintStudioAuth();
    const authenticated = !!nftMintStudioState.authToken;
    
    return `
        <div style="display: flex; flex-direction: column; gap: 1rem;">
            <div class="portal-card" style="display: flex; flex-wrap: wrap; gap: 1rem; align-items: flex-end;">
                <div style="flex: 1; min-width: 200px;">
                    <label style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); display: block; margin-bottom: 0.5rem;">Username</label>
                    <input
                        type="text"
                        id="nft-username"
                        value="metabricks_admin"
                        placeholder="metabricks_admin"
                        style="width: 100%; padding: 0.5rem 0.75rem; border-radius: 0.5rem; border: 1px solid var(--border-color); background: rgba(0, 0, 0, 0.3); color: var(--text-primary); font-size: 0.875rem; font-family: inherit;"
                    />
                </div>
                <div style="flex: 1; min-width: 200px;">
                    <label style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); display: block; margin-bottom: 0.5rem;">Password</label>
                    <input
                        type="password"
                        id="nft-password"
                        value="Uppermall1!"
                        placeholder="Uppermall1!"
                        style="width: 100%; padding: 0.5rem 0.75rem; border-radius: 0.5rem; border: 1px solid var(--border-color); background: rgba(0, 0, 0, 0.3); color: var(--text-primary); font-size: 0.875rem; font-family: inherit;"
                    />
                </div>
                <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                    <button
                        type="button"
                        id="nft-auth-btn"
                        onclick="handleNFTAuthenticate()"
                        class="btn-primary"
                        style="white-space: nowrap; ${authenticated ? 'background: rgba(34, 197, 94, 0.2); color: rgba(34, 197, 94, 1);' : ''}"
                    >
                        ${authenticated ? '✓ Authenticated' : 'Authenticate Avatar'}
                    </button>
                    <button
                        type="button"
                        onclick="window.open('https://metabricks.xyz', '_blank')"
                        class="btn-text"
                        style="white-space: nowrap; border: 1px solid var(--border-color); padding: 0.5rem 1rem; border-radius: 0.5rem;"
                    >
                        Acquire Avatar
                    </button>
                </div>
            </div>
            <p style="font-size: 0.75rem; color: var(--text-tertiary);">
                No avatar yet? Purchasing a MetaBrick at <a href="https://metabricks.xyz" target="_blank" style="color: var(--text-primary); text-decoration: underline;">MetaBricks.xyz</a> will provision credentials automatically.
            </p>
            <div id="nft-auth-message" style="font-size: 0.75rem;"></div>
        </div>
    `;
}

/**
 * Handle NFT authentication
 */
async function handleNFTAuthenticate() {
    const username = document.getElementById('nft-username')?.value;
    const password = document.getElementById('nft-password')?.value;
    const btn = document.getElementById('nft-auth-btn');
    const messageEl = document.getElementById('nft-auth-message');

    if (!username || !password) {
        if (messageEl) {
            messageEl.style.color = 'rgba(239, 68, 68, 1)';
            messageEl.textContent = 'Username and password are required';
        }
        return;
    }

    if (btn) {
        btn.disabled = true;
        btn.textContent = 'Authenticating...';
    }

    try {
        // Use OASIS API client for authentication
        let response;
        if (typeof oasisAPI !== 'undefined' && oasisAPI.authenticateAvatar) {
            response = await oasisAPI.authenticateAvatar(username, password);
        } else if (typeof oasisAPI !== 'undefined' && oasisAPI.request) {
            // Use oasisAPI.request if authenticateAvatar method doesn't exist
            response = await oasisAPI.request('/api/avatar/authenticate', {
                method: 'POST',
                body: JSON.stringify({ username, password })
            });
        } else {
            // Fallback to direct API call
            response = await fetch(`${getNFTMintStudioBaseURL()}/api/avatar/authenticate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            response = await response.json();
        }

        if (response && (response.result?.jwtToken || response.jwtToken || response.token)) {
            const token = response.result?.jwtToken || response.jwtToken || response.token;
            const avatarId = response.result?.avatarId || response.avatarId || response.result?.avatar?.id || response.result?.avatar?.AvatarId;

            nftMintStudioState.authToken = token;
            nftMintStudioState.avatarId = avatarId || null;

            if (btn) {
                btn.textContent = '✓ Authenticated';
                btn.style.background = 'rgba(34, 197, 94, 0.2)';
                btn.style.color = 'rgba(34, 197, 94, 1)';
                btn.style.border = '1px solid rgba(34, 197, 94, 0.6)';
            }

            if (messageEl) {
                messageEl.style.color = 'rgba(34, 197, 94, 1)';
                messageEl.textContent = 'Authentication successful!';
            }

            // Re-render to update UI
            updateWizardStep();
        } else {
            throw new Error(response?.message || 'Authentication failed');
        }
    } catch (error) {
        console.error('Authentication error:', error);
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'Authenticate Avatar';
        }
        if (messageEl) {
            messageEl.style.color = 'rgba(239, 68, 68, 1)';
            messageEl.textContent = error.message || 'Authentication failed';
        }
    }
}

/**
 * Render provider toggle panel
 */
function renderProviderTogglePanel() {
    return `
        <div style="display: flex; flex-direction: column; gap: 0.75rem;">
            ${nftMintStudioState.providerStates.map(provider => {
                const isRegistered = provider.state !== 'idle';
                const isActive = provider.state === 'active';
                const isLoading = nftMintStudioState.providerLoading.includes(provider.id);

                return `
                    <div class="portal-card" style="display: flex; align-items: center; justify-content: space-between; padding: 1rem;">
                        <div>
                            <p style="font-size: 0.9375rem; font-weight: 500; color: var(--text-primary); margin: 0; margin-bottom: 0.25rem;">${provider.label}</p>
                            <p style="font-size: 0.8125rem; color: var(--text-secondary); margin: 0;">${provider.description}</p>
                        </div>
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <button
                                type="button"
                                class="provider-register-btn"
                                data-provider="${provider.id}"
                                onclick="handleProviderRegister('${provider.id}')"
                                ${isRegistered || isLoading ? 'disabled' : ''}
                                style="
                                    padding: 0.5rem 1rem;
                                    border-radius: 0.5rem;
                                    font-size: 0.875rem;
                                    border: 1px solid ${isRegistered ? 'var(--text-primary)' : 'var(--border-color)'};
                                    background: ${isRegistered ? 'var(--text-primary)' : 'rgba(255, 255, 255, 0.1)'};
                                    color: ${isRegistered ? 'var(--bg-primary)' : 'var(--text-primary)'};
                                    cursor: ${isRegistered || isLoading ? 'not-allowed' : 'pointer'};
                                    opacity: ${isLoading ? 0.5 : 1};
                                    font-family: inherit;
                                    transition: all 0.2s;
                                "
                            >
                                ${isLoading ? 'Processing' : isRegistered ? 'Registered' : 'Register'}
                            </button>
                            <button
                                type="button"
                                class="provider-activate-btn"
                                data-provider="${provider.id}"
                                onclick="handleProviderActivate('${provider.id}')"
                                ${!isRegistered || isLoading ? 'disabled' : ''}
                                style="
                                    padding: 0.5rem 1rem;
                                    border-radius: 0.5rem;
                                    font-size: 0.875rem;
                                    border: 1px solid ${isActive ? 'rgba(34, 197, 94, 0.6)' : 'var(--border-color)'};
                                    background: ${isActive ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255, 255, 255, 0.1)'};
                                    color: ${isActive ? 'rgba(34, 197, 94, 1)' : 'var(--text-primary)'};
                                    cursor: ${!isRegistered || isLoading ? 'not-allowed' : 'pointer'};
                                    opacity: ${isLoading ? 0.5 : 1};
                                    font-family: inherit;
                                    transition: all 0.2s;
                                "
                            >
                                ${isLoading ? 'Processing' : isActive ? 'Active' : 'Activate'}
                            </button>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

/**
 * Handle provider register
 */
async function handleProviderRegister(providerId) {
    // Refresh auth before checking
    refreshNFTMintStudioAuth();
    
    const provider = nftMintStudioState.providerStates.find(p => p.id === providerId);
    if (!provider || provider.state !== 'idle' || !nftMintStudioState.authToken) {
        if (!nftMintStudioState.authToken) {
            alert('You must be logged in to the portal first. Please log in using the portal authentication.');
            return;
        }
        return;
    }

    nftMintStudioState.providerLoading.push(providerId);
    updateWizardStep();

    try {
        const response = await oasisAPI.request(provider.registerEndpoint, { method: 'POST' });
        if (!response.isError) {
            provider.state = 'registered';
            updateWizardStep();
        } else {
            throw new Error(response.message || 'Register provider failed');
        }
    } catch (error) {
        alert(`${provider.label} register failed: ${error.message}`);
    } finally {
        nftMintStudioState.providerLoading = nftMintStudioState.providerLoading.filter(id => id !== providerId);
        updateWizardStep();
    }
}

/**
 * Handle provider activate
 */
async function handleProviderActivate(providerId) {
    // Refresh auth before checking
    refreshNFTMintStudioAuth();
    
    const provider = nftMintStudioState.providerStates.find(p => p.id === providerId);
    if (!provider || provider.state !== 'registered' || !nftMintStudioState.authToken) {
        if (!nftMintStudioState.authToken) {
            alert('You must be logged in to the portal first. Please log in using the portal authentication.');
        }
        return;
    }

    nftMintStudioState.providerLoading.push(providerId);
    updateWizardStep();

    try {
        const response = await oasisAPI.request(provider.activateEndpoint, { method: 'POST' });
        if (!response.isError) {
            provider.state = 'active';
            updateWizardStep();
        } else {
            throw new Error(response.message || 'Activate provider failed');
        }
    } catch (error) {
        alert(`${provider.label} activate failed: ${error.message}`);
    } finally {
        nftMintStudioState.providerLoading = nftMintStudioState.providerLoading.filter(id => id !== providerId);
        updateWizardStep();
    }
}

/**
 * Render Assets step with drag and drop file upload
 */
function renderAssetsStep() {
    const imagePreview = nftMintStudioState.assetDraft.imageData 
        ? URL.createObjectURL(nftMintStudioState.assetDraft.imageData)
        : (nftMintStudioState.assetDraft.imageUrl || '');
    const thumbnailPreview = nftMintStudioState.assetDraft.thumbnailData
        ? URL.createObjectURL(nftMintStudioState.assetDraft.thumbnailData)
        : (nftMintStudioState.assetDraft.thumbnailUrl || '');

    return `
        <div style="display: flex; flex-direction: column; gap: 1.5rem;">
            <div>
                <h3 style="font-size: 1.25rem; font-weight: 500; color: var(--text-primary); margin-bottom: 0.5rem;">Assets & Metadata</h3>
                <p style="font-size: 0.875rem; color: var(--text-secondary);">Upload artwork, thumbnails, and JSON metadata. Drag and drop files or click to browse.</p>
            </div>

            <!-- Main Image Upload -->
            <div class="portal-card">
                <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.75rem;">Main Image</label>
                <div id="nft-image-upload-zone" 
                     class="nft-upload-zone"
                     ondrop="handleNFTImageDrop(event)"
                     ondragover="handleNFTDragOver(event)"
                     ondragleave="handleNFTDragLeave(event)"
                     onclick="document.getElementById('nft-image-input').click()"
                     style="
                         border: 2px dashed var(--border-color);
                         border-radius: 0.5rem;
                         padding: 2rem;
                         text-align: center;
                         cursor: pointer;
                         transition: all 0.2s;
                         background: rgba(0, 0, 0, 0.2);
                         min-height: 200px;
                         display: flex;
                         flex-direction: column;
                         align-items: center;
                         justify-content: center;
                         gap: 1rem;
                     "
                     onmouseover="this.style.borderColor='rgba(255, 255, 255, 0.3)'; this.style.background='rgba(0, 0, 0, 0.3)';"
                     onmouseout="this.style.borderColor='var(--border-color)'; this.style.background='rgba(0, 0, 0, 0.2)';"
                >
                    ${imagePreview && !nftMintStudioState.assetDraft.imageUploading ? `
                        <div style="position: relative; width: 100%; max-width: 400px;">
                            <img src="${imagePreview}" alt="Preview" style="width: 100%; max-height: 300px; object-fit: contain; border-radius: 0.5rem;" />
                            <button 
                                type="button"
                                onclick="event.stopPropagation(); clearNFTImage();"
                                style="
                                    position: absolute;
                                    top: 0.5rem;
                                    right: 0.5rem;
                                    padding: 0.5rem;
                                    background: rgba(239, 68, 68, 0.8);
                                    border: none;
                                    border-radius: 50%;
                                    color: white;
                                    cursor: pointer;
                                    font-size: 1rem;
                                    width: 32px;
                                    height: 32px;
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                "
                            >×</button>
                            <div style="margin-top: 0.5rem; font-size: 0.75rem; color: var(--text-secondary);">
                                ${nftMintStudioState.assetDraft.imageFileName || 'Image uploaded'}
                            </div>
                        </div>
                    ` : nftMintStudioState.assetDraft.imageUploading ? `
                        <div style="display: flex; flex-direction: column; align-items: center; gap: 0.5rem;">
                            <div class="loading-spinner"></div>
                            <p style="color: var(--text-secondary); font-size: 0.875rem;">Uploading image...</p>
                        </div>
                    ` : `
                        <div style="font-size: 3rem; opacity: 0.5;">🖼️</div>
                        <div>
                            <p style="color: var(--text-primary); font-weight: 500; margin-bottom: 0.25rem;">Drag & Drop Image Here</p>
                            <p style="color: var(--text-secondary); font-size: 0.875rem;">or click to browse</p>
                        </div>
                        <p style="color: var(--text-tertiary); font-size: 0.75rem;">Supports: JPG, PNG, GIF, WebP (Max 10MB)</p>
                    `}
                </div>
                <input
                    type="file"
                    id="nft-image-input"
                    accept="image/*"
                    style="display: none;"
                    onchange="handleNFTImageSelect(event)"
                />
                <div style="margin-top: 1rem;">
                    <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Or Enter Image URL</label>
                    <input
                        type="url"
                        id="nft-image-url"
                        value="${nftMintStudioState.assetDraft.imageUrl || ''}"
                        onchange="nftMintStudioState.assetDraft.imageUrl = this.value; updateWizardStep();"
                        placeholder="https://example.com/image.png"
                        style="width: 100%; padding: 0.75rem; border-radius: 0.5rem; border: 1px solid var(--border-color); background: rgba(0, 0, 0, 0.3); color: var(--text-primary); font-family: inherit; font-size: 0.875rem;"
                    />
                </div>
                <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border-color);">
                    <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">🎬 Generate Video with AI</label>
                    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                        <button
                            type="button"
                            onclick="showVideoGenerationModal('text-to-video')"
                            style="
                                flex: 1;
                                min-width: 150px;
                                padding: 0.75rem 1rem;
                                background: rgba(59, 130, 246, 0.2);
                                border: 1px solid rgba(59, 130, 246, 0.5);
                                border-radius: 0.5rem;
                                color: var(--text-primary);
                                font-size: 0.875rem;
                                cursor: pointer;
                                transition: all 0.2s;
                            "
                            onmouseover="this.style.background='rgba(59, 130, 246, 0.3)'; this.style.borderColor='rgba(59, 130, 246, 0.7)';"
                            onmouseout="this.style.background='rgba(59, 130, 246, 0.2)'; this.style.borderColor='rgba(59, 130, 246, 0.5)';"
                        >
                            📝 Text to Video
                        </button>
                        <button
                            type="button"
                            onclick="showVideoGenerationModal('image-to-video')"
                            disabled="${!nftMintStudioState.assetDraft.imageUrl ? 'true' : ''}"
                            style="
                                flex: 1;
                                min-width: 150px;
                                padding: 0.75rem 1rem;
                                background: ${nftMintStudioState.assetDraft.imageUrl ? 'rgba(139, 92, 246, 0.2)' : 'rgba(0, 0, 0, 0.2)'};
                                border: 1px solid ${nftMintStudioState.assetDraft.imageUrl ? 'rgba(139, 92, 246, 0.5)' : 'rgba(255, 255, 255, 0.1)'};
                                border-radius: 0.5rem;
                                color: ${nftMintStudioState.assetDraft.imageUrl ? 'var(--text-primary)' : 'var(--text-tertiary)'};
                                font-size: 0.875rem;
                                cursor: ${nftMintStudioState.assetDraft.imageUrl ? 'pointer' : 'not-allowed'};
                                transition: all 0.2s;
                                opacity: ${nftMintStudioState.assetDraft.imageUrl ? '1' : '0.5'};
                            "
                            onmouseover="${nftMintStudioState.assetDraft.imageUrl ? "this.style.background='rgba(139, 92, 246, 0.3)'; this.style.borderColor='rgba(139, 92, 246, 0.7)';" : ''}"
                            onmouseout="${nftMintStudioState.assetDraft.imageUrl ? "this.style.background='rgba(139, 92, 246, 0.2)'; this.style.borderColor='rgba(139, 92, 246, 0.5)';" : ''}"
                        >
                            🖼️ Image to Video
                        </button>
                    </div>
                    <p style="color: var(--text-tertiary); font-size: 0.75rem; margin-top: 0.5rem;">
                        Generate AI videos using LTX.io. Upload the generated video as your NFT asset.
                    </p>
                </div>
            </div>

            <!-- Thumbnail Upload (Optional) -->
            <div class="portal-card">
                <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.75rem;">Thumbnail (Optional)</label>
                <div id="nft-thumbnail-upload-zone" 
                     class="nft-upload-zone"
                     ondrop="handleNFTThumbnailDrop(event)"
                     ondragover="handleNFTDragOver(event)"
                     ondragleave="handleNFTDragLeave(event)"
                     onclick="document.getElementById('nft-thumbnail-input').click()"
                     style="
                         border: 2px dashed var(--border-color);
                         border-radius: 0.5rem;
                         padding: 1.5rem;
                         text-align: center;
                         cursor: pointer;
                         transition: all 0.2s;
                         background: rgba(0, 0, 0, 0.2);
                         min-height: 150px;
                         display: flex;
                         flex-direction: column;
                         align-items: center;
                         justify-content: center;
                         gap: 0.75rem;
                     "
                     onmouseover="this.style.borderColor='rgba(255, 255, 255, 0.3)'; this.style.background='rgba(0, 0, 0, 0.3)';"
                     onmouseout="this.style.borderColor='var(--border-color)'; this.style.background='rgba(0, 0, 0, 0.2)';"
                >
                    ${thumbnailPreview && !nftMintStudioState.assetDraft.thumbnailUploading ? `
                        <div style="position: relative; width: 100%; max-width: 200px;">
                            <img src="${thumbnailPreview}" alt="Thumbnail Preview" style="width: 100%; max-height: 150px; object-fit: contain; border-radius: 0.5rem;" />
                            <button 
                                type="button"
                                onclick="event.stopPropagation(); clearNFTThumbnail();"
                                style="
                                    position: absolute;
                                    top: 0.25rem;
                                    right: 0.25rem;
                                    padding: 0.25rem;
                                    background: rgba(239, 68, 68, 0.8);
                                    border: none;
                                    border-radius: 50%;
                                    color: white;
                                    cursor: pointer;
                                    font-size: 0.875rem;
                                    width: 24px;
                                    height: 24px;
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                "
                            >×</button>
                        </div>
                    ` : nftMintStudioState.assetDraft.thumbnailUploading ? `
                        <div style="display: flex; flex-direction: column; align-items: center; gap: 0.5rem;">
                            <div class="loading-spinner"></div>
                            <p style="color: var(--text-secondary); font-size: 0.75rem;">Uploading thumbnail...</p>
                        </div>
                    ` : `
                        <div style="font-size: 2rem; opacity: 0.5;">📷</div>
                        <div>
                            <p style="color: var(--text-secondary); font-size: 0.875rem;">Drag & Drop Thumbnail</p>
                            <p style="color: var(--text-tertiary); font-size: 0.75rem;">or click to browse</p>
                        </div>
                    `}
                </div>
                <input
                    type="file"
                    id="nft-thumbnail-input"
                    accept="image/*"
                    style="display: none;"
                    onchange="handleNFTThumbnailSelect(event)"
                />
            </div>

            <!-- Metadata JSON Upload -->
            <div class="portal-card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                    <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary);">JSON Metadata URL</label>
                    <button 
                        type="button"
                        onclick="showNFTMetadataHint()"
                        style="
                            padding: 0.25rem 0.5rem;
                            background: rgba(255, 255, 255, 0.05);
                            border: 1px solid var(--border-color);
                            border-radius: 0.25rem;
                            color: var(--text-secondary);
                            font-size: 0.75rem;
                            cursor: pointer;
                        "
                        onmouseover="this.style.background='rgba(255, 255, 255, 0.1)';"
                        onmouseout="this.style.background='rgba(255, 255, 255, 0.05)';"
                    >
                        ℹ️ What is this?
                    </button>
                </div>
                <div style="
                    padding: 0.75rem;
                    background: rgba(59, 130, 246, 0.1);
                    border: 1px solid rgba(59, 130, 246, 0.3);
                    border-radius: 0.5rem;
                    margin-bottom: 1rem;
                    font-size: 0.8125rem;
                    color: var(--text-secondary);
                    line-height: 1.5;
                ">
                    <strong style="color: var(--text-primary);">💡 Hint:</strong> This is a URL to a JSON file containing your NFT's metadata (name, description, image, attributes, etc.). 
                    <span style="color: var(--text-tertiary); font-size: 0.75rem;">You can upload a JSON file below, or enter a URL if you've already hosted it.</span>
                </div>
                <div id="nft-json-upload-zone" 
                     class="nft-upload-zone"
                     ondrop="handleNFTJSONDrop(event)"
                     ondragover="handleNFTDragOver(event)"
                     ondragleave="handleNFTDragLeave(event)"
                     onclick="document.getElementById('nft-json-input').click()"
                     style="
                         border: 2px dashed var(--border-color);
                         border-radius: 0.5rem;
                         padding: 1.5rem;
                         text-align: center;
                         cursor: pointer;
                         transition: all 0.2s;
                         background: rgba(0, 0, 0, 0.2);
                         min-height: 100px;
                         display: flex;
                         flex-direction: column;
                         align-items: center;
                         justify-content: center;
                         gap: 0.5rem;
                     "
                     onmouseover="this.style.borderColor='rgba(255, 255, 255, 0.3)'; this.style.background='rgba(0, 0, 0, 0.3)';"
                     onmouseout="this.style.borderColor='var(--border-color)'; this.style.background='rgba(0, 0, 0, 0.2)';"
                >
                    ${nftMintStudioState.assetDraft.metadataUploading ? `
                        <div style="display: flex; flex-direction: column; align-items: center; gap: 0.5rem;">
                            <div class="loading-spinner"></div>
                            <p style="color: var(--text-secondary); font-size: 0.875rem;">Uploading metadata...</p>
                        </div>
                    ` : `
                        <div style="font-size: 2rem; opacity: 0.5;">📄</div>
                        <div>
                            <p style="color: var(--text-secondary); font-size: 0.875rem;">Drag & Drop JSON File</p>
                            <p style="color: var(--text-tertiary); font-size: 0.75rem;">or click to browse</p>
                        </div>
                    `}
                </div>
                <input
                    type="file"
                    id="nft-json-input"
                    accept=".json,application/json"
                    style="display: none;"
                    onchange="handleNFTJSONSelect(event)"
                />
                <div style="margin-top: 1rem;">
                    <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Or Enter JSON Metadata URL</label>
                    <input
                        type="url"
                        id="nft-json-url"
                        value="${nftMintStudioState.assetDraft.jsonUrl || ''}"
                        onchange="nftMintStudioState.assetDraft.jsonUrl = this.value; updateWizardStep();"
                        placeholder="https://example.com/metadata.json"
                        style="width: 100%; padding: 0.75rem; border-radius: 0.5rem; border: 1px solid var(--border-color); background: rgba(0, 0, 0, 0.3); color: var(--text-primary); font-family: inherit; font-size: 0.875rem;"
                    />
                    <p style="margin-top: 0.5rem; font-size: 0.75rem; color: var(--text-tertiary);">
                        <strong>Note:</strong> If you don't provide a JSON metadata URL, the system will use the Title, Description, and Image you've entered above.
                    </p>
                </div>
            </div>

            <!-- Additional Fields -->
            <div class="portal-card">
                <div style="display: flex; flex-direction: column; gap: 1rem;">
                    <div>
                        <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Title</label>
                        <input
                            type="text"
                            id="nft-title"
                            value="${nftMintStudioState.assetDraft.title || ''}"
                            onchange="nftMintStudioState.assetDraft.title = this.value; updateWizardStep();"
                            placeholder="My Awesome NFT"
                            style="width: 100%; padding: 0.75rem; border-radius: 0.5rem; border: 1px solid var(--border-color); background: rgba(0, 0, 0, 0.3); color: var(--text-primary); font-family: inherit; font-size: 0.875rem;"
                        />
                    </div>
                    <div>
                        <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Description</label>
                        <textarea
                            id="nft-description"
                            onchange="nftMintStudioState.assetDraft.description = this.value; updateWizardStep();"
                            placeholder="Describe your NFT..."
                            rows="3"
                            style="width: 100%; padding: 0.75rem; border-radius: 0.5rem; border: 1px solid var(--border-color); background: rgba(0, 0, 0, 0.3); color: var(--text-primary); font-family: inherit; font-size: 0.875rem; resize: vertical;"
                        >${nftMintStudioState.assetDraft.description || ''}</textarea>
                    </div>
                    <div>
                        <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Symbol</label>
                        <input
                            type="text"
                            id="nft-symbol"
                            value="${nftMintStudioState.assetDraft.symbol || ''}"
                            onchange="nftMintStudioState.assetDraft.symbol = this.value; updateWizardStep();"
                            placeholder="MYNFT"
                            maxlength="10"
                            style="width: 100%; padding: 0.75rem; border-radius: 0.5rem; border: 1px solid var(--border-color); background: rgba(0, 0, 0, 0.3); color: var(--text-primary); font-family: inherit; font-size: 0.875rem;"
                        />
                    </div>
                    <div>
                        <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Send To Address (Optional - auto-detected if not provided)</label>
                        <input
                            type="text"
                            id="nft-send-address"
                            value="${nftMintStudioState.assetDraft.sendToAddress || ''}"
                            onchange="nftMintStudioState.assetDraft.sendToAddress = this.value; updateWizardStep();"
                            placeholder="Wallet address (leave empty to use your avatar's wallet)"
                            style="width: 100%; padding: 0.75rem; border-radius: 0.5rem; border: 1px solid var(--border-color); background: rgba(0, 0, 0, 0.3); color: var(--text-primary); font-family: monospace; font-size: 0.875rem;"
                        />
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Render x402 Revenue step
 */
function renderX402Step() {
    return `
        <div style="display: flex; flex-direction: column; gap: 1.5rem;">
            <div>
                <h3 style="font-size: 1.25rem; font-weight: 500; color: var(--text-primary); margin-bottom: 0.5rem;">x402 Revenue Sharing</h3>
                <p style="font-size: 0.875rem; color: var(--text-secondary);">Enable automatic payment distribution to NFT holders.</p>
            </div>
            <div class="portal-card">
                <label style="display: flex; align-items: center; gap: 1rem; cursor: pointer; margin-bottom: ${nftMintStudioState.x402Config.enabled ? '1rem' : '0'};">
                    <input
                        type="checkbox"
                        ${nftMintStudioState.x402Config.enabled ? 'checked' : ''}
                        onchange="nftMintStudioState.x402Config.enabled = this.checked; updateWizardStep();"
                        style="width: 20px; height: 20px; cursor: pointer;"
                    />
                    <span style="font-weight: 500; color: var(--text-primary);">Enable x402 Revenue Sharing</span>
                </label>
                ${nftMintStudioState.x402Config.enabled ? `
                    <div style="padding-top: 1rem; border-top: 1px solid var(--border-color);">
                        <div>
                            <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Payment Endpoint URL</label>
                            <input
                                type="url"
                                value="${nftMintStudioState.x402Config.paymentEndpoint}"
                                onchange="nftMintStudioState.x402Config.paymentEndpoint = this.value"
                                placeholder="https://api.yourservice.com/x402/revenue"
                                style="width: 100%; padding: 0.75rem; border-radius: 0.5rem; border: 1px solid var(--border-color); background: rgba(0, 0, 0, 0.3); color: var(--text-primary); font-family: inherit; font-size: 0.875rem;"
                            />
                        </div>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

/**
 * Render Mint step
 */
function renderMintStep() {
    const canMint = nftMintStudioState.assetDraft.imageUrl && 
                    nftMintStudioState.assetDraft.jsonUrl && 
                    nftMintStudioState.assetDraft.sendToAddress &&
                    nftMintStudioState.providerStates.every(p => p.state === 'active');

    return `
        <div style="display: flex; flex-direction: column; gap: 2rem;">
            <div class="portal-card">
                <h3 style="font-size: 1.25rem; font-weight: 500; color: var(--text-primary); margin-bottom: 0.5rem;">Mint Configuration</h3>
                <p style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 1rem;">
                    Review the payload and submit to mint your NFT.
                </p>
                <div style="padding: 1rem; background: rgba(0, 0, 0, 0.4); border-radius: 0.5rem; margin-bottom: 1rem; border: 1px solid var(--border-color);">
                    <pre style="color: var(--text-secondary); font-size: 0.75rem; margin: 0; overflow-x: auto; font-family: 'Monaco', 'Courier New', monospace;">${JSON.stringify({
                        Title: nftMintStudioState.assetDraft.title,
                        Description: nftMintStudioState.assetDraft.description,
                        Symbol: nftMintStudioState.assetDraft.symbol,
                        ImageUrl: nftMintStudioState.assetDraft.imageUrl,
                        JSONMetaDataURL: nftMintStudioState.assetDraft.jsonUrl,
                        SendToAddressAfterMinting: nftMintStudioState.assetDraft.sendToAddress
                    }, null, 2)}</pre>
                </div>
                <button
                    type="button"
                    id="nft-mint-btn"
                    onclick="handleNFTMint()"
                    ${!canMint ? 'disabled' : ''}
                    class="btn-primary"
                    style="opacity: ${canMint ? 1 : 0.5}; cursor: ${canMint ? 'pointer' : 'not-allowed'};"
                >
                    Mint NFT
                </button>
                <div id="nft-mint-message" style="margin-top: 1rem; font-size: 0.875rem;"></div>
            </div>
        </div>
    `;
}

/**
 * Handle NFT mint
 */
async function handleNFTMint() {
    const btn = document.getElementById('nft-mint-btn');
    const messageEl = document.getElementById('nft-mint-message');

    if (btn) {
        btn.disabled = true;
        btn.textContent = 'Minting...';
    }

    try {
        // Get chain-specific provider mapping
        const chain = nftMintStudioState.selectedChain;
        if (!chain || !chain.providerMapping) {
            throw new Error('Chain not selected or invalid');
        }

        // Build payload according to API guide
        const payload = {
            Title: nftMintStudioState.assetDraft.title,
            JSONMetaDataURL: nftMintStudioState.assetDraft.jsonUrl,
            Symbol: nftMintStudioState.assetDraft.symbol,
            OnChainProvider: chain.providerMapping.onChain,
            NFTStandardType: chain.providerMapping.nftStandardType,
            NumberToMint: 1,
            WaitTillNFTMinted: false
        };

        // Optional fields
        if (chain.providerMapping.offChain) {
            payload.OffChainProvider = chain.providerMapping.offChain;
        }
        if (chain.providerMapping.nftOffChainMetaType) {
            payload.NFTOffChainMetaType = chain.providerMapping.nftOffChainMetaType;
        }

        // Send to avatar if we have avatarId (preferred - auto-detects wallet)
        if (nftMintStudioState.avatarId) {
            payload.SendToAvatarAfterMintingId = nftMintStudioState.avatarId;
        } else if (nftMintStudioState.assetDraft.sendToAddress) {
            // Fallback: if no avatarId but address provided, use SendToAddressAfterMinting
            // Note: This may not be in the standard API, but keeping for backward compatibility
            payload.SendToAddressAfterMinting = nftMintStudioState.assetDraft.sendToAddress;
        }

        // Additional metadata if provided
        if (nftMintStudioState.assetDraft.description || nftMintStudioState.assetDraft.imageUrl) {
            payload.MetaData = {};
            if (nftMintStudioState.assetDraft.description) {
                payload.MetaData.description = nftMintStudioState.assetDraft.description;
            }
            if (nftMintStudioState.assetDraft.imageUrl) {
                payload.MetaData.image = nftMintStudioState.assetDraft.imageUrl;
            }
        }

        if (nftMintStudioState.x402Config.enabled) {
            payload.x402Config = nftMintStudioState.x402Config;
        }

        const response = await oasisAPI.request('/api/nft/mint-nft', {
            method: 'POST',
            body: JSON.stringify(payload)
        });

        if (!response.isError && response.result) {
            nftMintStudioState.mintReady = true;
            if (btn) {
                btn.textContent = '✓ Minted Successfully';
                btn.style.background = 'rgba(34, 197, 94, 0.2)';
                btn.style.color = 'rgba(34, 197, 94, 1)';
                btn.style.border = '1px solid rgba(34, 197, 94, 0.6)';
            }
            if (messageEl) {
                messageEl.style.color = 'rgba(34, 197, 94, 1)';
                
                // Format response message with transaction details
                let successMessage = response.message || 'NFT minted successfully!';
                
                // Extract web3NFTs if available
                if (response.result.web3NFTs && response.result.web3NFTs.length > 0) {
                    const nft = response.result.web3NFTs[0];
                    successMessage = `
                        <div style="display: flex; flex-direction: column; gap: 0.75rem; margin-top: 0.5rem;">
                            <div><strong>NFT Token Address:</strong> <code style="font-size: 0.75rem; background: rgba(0, 0, 0, 0.3); padding: 0.25rem 0.5rem; border-radius: 0.25rem;">${nft.nftTokenAddress || 'N/A'}</code></div>
                            <div><strong>Mint Transaction:</strong> <code style="font-size: 0.75rem; background: rgba(0, 0, 0, 0.3); padding: 0.25rem 0.5rem; border-radius: 0.25rem;">${nft.mintTransactionHash || 'N/A'}</code></div>
                            ${nft.sendNFTTransactionHash ? `<div><strong>Send Transaction:</strong> <code style="font-size: 0.75rem; background: rgba(0, 0, 0, 0.3); padding: 0.25rem 0.5rem; border-radius: 0.25rem;">${nft.sendNFTTransactionHash}</code></div>` : ''}
                            ${nft.sendToAddressAfterMinting ? `<div><strong>Sent To:</strong> <code style="font-size: 0.75rem; background: rgba(0, 0, 0, 0.3); padding: 0.25rem 0.5rem; border-radius: 0.25rem;">${nft.sendToAddressAfterMinting}</code></div>` : ''}
                        </div>
                    `;
                }
                
                messageEl.innerHTML = successMessage;
            }
            
            // Show notification popup
            if (typeof showNFTMintNotification === 'function') {
                showNFTMintNotification(response.result);
            }
        } else {
            throw new Error(response.message || 'Mint failed');
        }
    } catch (error) {
        console.error('Mint error:', error);
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'Mint NFT';
        }
        if (messageEl) {
            messageEl.style.color = 'rgba(239, 68, 68, 1)';
            messageEl.textContent = error.message || 'Minting failed';
        }
    }
}

/**
 * Render wizard footer with navigation
 */
function renderWizardFooter() {
    const steps = getWizardSteps(nftMintStudioState.selectedChain);
    const activeStepIndex = steps.findIndex(s => s.id === nftMintStudioState.activeStep);
    const canProceed = getCanProceed();
    const canGoBack = activeStepIndex > 0;
    const canGoNext = activeStepIndex < steps.length - 1 && canProceed;

    return `
        <div style="display: flex; flex-direction: column; gap: 0.75rem;">
            <div style="font-size: 0.6875rem; color: var(--text-tertiary);">
                Need help? Follow the checklist above.
            </div>
            <div style="display: flex; gap: 0.75rem; justify-content: flex-end;">
                <button
                    type="button"
                    onclick="navigateWizardStep(-1)"
                    ${!canGoBack ? 'disabled' : ''}
                    class="btn-text"
                    style="border: 1px solid var(--border-color); padding: 0.5rem 1rem; border-radius: 0.5rem; opacity: ${canGoBack ? 1 : 0.5}; cursor: ${canGoBack ? 'pointer' : 'not-allowed'};"
                >
                    Previous
                </button>
                <button
                    type="button"
                    onclick="navigateWizardStep(1)"
                    ${!canGoNext ? 'disabled' : ''}
                    class="btn-primary"
                    style="opacity: ${canGoNext ? 1 : 0.5}; cursor: ${canGoNext ? 'pointer' : 'not-allowed'};"
                >
                    Next
                </button>
            </div>
        </div>
    `;
}

/**
 * Check if can proceed to next step
 */
function getCanProceed() {
    switch (nftMintStudioState.activeStep) {
        case 'chain-selection':
            return !!nftMintStudioState.selectedChain;
        case 'auth':
            return nftMintStudioState.providerStates.every(p => p.state === 'active');
        case 'assets':
            return !!(nftMintStudioState.assetDraft.imageUrl && nftMintStudioState.assetDraft.jsonUrl && nftMintStudioState.assetDraft.sendToAddress);
        case 'x402-revenue':
            return true; // Optional
        default:
            return false;
    }
}

/**
 * Navigate wizard step
 */
function navigateWizardStep(direction) {
    const steps = getWizardSteps(nftMintStudioState.selectedChain);
    const currentIndex = steps.findIndex(s => s.id === nftMintStudioState.activeStep);
    const newIndex = currentIndex + direction;
    
    if (newIndex >= 0 && newIndex < steps.length) {
        if (direction > 0 && !getCanProceed()) {
            return; // Can't proceed if requirements not met
        }
        nftMintStudioState.activeStep = steps[newIndex].id;
        updateWizardStep();
    }
}

/**
 * Update wizard step (re-render current step and summary)
 */
function updateWizardStep() {
    const container = document.getElementById('nft-mint-studio-content');
    if (!container) return;

    // Re-render everything to update wizard sidebar with new steps
    renderNFTMintStudio(container);
}

/**
 * Attach wizard event listeners
 */
function attachWizardListeners() {
    // Step navigation buttons
    document.querySelectorAll('.wizard-step-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const stepId = e.currentTarget.getAttribute('data-step');
            const steps = getWizardSteps(nftMintStudioState.selectedChain);
            const stepIndex = steps.findIndex(s => s.id === stepId);
            const currentIndex = steps.findIndex(s => s.id === nftMintStudioState.activeStep);
            
            // Only allow clicking past steps or current step
            if (stepIndex <= currentIndex || getCanProceed()) {
                nftMintStudioState.activeStep = stepId;
                updateWizardStep();
            }
        });
    });

    // Config preset buttons
    document.querySelectorAll('.config-preset-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const preset = e.currentTarget.getAttribute('data-preset');
            nftMintStudioState.configPreset = preset;
            updateWizardStep();
        });
    });

    // Chain selection cards
    document.querySelectorAll('.chain-selection-card').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const chainId = e.currentTarget.getAttribute('data-chain');
            selectChain(chainId);
        });
    });
}

/**
 * Render loading state
 */
function renderLoadingState() {
    return `
        <div class="portal-section">
            <div class="empty-state">
                <div class="loading-spinner"></div>
                <p class="empty-state-text" style="margin-top: 1rem;">Loading NFT Mint Studio...</p>
            </div>
        </div>
    `;
}

/**
 * Render error state
 */
function renderErrorState(message) {
    return `
        <div class="portal-section">
            <div class="empty-state">
                <div style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;">⚠️</div>
                <h3 style="color: var(--text-primary); margin-bottom: 0.5rem; font-weight: 500;">Error Loading NFT Mint Studio</h3>
                <p class="empty-state-text">${message || 'Unknown error occurred'}</p>
                <button class="btn-primary" onclick="loadNFTMintStudio()" style="margin-top: 1.5rem;">Retry</button>
            </div>
        </div>
    `;
}

/**
 * Handle drag over event
 */
function handleNFTDragOver(event) {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.5)';
    event.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
}

/**
 * Handle drag leave event
 */
function handleNFTDragLeave(event) {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.style.borderColor = 'var(--border-color)';
    event.currentTarget.style.background = 'rgba(0, 0, 0, 0.2)';
}

/**
 * Handle image drop
 */
function handleNFTImageDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    handleNFTDragLeave(event);
    
    const files = event.dataTransfer.files;
    if (files && files.length > 0) {
        const file = files[0];
        if (file.type.startsWith('image/')) {
            handleNFTImageFile(file);
        } else {
            alert('Please drop an image file (JPG, PNG, GIF, WebP)');
        }
    }
}

/**
 * Handle image file select
 */
function handleNFTImageSelect(event) {
    const file = event.target.files[0];
    if (file) {
        handleNFTImageFile(file);
    }
}

/**
 * Process image file
 */
async function handleNFTImageFile(file) {
    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
        alert('Image file is too large. Maximum size is 10MB.');
        return;
    }

    nftMintStudioState.assetDraft.imageData = file;
    nftMintStudioState.assetDraft.imageFileName = file.name;
    nftMintStudioState.assetDraft.imageUploading = true;
    updateWizardStep();

    try {
        // Upload file to IPFS/storage
        const uploadUrl = await uploadNFTFile(file, 'image');
        nftMintStudioState.assetDraft.imageUrl = uploadUrl;
        nftMintStudioState.assetDraft.imageUploading = false;
        updateWizardStep();
    } catch (error) {
        console.error('Error uploading image:', error);
        // Keep the file data for preview, but show error
        nftMintStudioState.assetDraft.imageUploading = false;
        alert('Failed to upload image. You can still use it, but you may need to upload it manually and provide the URL.');
        updateWizardStep();
    }
}

/**
 * Handle thumbnail drop
 */
function handleNFTThumbnailDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    handleNFTDragLeave(event);
    
    const files = event.dataTransfer.files;
    if (files && files.length > 0) {
        const file = files[0];
        if (file.type.startsWith('image/')) {
            handleNFTThumbnailFile(file);
        } else {
            alert('Please drop an image file (JPG, PNG, GIF, WebP)');
        }
    }
}

/**
 * Handle thumbnail file select
 */
function handleNFTThumbnailSelect(event) {
    const file = event.target.files[0];
    if (file) {
        handleNFTThumbnailFile(file);
    }
}

/**
 * Process thumbnail file
 */
async function handleNFTThumbnailFile(file) {
    if (file.size > 10 * 1024 * 1024) {
        alert('Thumbnail file is too large. Maximum size is 10MB.');
        return;
    }

    nftMintStudioState.assetDraft.thumbnailData = file;
    nftMintStudioState.assetDraft.thumbnailFileName = file.name;
    nftMintStudioState.assetDraft.thumbnailUploading = true;
    updateWizardStep();

    try {
        const uploadUrl = await uploadNFTFile(file, 'thumbnail');
        nftMintStudioState.assetDraft.thumbnailUrl = uploadUrl;
        nftMintStudioState.assetDraft.thumbnailUploading = false;
        updateWizardStep();
    } catch (error) {
        console.error('Error uploading thumbnail:', error);
        nftMintStudioState.assetDraft.thumbnailUploading = false;
        alert('Failed to upload thumbnail. You can still use it, but you may need to upload it manually.');
        updateWizardStep();
    }
}

/**
 * Handle JSON metadata drop
 */
function handleNFTJSONDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    handleNFTDragLeave(event);
    
    const files = event.dataTransfer.files;
    if (files && files.length > 0) {
        const file = files[0];
        if (file.type === 'application/json' || file.name.endsWith('.json')) {
            handleNFTJSONFile(file);
        } else {
            alert('Please drop a JSON file');
        }
    }
}

/**
 * Handle JSON file select
 */
function handleNFTJSONSelect(event) {
    const file = event.target.files[0];
    if (file) {
        handleNFTJSONFile(file);
    }
}

/**
 * Process JSON metadata file
 */
async function handleNFTJSONFile(file) {
    nftMintStudioState.assetDraft.metadataUploading = true;
    updateWizardStep();

    try {
        // Read JSON file
        const text = await file.text();
        const jsonData = JSON.parse(text);
        
        // Upload JSON file to IPFS/storage
        const uploadUrl = await uploadNFTFile(file, 'json');
        nftMintStudioState.assetDraft.jsonUrl = uploadUrl;
        nftMintStudioState.assetDraft.metadataUploading = false;
        updateWizardStep();
    } catch (error) {
        console.error('Error processing JSON file:', error);
        nftMintStudioState.assetDraft.metadataUploading = false;
        alert('Failed to process JSON file. Please check the file format.');
        updateWizardStep();
    }
}

/**
 * Upload file to storage provider
 */
async function uploadNFTFile(file, type) {
    refreshNFTMintStudioAuth();
    
    if (!nftMintStudioState.authToken) {
        throw new Error('Authentication required. Please log in to the portal.');
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('provider', 'PinataOASIS'); // Default to Pinata for IPFS

    try {
        const baseUrl = getNFTMintStudioBaseURL();
        const response = await fetch(`${baseUrl}/api/files/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${nftMintStudioState.authToken}`
                // Don't set Content-Type - let browser set it with boundary for multipart/form-data
            },
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: response.statusText }));
            const errorMessage = errorData.message || errorData.Message || response.statusText;
            throw new Error(errorMessage || 'Failed to upload file');
        }

        const result = await response.json();
        // Handle OASISResult format: { result: "url", isError: false, message: "..." }
        if (result.result) {
            return result.result;
        } else if (result.url) {
            return result.url;
        } else if (typeof result === 'string') {
            return result;
        } else {
            throw new Error('Invalid response format from upload endpoint');
        }
    } catch (error) {
        console.error('File upload error:', error);
        // If upload fails, return a data URL for preview (user can provide URL manually)
        return URL.createObjectURL(file);
    }
}

/**
 * Clear image
 */
function clearNFTImage() {
    if (nftMintStudioState.assetDraft.imageData) {
        URL.revokeObjectURL(URL.createObjectURL(nftMintStudioState.assetDraft.imageData));
    }
    nftMintStudioState.assetDraft.imageData = null;
    nftMintStudioState.assetDraft.imageUrl = '';
    nftMintStudioState.assetDraft.imageFileName = null;
    updateWizardStep();
}

/**
 * Clear thumbnail
 */
function clearNFTThumbnail() {
    if (nftMintStudioState.assetDraft.thumbnailData) {
        URL.revokeObjectURL(URL.createObjectURL(nftMintStudioState.assetDraft.thumbnailData));
    }
    nftMintStudioState.assetDraft.thumbnailData = null;
    nftMintStudioState.assetDraft.thumbnailUrl = '';
    nftMintStudioState.assetDraft.thumbnailFileName = null;
    updateWizardStep();
}

/**
 * Show metadata hint/example
 */
function showNFTMetadataHint() {
    const exampleJSON = {
        "name": "My Awesome NFT",
        "symbol": "MYNFT",
        "description": "A description of my NFT artwork",
        "image": "https://example.com/image.png",
        "external_url": "https://example.com/nft",
        "attributes": [
            {
                "trait_type": "Color",
                "value": "Blue"
            },
            {
                "trait_type": "Rarity",
                "value": "Common"
            },
            {
                "trait_type": "Artist",
                "value": "Your Name"
            }
        ],
        "properties": {
            "files": [
                {
                    "uri": "https://example.com/image.png",
                    "type": "image/png"
                }
            ],
            "category": "image"
        }
    };

    const modal = document.createElement('div');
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
        padding: 2rem;
    `;
    modal.onclick = (e) => {
        if (e.target === modal) {
            document.body.removeChild(modal);
        }
    };

    modal.innerHTML = `
        <div style="
            background: var(--bg-primary);
            border: 1px solid var(--border-color);
            border-radius: 0.75rem;
            padding: 2rem;
            max-width: 700px;
            max-height: 90vh;
            overflow-y: auto;
            position: relative;
        ">
            <button 
                onclick="document.body.removeChild(this.closest('div[style*=\"position: fixed\"]'))"
                style="
                    position: absolute;
                    top: 1rem;
                    right: 1rem;
                    padding: 0.5rem;
                    background: rgba(255, 255, 255, 0.1);
                    border: 1px solid var(--border-color);
                    border-radius: 0.25rem;
                    color: var(--text-primary);
                    cursor: pointer;
                    font-size: 1.25rem;
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                "
            >×</button>
            <h3 style="font-size: 1.25rem; font-weight: 500; color: var(--text-primary); margin-bottom: 1rem;">JSON Metadata Format</h3>
            <p style="color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 1.5rem; line-height: 1.6;">
                The JSON metadata file contains information about your NFT that marketplaces and wallets will display. 
                It should be a publicly accessible URL pointing to a JSON file with the following structure:
            </p>
            <div style="
                background: rgba(0, 0, 0, 0.4);
                border: 1px solid var(--border-color);
                border-radius: 0.5rem;
                padding: 1rem;
                margin-bottom: 1.5rem;
                overflow-x: auto;
            ">
                <pre style="
                    color: var(--text-secondary);
                    font-size: 0.8125rem;
                    font-family: 'Monaco', 'Courier New', monospace;
                    margin: 0;
                    white-space: pre-wrap;
                    word-wrap: break-word;
                ">${JSON.stringify(exampleJSON, null, 2)}</pre>
            </div>
            <div style="
                padding: 1rem;
                background: rgba(59, 130, 246, 0.1);
                border: 1px solid rgba(59, 130, 246, 0.3);
                border-radius: 0.5rem;
                margin-bottom: 1rem;
            ">
                <h4 style="color: var(--text-primary); font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem;">Required Fields:</h4>
                <ul style="color: var(--text-secondary); font-size: 0.8125rem; margin: 0; padding-left: 1.5rem; line-height: 1.8;">
                    <li><code style="background: rgba(0, 0, 0, 0.3); padding: 0.125rem 0.25rem; border-radius: 0.25rem;">name</code> - NFT name</li>
                    <li><code style="background: rgba(0, 0, 0, 0.3); padding: 0.125rem 0.25rem; border-radius: 0.25rem;">description</code> - NFT description</li>
                    <li><code style="background: rgba(0, 0, 0, 0.3); padding: 0.125rem 0.25rem; border-radius: 0.25rem;">image</code> - URL to the NFT image</li>
                </ul>
            </div>
            <div style="
                padding: 1rem;
                background: rgba(34, 197, 94, 0.1);
                border: 1px solid rgba(34, 197, 94, 0.3);
                border-radius: 0.5rem;
            ">
                <p style="color: var(--text-secondary); font-size: 0.8125rem; margin: 0; line-height: 1.6;">
                    <strong style="color: var(--text-primary);">💡 Tip:</strong> If you don't provide a JSON metadata URL, the system will automatically create metadata from the Title, Description, and Image fields you've entered above. 
                    The JSON metadata URL is optional but recommended for more control over your NFT's metadata.
                </p>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
}

/**
 * Show video generation modal
 */
function showVideoGenerationModal(mode) {
    // Remove existing modal if any
    const existingModal = document.getElementById('video-generation-modal');
    if (existingModal) {
        existingModal.remove();
    }

    const modal = document.createElement('div');
    modal.id = 'video-generation-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        backdrop-filter: blur(10px);
    `;

    const isImageToVideo = mode === 'image-to-video';
    const imageUrl = nftMintStudioState.assetDraft.imageUrl || '';

    modal.innerHTML = `
        <div style="
            background: rgba(20, 20, 30, 0.95);
            border: 1px solid var(--border-color);
            border-radius: 1rem;
            padding: 2rem;
            max-width: 600px;
            width: 90%;
            max-height: 90vh;
            overflow-y: auto;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
        ">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                <h3 style="color: var(--text-primary); font-size: 1.25rem; font-weight: 600; margin: 0;">
                    ${isImageToVideo ? '🖼️ Image to Video' : '📝 Text to Video'}
                </h3>
                <button
                    onclick="document.getElementById('video-generation-modal').remove()"
                    style="
                        background: rgba(255, 255, 255, 0.1);
                        border: none;
                        border-radius: 50%;
                        width: 2rem;
                        height: 2rem;
                        color: var(--text-primary);
                        cursor: pointer;
                        font-size: 1.5rem;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                    "
                >×</button>
            </div>

            ${isImageToVideo && imageUrl ? `
                <div style="margin-bottom: 1.5rem;">
                    <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Source Image</label>
                    <img src="${imageUrl}" alt="Source Image" style="width: 100%; max-height: 200px; object-fit: contain; border-radius: 0.5rem; border: 1px solid var(--border-color);" />
                </div>
            ` : ''}

            <div style="display: flex; flex-direction: column; gap: 1rem;">
                ${!isImageToVideo ? `
                    <div>
                        <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Video Prompt</label>
                        <textarea
                            id="video-prompt-input"
                            placeholder="Describe the video you want to generate... (e.g., 'A serene sunset over mountains with birds flying')"
                            style="
                                width: 100%;
                                min-height: 100px;
                                padding: 0.75rem;
                                border-radius: 0.5rem;
                                border: 1px solid var(--border-color);
                                background: rgba(0, 0, 0, 0.3);
                                color: var(--text-primary);
                                font-family: inherit;
                                font-size: 0.875rem;
                                resize: vertical;
                            "
                        ></textarea>
                    </div>
                ` : `
                    <div>
                        <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Motion Prompt (Optional)</label>
                        <textarea
                            id="video-motion-prompt-input"
                            placeholder="Describe how you want the image to animate... (e.g., 'Gentle camera pan across the scene, birds flying in the distance')"
                            style="
                                width: 100%;
                                min-height: 80px;
                                padding: 0.75rem;
                                border-radius: 0.5rem;
                                border: 1px solid var(--border-color);
                                background: rgba(0, 0, 0, 0.3);
                                color: var(--text-primary);
                                font-family: inherit;
                                font-size: 0.875rem;
                                resize: vertical;
                            "
                        ></textarea>
                    </div>
                `}

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                    <div>
                        <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Model</label>
                        <select
                            id="video-model-select"
                            style="
                                width: 100%;
                                padding: 0.75rem;
                                border-radius: 0.5rem;
                                border: 1px solid var(--border-color);
                                background: rgba(0, 0, 0, 0.3);
                                color: var(--text-primary);
                                font-family: inherit;
                                font-size: 0.875rem;
                            "
                        >
                            <option value="ltx-2-fast" selected>LTX-2 Fast (Faster)</option>
                            <option value="ltx-2-pro">LTX-2 Pro (Higher Quality)</option>
                        </select>
                    </div>
                    <div>
                        <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Duration (seconds)</label>
                        <input
                            type="number"
                            id="video-duration-input"
                            min="1"
                            max="20"
                            value="5"
                            style="
                                width: 100%;
                                padding: 0.75rem;
                                border-radius: 0.5rem;
                                border: 1px solid var(--border-color);
                                background: rgba(0, 0, 0, 0.3);
                                color: var(--text-primary);
                                font-family: inherit;
                                font-size: 0.875rem;
                            "
                        />
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                    <div>
                        <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Resolution</label>
                        <select
                            id="video-resolution-select"
                            style="
                                width: 100%;
                                padding: 0.75rem;
                                border-radius: 0.5rem;
                                border: 1px solid var(--border-color);
                                background: rgba(0, 0, 0, 0.3);
                                color: var(--text-primary);
                                font-family: inherit;
                                font-size: 0.875rem;
                            "
                        >
                            <option value="1920x1080" selected>1920x1080 (Full HD)</option>
                            <option value="3840x2160">3840x2160 (4K)</option>
                            <option value="1280x720">1280x720 (HD)</option>
                        </select>
                    </div>
                    <div>
                        <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Aspect Ratio</label>
                        <select
                            id="video-aspect-ratio-select"
                            style="
                                width: 100%;
                                padding: 0.75rem;
                                border-radius: 0.5rem;
                                border: 1px solid var(--border-color);
                                background: rgba(0, 0, 0, 0.3);
                                color: var(--text-primary);
                                font-family: inherit;
                                font-size: 0.875rem;
                            "
                        >
                            <option value="16:9" selected>16:9 (Widescreen)</option>
                            <option value="9:16">9:16 (Vertical)</option>
                            <option value="1:1">1:1 (Square)</option>
                            <option value="4:3">4:3 (Classic)</option>
                        </select>
                    </div>
                </div>

                <div id="video-generation-status" style="display: none; padding: 1rem; background: rgba(59, 130, 246, 0.1); border: 1px solid rgba(59, 130, 246, 0.3); border-radius: 0.5rem; color: var(--text-primary); font-size: 0.875rem;">
                    <div class="loading-spinner" style="display: inline-block; margin-right: 0.5rem;"></div>
                    <span id="video-generation-status-text">Generating video...</span>
                </div>

                <div id="video-generation-preview" style="display: none; margin-top: 1rem;">
                    <label style="display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-tertiary); margin-bottom: 0.5rem;">Generated Video</label>
                    <video
                        id="generated-video-preview"
                        controls
                        style="
                            width: 100%;
                            border-radius: 0.5rem;
                            border: 1px solid var(--border-color);
                            background: rgba(0, 0, 0, 0.3);
                        "
                    ></video>
                </div>

                <div style="display: flex; gap: 0.75rem; margin-top: 1rem;">
                    <button
                        type="button"
                        onclick="generateVideoWithLTX('${mode}')"
                        id="generate-video-btn"
                        style="
                            flex: 1;
                            padding: 0.75rem 1.5rem;
                            background: rgba(59, 130, 246, 0.8);
                            border: none;
                            border-radius: 0.5rem;
                            color: white;
                            font-size: 0.875rem;
                            font-weight: 500;
                            cursor: pointer;
                            transition: all 0.2s;
                        "
                        onmouseover="this.style.background='rgba(59, 130, 246, 1)';"
                        onmouseout="this.style.background='rgba(59, 130, 246, 0.8)';"
                    >
                        Generate Video
                    </button>
                    <button
                        type="button"
                        onclick="useGeneratedVideo()"
                        id="use-video-btn"
                        disabled
                        style="
                            flex: 1;
                            padding: 0.75rem 1.5rem;
                            background: rgba(34, 197, 94, 0.3);
                            border: 1px solid rgba(34, 197, 94, 0.5);
                            border-radius: 0.5rem;
                            color: var(--text-secondary);
                            font-size: 0.875rem;
                            font-weight: 500;
                            cursor: not-allowed;
                            opacity: 0.5;
                        "
                    >
                        Use This Video
                    </button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
}

// Store generated video URL
let generatedVideoUrl = null;

/**
 * Generate video with LTX
 */
async function generateVideoWithLTX(mode) {
    const statusEl = document.getElementById('video-generation-status');
    const statusTextEl = document.getElementById('video-generation-status-text');
    const previewEl = document.getElementById('video-generation-preview');
    const videoPreviewEl = document.getElementById('generated-video-preview');
    const generateBtn = document.getElementById('generate-video-btn');
    const useBtn = document.getElementById('use-video-btn');

    try {
        // Show status
        statusEl.style.display = 'block';
        statusTextEl.textContent = 'Generating video... This may take a few minutes.';
        previewEl.style.display = 'none';
        generateBtn.disabled = true;
        generateBtn.textContent = 'Generating...';
        useBtn.disabled = true;

        const isImageToVideo = mode === 'image-to-video';
        const prompt = isImageToVideo 
            ? document.getElementById('video-motion-prompt-input')?.value || ''
            : document.getElementById('video-prompt-input')?.value || '';
        
        if (!isImageToVideo && !prompt.trim()) {
            throw new Error('Please enter a video prompt');
        }

        const model = document.getElementById('video-model-select')?.value || 'ltx-2-fast';
        const duration = parseInt(document.getElementById('video-duration-input')?.value || '5');
        const resolution = document.getElementById('video-resolution-select')?.value || '1920x1080';
        const aspectRatio = document.getElementById('video-aspect-ratio-select')?.value || '16:9';

        // Get base URL and auth token
        const baseUrl = getNFTMintStudioBaseURL();
        refreshNFTMintStudioAuth();
        const authToken = nftMintStudioState.authToken;

        if (!authToken) {
            throw new Error('Please authenticate first');
        }

        // Prepare request payload
        const payload = {
            prompt: isImageToVideo ? prompt : prompt,
            model: model,
            duration: duration,
            resolution: resolution,
            aspectRatio: aspectRatio,
            fps: 24
        };

        if (isImageToVideo) {
            const imageUrl = nftMintStudioState.assetDraft.imageUrl;
            if (!imageUrl) {
                throw new Error('Please upload an image first');
            }
            payload.imageUrl = imageUrl;
        }

        // Call video generation API
        // Note: This endpoint wraps the MCP ltx_generate_video tool
        // The backend endpoint should call the MCP tool and return the video
        let response;
        try {
            response = await fetch(`${baseUrl}/api/video/generate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${authToken}`
                },
                body: JSON.stringify({
                    mode: mode,
                    ...payload
                })
            });
        } catch (error) {
            // If endpoint doesn't exist, provide helpful error
            if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
                throw new Error('Video generation endpoint not available. Please ensure the backend API endpoint `/api/video/generate` is implemented to wrap the MCP ltx_generate_video tool.');
            }
            throw error;
        }

        if (!response.ok) {
            const error = await response.json().catch(() => ({ message: response.statusText }));
            throw new Error(error.message || `Failed to generate video: ${response.statusText}`);
        }

        const result = await response.json();
        
        // Handle response - could be videoBase64 or videoUrl
        let videoDataUrl = null;
        if (result.videoBase64) {
            videoDataUrl = `data:video/mp4;base64,${result.videoBase64}`;
        } else if (result.videoUrl) {
            videoDataUrl = result.videoUrl;
        } else if (result.result?.videoBase64) {
            videoDataUrl = `data:video/mp4;base64,${result.result.videoBase64}`;
        } else if (result.result?.videoUrl) {
            videoDataUrl = result.result.videoUrl;
        } else {
            throw new Error('No video data in response');
        }

        // Show preview
        videoPreviewEl.src = videoDataUrl;
        previewEl.style.display = 'block';
        statusEl.style.display = 'none';
        generateBtn.disabled = false;
        generateBtn.textContent = 'Generate Video';
        useBtn.disabled = false;
        useBtn.style.cursor = 'pointer';
        useBtn.style.opacity = '1';
        useBtn.style.background = 'rgba(34, 197, 94, 0.8)';
        useBtn.style.color = 'white';

        // Store for use
        generatedVideoUrl = videoDataUrl;

    } catch (error) {
        console.error('Error generating video:', error);
        statusEl.style.display = 'block';
        statusEl.style.background = 'rgba(239, 68, 68, 0.1)';
        statusEl.style.borderColor = 'rgba(239, 68, 68, 0.3)';
        statusTextEl.textContent = `Error: ${error.message}`;
        generateBtn.disabled = false;
        generateBtn.textContent = 'Generate Video';
    }
}

/**
 * Use generated video as NFT asset
 */
async function useGeneratedVideo() {
    if (!generatedVideoUrl) {
        alert('No video generated yet');
        return;
    }

    try {
        // If it's a data URL, we need to upload it first
        if (generatedVideoUrl.startsWith('data:')) {
            // Convert base64 to blob
            const response = await fetch(generatedVideoUrl);
            const blob = await response.blob();
            const file = new File([blob], 'generated-video.mp4', { type: 'video/mp4' });
            
            // Upload the video
            nftMintStudioState.assetDraft.imageUploading = true;
            updateWizardStep();
            
            const uploadedUrl = await uploadNFTFile(file, 'video');
            nftMintStudioState.assetDraft.imageUrl = uploadedUrl;
            nftMintStudioState.assetDraft.imageFileName = 'generated-video.mp4';
            nftMintStudioState.assetDraft.imageUploading = false;
        } else {
            // Direct URL
            nftMintStudioState.assetDraft.imageUrl = generatedVideoUrl;
            nftMintStudioState.assetDraft.imageFileName = 'generated-video.mp4';
        }

        // Close modal and update UI
        document.getElementById('video-generation-modal')?.remove();
        updateWizardStep();
        
        // Show success message
        const messageEl = document.getElementById('nft-assets-message');
        if (messageEl) {
            messageEl.style.display = 'block';
            messageEl.style.background = 'rgba(34, 197, 94, 0.1)';
            messageEl.style.borderColor = 'rgba(34, 197, 94, 0.3)';
            messageEl.style.color = 'var(--text-primary)';
            messageEl.textContent = '✓ Video generated and set as NFT asset!';
            setTimeout(() => {
                messageEl.style.display = 'none';
            }, 3000);
        }
    } catch (error) {
        console.error('Error using generated video:', error);
        alert(`Error: ${error.message}`);
    }
}

// Export functions to window for global access
if (typeof window !== 'undefined') {
    window.loadNFTMintStudio = loadNFTMintStudio;
    window.handleNFTAuthenticate = handleNFTAuthenticate;
    window.handleProviderRegister = handleProviderRegister;
    window.switchNFTMode = switchNFTMode;
    window.handleProviderActivate = handleProviderActivate;
    window.handleNFTMint = handleNFTMint;
    window.navigateWizardStep = navigateWizardStep;
    window.updateWizardStep = updateWizardStep;
    window.selectChain = selectChain;
    window.handleNFTDragOver = handleNFTDragOver;
    window.handleNFTDragLeave = handleNFTDragLeave;
    window.handleNFTImageDrop = handleNFTImageDrop;
    window.handleNFTImageSelect = handleNFTImageSelect;
    window.handleNFTThumbnailDrop = handleNFTThumbnailDrop;
    window.handleNFTThumbnailSelect = handleNFTThumbnailSelect;
    window.handleNFTJSONDrop = handleNFTJSONDrop;
    window.handleNFTJSONSelect = handleNFTJSONSelect;
    window.clearNFTImage = clearNFTImage;
    window.clearNFTThumbnail = clearNFTThumbnail;
    window.showNFTMetadataHint = showNFTMetadataHint;
    window.showVideoGenerationModal = showVideoGenerationModal;
    window.generateVideoWithLTX = generateVideoWithLTX;
    window.useGeneratedVideo = useGeneratedVideo;
    window.nftMintStudioState = nftMintStudioState;
    window.SUPPORTED_CHAINS = SUPPORTED_CHAINS;
    
    console.log('NFT Mint Studio integration loaded (multi-chain vanilla JS version)');
}
