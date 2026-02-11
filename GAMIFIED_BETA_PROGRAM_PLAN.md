# Gamified Beta-Test Program Plan

## Overview

CMs send **NFTs that unlock portal features**; we extend this into a **gamified beta program** using OASIS APIs, the portal, and NFTs. Testers progress through tiers, earn karma, complete quests, and collect badges/NFTs—all driven by the same NFT system CMs use for access.

---

## 1. CM Workflow: Sending Access NFTs

### How CMs Grant Access Today

| Method | API / Flow | Use Case |
|--------|------------|----------|
| **Mint directly to tester** | `POST /api/nft/mint-nft` with `SendToAvatarAfterMintingId` | New Beta Pass; CM has avatarId (e.g. from signup, Discord, or support). |
| **Send from CM treasury** | `POST /api/nft/send-nft` with `FromWalletAddress`, `ToWalletAddress` | CM holds pre‑minted Pass NFTs; need tester’s **wallet address**. |

**Gap:** `send-nft` uses `ToWalletAddress`. To “send to avatar,” CM needs the avatar’s wallet.

**Option A – Resolve wallet from avatarId (recommended):**

1. `GET /api/wallet/avatar/{avatarId}/default-wallet?providerType=SolanaOASIS` (or `oasis_get_default_wallet(avatarId, "SolanaOASIS")`).
2. Use returned wallet address as `ToWalletAddress` in `send-nft`.
3. If no default Solana wallet, CM can use “mint with `SendToAvatarAfterMintingId`” instead (mint a new Pass and send it to that avatar on mint).

**Option B – CM Tool / Small Service:**

- **Input:** `avatarId` (or `username`/`email` → resolve to `avatarId`).
- **Steps:**  
  - Resolve default Solana wallet for that avatar.  
  - If CM treasury holds the NFT: call `send-nft` with `ToWalletAddress = resolved`.  
  - Else: call `mint-nft` with `SendToAvatarAfterMintingId = avatarId` (and a CM wallet as `FromWalletAddress` for the mint, if the API requires it; otherwise mint from a CM‑owned mint wallet and send to avatar).

**NFT traits for gating (already in `nft-gate.js`):**

- `symbol`: `BETAPASS`, `OASISBETA`, `STARBETA`, `AGENTSBETA`, etc.
- `trait`: `Beta Pass: Yes`, `Beta Access`, or custom e.g. `Tier: Explorer`.

---

## 2. Leveraging Existing Systems

### 2.1 Portal & NFTs

| System | What It Does | Gamification Use |
|--------|--------------|-------------------|
| **NFT Gate** | Unlocks tabs/features by NFT (symbol, `nftTokenAddress`, trait) | Tiered access: different Pass NFTs → STAR, Agents, Quests, GeoNFT, Data, etc. |
| **NFT Gallery** | Load, display, send NFTs for an avatar | Show “Keys” (Pass NFTs), badges, and rewards. |
| **Mint Studio** | Mint with `SendToAvatarAfterMintingId`, traits, x402 | CMs mint Passes; quest/mission rewards mint badge NFTs to avatars. |
| **Send NFT** | `FromWalletAddress` → `ToWalletAddress` | CMs send from treasury; quest completion can “send” reward NFT (needs backend/automation). |

### 2.2 Karma (OASIS API + MCP)

| Endpoint / MCP | Purpose |
|----------------|---------|
| `POST /api/karma/add-karma-to-avatar/{avatarId}` / `oasis_add_karma` | Award karma for positive actions (e.g. `HelpOtherPerson`, `BeATeamPlayer`, `Other` with override). |
| `POST /api/karma/remove-karma-from-avatar/{avatarId}` / `oasis_remove_karma` | Deduct for negative (spam, abuse). |
| `GET /api/karma/get-karma/{avatarId}`, `get-karma-stats`, `get-karma-history`, `get-karma-akashic-records` | Display score, history, “deeds.” |

**Gamification:**  
- Completing quests/missions, doing content verification, placing GeoNFTs, or “helpful” actions (e.g. verified report) → **+karma**.  
- Karma thresholds can unlock **tiers** or **next Pass NFT** (CM sends when threshold reached; or a backend job does it).

### 2.3 Quests & Missions (Portal + OASIS/STAR)

