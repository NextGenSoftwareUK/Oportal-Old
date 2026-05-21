# OASIS Portal Audit & Implementation Notes

Date: 2026-05-20

## Why this note exists

This file captures the current state of the portal stack, the activation flow that was added, and the cleanup work that would make the codebase easier to own going forward.

## Current implementation summary

### Stack

- Frontend: vanilla HTML, CSS, and JavaScript
- Hosting model: Vercel-style static site with serverless `api/` routes
- Local dev helpers: `simple-server.js`, `server.py`
- State / workflow storage: Redis
- External services:
  - OASIS live API at `https://api.oasisweb4.one`
  - Resend for email delivery

### Activation flow

1. Founder NFT mint completes on the landing page.
2. The mint handler checks the provided email against the live OASIS avatar API.
3. If an avatar exists, the Web4 NFT is linked to that avatar.
4. If no avatar exists, a new avatar is created with a temporary password.
5. A short-lived activation record is stored in Redis.
6. The user receives an activation email pointing to `https://portal.oasisomniverse.one/activate`.
7. The portal activation page verifies the avatar and lets the user set a new password.
8. The portal calls its own backend endpoint to finalize activation.

## Files involved

### Landing page

- `C:\Source\NFTFoundersLandingPage\api\oasis.js`
- `C:\Source\NFTFoundersLandingPage\api\sendEmail.js`
- `C:\Source\NFTFoundersLandingPage\index.html`

### Portal

- `C:\Source\Oportal\activate.html`
- `C:\Source\Oportal\api\activate-avatar.js`
- `C:\Source\Oportal\simple-server.js`
- `C:\Source\Oportal\server.py`
- `C:\Source\Oportal\package.json`

## Audit observations

### Good

- The portal already follows a mostly static-site + serverless-function pattern, which makes the new activation endpoint a natural fit.
- The live OASIS API exposes the routes needed for this flow:
  - `GET /api/Avatar/get-by-email/{email}`
  - `POST /api/Avatar/register`
  - `POST /api/Nft/import-web4-nft/{importedByAvatarId}`
  - `POST /api/Avatar/update-by-email/{email}`
- The activation UI is now in the portal, which is the right home for it.

### Cleanup opportunities

- The portal `api/` folder currently mixes browser-side API wrappers and serverless endpoints. That is workable, but confusing. A future cleanup should move client wrappers into a separate `lib/` or `src/` area.
- Auth logic is duplicated in multiple places:
  - `portal.html`
  - `script.js`
  - `api/oasisApi.js`
  Consolidating this would reduce drift.
- The portal has multiple local serving modes. One canonical dev path would be easier to support.
- The activation endpoint currently depends on Redis and the live OASIS API. That is fine, but it should be exercised with a real test account before calling the flow done.

## Notes on the activation backend

- The activation record is intentionally short-lived.
- New avatars are created with a generated temporary password.
- The portal activation endpoint verifies the email token first, then logs in with the temporary password, then updates the password.
- The Web4 NFT import is linked to the avatar after mint using the live OASIS API.

## Recommended next steps

1. Run an end-to-end test with a known founder email.
2. Verify the activation email link opens the portal page correctly.
3. Confirm the password update flow succeeds against the live OASIS API.
4. Move browser-facing API helpers out of `api/` in the portal repo.
5. Consolidate auth/client logic into a single shared module.

## Open questions

- Should the portal’s activation route live behind a dedicated path rewrite in production, or should it remain a static page plus `/api/activate-avatar`?
- Do we want to keep the temporary avatar password in Redis only, or add a second encrypted audit trail for support use?

