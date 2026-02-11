/**
 * NFT Gate - Beta / feature gating by NFT ownership
 * Requires users to hold specific NFT(s) in their gallery to unlock tabs or features.
 * Used for beta testing and token-gated access.
 *
 * API: /api/nft/load-all-nfts-for_avatar/{avatarId}
 * Config: FEATURE_NFTS (or NFT_GATE_CONFIG) maps feature keys to { name, description, unlocks, require }.
 */

(function () {
    'use strict';

    const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

    const nftGateState = {
        cache: {}, // { `${avatarId}:${featureKey}`: { ok: boolean, ts: number } }
        nftsCache: {}, // { avatarId: { nfts: [], ts } }
    };

    /**
     * Get Avatar ID from authStore, oasisAPI, or localStorage.
     */
    function getNftGateAvatarId() {
        if (typeof authStore !== 'undefined' && authStore.getAvatar) {
            const a = authStore.getAvatar();
            if (a) return a.avatarId || a.id;
        }
        if (typeof oasisAPI !== 'undefined' && oasisAPI.getAvatarId) {
            return oasisAPI.getAvatarId();
        }
        if (typeof window.getAvatarId === 'function') {
            return window.getAvatarId();
        }
        try {
            const raw = localStorage.getItem('oasis_auth');
            if (!raw) return null;
            const auth = JSON.parse(raw);
            return auth.avatarId || auth.avatar?.avatarId || auth.avatar?.id || null;
        } catch (e) {
            return null;
        }
    }

    /**
     * Get base URL for NFT API (same pattern as nft-gallery / oasisAPI).
     */
    function getBaseUrl() {
        if (typeof oasisAPI !== 'undefined' && oasisAPI.baseURL) return oasisAPI.baseURL;
        const hostname = window.location.hostname;
        const protocol = window.location.protocol;
        if (hostname === 'localhost' || hostname === '127.0.0.1') return 'https://localhost:5004';
        return protocol === 'https:' ? 'https://api.oasisweb4.com' : 'http://api.oasisweb4.com';
    }

    /**
     * Get auth headers for API requests.
     */
    function getAuthHeaders() {
        const h = { 'Content-Type': 'application/json' };
        if (typeof authStore !== 'undefined' && authStore.getAuthHeader) {
            const v = authStore.getAuthHeader();
            if (v) h['Authorization'] = v;
            return h;
        }
        if (typeof oasisAPI !== 'undefined' && oasisAPI.getAuthHeaders) {
            const o = oasisAPI.getAuthHeaders();
            if (o && o.Authorization) h['Authorization'] = o.Authorization;
            return h;
        }
        try {
            const auth = JSON.parse(localStorage.getItem('oasis_auth') || '{}');
            if (auth && auth.token) h['Authorization'] = 'Bearer ' + auth.token;
        } catch (_) {}
        return h;
    }

    /**
     * Load all NFTs for an avatar from OASIS API.
     * Uses /api/nft/load-all-nfts-for_avatar/{avatarId}
     */
    async function loadNFTsForAvatar(avatarId) {
        const now = Date.now();
        const entry = nftGateState.nftsCache[avatarId];
        if (entry && (now - entry.ts) < CACHE_TTL_MS) return entry.nfts;

        const url = `${getBaseUrl()}/api/nft/load-all-nfts-for_avatar/${avatarId}`;
        let res;
        try {
            if (typeof oasisAPI !== 'undefined' && oasisAPI.request) {
                res = await oasisAPI.request(`/api/nft/load-all-nfts-for_avatar/${avatarId}`, { method: 'GET' });
            } else {
                const r = await fetch(url, { headers: getAuthHeaders() });
                res = r.ok ? await r.json() : { isError: true, result: [] };
            }
        } catch (e) {
            console.warn('NFT Gate: failed to load NFTs', e);
            nftGateState.nftsCache[avatarId] = { nfts: [], ts: now };
            return [];
        }

        const list = (res && !res.isError && res.result) ? (Array.isArray(res.result) ? res.result : []) : [];
        nftGateState.nftsCache[avatarId] = { nfts: list, ts: now };
        return list;
    }

    /**
     * Check if an NFT matches a single requirement.
     * req: { symbol?, nftTokenAddress?, mintAddress?, nftId?, trait?: { trait_type, value? } }
     */
    function nftMatchesRequirement(nft, req) {
        if (!req || typeof req !== 'object') return false;
        if (req.symbol != null && (nft.symbol || '').toLowerCase() === String(req.symbol).toLowerCase()) return true;
        if (req.nftTokenAddress != null && (nft.nftTokenAddress || nft.tokenAddress || '') === req.nftTokenAddress) return true;
        if (req.mintAddress != null && (nft.mintAddress || nft.nftTokenAddress || nft.tokenAddress || '') === req.mintAddress) return true;
        if (req.nftId != null && (nft.id || nft.nftId || '') === req.nftId) return true;

        if (req.trait && typeof req.trait === 'object') {
            const attrs = nft.metaData?.attributes || nft.metaData?.traits || nft.attributes || [];
            const wantType = String(req.trait.trait_type || '').toLowerCase();
            const wantVal = req.trait.value != null ? String(req.trait.value) : null;
            for (const t of attrs) {
                const type = String(t.trait_type || t.name || '').toLowerCase();
                if (type !== wantType) continue;
                if (wantVal === null) return true;
                if (String(t.value || '') === wantVal) return true;
            }
        }
        return false;
    }

    /**
     * Check if the user has an NFT that satisfies the feature's requirements.
     * require: { oneOf: [ req1, req2, ... ] }  — any NFT matching any req grants access.
     * If require is missing or oneOf is empty, the feature is not gated (allow).
     */
    function nftsSatisfyRequire(nfts, require) {
        if (!require || !Array.isArray(require.oneOf) || require.oneOf.length === 0) return true;
        for (const nft of nfts) {
            for (const req of require.oneOf) {
                if (nftMatchesRequirement(nft, req)) return true;
            }
        }
        return false;
    }

    /**
     * Invalidate caches (call on logout or when admin changes gate config).
     */
    function invalidateNftGateCache() {
        nftGateState.cache = {};
        nftGateState.nftsCache = {};
    }

    /**
     * Check if the current user has the NFT required for a feature.
     * @param {string} featureKey - Key in NFT_GATE_CONFIG / FEATURE_NFTS
     * @param {string} [avatarId] - Optional; if not provided, uses getNftGateAvatarId()
     * @returns {Promise<boolean>}
     */
    async function hasNFTRequiredFor(featureKey, avatarId) {
        avatarId = avatarId || getNftGateAvatarId();
        if (!avatarId) return false;

        const config = window.NFT_GATE_CONFIG || window.FEATURE_NFTS || {};
        const feature = (typeof config === 'object' && !Array.isArray(config)) ? config[featureKey] : null;
        if (!feature || !feature.require) return true; // no gate

        const cacheKey = `${avatarId}:${featureKey}`;
        const now = Date.now();
        const c = nftGateState.cache[cacheKey];
        if (c && (now - c.ts) < CACHE_TTL_MS) return c.ok;

        const nfts = await loadNFTsForAvatar(avatarId);
        const ok = nftsSatisfyRequire(nfts, feature.require);
        nftGateState.cache[cacheKey] = { ok, ts: now };
        return ok;
    }

    /**
     * Used by switchTab: is the given tab accessible for this avatar?
     * Finds a feature where unlocks.tab === tabName; if none, returns true.
     * @param {string} avatarId
     * @param {string} tabName
     * @returns {Promise<boolean>}
     */
    async function isTabAccessible(avatarId, tabName) {
        const config = window.NFT_GATE_CONFIG || window.FEATURE_NFTS || {};
        const features = typeof config === 'object' && !Array.isArray(config) ? config : {};
        const featureKey = Object.keys(features).find(k => features[k].unlocks && features[k].unlocks.tab === tabName);
        if (!featureKey) return true;
        return hasNFTRequiredFor(featureKey, avatarId);
    }

    // --- Default beta config: gate STAR and Agents tabs behind a Beta Pass (symbol or trait) ---
    // Override by setting window.NFT_GATE_CONFIG or window.FEATURE_NFTS before this script runs, or after.
    // DISABLED FOR DEMO: Set to empty object to disable NFT gating. Re-enable by restoring the config below.
    const DEFAULT_FEATURE_NFTS = {};
    
    // Original config (disabled for demo):
    /*
    const DEFAULT_FEATURE_NFTS = {
        star_beta: {
            name: 'OASIS Beta Pass',
            description: 'Hold the OASIS Beta Pass NFT in your gallery to access the STAR tab. Mint one from the NFTs tab or receive it from the team.',
            unlocks: { tab: 'star' },
            require: {
                oneOf: [
                    { symbol: 'BETAPASS' },
                    { symbol: 'OASISBETA' },
                    { trait: { trait_type: 'Beta Pass', value: 'Yes' } },
                    { trait: { trait_type: 'Beta Access' } }
                ]
            }
        },
        agents_beta: {
            name: 'OASIS Beta Pass',
            description: 'Hold the OASIS Beta Pass NFT to access the Agents tab.',
            unlocks: { tab: 'agents' },
            require: {
                oneOf: [
                    { symbol: 'BETAPASS' },
                    { symbol: 'OASISBETA' },
                    { trait: { trait_type: 'Beta Pass', value: 'Yes' } },
                    { trait: { trait_type: 'Beta Access' } }
                ]
            }
        }
    };
    */

    // Apply defaults only if not already set
    if (typeof window.FEATURE_NFTS === 'undefined' || window.FEATURE_NFTS === null) {
        window.FEATURE_NFTS = DEFAULT_FEATURE_NFTS;
    } else {
        // Merge: add any default keys missing in user's FEATURE_NFTS
        Object.keys(DEFAULT_FEATURE_NFTS).forEach(k => {
            if (!(k in (window.FEATURE_NFTS || {}))) window.FEATURE_NFTS[k] = DEFAULT_FEATURE_NFTS[k];
        });
    }
    if (typeof window.NFT_GATE_CONFIG === 'undefined' || window.NFT_GATE_CONFIG === null) {
        window.NFT_GATE_CONFIG = window.FEATURE_NFTS;
    }

    // Export
    window.nftGate = {
        hasNFTRequiredFor,
        isTabAccessible,
        invalidateNftGateCache,
        loadNFTsForAvatar,
        getAvatarId: getNftGateAvatarId
    };
    window.isTabAccessible = isTabAccessible;

    // Invalidate cache on logout when authStore.clearAuth is called
    if (typeof authStore !== 'undefined' && typeof authStore.clearAuth === 'function') {
        const orig = authStore.clearAuth;
        authStore.clearAuth = function () {
            invalidateNftGateCache();
            return orig.apply(this, arguments);
        };
    }

    console.log('NFT Gate loaded. Gated tabs: ', Object.entries(window.FEATURE_NFTS || {})
        .filter(([, v]) => v && v.unlocks && v.unlocks.tab)
        .map(([k, v]) => v.unlocks.tab));
})();