| Component | Fields | Gamification Use |
|-----------|--------|-------------------|
| **Quest Builder** | `rewardXP`, `rewardKarma`, `rewardNFTs` | Define quests whose completion grants XP, karma, and/or NFT. |
| **Mission Builder** | `rewardXP`, `rewardKarma` | Same for missions; can add `rewardNFTs` if API supports. |
| **Quest/Mission API** | `POST /api/quests`, `quests/{id}/start`, `quests/{id}/complete`; `/api/missions` | Backend records completion and can trigger karma + NFT. |

**Gamification:**  
- **Beta quests:** “Mint your first NFT,” “Complete a GeoNFT placement,” “Verify one piece of content,” “Use the Agents tab to run a task.”  
- Rewards: karma + **Badge NFT** (mint with `SendToAvatarAfterMintingId` and trait e.g. `Quest: Mint Master`).

### 2.4 Telegram (Stub Today)

- **Planned:** achievements, check‑ins, rewards, leaderboard, karma.  
- **Gamification:** When wired: link Telegram ↔ OASIS avatar; check‑ins / achievements award karma; top leaderboard gets **Exclusive Pass NFT** (CM sends or auto‑mint).

### 2.5 GeoNFT

- **Place** and **Collect** GeoNFTs.  
- **Gamification:** “Place a GeoNFT” or “Collect 3 GeoNFTs” as quest objectives; completion → karma + optional GeoNFT badge.

### 2.6 Content Verification

- Users verify content (e.g. deepfake detection).  
- **Gamification:** “Verify 5 items” → karma; “First verification” → small Badge NFT (mint to avatar).

### 2.7 Reform Dashboard (Concept)

- Badges, pathways, “Reform Score” (civic points).  
- **Gamification:** Reuse pattern: pathways = mission chains; badges = NFTs with traits; score can align with karma or a separate “Beta Score.”

### 2.8 x402 Revenue Sharing

- NFTs can have `x402Config` (payment endpoint, revenue model).  
- **Gamification:**  
  - **Pass NFTs** with x402: holders of “Beta Founder” Pass share in future revenue from a product (e.g. premium feature).  
  - **Badge NFTs** with x402: rare “Top Tester” badge could share in a pool.  
  - Complements karma/XP: karma = reputation; x402 = real value to holders.

#### 2.8.1 x402 Drip / Vesting (Higher‑Tier Value)

**Higher-tier NFTs (Pioneer, Founder) should have x402 so they have value.** In addition to usage-based revenue, they can receive **a set amount from a designated fund over time**:

- **Designated fund:** A Solana wallet (e.g. “Beta Rewards Fund”) that you top up.  
- **Drip terms:** `amountPerPeriod` (e.g. 0.5 SOL), `period` (e.g. monthly), optional `capTotal` or `capPeriods`.  
- **Drip Service:** A scheduled job that, each period, sends that amount **from** the fund to all holders of the NFT, using the same **revenueModel** (equal / weighted / creator-split) as x402. Distribution logic is reused; only the **trigger** (schedule) and **source** (the fund) differ from “user paid to use NFT.”

This is **not** built into x402 today (x402 is reactive: on payment received). It is **possible** by adding:

1. **`dripConfig`** in NFT `x402Config` (or a Drip Registry): `sourceFundWallet`, `amountPerPeriod`, `period`, `startDate`, optional `capTotal` / `capPeriods`.  
2. **A Drip Service** (cron): discover NFTs with drip enabled, check fund balance, get holders, apply `revenueModel`, send SOL from the fund to each holder, and optionally notify the x402 `paymentEndpoint` for audit.

**Design:** See **[MCP/X402_DRIP_VESTING_DESIGN.md](../MCP/X402_DRIP_VESTING_DESIGN.md)** for the full spec, `dripConfig` schema, and Drip Service behavior.

**Beta use:** Founder Pass (and optionally Pioneer) minted with `dripConfig` + a “Beta Rewards Fund” gives holders a predictable stream of value (e.g. 0.5 SOL/month for 12 months, capped at 6 SOL total).

---

## 3. Tiers and Progression (NFT‑Driven)

### 3.1 Access Tiers (NFT Gate)

Map **one NFT (or set) per tier** to `FEATURE_NFTS` in `nft-gate.js`:

| Tier | Example NFT(s) | Unlocks (examples) |
|------|----------------|--------------------|
| **Explorer** | `BETAPASS` / trait `Tier: Explorer` | STAR tab, Quest Browser |
| **Builder** | `BUILDERPASS` / trait `Tier: Builder` | + Agents, Quest Builder, Mission Builder |
| **Pioneer** | `PIONEERPASS` / trait `Tier: Pioneer` | + GeoNFT, Data, Content Verification |
| **Founder** | `FOUNDERPASS` / trait `Tier: Founder` | All + Reform, future “Director’s Cut” features |

