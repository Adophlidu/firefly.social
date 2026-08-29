import { ArticlePlatform } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import {
    getArticleExcerpt,
    getArticlePlainText,
    getArticlePreviewContent,
    htmlToFlattenedMarkdown,
} from '#/helpers/getArticleExcerpt.js';

describe('getArticlePlainText', () => {
    it('strips HTML tags and collapses whitespace', () => {
        expect(
            getArticlePlainText({
                platform: ArticlePlatform.Paragraph,
                content: '<p>Hello</p>\n<p>world</p>',
            }),
        ).toBe('Hello world');
    });

    it('uses Matters htmlContent when present', () => {
        expect(
            getArticlePlainText({
                platform: ArticlePlatform.Matters,
                content: 'summary',
                htmlContent: '<p>full <strong>html</strong></p>',
            }),
        ).toBe('full html');
    });

    it('decodes common HTML entities', () => {
        expect(
            getArticlePlainText({
                platform: ArticlePlatform.Paragraph,
                content: '<p>Tom &amp; Jerry&nbsp;go</p>',
            }),
        ).toBe('Tom & Jerry go');
    });

    it('strips markdown syntax from Mirror bodies', () => {
        expect(
            getArticlePlainText({
                platform: ArticlePlatform.Mirror,
                content: '# Hello\n\nA **bold** and *italic* [link](https://example.com).',
            }),
        ).toBe('Hello A bold and italic link.');
    });

    it('strips escaped Mirror strong markers after restoring them', () => {
        expect(
            getArticlePlainText({
                platform: ArticlePlatform.Mirror,
                content: '第四季将于\\*\\*6 月 16 日\\*\\*结束。',
            }),
        ).toBe('第四季将于6 月 16 日结束。');
    });
});

describe('getArticleExcerpt', () => {
    it('returns empty when the body is only the title', () => {
        expect(
            getArticleExcerpt({
                platform: ArticlePlatform.Paragraph,
                title: 'Only title',
                content: 'Only title',
            }),
        ).toBe('');
    });

    it('drops a leading title from the body', () => {
        expect(
            getArticleExcerpt({
                platform: ArticlePlatform.Paragraph,
                title: 'Hello',
                content: '<p>Hello</p><p>The rest of the article.</p>',
            }),
        ).toBe('The rest of the article.');
    });

    it('returns the body when it does not start with the title', () => {
        expect(
            getArticleExcerpt({
                platform: ArticlePlatform.Paragraph,
                title: 'A different title',
                content: '<p>Body starts here.</p>',
            }),
        ).toBe('Body starts here.');
    });

    it('truncates to maxLength', () => {
        expect(
            getArticleExcerpt(
                {
                    platform: ArticlePlatform.Paragraph,
                    title: 'Hello',
                    content: '<p>Hello</p><p>The rest of the article.</p>',
                },
                8,
            ),
        ).toBe('The rest');
    });
});

describe('htmlToFlattenedMarkdown', () => {
    it('keeps inline emphasis and flattens blocks', () => {
        expect(htmlToFlattenedMarkdown('<h1>Intro</h1><p>Hello <strong>world</strong> and <em>friends</em>.</p>')).toBe(
            '**Intro** Hello **world** and *friends*.',
        );
    });
});

describe('getArticlePreviewContent', () => {
    it('keeps markdown for preview parsing', () => {
        expect(
            getArticlePreviewContent({
                platform: ArticlePlatform.Mirror,
                title: 'Hello',
                content: '# Hello\n\nThe **rest** of the article.',
            }),
        ).toBe('The **rest** of the article.');
    });

    it('restores escaped Mirror strong markers for preview parsing', () => {
        expect(
            getArticlePreviewContent({
                platform: ArticlePlatform.Mirror,
                title: 'Hello',
                content: 'Hello\n\n第四季将于\\*\\*6 月 16 日\\*\\*结束。',
            }),
        ).toBe('第四季将于**6 月 16 日**结束。');
    });

    it('flattens HTML into inline markdown', () => {
        expect(
            getArticlePreviewContent({
                platform: ArticlePlatform.Paragraph,
                title: 'Intro',
                content: '<h1>Intro</h1><p>Hello <strong>world</strong>.</p>',
            }),
        ).toBe('Hello **world**.');
    });

    it('restores escaped strong and strips leftover heading or list markers in HTML', () => {
        expect(
            getArticlePreviewContent({
                platform: ArticlePlatform.Paragraph,
                title: '开拓者第五季来了！',
                content:
                    '<p>第四季将于\\*\\*6 月 16 日 12:00:00 UTC（中午）\\*\\*结束。</p><p>## <strong>欢迎来到第五季，开拓者！</strong></p><p>* **奖励池：**约 300 万 TAIKO</p>',
            }),
        ).toBe(
            '第四季将于**6 月 16 日 12:00:00 UTC（中午）**结束。 **欢迎来到第五季，开拓者！** **奖励池：**约 300 万 TAIKO',
        );
    });
});
