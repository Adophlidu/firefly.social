---
status: superseded by ADR-0002
---

# Detect Stale X Sessions via public env var, not backend session validation

Firefly rotated its X developer-account API token (FW-8025) and needs to flag sessions still carrying the old `consumerKey`. `ensureSessionIsValid` already has a per-`SessionType` extension point (`apps/web/src/services/ensureSessionIsValid.ts:17`) that could be extended to detect this server-side and reuse the existing `SessionExpiredError` / `EVENT_FIREFLY_SESSION_EXPIRED` pipeline. We chose **not** to do that. Instead we expose the current developer account's client id via a new public env var (`NEXT_PUBLIC_TWITTER_CLIENT_ID`) and compare it to each session's `consumerKey` entirely client-side.

**Why**: the backend-driven route would have required reworking `ensureProfileSessionInStore`'s existing behavior (`apps/web/src/services/ensureProfileSessionInStore.tsx:46-50`), which today silently removes the account and shows a dismissible toast on `SessionExpiredError` — that's a different UX contract than the non-dismissible banner this feature needs, and reworking shared session-recovery plumbing carries more risk than we wanted to take on with a hard Aug 15 deadline. The public-env-var approach is self-contained to this feature and ships without touching shared auth code.

**Consequence**: `NEXT_PUBLIC_TWITTER_CLIENT_ID` becomes a second source of truth for "the current developer account client id" (alongside the server-only `TWITTER_CLIENT_ID`). Whoever rotates the developer account again must remember to update both. If a future rotation needs stronger guarantees than "ops remembered to set an env var," revisit the backend-driven approach considered and rejected here.