**CM flow:**  
- Onboard: mint/send **Explorer** Pass (`SendToAvatarAfterMintingId` or send to resolved wallet).  
- As tester hits milestones (quests, karma, missions), CM (or automation) mints/sends **Builder** / **Pioneer** / **Founder** to that avatar.

### 3.2 Progression Metrics

- **Karma** (from OASIS).  
- **Quest/Mission completion** (XP if/when used; count of completed).  
- **Portal actions:** first mint, first GeoNFT place, first content verification, first Agent task.  
- **Optional:** “Beta Score” = formula over karma + quests + missions + actions (stored in holon or avatar settings).

---

## 4. Gamification Mechanics

### 4.1 Badges as NFTs

- **Mint** with `SendToAvatarAfterMintingId`; traits: `Badge: <name>`, `Quest: <id>`, `Mission: <id>`.  
- **Examples:**  
  - “First Mint”  
  - “Geo Explorer” (place or collect GeoNFT)  
  - “Truth Guardian” (content verification)  
  - “Agent Pilot” (complete an Agent task)  
  - “Quest Champion” (complete N quests)  
  - “Karma 100”  
- **Gating:** Some quests or features can require a badge (nft-gate by `trait` or `symbol`).

### 4.2 Quests as Beta Onboarding

- **Quest 1 – “Join the Beta”:** Register + receive Explorer Pass (CM sends). Reward: karma.  
- **Quest 2 – “First Mint”:** Mint any NFT in Mint Studio. Reward: karma + “First Mint” Badge NFT.  
- **Quest 3 – “STAR Explorer”:** Open STAR, view Quest Browser. Reward: karma.  
- **Quest 4 – “Quest Runner”:** Complete any 1 quest. Reward: karma + “Quest Runner” Badge.  
- **Quest 5 – “Agent Pilot”:** Use Agents tab for 1 task. Reward: karma + “Agent Pilot” Badge; CM can send Builder Pass.  
- **Quest 6 – “Geo Scout”:** Place or collect 1 GeoNFT. Reward: karma + “Geo Scout” Badge.  
- **Quest 7 – “Verify”:** Complete 1 content verification. Reward: karma + “Truth Guardian” Badge.  
- **Quest 8 – “Champion”:** Complete 5 quests. Reward: karma + “Champion” Badge; CM can send Pioneer Pass.

Completion: **backend** calls `add-karma-to-avatar` and, when an NFT reward exists, either:  
- **Mint** with `SendToAvatarAfterMintingId`, or  
- **Send** from a “reward treasury” (resolve avatar wallet → `send-nft`).

### 4.3 Karma and Unlocks

- **+Karma:** quest complete, mission complete, verification, helpful report, first‑time actions.  
- **−Karma:** abuse, spam (optional; `oasis_remove_karma`).  
- **Unlock rules (examples):**  
  - Karma ≥ 50 → CM (or job) sends Builder Pass.  
  - Karma ≥ 200 → Pioneer Pass.  
  - Leaderboard top 10 (karma or “Beta Score”) → Founder Pass or x402 “Top Tester” Badge.

### 4.4 Leaderboards

- **Data:** `get-karma-stats`, `get-karma-history`, quest/mission completion (from STAR/OASIS).  
- **Portal:** “Beta Leaderboard” (karma, quests completed, badges count).  
- **Prizes:** top N get Founder Pass or x402 Badge (CM or automation).

### 4.5 Streaks and Check‑ins (Telegram or Portal)

- When Telegram gamification is implemented: **daily check‑in** → karma; **7‑day streak** → Badge NFT or small bonus.  
- **Fallback:** Portal-only “Check‑in” button that calls an API which adds karma and tracks last date in holon/settings; 7‑day streak → Badge.

---

## 5. NFT Design for the Program

### 5.1 Pass NFTs (Access)

| Symbol / Trait | Tier | Unlocks |
|----------------|------|---------|
| `BETAPASS` / `Tier: Explorer` | Explorer | STAR, Quest Browser |
| `BUILDERPASS` / `Tier: Builder` | Builder | + Agents, Quest/Mission Builder |
| `PIONEERPASS` / `Tier: Pioneer` | Pioneer | + GeoNFT, Data, Content Verification |
| `FOUNDERPASS` / `Tier: Founder` | Founder | All + specials |

