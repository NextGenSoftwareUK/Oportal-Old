/**
 * Content Verification Platform
 * Links to user's avatar for verification
 */

const contentVerification = {
    // State
    state: {
        avatar: null,
        avatarId: null,
        verifiedContent: [],
        currentFile: null,
        verificationInProgress: false,
        baseUrl: null
    },

    // Initialize
    async init() {
        console.log('Initializing Content Verification Platform...');
        
        // Get base URL
        this.state.baseUrl = this.getBaseURL();
        
        // Load avatar info
        await this.loadAvatar();
        
        // Setup tabs
        this.setupTabs();
        
        // Setup upload zone
        this.setupUploadZone();
        
        // Setup public verification zone
        this.setupPublicVerificationZone();
        
        // Load verified content
        await this.loadVerifiedContent();
        
        console.log('Content Verification Platform initialized');
    },

    // Get base URL
    getBaseURL() {
        const hostname = window.location.hostname;
        const protocol = window.location.protocol;
        if (hostname === 'localhost' || hostname === '127.0.0.1') return 'http://localhost:5003';
        return protocol === 'https:' ? 'https://api.oasisweb4.com' : 'http://api.oasisweb4.com';
    },

    // Get auth token
    getAuthToken() {
        try {
            const authData = localStorage.getItem('oasis_auth');
            if (authData) {
                const auth = JSON.parse(authData);
                return auth.token || auth.jwtToken;
            }
        } catch (error) {
            console.error('Error getting auth token:', error);
        }
        return null;
    },

    // Load avatar information
    async loadAvatar() {
        try {
            const authData = localStorage.getItem('oasis_auth');
            if (!authData) {
                throw new Error('Not authenticated');
            }

            const auth = JSON.parse(authData);
            this.state.avatarId = auth.avatarId || auth.avatar?.id || auth.avatar?.avatarId;
            
            if (!this.state.avatarId) {
                throw new Error('No avatar ID found');
            }

            // Fetch avatar details
            const token = this.getAuthToken();
            if (!token) {
                throw new Error('No auth token');
            }

            const response = await fetch(`${this.state.baseUrl}/api/avatar/get-by-id/${this.state.avatarId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.state.avatar = data.result?.result || data.result || data;
                
                // Update UI
                this.updateAvatarDisplay();
            } else {
                // Use auth data if API fails
                this.state.avatar = {
                    username: auth.username || auth.avatar?.username || 'User',
                    firstName: auth.firstName || auth.avatar?.firstName || '',
                    lastName: auth.lastName || auth.avatar?.lastName || ''
                };
                this.updateAvatarDisplay();
            }

            // Load verification stats
            await this.loadVerificationStats();
        } catch (error) {
            console.error('Error loading avatar:', error);
            this.showError('Failed to load avatar information');
        }
    },

    // Update avatar display
    updateAvatarDisplay() {
        const avatar = this.state.avatar;
        const name = avatar?.firstName && avatar?.lastName 
            ? `${avatar.firstName} ${avatar.lastName}`
            : avatar?.username || 'User';
        
        const avatarDisplay = document.getElementById('avatar-display');
        const avatarName = document.getElementById('avatar-name');
        const avatarId = document.getElementById('avatar-id');
        
        if (avatarDisplay) {
            const initial = name.charAt(0).toUpperCase();
            avatarDisplay.textContent = initial;
            avatarDisplay.style.display = 'flex';
        }
        if (avatarName) {
            avatarName.textContent = name;
        }
        if (avatarId) {
            avatarId.textContent = `ID: ${this.state.avatarId?.substring(0, 8)}...`;
        }
    },

    // Load verification stats
    async loadVerificationStats() {
        try {
            const stats = document.getElementById('verification-stats');
            if (stats) {
                const count = this.state.verifiedContent.length;
                stats.textContent = `${count} Verified`;
            }
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    },

    // Setup tabs
    setupTabs() {
        const tabs = document.querySelectorAll('.portal-tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const tabName = tab.dataset.tab;
                
                // Update active tab
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                // Update active content
                document.querySelectorAll('.tab-content').forEach(content => {
                    content.classList.remove('active');
                });
                document.getElementById(`${tabName}-tab`).classList.add('active');
            });
        });
    },

    // Setup upload zone
    setupUploadZone() {
        const container = document.getElementById('upload-zone-container');
        if (!container) return;

        container.innerHTML = `
            <div class="upload-zone" 
                 id="upload-zone"
                 ondrop="contentVerification.handleDrop(event)" 
                 ondragover="contentVerification.handleDragOver(event)"
                 ondragleave="contentVerification.handleDragLeave(event)">
                <div class="upload-zone-content">
                    <div class="upload-text">
                        <strong>Drag & Drop Your Content</strong>
                        <p>or click to browse</p>
                    </div>
                    <div class="upload-formats">
                        Supports: Images, Videos, Documents
                    </div>
                    <input type="file" 
                           id="file-input" 
                           multiple 
                           accept="image/*,video/*,.pdf,.doc,.docx"
                           style="display: none;"
                           onchange="contentVerification.handleFileSelect(event)">
                    <button class="btn-browse" onclick="document.getElementById('file-input').click()">
                        Browse Files
                    </button>
                </div>
            </div>
        `;
    },

    // Setup public verification zone
    setupPublicVerificationZone() {
        const container = document.getElementById('public-verify-zone-container');
        if (!container) return;

        container.innerHTML = `
            <div class="public-verify-zone">
                <div class="upload-zone-content">
                    <div class="upload-text">
                        <strong>Upload Content to Verify</strong>
                        <p>or paste verification hash</p>
                    </div>
                    <input type="file" 
                           id="public-file-input" 
                           accept="image/*,video/*,.pdf,.doc,.docx"
                           style="display: none;"
                           onchange="contentVerification.handlePublicFileSelect(event)">
                    <button class="btn-browse" onclick="document.getElementById('public-file-input').click()">
                        Upload File
                    </button>
                </div>
                <div class="hash-input-container">
                    <input type="text" 
                           id="hash-input" 
                           class="hash-input" 
                           placeholder="Or paste verification hash (0x...)"
                           onkeypress="if(event.key==='Enter') contentVerification.verifyHash()">
                    <button class="btn-browse" style="margin-top: 1rem;" onclick="contentVerification.verifyHash()">
                        Verify Hash
                    </button>
                </div>
            </div>
        `;
    },

    // Handle drag and drop
    handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        const zone = document.getElementById('upload-zone');
        if (zone) zone.classList.add('drag-over');
    },

    handleDragLeave(e) {
        e.preventDefault();
        e.stopPropagation();
        const zone = document.getElementById('upload-zone');
        if (zone) zone.classList.remove('drag-over');
    },

    handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        const zone = document.getElementById('upload-zone');
        if (zone) zone.classList.remove('drag-over');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            if (files.length === 1) {
                this.uploadContent(files[0]);
            } else {
                this.handleBatchUpload(Array.from(files));
            }
        }
    },

    handleFileSelect(e) {
        const files = e.target.files;
        if (files.length > 0) {
            if (files.length === 1) {
                this.uploadContent(files[0]);
            } else {
                this.handleBatchUpload(Array.from(files));
            }
        }
    },

    handlePublicFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.verifyContent(file);
        }
    },

    // Upload content
    async uploadContent(file) {
        if (this.state.verificationInProgress) {
            this.showError('Verification already in progress');
            return;
        }

        if (!this.state.avatarId) {
            this.showError('Please log in to verify content');
            return;
        }

        this.state.currentFile = file;
        this.state.verificationInProgress = true;

        try {
            // Show verification status
            this.showVerificationStatus(file);

            // Step 1: Calculate hash
            this.updateProgress('Calculating content hash...', 25);
            const hash = await this.calculateHash(file);

            // Step 2: Create verification NFT
            this.updateProgress('Creating verification NFT...', 50);
            const nftResult = await this.createVerificationNFT(file, hash);

            // Step 3: Wait for confirmation
            this.updateProgress('Storing on blockchain...', 75);
            
            // Simulate waiting (in real implementation, poll for confirmation)
            await new Promise(resolve => setTimeout(resolve, 2000));

            // Step 4: Complete
            this.updateProgress('Verification complete!', 100);
            
            setTimeout(() => {
                this.showVerificationComplete(nftResult, file, hash);
                this.state.verificationInProgress = false;
                
                // Reload verified content
                this.loadVerifiedContent();
            }, 500);

        } catch (error) {
            console.error('Error uploading content:', error);
            this.showError(error.message || 'Failed to verify content');
            this.state.verificationInProgress = false;
        }
    },

    // Calculate hash
    async calculateHash(file) {
        const arrayBuffer = await file.arrayBuffer();
        const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = '0x' + hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        return hashHex;
    },

    // Get device metadata
    getDeviceMetadata() {
        const metadata = {
            userAgent: navigator.userAgent,
            platform: navigator.platform,
            language: navigator.language,
            languages: navigator.languages || [navigator.language],
            cookieEnabled: navigator.cookieEnabled,
            onLine: navigator.onLine,
            hardwareConcurrency: navigator.hardwareConcurrency || null,
            deviceMemory: navigator.deviceMemory || null,
            maxTouchPoints: navigator.maxTouchPoints || null,
            screen: {
                width: window.screen.width,
                height: window.screen.height,
                colorDepth: window.screen.colorDepth,
                pixelDepth: window.screen.pixelDepth,
                availWidth: window.screen.availWidth,
                availHeight: window.screen.availHeight
            },
            viewport: {
                width: window.innerWidth,
                height: window.innerHeight
            },
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            timestamp: new Date().toISOString(),
            referrer: document.referrer || null,
            url: window.location.href
        };

        // Try to get more device info if available
        if (navigator.getBattery) {
            navigator.getBattery().then(battery => {
                metadata.battery = {
                    charging: battery.charging,
                    level: battery.level,
                    chargingTime: battery.chargingTime,
                    dischargingTime: battery.dischargingTime
                };
            }).catch(() => {});
        }

        // Get geolocation if available (with permission)
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                position => {
                    metadata.location = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                        accuracy: position.coords.accuracy,
                        altitude: position.coords.altitude || null,
                        altitudeAccuracy: position.coords.altitudeAccuracy || null,
                        heading: position.coords.heading || null,
                        speed: position.coords.speed || null
                    };
                },
                () => {
                    // Geolocation denied or unavailable
                    metadata.location = null;
                },
                { timeout: 5000, maximumAge: 60000 }
            );
        }

        return metadata;
    },

    // Create verification NFT
    async createVerificationNFT(file, hash) {
        const token = this.getAuthToken();
        if (!token) {
            throw new Error('Not authenticated');
        }

        // Get device metadata
        const deviceMetadata = this.getDeviceMetadata();

        // Create request body
        const requestBody = {
            contentHash: hash,
            contentType: file.type,
            contentSize: file.size,
            fileName: file.name,
            mintedByAvatarId: this.state.avatarId,
            onChainProvider: 'PolygonOASIS', // Low-cost verification
            offChainProvider: 'IPFSOASIS',
            storeNFTMetaDataOnChain: false,
            nftStandardType: 'ERC721',
            nftOffChainMetaType: 'ExternalJsonURL',
            title: `Verified Content - ${file.name}`,
            description: `Cryptographically verified content. Hash: ${hash.substring(0, 16)}...`,
            metaData: {
                verificationType: 'content',
                originalFileName: file.name,
                fileSize: file.size,
                mimeType: file.type,
                verifiedAt: new Date().toISOString(),
                verifiedBy: this.state.avatarId,
                creatorUsername: this.state.avatar?.username || 'Unknown',
                device: deviceMetadata,
                contentHash: hash,
                verificationMethod: 'cryptographic',
                blockchain: 'Polygon',
                verificationLevel: 'high'
            },
            tags: ['verified', 'content-verification', 'deepfake-protection']
        };

        const response = await fetch(`${this.state.baseUrl}/api/nft/mint-nft`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                mintWeb4NFTRequest: requestBody
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `HTTP ${response.status}`);
        }

        const data = await response.json();
        return data.result || data;
    },

    // Show verification status
    showVerificationStatus(file) {
        const container = document.getElementById('verification-status-container');
        if (!container) return;

        const preview = file.type.startsWith('image/') 
            ? `<img src="${URL.createObjectURL(file)}" class="verification-preview" alt="Preview">`
            : `<div class="verification-preview" style="display: flex; align-items: center; justify-content: center; height: 200px; background: rgba(255,255,255,0.05); color: var(--text-secondary);">
                Document Preview
               </div>`;

        container.style.display = 'block';
        container.innerHTML = `
            <div class="verification-status">
                <div class="verification-status-header">
                    <span class="verification-status-title">Verifying Your Content...</span>
                </div>
                ${preview}
                <div class="verification-progress">
                    <div class="progress-step" id="step-hash">
                        <span class="progress-step-icon"></span>
                        <span class="progress-step-text">Calculating hash...</span>
                    </div>
                    <div class="progress-step" id="step-nft">
                        <span class="progress-step-icon"></span>
                        <span class="progress-step-text">Creating verification NFT...</span>
                    </div>
                    <div class="progress-step" id="step-blockchain">
                        <span class="progress-step-icon"></span>
                        <span class="progress-step-text">Storing on blockchain...</span>
                    </div>
                    <div class="progress-step" id="step-complete">
                        <span class="progress-step-icon"></span>
                        <span class="progress-step-text">Finalizing verification...</span>
                    </div>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" id="progress-fill" style="width: 0%"></div>
                </div>
                <p style="text-align: center; color: var(--text-tertiary); font-size: 0.875rem; margin-top: 1rem;">
                    This usually takes 5-10 seconds
                </p>
            </div>
        `;
    },

    // Update progress
    updateProgress(message, percent) {
        const steps = ['step-hash', 'step-nft', 'step-blockchain', 'step-complete'];
        const stepIndex = Math.floor((percent / 100) * steps.length);
        
        steps.forEach((stepId, index) => {
            const step = document.getElementById(stepId);
            if (step) {
                const icon = step.querySelector('.progress-step-icon');
                if (index < stepIndex) {
                    step.classList.add('done');
                    if (icon) icon.textContent = '';
                    icon?.classList.add('checkmark');
                } else if (index === stepIndex) {
                    step.classList.add('in-progress');
                    if (icon) icon.textContent = '';
                    icon?.classList.add('spinner');
                    step.querySelector('.progress-step-text').textContent = message;
                } else {
                    step.classList.remove('done', 'in-progress');
                    if (icon) {
                        icon.textContent = '';
                        icon.classList.remove('checkmark', 'spinner');
                    }
                }
            }
        });

        const progressFill = document.getElementById('progress-fill');
        if (progressFill) {
            progressFill.style.width = `${percent}%`;
        }
    },

    // Show verification complete
    showVerificationComplete(nftResult, file, hash) {
        const container = document.getElementById('verification-status-container');
        if (!container) return;

        const preview = file.type.startsWith('image/') 
            ? `<img src="${URL.createObjectURL(file)}" class="verification-preview" alt="Preview">`
            : `<div class="verification-preview" style="display: flex; align-items: center; justify-content: center; height: 200px; background: rgba(255,255,255,0.05); color: var(--text-secondary);">
                Document Preview
               </div>`;

        const nftId = nftResult?.id || nftResult?.result?.id || 'N/A';
        const transactionHash = nftResult?.transactionHash || nftResult?.result?.transactionHash || 'N/A';
        const verificationLink = `${window.location.origin}${window.location.pathname}?hash=${hash}`;

        container.innerHTML = `
            <div class="verification-complete">
                <div class="verification-complete-header">
                    <span class="verification-complete-title">Content Verified</span>
                </div>
                ${preview}
                <div class="verification-badge verified">
                    <span class="badge-text">Verified Authentic</span>
                    <span class="badge-creator">by @${this.state.avatar?.username || 'you'}</span>
                </div>
                <div class="verification-details">
                    <div class="verification-detail-item">
                        <span class="verification-detail-label">Verified:</span>
                        <span class="verification-detail-value">${new Date().toLocaleString()}</span>
                    </div>
                    <div class="verification-detail-item">
                        <span class="verification-detail-label">Hash:</span>
                        <span class="verification-detail-value" style="font-size: 0.75rem;">${hash.substring(0, 20)}...${hash.substring(hash.length - 8)}</span>
                    </div>
                    <div class="verification-detail-item">
                        <span class="verification-detail-label">NFT ID:</span>
                        <span class="verification-detail-value">${nftId.substring(0, 8)}...</span>
                    </div>
                    <div class="verification-detail-item">
                        <span class="verification-detail-label">Blockchain:</span>
                        <span class="verification-detail-value">Polygon</span>
                    </div>
                    <div class="verification-detail-item">
                        <span class="verification-detail-label">Transaction:</span>
                        <span class="verification-detail-value" style="font-size: 0.75rem;">${transactionHash.substring(0, 16)}...</span>
                    </div>
                </div>
                <div class="verification-actions">
                    <button class="btn-action primary" onclick="contentVerification.copyVerificationLink('${verificationLink}')">
                        Copy Verification Link
                    </button>
                    <button class="btn-action" onclick="contentVerification.downloadBadge('${hash}')">
                        Download Badge
                    </button>
                    <button class="btn-action" onclick="contentVerification.shareVerification('${verificationLink}')">
                        Share
                    </button>
                    <button class="btn-action" onclick="contentVerification.verifyAnother()">
                        Verify Another
                    </button>
                </div>
            </div>
        `;
    },

    // Load verified content
    async loadVerifiedContent() {
        try {
            if (!this.state.avatarId) return;

            const token = this.getAuthToken();
            if (!token) return;

            // Load NFTs for avatar
            const response = await fetch(`${this.state.baseUrl}/api/nft/load-all-nfts-for_avatar/${this.state.avatarId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                const nfts = data.result || [];
                
                // Filter for verification NFTs
                this.state.verifiedContent = nfts.filter(nft => 
                    nft.metaData?.verificationType === 'content' || 
                    nft.tags?.includes('content-verification')
                );

                this.renderVerifiedContent();
                this.loadVerificationStats();
            }
        } catch (error) {
            console.error('Error loading verified content:', error);
        }
    },

    // Render verified content
    renderVerifiedContent() {
        const grid = document.getElementById('verified-content-grid');
        if (!grid) return;

        if (this.state.verifiedContent.length === 0) {
            grid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <p class="empty-state-text">No verified content yet. Upload content to get started!</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = this.state.verifiedContent.map(nft => {
            const hash = nft.metaData?.contentHash || nft.id;
            const date = nft.mintedOn || nft.createdDate || new Date();
            const preview = nft.imageUrl 
                ? `<img src="${nft.imageUrl}" class="content-preview" alt="Preview">`
                : `<div class="content-preview" style="display: flex; align-items: center; justify-content: center; color: var(--text-secondary);">
                    Document
                   </div>`;

            return `
                <div class="content-card" onclick="contentVerification.viewContent('${nft.id}')">
                    ${preview}
                    <div class="content-info">
                        <div class="verification-badge verified content-badge">
                            <span class="badge-text">Verified</span>
                        </div>
                        <div class="content-date">${new Date(date).toLocaleDateString()}</div>
                        <div class="content-hash">${hash.substring(0, 16)}...</div>
                    </div>
                </div>
            `;
        }).join('');
    },

    // Verify content (public)
    async verifyContent(file) {
        try {
            const hash = await this.calculateHash(file);
            await this.verifyHash(hash);
        } catch (error) {
            console.error('Error verifying content:', error);
            this.showError('Failed to verify content');
        }
    },

    // Verify hash
    async verifyHash(hashInput) {
        const hash = hashInput || document.getElementById('hash-input')?.value;
        if (!hash) {
            this.showError('Please enter a hash or upload a file');
            return;
        }

        try {
            const response = await fetch(`${this.state.baseUrl}/api/nft/load-nft-by-hash/${hash}`);
            const data = await response.json();
            
            const container = document.getElementById('verification-result-container');
            if (!container) return;

            container.style.display = 'block';

            if (data.result && !data.isError) {
                const nft = data.result;
                const creator = nft.metaData?.creatorUsername || nft.mintedByAvatarId || 'Unknown';
                const verifiedAt = nft.mintedOn || nft.createdDate || 'Unknown';

                container.innerHTML = `
                    <div class="verification-result verified">
                        <div class="verification-complete-header">
                            <span class="verification-complete-title">Content is Verified Authentic</span>
                        </div>
                        ${nft.imageUrl ? `<img src="${nft.imageUrl}" class="verification-preview" alt="Verified Content">` : ''}
                        <div class="verification-badge verified">
                            <span class="badge-text">Verified Authentic</span>
                            <span class="badge-creator">by @${creator}</span>
                        </div>
                        <div class="verification-details">
                            <div class="verification-detail-item">
                                <span class="verification-detail-label">Verified:</span>
                                <span class="verification-detail-value">${new Date(verifiedAt).toLocaleString()}</span>
                            </div>
                            <div class="verification-detail-item">
                                <span class="verification-detail-label">Hash:</span>
                                <span class="verification-detail-value" style="font-size: 0.75rem;">${hash.substring(0, 20)}...</span>
                            </div>
                        </div>
                    </div>
                `;
            } else {
                container.innerHTML = `
                    <div class="verification-result unverified">
                        <div class="verification-complete-header">
                            <span class="verification-complete-title" style="color: rgba(239, 68, 68, 1);">Content is NOT Verified</span>
                        </div>
                        <div class="verification-details">
                            <p style="color: var(--text-secondary); margin: 1rem 0;">
                                This content has not been verified. It may be:
                            </p>
                            <ul style="color: var(--text-secondary); margin-left: 1.5rem; margin-bottom: 1rem;">
                                <li>AI-generated</li>
                                <li>Manipulated or edited</li>
                                <li>Not yet verified by the creator</li>
                            </ul>
                            <button class="btn-action primary" onclick="contentVerification.switchToUpload()">
                                Verify This Content
                            </button>
                        </div>
                    </div>
                `;
            }
        } catch (error) {
            console.error('Error verifying hash:', error);
            this.showError('Failed to verify hash');
        }
    },

    // Utility functions
    copyVerificationLink(link) {
        navigator.clipboard.writeText(link).then(() => {
            this.showSuccess('Verification link copied!');
        });
    },

    downloadBadge(hash) {
        // Create badge image
        const canvas = document.createElement('canvas');
        canvas.width = 400;
        canvas.height = 200;
        const ctx = canvas.getContext('2d');
        
        // Draw badge
        ctx.fillStyle = 'rgba(34, 197, 94, 0.2)';
        ctx.fillRect(0, 0, 400, 200);
        ctx.strokeStyle = 'rgba(34, 197, 94, 1)';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, 400, 200);
        
        ctx.fillStyle = 'rgba(34, 197, 94, 1)';
        ctx.font = 'bold 24px Inter';
        ctx.textAlign = 'center';
        ctx.fillText('Verified Authentic', 200, 80);
        ctx.font = '16px Inter';
        ctx.fillText(`Hash: ${hash.substring(0, 16)}...`, 200, 120);
        
        // Download
        canvas.toBlob(blob => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `verification-badge-${hash.substring(0, 8)}.png`;
            a.click();
            URL.revokeObjectURL(url);
        });
    },

    shareVerification(link) {
        if (navigator.share) {
            navigator.share({
                title: 'Verified Content',
                text: 'Check out this verified authentic content',
                url: link
            });
        } else {
            this.copyVerificationLink(link);
        }
    },

    verifyAnother() {
        document.getElementById('verification-status-container').style.display = 'none';
        document.getElementById('file-input').value = '';
    },

    switchToUpload() {
        document.querySelector('[data-tab="upload"]').click();
    },

    viewContent(nftId) {
        // View content details
        console.log('View content:', nftId);
    },

    // Quick actions
    openCamera() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.capture = 'environment';
        input.onchange = (e) => {
            if (e.target.files[0]) {
                this.uploadContent(e.target.files[0]);
            }
        };
        input.click();
    },

    openVideo() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'video/*';
        input.onchange = (e) => {
            if (e.target.files[0]) {
                this.uploadContent(e.target.files[0]);
            }
        };
        input.click();
    },

    verifyFromUrl() {
        const url = prompt('Enter content URL:');
        if (url) {
            this.showError('URL verification coming soon!');
        }
    },

    openBatchUpload() {
        const input = document.createElement('input');
        input.type = 'file';
        input.multiple = true;
        input.accept = 'image/*,video/*,.pdf,.doc,.docx';
        input.onchange = (e) => {
            if (e.target.files.length > 0) {
                this.handleBatchUpload(Array.from(e.target.files));
            }
        };
        input.click();
    },

    handleBatchUpload(files) {
        this.showError(`Batch upload of ${files.length} files coming soon!`);
    },

    // Error/Success messages
    showError(message) {
        alert(`Error: ${message}`);
    },

    showSuccess(message) {
        alert(`Success: ${message}`);
    }
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    contentVerification.init();
});
