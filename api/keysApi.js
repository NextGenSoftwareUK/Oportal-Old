/**
 * OASIS Keys API Client
 * Handles wallet creation through keypair generation and key linking
 * Based on the SOLANA_WALLET_CREATION_GUIDE.md workflow
 */

const keysAPI = {
    // Base URL configuration
    baseURL: (() => {
        const hostname = window.location.hostname;
        const protocol = window.location.protocol;
        if (hostname === 'localhost' || hostname === '127.0.0.1') return 'http://localhost:5003';
        return protocol === 'https:' ? 'https://api.oasisweb4.com' : 'http://api.oasisweb4.com';
    })(),

    /**
     * Get authentication headers
     */
    getAuthHeaders() {
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        };

        try {
            const authData = localStorage.getItem('oasis_auth');
            if (authData) {
                const auth = JSON.parse(authData);
                if (auth.token) {
                    headers['Authorization'] = `Bearer ${auth.token}`;
                }
            }
        } catch (error) {
            console.error('Error getting auth headers:', error);
        }

        return headers;
    },

    /**
     * Generic request handler
     */
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            ...options,
            headers: {
                ...this.getAuthHeaders(),
                ...(options.headers || {})
            }
        };

        try {
            const response = await fetch(url, config);
            
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                const data = await response.json();
                return data;
            } else {
                return {
                    isError: !response.ok,
                    message: response.statusText,
                    status: response.status
                };
            }
        } catch (error) {
            console.error('API Request Error:', error);
            return {
                isError: true,
                message: error.message || 'Network error',
                error: error
            };
        }
    },

    /**
     * Register a provider type
     * @param {string|number} providerType - Provider type (e.g., "SolanaOASIS" or 3)
     */
    async registerProvider(providerType) {
        return this.request(`/api/provider/register-provider-type/${encodeURIComponent(providerType)}`, {
            method: 'POST'
        });
    },

    /**
     * Activate a provider
     * @param {string|number} providerType - Provider type (e.g., "SolanaOASIS" or 3)
     */
    async activateProvider(providerType) {
        return this.request(`/api/provider/activate-provider/${encodeURIComponent(providerType)}`, {
            method: 'POST'
        });
    },

    /**
     * Register and activate a provider (convenience method)
     * @param {string|number} providerType - Provider type
     */
    async registerAndActivateProvider(providerType) {
        const registerResult = await this.registerProvider(providerType);
        if (registerResult.isError) {
            return registerResult;
        }
        
        // Wait a bit before activating
        await new Promise(resolve => setTimeout(resolve, 500));
        
        return this.activateProvider(providerType);
    },

    /**
     * Generate keypair with wallet address for a provider
     * @param {string} providerType - Provider type (e.g., "SolanaOASIS", "BaseOASIS")
     * @returns {Promise<{isError: boolean, result?: {privateKey, publicKey, walletAddress, walletAddressLegacy}}>}
     */
    async generateKeypair(providerType) {
        return this.request(`/api/keys/generate_keypair_with_wallet_address_for_provider/${encodeURIComponent(providerType)}`, {
            method: 'POST'
        });
    },

    /**
     * Link public key to avatar (creates wallet)
     * CRITICAL: This must be called FIRST for Solana and EVM chains
     * @param {object} params - {avatarId, providerType, providerKey, walletAddress}
     * @returns {Promise<{isError: boolean, result?: {id, walletId, walletAddress}}>}
     */
    async linkPublicKey(params) {
        const { avatarId, providerType, providerKey, walletAddress } = params;
        
        const body = {
            AvatarID: avatarId,
            ProviderType: providerType,
            ProviderKey: providerKey,
            WalletAddress: walletAddress || providerKey
        };

        return this.request('/api/keys/link_provider_public_key_to_avatar_by_id', {
            method: 'POST',
            body: JSON.stringify(body)
        });
    },

    /**
     * Link private key to avatar (completes wallet)
     * CRITICAL: This must be called SECOND, after linking public key
     * @param {object} params - {walletId, avatarId, providerType, providerKey}
     * @returns {Promise<{isError: boolean, result?: {id, walletId}}>}
     */
    async linkPrivateKey(params) {
        const { walletId, avatarId, providerType, providerKey } = params;
        
        const body = {
            WalletId: walletId, // REQUIRED - use wallet ID from public key linking
            AvatarID: avatarId,
            ProviderType: providerType,
            ProviderKey: providerKey
        };

        return this.request('/api/keys/link_provider_private_key_to_avatar_by_id', {
            method: 'POST',
            body: JSON.stringify(body)
        });
    },

  /**
   * Link both keys together (complete wallet creation flow)
   * 
   * IMPORTANT: For SolanaOASIS and other providers that use non-Bitcoin key formats,
   * the order is: Link PUBLIC key FIRST (creates wallet with correct address), 
   * then link PRIVATE key (completes wallet).
   * 
   * This avoids WalletAddressHelper.PrivateKeyToAddress() which only works for Bitcoin format.
   * 
   * For other providers (Bitcoin-style), the traditional order (private first) may work,
   * but using public-first is safer and works for all providers.
   * 
   * @param {object} params - {avatarId, providerType, privateKey, publicKey, walletAddress}
   * @returns {Promise<{isError: boolean, result?: {walletId}}>}
   */
  async linkKeys(params) {
    const { avatarId, providerType, privateKey, publicKey, walletAddress } = params;

    try {
      // CRITICAL: For Solana and other non-Bitcoin providers, link PUBLIC key FIRST
      // This creates the wallet with the correct address format and avoids
      // WalletAddressHelper.PrivateKeyToAddress() which only works for Bitcoin
      const isSolana = providerType === 'SolanaOASIS' || providerType === 3;
      
      let walletId = undefined;
      
      if (isSolana || walletAddress) {
        // Step 1: Link the PUBLIC key first (creates wallet with correct address)
        const publicKeyResult = await this.linkPublicKey({
          avatarId,
          providerType,
          providerKey: publicKey,
          walletAddress: walletAddress || publicKey
        });
        
        if (publicKeyResult.isError || !publicKeyResult.result) {
          return {
            isError: true,
            message: `Failed to link public key: ${publicKeyResult.message || 'Unknown error'}`
          };
        }
        
        // Extract wallet ID from the response
        walletId = publicKeyResult.result.id || publicKeyResult.result.walletId;
        
        if (!walletId) {
          return {
            isError: true,
            message: 'Failed to get wallet ID from public key linking response'
          };
        }
        
        // Step 2: Link the private key to the existing wallet
        if (privateKey) {
          const privateKeyResult = await this.linkPrivateKey({
            walletId,
            avatarId,
            providerType,
            providerKey: privateKey
          });
          
          if (privateKeyResult.isError) {
            return {
              isError: true,
              message: `Failed to link private key: ${privateKeyResult.message || 'Unknown error'}`
            };
          }
        }
      } else {
        // Fallback: Traditional order for other providers (may not work for all)
        // Step 1: Link the private key first (creates wallet and returns wallet ID)
        if (privateKey) {
          const privateKeyResult = await this.linkPrivateKey({
            avatarId,
            providerType,
            providerKey: privateKey
          });
          
          if (privateKeyResult.isError || !privateKeyResult.result) {
            return {
              isError: true,
              message: `Failed to link private key: ${privateKeyResult.message || 'Unknown error'}`
            };
          }
          
          walletId = privateKeyResult.result.id || privateKeyResult.result.walletId;
          
          if (!walletId) {
            return {
              isError: true,
              message: 'Failed to get wallet ID from private key linking response'
            };
          }
        }

        // Step 2: Link the public key using the wallet ID from step 1
        const publicKeyResult = await this.linkPublicKey({
          avatarId,
          providerType,
          providerKey: publicKey,
          walletId: walletId || '',
          walletAddress: walletAddress || publicKey
        });

        if (publicKeyResult.isError) {
          return {
            isError: true,
            message: `Failed to link public key: ${publicKeyResult.message || 'Unknown error'}`
          };
        }
      }

      return {
        isError: false,
        message: 'Keys linked successfully',
        result: {
          privateKey: privateKey || '',
          publicKey: publicKey,
          walletAddress: walletAddress || publicKey,
          walletId: walletId || ''
        }
      };
    } catch (error) {
      return {
        isError: true,
        message: error instanceof Error ? error.message : 'Failed to link keys'
      };
    }
  }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = keysAPI;
}

// Make available globally for script tag usage
if (typeof window !== 'undefined') {
    window.keysAPI = keysAPI;
}
