# DESCRIPTION — jsSureAuth (TypeScript client SDK)

> **Read this first.** The official TypeScript client for the sureAuth hosted
> auth service (`@sureauth/js`). Contract: the engine's `/api/v1/*` +
> `/oauth/*` (see `../sureauth/API.md`). Zero runtime dependencies.

## What It Is

A browser (and Node) client for the sureAuth engine with server-driven OTP
challenges and the hosted popup login:

```ts
import { createClient } from '@sureauth/js'
const client = createClient()   // reads SUREAUTH_SERVER_URL + SUREAUTH_API_KEY
const res = await client.auth('user@example.com', 'password123')
// res.tokens OR res.challenges — challenges are never thrown
```

## Core Behaviors

- **Config**: `createClient(cfg?)` — env/global-config driven; throws
  `APIError` without an API key.
- **Challenges flow through the result**, never as errors: `AuthResult`
  carries `challenges` (phone_required, otp_required, mfa_required, …) with
  typed helpers to complete each.
- **Session persistence is OPT-IN** via `storage` config. jest/node runtimes
  expose a broken `localStorage` global — never auto-detect it.
- **TokenManager** auto-refresh; `postPopupCode`/`handlePopupCallback` for the
  popup message handoff (`loginWithPopup`).
- **TypeScript strict**; `Promise.withResolvers` for async control flow.

## Contract Mirroring

Mirrors the engine contract exactly (snake_case JSON). New engine endpoint →
typed method + jest fixture.

## Verification

- `npm test` (jest, mocked fetch), `npm run build` (tsc), `npx tsc --noEmit`.

## Repo Facts

- Package `@sureauth/js`; zero runtime deps (global fetch; storage injectable).
- Part of the sureAuth family: engine → SDKs → dashboard. Shared terms in
  `../sureauth-ecosystem.md`.
