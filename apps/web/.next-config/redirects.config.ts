import type { NextConfig } from 'next';

export const redirectsConfig: NonNullable<NextConfig['redirects']> = async () => {
    return [
        {
            source: '/profile/far/:path*',
            destination: '/profile/farcaster/:path*',
            permanent: true,
        },
        {
            source: '/profile/twitter/:path*',
            destination: '/profile/x/:path*',
            permanent: true,
        },
        {
            source: '/following/transactions',
            destination: '/following/trades',
            permanent: true,
        },
        {
            source: '/predictions/category',
            destination: '/predictions/category/trending',
            permanent: true,
        },
        // `prediction` (singular) was renamed to `predictions` — keep old links working.
        {
            source: '/prediction',
            destination: '/predictions',
            permanent: true,
        },
        {
            source: '/prediction/leaderboard',
            destination: '/predictions/leaderboard',
            permanent: true,
        },
        {
            source: '/prediction/category',
            destination: '/predictions/category/trending',
            permanent: true,
        },
        {
            source: '/prediction/category/:path*',
            destination: '/predictions/category/:path*',
            permanent: true,
        },
        {
            source: '/following/prediction',
            destination: '/following/predictions',
            permanent: true,
        },
        {
            source: '/bookmarks/prediction',
            destination: '/bookmarks/predictions',
            permanent: true,
        },
        // The World Cup Discover feed was retired — send its old links to the default
        // feed. Locale-prefixed URLs need their own entry: `proxy.ts` returns early for
        // anything matching `hasLocalePrefix`, so the middleware redirect chain never
        // sees them.
        {
            source: '/world-cup-feed',
            destination: '/posts',
            permanent: true,
        },
        {
            source: '/:locale(en|es|ja|ko|zh-Hans|zh-Hant)/world-cup-feed',
            destination: '/:locale/posts',
            permanent: true,
        },
        // The compensation notice had its own route before it became a regular campaign.
        {
            source: '/firefly-is-back',
            destination: '/event/firefly-is-back',
            permanent: false,
        },
        {
            source: '/:locale(en|es|ja|ko|zh-Hans|zh-Hant)/firefly-is-back',
            destination: '/:locale/event/firefly-is-back',
            permanent: false,
        },
        // Campaigns that had their own app before apps/campaigns. The backend activity's
        // `iframe` field still holds the old path.
        {
            source: '/lol-worlds-iframe',
            destination: '/campaigns-iframe/lol-worlds',
            permanent: false,
        },
        {
            source: '/firefly-hotpot-iframe/:path*',
            destination: '/campaigns-iframe/hotpot/:path*',
            permanent: false,
        },
        // Temporary: no backend activity yet — skip /event/[name] so smoke can hit the
        // campaigns iframe directly. Remove once activity `wrapped-2026` exists with
        // iframe `/campaigns-iframe/wrapped-2026`.
        {
            source: '/event/wrapped-2026',
            destination: '/campaigns-iframe/wrapped-2026',
            permanent: false,
        },
        {
            source: '/:locale(en|es|ja|ko|zh-Hans|zh-Hant)/event/wrapped-2026',
            // campaigns-iframe must stay un-prefixed (see proxy.ts localeRewriteExcludedPaths).
            destination: '/campaigns-iframe/wrapped-2026',
            permanent: false,
        },
    ];
};
