# NFT-Gated Access for Beta Testing

## Overview

The portal can require users to hold specific NFT(s) in their gallery to unlock certain tabs or features. This is implemented in `nft-gate.js` and is intended for **beta testing** and token-gated access.

## How It Works

1. **Config**  
   `window.FEATURE_NFTS` (or `window.NFT_GATE_CONFIG`) maps feature keys to definitions:

   - `name` – Display name of the required NFT (e.g. "OASIS Beta Pass").
   - `description` – Shown in the locked state; e.g. how to get the NFT.
   - `unlocks` – What is gated, e.g. `{ tab: 'star' }` or `{ tab: 'agents' }`.
   - `require` – Rules for which NFTs count. Only `require.oneOf` is used: if **any** of the user’s NFTs matches **any** entry in `oneOf`, access is granted.

2. **Matching**  
   Each `oneOf` entry can match by:

   | Field               | Example                    | Meaning                            |
   |---------------------|----------------------------|------------------------------------|
   | `symbol`            | `{ symbol: 'BETAPASS' }`   | NFT `symbol` (case-insensitive)    |
   | `nftTokenAddress`   | `{ nftTokenAddress: '...' }` | On-chain token / mint address    |
   | `mintAddress`       | `{ mintAddress: '...' }`   | Same as above, alternative key     |
   | `nftId`              | `{ nftId: 'uuid' }`        | OASIS NFT/holon id                 |
   | `trait`             | `{ trait: { trait_type: 'Beta Pass', value: 'Yes' } }` | Metadata attribute; `value` optional. |

3. **API**  
   Uses the same NFT API as the gallery:

   - `GET /api/nft/load-all-nfts-for_avatar/{avatarId}`  
   Responses are cached for 5 minutes per avatar.

4. **Integration with `switchTab`**  
   `switchTab` in `portal.html` calls `isTabAccessible(avatarId, tabName)`.  
   - If a feature exists with `unlocks.tab === tabName`, `isTabAccessible` checks NFT ownership.  
   - If the user doesn’t have a matching NFT, the tab content is replaced with a “Feature Locked” message using `featureDef.name` and `featureDef.description`.

## Configuration

### Default (in `nft-gate.js`)

Out of the box, these are gated:

- **STAR** tab: requires an NFT with `symbol` in `BETAPASS`, `OASISBETA`, or a trait `Beta Pass: Yes` or `Beta Access` (any value).
- **Agents** tab: same rules.

### Overriding or extending

Set **before** `nft-gate.js` loads to replace the whole config:

```html
<script>
  window.FEATURE_NFTS = {
    star_beta: {
      name: 'OASIS Beta Pass',
      description: 'Get the Beta Pass NFT from the NFTs tab or from the team.',
      unlocks: { tab: 'star' },
      require: {
        oneOf: [
          { symbol: 'BETAPASS' },
          { nftTokenAddress: 'YourMintAddressHere' },
          { trait: { trait_type: 'Beta Pass', value: 'Yes' } }
        ]
      }
    }
    // add agents_beta, etc.
  };
</script>
<script src="nft-gate.js"></script>
```

Or set **after** it loads to add/override:

```js
window.FEATURE_NFTS = window.FEATURE_NFTS || {};
window.FEATURE_NFTS.my_feature = {
  name: 'My Pass',
  description: 'Hold My Pass to unlock this.',
  unlocks: { tab: 'data' },
  require: { oneOf: [ { symbol: 'MYPASS' } ] }
};
```

`NFT_GATE_CONFIG` is an alias for `FEATURE_NFTS`; both are read by `nft-gate.js`.

### Disabling gating

- To ungated a tab: remove its feature from `FEATURE_NFTS` (or set `require: { oneOf: [] }` to effectively allow all).
- To disable all:  
  `window.FEATURE_NFTS = {};`  
  before or after `nft-gate.js`.

## Creating a Beta Pass NFT

1. **Mint Studio**  
   In the NFTs tab, use NFT Mint Studio to create a collection. Set `symbol` to e.g. `BETAPASS` or `OASISBETA`.

2. **Trait-based**  
   In the JSON metadata, include:

   ```json
   "attributes": [
     { "trait_type": "Beta Pass", "value": "Yes" }
   ]
   ```

   or

   ```json
   "attributes": [
     { "trait_type": "Beta Access" }
   ]
   ```

3. **Distribution**  
   - Mint to testers and send to their wallets (or use `SendToAvatarAfterMintingId`).  
   - Or airdrop to a list of avatar IDs.

## Programmatic API

```js
// Check if the current user has the NFT for a feature (uses avatar from auth)
const ok = await nftGate.hasNFTRequiredFor('star_beta');

// Check for a specific avatar
const ok = await nftGate.hasNFTRequiredFor('star_beta', avatarId);

// Used by switchTab; can be called directly
const ok = await isTabAccessible(avatarId, 'star');

// Clear caches after logout or when config changes
nftGate.invalidateNftGateCache();
```

## Caching and logout

- NFT list and “has access” results are cached for **5 minutes** per avatar.
- `nftGate.invalidateNftGateCache()` clears all caches.
- If `authStore.clearAuth` exists, `nft-gate.js` hooks it so that logout also calls `invalidateNftGateCache()`.

## Gating more than tabs

The current `require` and `unlocks` model is built for `unlocks.tab`. To gate other actions (e.g. a button or a specific API):

1. Add a feature in `FEATURE_NFTS` with a `unlocks` shape you agree on (e.g. `{ action: 'useQuestBuilder' }`).
2. Before running the action, call:

   ```js
   const ok = await nftGate.hasNFTRequiredFor('quest_builder_beta');
   if (!ok) { /* show locked UI */ return; }
   ```

`nft-gate.js` does not interpret `unlocks.action`; it only uses `unlocks.tab` for `isTabAccessible`. Other `unlocks` shapes are for your own conventions and `hasNFTRequiredFor(featureKey)`.

## File and script order

- **`nft-gate.js`**  
  - Depends on: `authStore`, `oasisAPI` (optional; falls back to `fetch` and `localStorage`).  
  - Must load **before** the inline script that defines `switchTab` (so `isTabAccessible` exists when `switchTab` runs).

- In `portal.html`, include:

  ```html
  <script src="nft-gate.js"></script>
  ```

  with the other app scripts, before the block that defines `switchTab`.

## Summary

| What                        | How                                                                 |
|----------------------------|----------------------------------------------------------------------|
| Gate a tab                 | Add `FEATURE_NFTS.<key>` with `unlocks: { tab: 'tabName' }` and `require.oneOf`. |
| Match by symbol            | `{ symbol: 'BETAPASS' }` in `require.oneOf`.                         |
| Match by mint/token        | `{ nftTokenAddress: '...' }` or `{ mintAddress: '...' }`.            |
| Match by trait             | `{ trait: { trait_type: 'Beta Pass', value: 'Yes' } }`.               |
| Turn off gating for a tab  | Remove that feature or set `require: { oneOf: [] }`.                 |
| Turn off all gating        | `window.FEATURE_NFTS = {}`.                                          |
| Clear caches               | `nftGate.invalidateNftGateCache()` or logout (if `authStore.clearAuth` is hooked). |
