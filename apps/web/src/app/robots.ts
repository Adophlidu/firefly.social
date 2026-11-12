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

    // Allow crawling on production. /search and /api stay disallowed even though
    // search/engagement pages also send noindex — belt for known Soft 404 URLs.
    return {
        rules: [
            {
                userAgent: '*',
                allow: '/',
                disallow: ['/settings', '/bookmarks', '/notifications', '/intent', '/auth', '/search', '/api'],
            },
        ],
        sitemap: `${SITE_URL_OFFICIAL}/sitemap/index.xml`,
    };
}
