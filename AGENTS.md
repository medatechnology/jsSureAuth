# AGENTS.md — jsSureAuth (TypeScript client SDK)

## Purpose
Official TypeScript client for the sureAuth hosted auth service
(package `@sureauth/js`). One-line: `createClient()` (reads
`SUREAUTH_SERVER_URL` / `SUREAUTH_API_KEY`), then `client.auth(id, cred)`.
Supports server-driven OTP challenges, session persistence (opt-in storage),
and the hosted popup login (`loginWithPopup` / `handlePopupCallback`).

## Ownership
- Client SDK tier of the sureAuth family; mirrors the engine `/api/v1/*` +
  `/oauth/*` contract (`../sureauth/API.md`).
- No runtime dependencies (uses global fetch; session storage is configurable).

## Local Contracts
- `createClient(cfg?)` — env/global-config driven; throws `APIError` without
  an API key.
- Challenges flow through `AuthResult.challenges` (never thrown as errors).
- Session persistence is OPT-IN via `storage` config (jest/node runtimes
  expose a broken `localStorage` global — never auto-detect it).
- `TokenManager` for auto-refresh; `postPopupCode`/`handlePopupCallback` for
  the popup message handoff.
- TypeScript strict; `Promise.withResolvers` for async control flow.

## Work Guidance
- Keep the engine contract mirrored; add typed methods + jest fixtures for
  every new endpoint.

## Verification
- `npm test` (jest, mocked fetch), `npm run build` (tsc + vite-less tsc emit),
  `npx tsc --noEmit`.

## Child DOX Index
Flat library — none.
