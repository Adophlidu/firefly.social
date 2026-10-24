import { VERCEL_ENV } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/lol-worlds-2026';

const FIREFLY_PROD_API_URL = 'https://api.firefly.land';
const FIREFLY_DEV_API_URL = 'https://api-dev.firefly.land';

/**
 * Hostnames served by the production backend. Every environment embeds the
 * same standalone domain, so the backend cannot be baked in at build time —
 * inside the iframe `location.hostname` is the embedding host (firefly.social
 * vs staging.firefly.social), which is exactly the signal we need.
 */
export const PROD_API_HOSTNAMES = new Set([
    'firefly.social',
    'www.firefly.social',
    'firefly-lol-worlds-2026.firefly.social',
]);

/** Production hosts that share the firefly.social session (the standalone domain has none). */
export const PROD_SESSION_HOSTNAMES = new Set(['firefly.social', 'www.firefly.social']);

/**
 * QA override: `?api=prod` / `?api=dev` on the standalone domain. Ignored where the page reads
 * the production session, or `?api=dev` would send that token to api-dev.
 */
function queryOverrideApiUrl(): string | null {
    if (typeof window === 'undefined' || PROD_SESSION_HOSTNAMES.has(window.location.hostname)) return null;
    const override = new URLSearchParams(window.location.search).get('api');
    if (override === 'prod') return FIREFLY_PROD_API_URL;
    if (override === 'dev') return FIREFLY_DEV_API_URL;
    return null;
}

/**
 * Resolves the Firefly backend per request, at runtime:
 *  1. explicit `NEXT_PUBLIC_API_URL` (local dev against a chosen backend)
 *  2. `?api=prod|dev` query override (QA on the standalone domain)
 *  3. client hostname — production hosts → prod API, everything else
 *     (staging/canary/vercel previews/localhost) → dev API
 *  4. SSR falls back to the Vercel environment rule
 */
export function getFireflyApiUrl(): string {
    const explicit = envs.external.NEXT_PUBLIC_API_URL;
    if (explicit) return explicit;

    const override = queryOverrideApiUrl();
    if (override) return override;

    if (typeof window === 'undefined') {
        return envs.external.NEXT_PUBLIC_VERCEL_ENV === VERCEL_ENV.Production
            ? FIREFLY_PROD_API_URL
            : FIREFLY_DEV_API_URL;
    }

    return PROD_API_HOSTNAMES.has(window.location.hostname) ? FIREFLY_PROD_API_URL : FIREFLY_DEV_API_URL;
}

/**
 * The main Firefly web origin matching where this app is running — used for
 * standalone-browser fallback links (category page, share links) so staging
 * QA stays on staging. Native deeplinks always target production.
 */
export function getFireflyWebOrigin(): string {
    if (typeof window !== 'undefined' && !PROD_API_HOSTNAMES.has(window.location.hostname)) {
        return 'https://staging.firefly.social';
    }
    return 'https://firefly.social';
}
