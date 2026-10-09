# CONTEXT — sureauth-js

## What it is
Official TypeScript / JavaScript client SDK (`@sureauth/js`) for the sureAuth hosted auth service. Runs in browsers, Node.js, Bun, and Deno with zero runtime dependencies.

Eliminates repetitive auth logic in frontend and Node/TS apps: handles API-key scoping, hosted popup login flow, OTP challenges, token storage, and automatic token refresh.

```
Frontend/Node App ──@sureauth/js──▶ SureAuth Engine (/api/v1/auth/*, /oauth/*)
      │
      └── Local App DB (user profile data linked to sureauth user_id)
```

## Stack
| Layer | Tech |
|---|---|
| Language | TypeScript 5+ / ES2022 |
| Runtime | Browser, Node 18+, Bun, Deno |
| Dependencies | Zero runtime dependencies (uses native `fetch`) |
| Contract | sureAuth engine `/api/v1/auth/*`, `/oauth/*` |

## Architecture — layers
```
src/index.ts        SureAuthClient, TokenManager, APIError, challenge helpers, popup flow
src/index.test.ts   Jest test fixtures verifying client methods and TokenManager
```

## Conventions
- **Zero runtime dependencies**: Native `fetch` only.
- **Config**: `createClient(cfg?)` reads environment or accepts explicit options.
- **Non-throwing challenges**: Challenges return on `AuthResult.challenges`, not thrown errors.
- **Opt-in storage**: Browser storage adapter is explicit or opt-in to avoid breaking in Node/SSR environments.
