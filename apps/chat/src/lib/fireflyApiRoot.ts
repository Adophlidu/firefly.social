import { resolveFireflyApiRoot } from '@dimensiondev/auth';
import { FIREFLY_ROOT_URL, FIREFLY_ROOT_URL_DEV } from '@dimensiondev/constants/static';
import { VERCEL_ENV } from '@dimensiondev/enums';
import { installFireflyDevKeyFetch } from '@dimensiondev/utils/fireflyDevKey';

/**
 * Used until apps/web has published its API on this origin (chat opened on its own, or on the
 * server). Production apps/web embeds the production chat build; every other web deployment
 * embeds a preview build and talks to api-dev.
 */
const BUILD_FIREFLY_ROOT_URL =
    process.env.NEXT_PUBLIC_VERCEL_ENV === VERCEL_ENV.Production ? FIREFLY_ROOT_URL : FIREFLY_ROOT_URL_DEV;

// Before auth / quota clients (which import this module) call api-dev: staging gate key from
// the shared same-origin cookie/sessionStorage. Without it Cloudflare returns challenge HTML
// with no ACAO and the browser reports CORS on /v1/ai/quota. Idempotent; no-op without a key.
if (typeof window !== 'undefined') installFireflyDevKeyFetch();

/** The Firefly API apps/web on this origin talks to; read per request. */
export function getFireflyRootUrl(): string {
    return resolveFireflyApiRoot(BUILD_FIREFLY_ROOT_URL);
}
