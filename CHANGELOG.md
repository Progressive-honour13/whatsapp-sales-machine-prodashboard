# Changelog

## 0.4.0 — Loading and responsiveness
- Added an immediate branded first-paint loading screen while configuration and saved authentication state are checked.
- Added a consistent animated loading overlay for dashboard navigation, sign-in, record saves, task completion, pipeline updates, refresh, and sign-out.
- Added clear offline/online feedback and loader recovery when initialization fails.
- Loaded workspace records in parallel while reporting partial failures instead of silently making every failed section look empty.
- Disabled caching on API responses to avoid stale authenticated responses.
- Preserved Supabase project configuration through placeholders; no service-role or private keys are included.

## 0.3.0 — Stability baseline
- Improved session-token validation and one-time session refresh/retry on 401 responses.
- Added smoke tests and deployment checklist.
