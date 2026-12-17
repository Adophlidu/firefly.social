import { describe, expect, it } from 'vitest';

import { withWrapped2026OgImage } from '#/providers/firefly/metadata/withWrapped2026OgImage.js';

describe('withWrapped2026OgImage', () => {
    it('replaces the activity image when the event link carries a uid', () => {
        const metadata = withWrapped2026OgImage(
            {
                openGraph: { images: ['https://example.com/activity.png'] },
                twitter: { images: ['https://example.com/activity.png'] },
            },
            'wrapped-2026',
            '1703719365',
        );

        expect(metadata.openGraph?.images).toEqual(['https://firefly.social/api/og/wrapped-2026/image?uid=1703719365']);
        expect(metadata.twitter?.images).toEqual(['https://firefly.social/api/og/wrapped-2026/image?uid=1703719365']);
    });

    it('keeps the activity image when there is no uid', () => {
        const metadata = withWrapped2026OgImage(
            { openGraph: { images: ['https://example.com/activity.png'] } },
            'wrapped-2026',
            null,
        );

        expect(metadata.openGraph?.images).toEqual(['https://example.com/activity.png']);
    });
});
