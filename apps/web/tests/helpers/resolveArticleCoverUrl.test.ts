import { ArticlePlatform } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { resolveArticleCoverUrlSync } from '#/helpers/resolveArticleCoverUrl.js';

const COVER = 'https://cdn.example/cover.jpg';
const BODY = 'https://cdn.example/body.jpg';

describe('resolveArticleCoverUrlSync', () => {
    it('prefers the official cover when present', () => {
        expect(
            resolveArticleCoverUrlSync({
                platform: ArticlePlatform.Paragraph,
                coverUrl: COVER,
                content: `<p>text</p><img src="${BODY}">`,
            }),
        ).toBe(COVER);
    });

    it('uses the first body image when there is no hero', () => {
        expect(
            resolveArticleCoverUrlSync({
                platform: ArticlePlatform.Paragraph,
                coverUrl: null,
                content: `<p>text</p><img src="${BODY}">`,
            }),
        ).toBe(BODY);
    });

    it('uses the first Matters body image when the cover is not a leading hero', () => {
        expect(
            resolveArticleCoverUrlSync({
                platform: ArticlePlatform.Matters,
                coverUrl: COVER,
                content: 'summary',
                htmlContent: `<p>撰文</p><figure class="image"><img src="${COVER}"></figure>`,
            }),
        ).toBe(COVER);
    });

    it('returns null when the article has no images', () => {
        expect(
            resolveArticleCoverUrlSync({
                platform: ArticlePlatform.Paragraph,
                coverUrl: null,
                content: '<p>no images</p>',
            }),
        ).toBeNull();
    });
});
