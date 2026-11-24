import { EVE_HOST_URL, EVE_HOST_URL_STAGING } from '@dimensiondev/constants/static';
import { VERCEL_ENV } from '@dimensiondev/enums';

/**
 * Base URL of the firefly_agent (eve) backend: the production agent for production builds,
 * staging-agent for everything else. Override locally with
 * NEXT_PUBLIC_EVE_HOST for a machine running `eve dev` — see firefly_agent's
 * doc/api.md. Testing against the real host from a local dev server needs
 * that host's EVE_ALLOWED_ORIGINS to include this app's dev origin (backend
 * config, out of scope here — ask for it if a request 0-length-fails as CORS).
 */
export const EVE_HOST =
    process.env.NEXT_PUBLIC_EVE_HOST ??
    (process.env.NEXT_PUBLIC_VERCEL_ENV === VERCEL_ENV.Production ? EVE_HOST_URL : EVE_HOST_URL_STAGING);

/** Matches `basePath` in next.config.ts. */
export const CHAT_BASE_PATH = '/chat-iframe';
