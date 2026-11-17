import { FireflyAuthClient } from '@dimensiondev/auth';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';

import { settings } from '#/settings/index.js';

// Called straight against the eve backend from the browser (same as apps/chat's
// src/lib/api.ts), not through an apps/web proxy route: the eve `/api/*` channel
// allows this origin in EVE_ALLOWED_ORIGINS and echoes CORS for GET/PUT/DELETE
// with authorization + content-type, so a direct call needs no server hop.
const EVE_HOST = process.env.NEXT_PUBLIC_EVE_HOST ?? 'https://dev-agent.firefly.land';

// A separate client instance from apps/chat's own (and from apps/web's SessionHolder),
// same pattern already used in ChatSessionsApi: `mode: 'web'` reads the shared
// `firefly-state` localStorage session used across every firefly.social/* sub-site.
// Rotates against the same API and policy as SessionHolder.
const fireflyAuthClient = new FireflyAuthClient({
    mode: 'web',
    fireflyRootUrl: settings.FIREFLY_ROOT_URL,
    policy: envs.external.NEXT_PUBLIC_FIREFLY_JWT_V3 === STATUS.Enabled ? 'auto' : 'legacy',
});

/** Eve host the browser talks to; shared by `/api/*` and `/eve/v1/*` clients. */
export function eveHost(): string {
    return EVE_HOST;
}

/** Bearer header for the signed-in Firefly user, or `{}` when signed out. */
export async function eveAuthHeaders(): Promise<Record<string, string>> {
    const token = await fireflyAuthClient.getAccessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
}

type ApiResult<T> = { ok: true } & T;

/** An eve `/api/*` route answered `{ ok: false }`; `status` is the HTTP status. */
export class EveApiError extends Error {
    constructor(
        message: string,
        readonly status: number,
    ) {
        super(message);
        this.name = 'EveApiError';
    }
}

/** Fetches an eve `/api/*` route as the signed-in Firefly user; `{ ok: false }` throws its `error`. */
export async function eveApiFetch<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = await eveAuthHeaders();
    const response = await fetch(`${EVE_HOST}${path}`, {
        ...init,
        headers: { ...headers, ...init?.headers, ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
    });

    const body = (await response.json()) as ApiResult<T> | { ok: false; error: string };
    if (!body.ok) throw new EveApiError(body.error, response.status);
    return body as ApiResult<T>;
}
