import { describe, expect, it } from 'vitest';

import { parseImageGalleryPayload } from '#/imageGalleryData.js';

const IMAGE = { url: 'https://example.com/nigiri.jpg', alt: 'Nigiri', source: 'https://example.com/wiki/Nigiri' };

describe('parseImageGalleryPayload', () => {
    it('keeps url, alt, source and title', () => {
        expect(parseImageGalleryPayload({ images: [IMAGE], title: ' Sushi ' })).toEqual({
            images: [IMAGE],
            title: 'Sushi',
        });
    });

    it('drops images that are not https or have no caption', () => {
        const data = parseImageGalleryPayload({
            images: [
                { url: 'http://example.com/a.jpg', alt: 'http' },
                { url: 'data:image/png;base64,AAAA', alt: 'data' },
                { url: 'https://example.com/b.jpg', alt: '  ' },
                { url: 'https://example.com/c.jpg', alt: 'kept', source: 'javascript:alert(1)' },
            ],
        });
        expect(data?.images).toEqual([{ url: 'https://example.com/c.jpg', alt: 'kept', source: undefined }]);
    });

    it('drops duplicates and caps the gallery at eight', () => {
        const images = Array.from({ length: 12 }, (_, index) => ({
            url: `https://example.com/${index % 10}.jpg`,
            alt: `#${index}`,
        }));
        const data = parseImageGalleryPayload({ images });
        expect(data?.images).toHaveLength(8);
        expect(new Set(data?.images.map((image) => image.url)).size).toBe(8);
    });

    it('returns null when no image survives', () => {
        expect(parseImageGalleryPayload({ images: [] })).toBeNull();
        expect(parseImageGalleryPayload({ images: 'https://example.com/a.jpg' })).toBeNull();
        expect(parseImageGalleryPayload({})).toBeNull();
    });
});
