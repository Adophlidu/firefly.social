import { describe, expect, test } from 'vitest';

import { OG_FALLBACK_AVATAR, OgImage } from '#/helpers/og/OgImage.js';

describe('OgImage', () => {
    test('renders an img element with the given src and a default alt', () => {
        const element = OgImage({ src: 'https://example.com/a.png' });

        expect(element.type).toBe('img');
        expect(element.props).toMatchObject({
            src: 'https://example.com/a.png',
            alt: 'img',
        });
    });

    test('forwards alt, width, height, and style overrides', () => {
        const element = OgImage({
            src: 'https://example.com/a.png',
            alt: 'custom alt',
            width: 48,
            height: 48,
            style: { borderRadius: '999px' },
        });

        expect(element.props).toMatchObject({
            src: 'https://example.com/a.png',
            alt: 'custom alt',
            width: 48,
            height: 48,
            style: { borderRadius: '999px' },
        });
    });
});

describe('OG_FALLBACK_AVATAR', () => {
    test('points at the fallback avatar image', () => {
        expect(OG_FALLBACK_AVATAR).toContain('/image/firefly-light-avatar.png');
    });
});
