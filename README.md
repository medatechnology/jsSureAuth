# @sureauth/js

Official TypeScript client for the **sureAuth** hosted auth service.
One-line integration: `createClient()` reads your configuration and the
library handles API-key auth, project scoping, OTP challenges, session
persistence and the hosted popup login.

## Install

```bash
npm install @sureauth/js
```

## Quick start

```ts
import { createClient } from '@sureauth/js';

const client = createClient(); // reads SUREAUTH_SERVER_URL / SUREAUTH_API_KEY

// One-line sign-in (email/phone/username × password/pin/otp per your project)
const auth = await client.auth('user@example.com', 'SecurePassword123!');

// Server-driven challenges:
if (auth.challenges?.some(c => c.type === 'otp_required')) {
  await client.sendOtp({ identifier: 'user@example.com', purpose: 'login' });
  const done = await client.verifyOtp('user@example.com', '123456');
}

// Read the session later (opt-in storage):
const session = client.restoreSession();
const me = await client.me(); // uses the stored access token
```

## Hosted popup login

```ts
// Open the sureAuth login page in a popup; resolves when the user signs in.
const auth = await client.loginWithPopup({ redirectURI: 'https://app.com/auth/callback' });

// In your callback page (auth/callback), hand the code back to the opener:
import { handlePopupCallback } from '@sureauth/js';
handlePopupCallback();
```

## Token refresh

```ts
const tm = new TokenManager(client, auth.access_token!, auth.refresh_token!, auth.expires_in!);
tm.onTokenRefresh((token) => console.log('refreshed', token));
await tm.getAccessTokenAsync();
```

## Config

| Source | Meaning |
|--------|---------|
| `SUREAUTH_SERVER_URL` | Engine URL (default `https://auth.sureauth.app`) |
| `SUREAUTH_API_KEY` | Your project API key |
| `createClient({ serverURL, apiKey, storage })` | Explicit config; `storage` (localStorage/sessionStorage) opts into session persistence |

## License

MIT
