import { ArticlePlatform } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { getArticleHtmlContent } from '#/helpers/getArticleHtmlContent.js';

describe('getArticleHtmlContent', () => {
    it('prefers htmlContent for Matters articles', () => {
        expect(
            getArticleHtmlContent({
                platform: ArticlePlatform.Matters,
                content: 'summary',
                htmlContent: '<p>full html</p>',
            }),
        ).toBe('<p>full html</p>');
    });

    it('falls back to content for Matters articles without htmlContent', () => {
        expect(
            getArticleHtmlContent({
                platform: ArticlePlatform.Matters,
                content: 'summary',
            }),
        ).toBe('summary');
    });

    it('omits a first Matters image that repeats the cover', () => {
        expect(
            getArticleHtmlContent(
                {
                    platform: ArticlePlatform.Matters,
                    content: 'summary',
                    htmlContent:
                        '<p>撰文</p><figure class="image"><img src="https://cdn.example/cover.jpg"></figure><p>body</p>',
                },
                'https://cdn.example/cover.jpg',
            ),
        ).toBe('<p>撰文</p><p>body</p>');
    });

    it('omits a leading Matters image that repeats the cover', () => {
        expect(
            getArticleHtmlContent(
                {
                    platform: ArticlePlatform.Matters,
                    content: 'summary',
                    htmlContent: '<figure class="image"><img src="https://cdn.example/cover.jpg"></figure><p>body</p>',
                },
                'https://cdn.example/cover.jpg',
            ),
        ).toBe('<p>body</p>');
    });

    it('returns content for non-Matters articles', () => {
        expect(
            getArticleHtmlContent({
                platform: ArticlePlatform.Paragraph,
                content: '<p>paragraph</p>',
                htmlContent: '<p>ignored</p>',
            }),
        ).toBe('<p>paragraph</p>');
    });
});
