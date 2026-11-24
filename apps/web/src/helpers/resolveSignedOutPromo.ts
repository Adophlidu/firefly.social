import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';

export type SignedOutPromoPage =
    | 'profile'
    | 'profile-relation'
    | 'post'
    | 'discover'
    | 'predictions'
    | 'explore'
    | 'search'
    | 'club'
    | 'article'
    | 'wallet-profile'
    | 'prediction-event'
    | 'events'
    | 'token'
    | 'tx';

export interface SignedOutPromo {
    page: SignedOutPromoPage;
    /** Stays the same while the visitor moves between tabs of one page, so the banner keeps its state. */
    key: string;
    /** The sign-in card on top of the default aside. Routes with an aside of their own wire it themselves. */
    loginCard: boolean;
    /** The value prop banner docked to the bottom of the content column. */
    banner: boolean;
}

interface Rule {
    route: `/${string}`;
    exact?: boolean;
    page: SignedOutPromoPage;
    /** Overrides the key, which defaults to the pathname segments the route matched. */
    key?: string;
    loginCard?: boolean;
    banner?: boolean;
}

// First match wins, so a sub-route goes before its parent.
// Routes left out (signed-in-only pages, settings, chat, perps, compose, campaign pages under /event) get nothing.
const RULES: Rule[] = [
    { route: '/profile/:source/:id/relation', page: 'profile-relation' },
    { route: '/profile/:source/:id', page: 'profile', banner: true },
    { route: '/post/:source/:id', exact: true, page: 'post', banner: true },
    { route: '/post/:source/:id', page: 'post' },
    { route: '/posts', page: 'discover', key: 'discover', loginCard: true, banner: true },
    { route: '/activities', page: 'discover', key: 'discover', loginCard: true, banner: true },
    { route: '/trades', page: 'discover', key: 'discover', loginCard: true, banner: true },
    { route: '/predictions', exact: true, page: 'discover', key: 'discover', loginCard: true, banner: true },
    { route: '/predictions', page: 'predictions', loginCard: true },
    { route: '/explore', page: 'explore', loginCard: true, banner: true },
    { route: '/events', exact: true, page: 'events', loginCard: true },
    { route: '/search/prediction', page: 'search' },
    { route: '/search', page: 'search', loginCard: true },
    { route: '/club/:source/:id', page: 'club', loginCard: true, banner: true },
    { route: '/article/:id', page: 'article', loginCard: true, banner: true },
    { route: '/polymarket/profile/:address', page: 'wallet-profile', loginCard: true },
    { route: '/opinion/profile/:address', page: 'wallet-profile', loginCard: true },
    { route: '/perps/profile/:address', page: 'wallet-profile', loginCard: true },
    { route: '/polymarket/event/:id', page: 'prediction-event' },
    { route: '/opinion/event/:id', page: 'prediction-event' },
    { route: '/token/:exchange', page: 'token' },
    { route: '/tx/:chainId/:hash', page: 'tx' },
];

/**
 * Which signed-out promos a pathname (without the locale prefix) shows, or null for none.
 * Every matched route shows the get-the-app QR card.
 */
export function resolveSignedOutPromo(pathname: string): SignedOutPromo | null {
    const rule = RULES.find(({ route, exact }) => isRoutePathname(pathname, route, exact));
    if (!rule) return null;

    const depth = rule.route.split('/').length;
    return {
        page: rule.page,
        key: rule.key ?? pathname.split('/').slice(0, depth).join('/'),
        loginCard: !!rule.loginCard,
        banner: !!rule.banner,
    };
}
