# @dimensiondev/auth

Firefly session access-token provider for sub-sites hosted under `firefly.social/*`
(e.g. `firefly.social/chat`).

Every sub-site shares the same origin and therefore the same `localStorage`, where
the Firefly app persists the signed-in session (`firefly-state`). This package reads
that session, **maintains JWT v3 token rotation by itself**, and exposes only the
freshest access token to consumers — so each sub-site never has to reimplement
refresh, cross-tab coordination, or the native bridge.

## Install

```sh
pnpm add @dimensiondev/auth
```

The package is published to GitHub Packages. Ensure your `.npmrc` has:

```
@dimensiondev:registry=https://npm.pkg.github.com/
```

## Usage

Create one `FireflyAuthClient` and share it across your app:

```ts
import { FireflyAuthClient } from '@dimensiondev/auth';

// Production defaults baked in; pass options to override (see Configuration).
export const auth = new FireflyAuthClient();

// Freshest valid token (refreshes proactively if near expiry); null if signed out.
const token = await auth.getAccessToken();

// React to login/logout/rotation across tabs.
const unsubscribe = auth.subscribe((token) => {
    console.log('access token changed:', token);
});

// After a request fails with 401, force a refresh and retry.
async function fetchWithAuth(
    url: string,
    init?: RequestInit,
) {
    let token = await auth.getAccessToken();
    const res = await fetch(url, withAuth(init, token));
    if (res.status !== 401) return res;
    token = await auth.refresh();
    return fetch(url, withAuth(init, token));
}
```

### React

Pass your shared client instance to the hook:

```tsx
import { useFireflyAccessToken } from '@dimensiondev/auth/react';

import { auth } from './auth.js';

function Profile() {
    const token = useFireflyAccessToken(auth);
    // ...
}
```

The token is read once on mount. A page that may come up before a session is
readable (inside the Firefly app webview, whose host can answer late) can opt in
to `pollWhileSignedOut`, which keeps asking while there is no token: after 1s, 2s,
4s … up to every 30s, and right away when the page becomes visible again.

```tsx
const token = useFireflyAccessToken(auth, {
    pollWhileSignedOut: true,
});
```

## Configuration

Sensible production defaults are baked in; override per environment by passing
options to the constructor:

```ts
const auth = new FireflyAuthClient({
    mode: 'native', // 'auto' | 'web' | 'native'; default: 'auto' (detect the host)
    fireflyRootUrl: 'https://api-dev.firefly.land', // or a function read on every rotation; default: https://api.firefly.land
    accessTokenTtlMs: 15 * 60 * 1000, // default: 15m
    proactiveRefreshThresholdMs: 10 * 60 * 1000, // default: 10m
    storageKey: 'firefly-state', // default
    storage: localStorage, // default: ambient localStorage; supply any { getItem, setItem }
    policy: 'auto', // 'auto' | 'jwt' | 'legacy'; which access token to serve (see below)
    requestTimeoutMs: 30 * 1000, // default; bounds how long a rotation holds the cross-sub-site lock
    headers: {
        'x-vercel-protection-bypass':
            process.env.VERCEL_AUTOMATION_BYPASS_SECRET,
    }, // extra headers on rotation requests; undefined values dropped
    debug: false,
});
```

`policy` selects which token to serve:

- `auto` (default) — upgrade a legacy-only session to JWT v3, otherwise use the
  existing v3 token.
- `jwt` — use only the JWT v3 access token (rotating/refreshing it); `null` if absent.
- `legacy` — use only the legacy access token, as-is (no upgrade or refresh).

Pass `storage: null` to disable web storage entirely (native-only contexts).

## How it works

- **Web**: the configured storage (default `localStorage`) is the source of truth.
  Tokens are refreshed before expiry via `POST /v3/auth/refreshJWT`, rotated under
  an origin-wide [Web Lock](https://developer.mozilla.org/docs/Web/API/Web_Locks_API)
  (`firefly:jwt:token`) so concurrent tabs/sub-sites don't burn the single-use
  refresh token, and written back so siblings adopt the rotated pair. Under the
  `auto` policy, a legacy-only session is upgraded via `exchangeLegacyJWT` on
  first use; `legacy` serves the legacy token as-is, `jwt` uses only v3.
- **Native** (inside the Firefly app webview): on builds that support
  `GET_REFRESH_TOKEN`, the refresh token is obtained from the native bridge and
  this package maintains rotation in memory (a 401 re-seeds from the bridge once).
  On older builds that lack `GET_REFRESH_TOKEN` (detected via
  `GET_SUPPORTED_METHODS`), the host app owns token freshness, so the package
  simply pulls the current access token via `GET_AUTHORIZATION` when ours nears
  expiry. Bridge reads wait for the iOS webview to finish loading (the host drops
  earlier calls without replying), give up after 5s and retry once, and ignore
  replies that carry no usable token (`"undefined"`, `"null"`, empty).

Either way, consumers only ever see the newest access token.

## Utilities

`getAccessTokenExpiresAt(accessToken, ttlMs?)` decodes the `issued_at_ms` claim
from a Firefly JWT v3 access token and returns its absolute expiry (ms epoch), or
`0` for a legacy token. Useful for consumers that persist Firefly sessions
themselves and need to stamp the same expiry the package reads back:

```ts
import { getAccessTokenExpiresAt } from '@dimensiondev/auth';

const expiresAt = getAccessTokenExpiresAt(accessToken); // defaults to the 15m TTL
```

`publishFireflyApiRoot(url)` and `resolveFireflyApiRoot(fallback)` keep embedded
sub-apps on the same Firefly API as apps/web. apps/web publishes the API root it
was built against to the same-origin `firefly-api-root` key on startup; a
sub-app reads it per request and uses its own `fallback` until something has
been published (or on the server). Only `https://api.firefly.land` and
`https://api-dev.firefly.land` are accepted:

```ts
import {
    FireflyAuthClient,
    resolveFireflyApiRoot,
} from '@dimensiondev/auth';

const getFireflyRootUrl = () =>
    resolveFireflyApiRoot('https://api.firefly.land');
const auth = new FireflyAuthClient({
    fireflyRootUrl: getFireflyRootUrl,
});
```