- **Metadata:** `Tier`, `Beta`, `Version` (e.g. `v1`).  
- **x402:**  
  - **Usage-based:** On Founder (and optionally Pioneer) Pass for revenue share when users pay to use gated features.  
  - **Drip:** On Founder (and optionally Pioneer), add `dripConfig` so a designated fund pays a set amount to holders over time (e.g. 0.5 SOL/month, cap 6 SOL). See [X402_DRIP_VESTING_DESIGN.md](../MCP/X402_DRIP_VESTING_DESIGN.md).

### 5.2 Badge NFTs (Achievements)

- **symbol:** e.g. `BETABADGE`, `OASISBADE`; **trait:** `Badge: <name>`, `Quest: <id>`.  
- **Use in gating:** e.g. “Quest 8 – Champion” requires `Badge: Quest Runner` (optional, for harder progression).  
- **x402 (optional):** on rare “Top Tester” or “Founder” badges.

### 5.3 Traits for nft-gate and Quests

- `Tier: Explorer|Builder|Pioneer|Founder`  
- `Badge: First Mint | Geo Explorer | Truth Guardian | Agent Pilot | Quest Champion | …`  
- `Quest: <questId>`  
- `Beta: true`

---

## 6. CM Tools and Automation

### 6.1 CM “Send Pass” Tool

- **Input:** `avatarId` (or username/email). **Target:** one Pass type (Explorer/Builder/Pioneer/Founder).  
- **Steps:**  
  1. Resolve `avatarId` if needed (username/email → avatar).  
  2. `oasis_get_default_wallet(avatarId, "SolanaOASIS")` (or `/api/wallet/...`).  
  3. If wallet: `oasis_send_nft` from CM treasury to that `ToWalletAddress`.  
  4. If no Solana wallet: `oasis_mint_nft` with `SendToAvatarAfterMintingId` (mint Pass and send to avatar).  
- **UI:** Simple form in a CM dashboard or small internal app.

### 6.2 “Award Badge” Tool

- **Input:** `avatarId`, `Badge` type (e.g. “First Mint”).  
- **Steps:** `oasis_mint_nft` with `SendToAvatarAfterMintingId`, `Symbol`, and metadata `Badge: <name>`.  
- **Automation:** Backend quest/mission completion handler can call this or an internal service that does the same.

### 6.3 Karma + Pass Upgrade

- **Automation (optional):**  
  - Job: for avatars with karma ≥ 50 and no Builder Pass, **mint** (or send from treasury) Builder Pass to `avatarId`.  
  - Same for Pioneer at 200, Founder at 500 or leaderboard top N.

---

## 7. Portal UI Additions

### 7.1 “Beta Program” / “My Progress” Block (Dashboard)

- **Keys:** List Pass NFTs (symbol/tier) with “Unlocks: STAR, Agents, …”.  
- **Badges:** Badge NFTs with icons/names.  
- **Karma:** `get-karma` (or stats) for avatar.  
- **Quests:** Count completed; link to Quest Browser.  
- **Next unlock:** e.g. “Karma 50 → Builder Pass” or “Complete Quest 5 → Builder Pass.”

### 7.2 “Beta Leaderboard” Tab or Section

- Top N by karma (or Beta Score).  
- Prizes: Founder Pass, x402 Badge.  
- Optional: filter by tier.

### 7.3 Quest/Mission Copy for Beta

- Duplicate or tag quests as “Beta” and show in a “Beta Onboarding” or “Getting Started” section.  
- Rewards: karma + Badge NFT; some quests can explicitly upgrade Pass (CM or automation).

### 7.4 Notifications

- **“New Key”:** “You received an Explorer Pass. STAR and Quests are now unlocked.”  
- **“New Badge”:** “You earned: First Mint.”  
- **“Tier Up”:** “You’ve been upgraded to Builder. Agents and Quest Builder are now available.”  
- Use existing `notifications.js` and/or `loadNFTs`-driven “new NFT” detection.

---

## 8. API / Backend Needs

