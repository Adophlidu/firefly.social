/**
 * Base URL of the firefly_agent (eve) backend. Override locally with
 * NEXT_PUBLIC_EVE_HOST for a machine running `eve dev` — see firefly_agent's
 * doc/api.md. Testing against the real host from a local dev server needs
 * that host's EVE_ALLOWED_ORIGINS to include this app's dev origin (backend
 * config, out of scope here — ask for it if a request 0-length-fails as CORS).
 */
export const EVE_HOST = process.env.NEXT_PUBLIC_EVE_HOST ?? 'https://dev-agent.firefly.land';

/** Matches `basePath` in next.config.ts. */
export const CHAT_BASE_PATH = '/chat-iframe';
