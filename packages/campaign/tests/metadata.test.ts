import { describe, expect, it } from 'vitest';

import { createCampaignMetadata } from '#/i18n/metadata.js';

describe('createCampaignMetadata', () => {
    it('builds absolute Open Graph and Twitter images from the site origin', () => {
        const metadata = createCampaignMetadata({
            siteUrl: 'https://firefly-cs2-major-2026.firefly.social',
            title: 'T',
            description: 'D',
            locale: 'zh-Hant',
            ogImage: { url: '/cs2-iframe/og.jpg', width: 1280, height: 1100 },
        });

        expect(metadata.metadataBase?.toString()).toBe('https://firefly-cs2-major-2026.firefly.social/');
        expect(metadata.openGraph).toMatchObject({
            title: 'T',
            images: [{ url: '/cs2-iframe/og.jpg', width: 1280, height: 1100, alt: 'T' }],
        });
        expect(metadata.twitter).toMatchObject({ card: 'summary_large_image', images: ['/cs2-iframe/og.jpg'] });
    });
});
