import { SITE_URL } from '@dimensiondev/envs/web';

// Same eve-framework backend apps/chat talks to directly (see apps/chat/src/constants.ts).
// The /api/chat/sessions routes proxy to it server-side to dodge browser CORS.
export const EVE_HOST = process.env.NEXT_PUBLIC_EVE_HOST ?? 'https://dev-agent.firefly.land';

// eve only accepts the bearer token together with an allowed site Origin: a request without
// one (as a server-side fetch sends) gets 401. Taken from the deployment's configured site URL
// rather than the request, so preview URLs still authenticate as their environment's site.
const EVE_ORIGIN = new URL(SITE_URL).origin;

export function getEveProxyHeaders(request: Request): Record<string, string> {
    const authorization = request.headers.get('authorization');
    return { Origin: EVE_ORIGIN, ...(authorization ? { Authorization: authorization } : {}) };
}
