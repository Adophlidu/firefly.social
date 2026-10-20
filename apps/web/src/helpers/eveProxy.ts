// Same eve-framework backend apps/chat talks to directly (see apps/chat/src/constants.ts).
// The /api/chat/sessions routes proxy to it server-side to dodge browser CORS.
export const EVE_HOST = process.env.NEXT_PUBLIC_EVE_HOST ?? 'https://dev-agent.firefly.land';

// eve only accepts the bearer token together with the production site's Origin: a request
// without one (as a server-side fetch sends) gets 401. Fixed rather than taken from the
// request so every deployment authenticates the same way against the one EVE_HOST.
const EVE_ORIGIN = 'https://firefly.social';

export function getEveProxyHeaders(request: Request): Record<string, string> {
    const authorization = request.headers.get('authorization');
    return { Origin: EVE_ORIGIN, ...(authorization ? { Authorization: authorization } : {}) };
}
