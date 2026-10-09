# @sureauth/js

> **Official TypeScript & JavaScript client SDK for SureAuth (`/api/v1/*` + `/oauth/*`).**
> Zero runtime dependencies. Universal (Browser, Node.js, Bun, Deno).

---

## 1. Overview & Vision

`@sureauth/js` provides drop-in authentication for web apps, mobile clients, and Node APIs.
- Eliminates hand-rolling auth forms, popup flows, token refresh, and challenge orchestration.
- Seamlessly fits into the **Golden Copy** pattern: your application links its user profile data to `app_user_id` / `sub`.

---

## 2. Installation & Quickstart

```bash
npm install @sureauth/js
```

### Quickstart
```ts
import { createClient } from '@sureauth/js';

// Reads SUREAUTH_SERVER_URL + SUREAUTH_API_KEY from env or accepts config
const client = createClient({
  serverURL: 'https://auth.example.com',
  apiKey: 'sak_live_...',
});

// Authenticate user
const res = await client.login('user@example.com', 'password123');

if (res.challenges?.length) {
  const challenge = res.challenges[0];
  if (challenge.type === 'identity_overlap_prompt') {
    // Option C Overlap Prompt: prompt user to merge with OTP
    console.log(challenge.hint, challenge.existing_apps);
    const merged = await client.confirmMerge({
      identifier: 'user@example.com',
      otp_code: '123456',
    });
  }
} else {
  console.log('Logged in!', res.user?.id, res.access_token);
}
```

---

## 3. Features

- **Popup Flow**: `client.loginWithPopup()` handles OIDC popup redirect, authorization code exchange, and token resolution with zero redirects.
- **Custom Metadata**:
  ```ts
  await client.updateMetadata({ role: 'admin', theme: 'dark' });
  ```
- **Automatic Token Refresh**: `TokenManager` refreshes access tokens silently before expiration.
- **Zero Dependencies**: Native `fetch` only, minimal bundle footprint (<10 KB).
