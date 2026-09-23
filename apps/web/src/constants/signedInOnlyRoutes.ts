import { PageRoute } from '@dimensiondev/enums';

/**
 * Routes a visitor cannot use without a Firefly session. The proxy redirects a signed-out
 * document navigation to any of them straight to /signup (see `proxy/handlers/homeAccess.ts`),
 * so the visitor never downloads a shell whose only content is the login fallback.
 *
 * Patterns follow `isRoutePathname` from `@dimensiondev/utils`: a `:param` segment matches
 * any value and every entry matches its own sub-paths, so `/following` covers every Following
 * tab. Add or remove entries here to gate or release a route; nothing else needs to change.
 */
export const SIGNED_IN_ONLY_ROUTES: ReadonlyArray<`/${string}`> = [
    '/following',
    PageRoute.Notifications,
    PageRoute.Messages,
    '/bookmarks',
];
