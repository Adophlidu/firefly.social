# @dimensiondev/orb-chat

Orb direct-message client shared by Firefly's Next.js apps. Internal only — never published.

The package owns everything about Orb DM that is not app-specific:

- the Orb endpoint constants (`ORB_CHAT_API_URL`, `ORB_QUERIES_API_URL`, `ORB_MUTATIONS_API_URL`) used by the
  host app's `/api/orb/chat/[action]` proxy route, plus the page-size and attachment limits;
- the request/response types (`ChatChannel`, `ChatMessage`, `ChannelCounters`, …);
- the pure helpers `isSameDmAccount` and the `createDm*` media/attachment builders;
- `createOrbChatClient()`, which bundles every API call, response normalisation, and the
  401 → refresh → replay-once auth policy.

## Layer

Layer 1 (see `rules/eslint-package-layer-boundaries.mjs`): it may import Layer 0 packages but no
sibling Layer 1 package. Today it has no `@dimensiondev` dependency at all — the app's session
storage, telemetry and logger reach it only through the injected callbacks below.

## Usage

```ts
import { createOrbChatClient } from '@dimensiondev/orb-chat';

const client = createOrbChatClient({
    // Return the bearer token for `account`, or null when no session matches it.
    getToken: (account) => readSessionToken(account),
    // Force a renewal and return the fresh token, or null when it cannot be renewed.
    refreshToken: (account) => renewSessionToken(account),
    // Optional: notified right before an auth failure propagates, with the error about to be thrown.
    // This is the re-login hook for a host whose refresh goes through a bridge RPC.
    onAuthError: (error) => reportExpiredSession(error),
    // Optional: diagnostics sink, request timeout, and overrides for the proxy path and transport.
    logger,
    timeoutMs: 3 * 60 * 1000,
    baseUrl: '/api/orb/chat',
    fetch: globalThis.fetch,
});

const channels = await client.getChatChannels(account, {
    type: 'dm',
});
```

### Auth policy

A request first asks `getToken`. When that yields nothing — no session, a session for another
account, or a half-written one with a blank token — the client gives `refreshToken` a single chance
to produce a token before raising `DmAuthenticationError`; a host that cannot renew a session it does
not have simply returns null there, which is how "the active account changed" stays a hard failure.
The same one-shot renewal runs when Orb answers with an expired-auth envelope or a 401: the request
is replayed with the token `refreshToken` returned, and a second expiry raises
`DmAuthenticationError`.

### Transport

Requests carry an `AbortSignal.timeout(timeoutMs)` (3 minutes by default, `0` disables it), so a
stalled DM request cannot hang a send bubble or a realtime-token renewal forever. A non-2xx response
becomes an `OrbChatError` carrying `status` and the response body (truncated to 2 KB) in `text`, and
is reported to `logger.error`. Offline/network classification is deliberately left to the host — the
package does not know what "the Firefly session" is and must not dispatch app-level auth events.
