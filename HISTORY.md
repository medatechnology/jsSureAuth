# HISTORY — sureauth-js

## Decisions
| # | Decision | Rationale |
|---|---|---|
| 1 | Zero runtime dependencies | Avoid bloat in client bundles; modern environments all provide native `fetch` |
| 2 | Challenges in result, never thrown | Server challenges represent normal multi-step user interaction, not exceptions |
| 3 | Opt-in storage | Prevents crashing in SSR or non-browser environments where `localStorage` is unavailable or mocked poorly |
| 4 | Migrated legacy markdown into 6-file doc set | Moved AGENTS.md, DESCRIPTION.md, QUICKSTART.md, README.md to `.backup/` |

## Features
| Status | Feature | Notes |
|---|---|---|
| shipped | Core register and login | Full settings-driven fields |
| shipped | OTP and phone challenge completion | `sendOtp`, `verifyOtp`, `completePhone` |
| shipped | Popup login helper | `loginWithPopup` handles postMessage callback |
| shipped | Account management | Forgot, reset, change password, link Google |
| shipped | TokenManager auto-refresh | Refreshes token before expiry |

## Superseded / removed
- `jsSureAuth` legacy repo name superseded by `sureauth-js` (`@sureauth/js`).
