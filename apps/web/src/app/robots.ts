import { IS_PRODUCTION } from '@dimensiondev/constants';
import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import type { MetadataRoute } from 'next';

// Flip back to true only if crawl quality regresses after the noindex hygiene in #11861.
const IS_SEO_CRAWLING_PAUSED = false;

export default function robots(): MetadataRoute.Robots {
    // Preserve social link previews while search engine crawling is disabled.
    if (IS_SEO_CRAWLING_PAUSED || !IS_PRODUCTION) {
        return {
            rules: [
                {
                    userAgent: '*',
                    disallow: '/',
                },
                {
                    userAgent: 'Twitterbot',
                    allow: '/',
                },
                {
                    userAgent: 'TelegramBot',
                    allow: '/',
                },
                {
                    userAgent: 'Xbot',
                    allow: '/',
                },
            ],
        };
    }

    // /search is not disallowed: crawlers must fetch it to see its noindex, or
    // already-indexed query URLs stay in the index. /api/og/ stays crawlable
    // because Twitterbot and TelegramBot honor robots.txt for card images.
    return {
        rules: [
            {
                userAgent: '*',
                allow: ['/', '/api/og/'],
                disallow: [
                    '/settings',
                    '/bookmarks',
                    '/notifications',
                    '/intent',
                    '/auth',
                    '/api',
                    '/post/*',
                    '/profile/*',
                    '/polymarket/*',
                    '/club/*',
                ],
            },
        ],
        sitemap: `${SITE_URL_OFFICIAL}/sitemap/index.xml`,
    };
}