| Need | Purpose |
|------|---------|
| **Resolve wallet by avatarId** | `GET /api/wallet/avatar/{id}/default-wallet` or MCP `oasis_get_default_wallet`; support `ToAvatarId` in `send-nft` (optional, convenience). |
| **Quest/Mission completion hook** | On `quests/{id}/complete` (and missions): call `add-karma-to-avatar`; if `rewardNFTs` includes a Badge, mint (or send) that NFT to the avatar. |
| **Karma thresholds** | Optional: cron/job that mints or sends Pass upgrades when karma crosses 50/200/500. |
| **Telegram** | When live: link avatar, check‑ins, achievements → karma; leaderboard → Pass/Badge. |

---

## 9. Phased Rollout

### Phase 1 – Foundation (Now)

- **NFT Gate:** Already in place for STAR, Agents.  
- **Extend FEATURE_NFTS:** Add Builder/Pioneer/Founder tiers and map to tabs (Agents, GeoNFT, Data, etc.).  
- **CM flow:**  
  - Mint Explorer Pass with `SendToAvatarAfterMintingId` for new testers.  
  - CM “Send Pass” tool: resolve wallet → `send-nft`, or “mint to avatar” if no wallet.  
- **Dashboard:** “My Keys” (Pass NFTs) and “Unlocks” list.

### Phase 2 – Quests and Karma

- **Beta quests** in Quest Builder (rewardXP, rewardKarma, rewardNFTs).  
- **Backend:** On quest complete → `add-karma-to-avatar`; for `rewardNFTs` → mint Badge with `SendToAvatarAfterMintingId`.  
- **Portal:** “My Progress” (karma, badges, quests completed) and “Beta Onboarding” quest list.  
- **CM:** “Award Badge” tool (mint by avatarId + badge type).

### Phase 3 – Progression and Leaderboard

- **Pass upgrades:** CM (or job) sends Builder/Pioneer/Founder when karma/quest thresholds met.  
- **Leaderboard:** karma (and optional Beta Score); top N get Founder or x402 Badge.  
- **Notifications:** New Pass, Badge, tier-up.

### Phase 4 – Deeper Gamification

- **Missions:** Same pattern as quests (karma + Badge).  
- **GeoNFT / Content Verification:** Quests that require place/collect or verify; rewards.  
- **Telegram:** Check‑ins, streaks, achievements → karma and Badges.  
- **x402:** On Founder Pass and “Top Tester” Badge for revenue share.

---

## 10. Summary: How We Use Each Piece

| Asset | Role in Gamified Beta |
|-------|------------------------|
| **NFT Gate** | Tiers: different Pass NFTs unlock STAR, Agents, GeoNFT, Data, etc. |
| **Pass NFTs** | Sent by CMs (mint to avatar or send from treasury); define Explorer → Founder. |
| **Badge NFTs** | Quest/mission/action rewards; mint to avatar; traits for display and optional gating. |
| **Karma API** | +karma on quest/mission/verify/helpful action; −karma for abuse; thresholds for tier-up. |
| **Quests/Missions** | Beta onboarding and challenges; rewards = karma + Badge. |
| **Mint Studio** | CMs mint Passes/Badges; `SendToAvatarAfterMintingId` for direct delivery. |
| **Send NFT** | CMs send from treasury; reward system can send from “reward wallet” (after wallet lookup). |
| **GeoNFT / Content Verification** | Quest objectives; completion → karma + Badge. |
| **x402** | Optional: Founder Pass and Top Tester Badge share revenue. |
| **Telegram (when ready)** | Check‑ins, streaks, leaderboard → karma and Pass/Badge. |
| **Reform-style pathways** | Reuse badge/pathway pattern for “Beta Pathways” (mission chains → Pass upgrades). |

---

## 11. File and Config Changes (Portal)

- **`nft-gate.js` / `FEATURE_NFTS`:** Add `builder_beta`, `pioneer_beta`, `founder_beta` with `unlocks.tab` and `require.oneOf` for `BUILDERPASS`, `PIONEERPASS`, `FOUNDERPASS` and traits.  
- **Dashboard:** “My Keys & Badges” and “Beta Progress” (karma, quests, next unlock).  
- **Quest Builder:** Predefined “Beta Onboarding” quests with `rewardNFTs` pointing to Badge NFT templates.  
- **Notifications:** “New Key,” “New Badge,” “Tier Up” using existing notification + NFT-load flow.

This plan ties CMs’ “send NFT to unlock” workflow into a full progression: **Pass NFTs = access tiers**, **Badge NFTs = achievements**, **Karma + Quests/Missions = progression**, and **x402 = value to top holders**.
