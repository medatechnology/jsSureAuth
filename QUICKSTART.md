# Quickstart — JS frontend

> **Security first: never put the app API key in the browser.** Anything in JS
> is extractable, and the API key is your app's identity (register/login as
> any user, burn quota, change settings). So the frontend has **two safe
> paths**, both of which keep the key server-side.

```
Safe path A (recommended):  your SPA ──▶ your backend ──▶ sureAuth engine
                                                      (API key lives here)

Safe path B (hosted login):  your SPA opens the engine's hosted page in a
                             popup; the token exchange happens on YOUR backend
```

Full contract: [`../sureauth/docs/CLIENT_GUIDE.md`](../sureauth/docs/CLIENT_GUIDE.md)

---

## Path A — your backend does the auth (recommended)

Your Go (or any) backend uses [sureauth-go](../sureauth-go/QUICKSTART.md); the
frontend just calls your own API:

```ts
// src/auth.ts — talks ONLY to your backend
export async function login(email: string, password: string) {
  const res = await fetch('/api/login', {           // your backend
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    credentials: 'same-origin',                      // your session cookie
  })
  if (!res.ok) throw new Error('invalid credentials')
  return res.json()                                  // { user_id, name, ... }
}

export async function me() {
  const res = await fetch('/api/me', { credentials: 'same-origin' })
  return res.json()
}
```

That's it — the engine, the API key, OTP, refresh: all invisible. Your
backend keeps a session cookie for the SPA after sureAuth verifies the user
(see the Go quickstart §5–6).

## Path B — hosted login popup, token exchange on your backend

If you want the engine to render the login page (email/password or Google):

```ts
// 1. Open the hosted page in a popup (project id is public — safe to ship)
const url = `${ENGINE_URL}/oauth/authorize?client_id=${APP_ID}&redirect_uri=${CALLBACK}`
window.open(url, 'sureauth', 'width=480,height=640')

// 2. Your callback page receives ?code=... — send it to YOUR backend
const params = new URLSearchParams(location.search)
fetch('/api/auth/complete-login?code=' + params.get('code'), { credentials: 'same-origin' })
```

Your backend exchanges the code **with the API key** (never in the browser):

```go
// your backend, POST /api/auth/complete-login?code=...
res, err := s.auth.CompleteLogin(r.Context(), code, redirectURI)
// res.AppUser.ID → your mapping column → your session
```

> ⚠️ Why not exchange the code in the browser? The engine's `/oauth/token`
> authenticates the client with the **app API key** — doing that in JS exposes
> the key. The backend relay above is the secure pattern. (A keyless public-
> client PKCE mode for SPAs is on the roadmap.)

## Flutter / mobile / desktop / anything else

No SDK needed: use a standard OIDC library against the engine (mode 3), e.g.
[`flutter_appauth`](https://pub.dev/packages/flutter_appauth) — authorize →
token → userinfo; `sub` = the sureAuth user id you map to your own user. The
token exchange must still happen where the client secret (API key) is safe:
in your backend (same relay pattern as Path B), or a public-client PKCE mode
once added. A first-party Dart SDK can come later — the engine is plain HTTP,
so any language works today.

## What not to do

- ❌ `createClient()` with the API key in the browser for direct register/login
  — the key is extractable from JS.
- ❌ Storing sureAuth access tokens in `localStorage` — prefer your backend's
  own httpOnly session cookie.
