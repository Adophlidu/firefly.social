import { describe, expect, it } from 'vitest';

import { selectMetadataValue } from '#/digestDocumentUrl.js';

describe('selectMetadataValue', () => {
    it('uses the declared priority instead of document order', () => {
        const metaValues = new Map([
            ['twitter:image', 'https://example.com/banner.jpg'],
            ['og:image', 'https://example.com/avatar.jpg'],
        ]);

        expect(selectMetadataValue(metaValues, ['lens:image', 'og:image', 'twitter:image'])).toBe(
            'https://example.com/avatar.jpg',
        );
    });

    it('falls back to the next available metadata key', () => {
        const metaValues = new Map([['twitter:image', 'https://example.com/banner.jpg']]);

        expect(selectMetadataValue(metaValues, ['lens:image', 'og:image', 'twitter:image'])).toBe(
            'https://example.com/banner.jpg',
        );
    });
});
