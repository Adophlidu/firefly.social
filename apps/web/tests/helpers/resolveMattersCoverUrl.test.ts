import { describe, expect, it } from 'vitest';

import { resolveMattersCoverUrl } from '#/helpers/resolveMattersCoverUrl.js';

const COVER =
    'https://imagedelivery.net/kDRCweMmqLnTPNlbum-pYA/prod/embed/27add79b-4505-4afb-955c-c6dbb93468ac.jpeg/public';

describe('resolveMattersCoverUrl', () => {
    it('keeps a cover that leads the article', () => {
        const html = `<figure class="image"><img src="${COVER}"></figure><p>正文</p>`;

        expect(resolveMattersCoverUrl(html, COVER)).toBe(COVER);
    });

    it('does not promote a first image that sits after real text', () => {
        const html = `<p>撰文｜郭聖潔</p><figure class="image"><img src="${COVER}"></figure><p>三年多前</p>`;

        expect(resolveMattersCoverUrl(html, COVER)).toBeNull();
        expect(resolveMattersCoverUrl(html, null)).toBeNull();
    });

    it('keeps an API cover that is not the first body image', () => {
        const html = `<p>撰文</p><figure class="image"><img src="${COVER}"></figure>`;

        expect(resolveMattersCoverUrl(html, 'https://example.com/unique-cover.jpg')).toBe(
            'https://example.com/unique-cover.jpg',
        );
    });
});
