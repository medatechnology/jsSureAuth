# INTERNALS — sureauth-js
> Design CHOICE and WHY only. Not file:line — Graft answers "where" live
> and never goes stale; this file only holds what Graft can't infer.

| Concern | Design choice | Why | Rough area (optional) |
|---|---|---|---|
| Zero dependencies | Use global `fetch` + native web crypto where needed | Keeps bundle size negligible (<10KB) | `src/index.ts` |
| Popup message transport | `window.postMessage` with origin check | Avoids full-page redirects on SPAs | `src/index.ts` (`loginWithPopup`) |
| Async flow coordination | `Promise.withResolvers` | Standard, modern promise management | `src/index.ts` |
| Token refresh timing | Refresh ~60s before token expiration | Prevents auth failure on flight | `src/index.ts` (`TokenManager`) |
