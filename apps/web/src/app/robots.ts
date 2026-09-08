import { IS_PRODUCTION } from '@dimensiondev/constants';
import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import type { MetadataRoute } from 'next';

// Set to false and redeploy once SSR is ready for search engine crawling.
const IS_SEO_CRAWLING_PAUSED = true;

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

    // Allow crawling on production
    return {
        rules: [
            {
                userAgent: '*',
                allow: '/',
                disallow: ['/settings', '/bookmarks', '/notifications', '/intent', '/auth'],
            },
        ],
        sitemap: `${SITE_URL_OFFICIAL}/sitemap/index.xml`,
    };
}
