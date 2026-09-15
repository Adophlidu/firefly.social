/// @vitest-environment jsdom

import { ArticlePlatform, ArticleType } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { ArticleExcerptPreview } from '#/components/Article/ArticleExcerptPreview.js';
import type { Article } from '#/providers/types/Article.js';

afterEach(cleanup);

function article(overrides: Partial<Article>): Article {
    return {
        platform: ArticlePlatform.Mirror,
        title: 'Hello',
        content: '',
        type: ArticleType.Post,
        hash: 'hash',
        author: {
            handle: 'alice',
            avatar: '',
            id: '0x0000000000000000000000000000000000000000',
            isFollowing: false,
            isMuted: false,
            username: 'alice',
            displayName: 'Alice',
            info: { ethAddress: '' },
        },
        displayInfo: {
            id: null,
            handle: null,
            name: null,
            avatar: '',
            type: null,
            socialId: null,
            walletAddress: null,
        },
        timestamp: '0',
        id: 'id',
        coverUrl: null,
        ...overrides,
    };
}

describe('ArticleExcerptPreview', () => {
    it('parses markdown and flattens blocks into inline text', () => {
        const { container } = render(
            createElement(ArticleExcerptPreview, {
                article: article({
                    content: '# Hello\n\nThe **rest** of the article.\n\n- one\n- two',
                }),
            }),
        );

        expect(container.querySelector('h1')).toBeNull();
        expect(container.querySelector('p')).toBeNull();
        expect(container.querySelector('ul')).toBeNull();
        expect(container.querySelector('strong')).toBeNull();
        expect(container.querySelector('em')).toBeNull();
        expect(container.textContent).toContain('The rest of the article.');
        expect(container.textContent).toContain('one');
        expect(container.textContent).toContain('two');
    });

    it('parses escaped Mirror strong markers that close on CJK punctuation', () => {
        const { container } = render(
            createElement(ArticleExcerptPreview, {
                article: article({
                    title: '第五季',
                    content: '第五季\n\n\\*\\*奖励池：\\*\\*约 300 万 TAIKO',
                }),
            }),
        );

        expect(container.querySelector('strong')).toBeNull();
        expect(container.textContent).toContain('奖励池：');
        expect(container.textContent).toContain('约 300 万 TAIKO');
        expect(container.textContent).not.toContain('**');
    });

    it('parses leftover markdown inside flattened Paragraph HTML', () => {
        const { container } = render(
            createElement(ArticleExcerptPreview, {
                article: article({
                    platform: ArticlePlatform.Paragraph,
                    title: '开拓者第五季来了！',
                    content:
                        '<p>第四季将于\\*\\*6 月 16 日 12:00:00 UTC（中午）\\*\\*结束。</p><p>## <strong>欢迎来到第五季，开拓者！</strong></p><p>* **奖励池：**约 300 万 TAIKO</p>',
                }),
            }),
        );

        const text = container.textContent ?? '';
        expect(text).not.toContain('**');
        expect(text).not.toContain('##');
        expect(text).toContain('6 月 16 日 12:00:00 UTC（中午）');
        expect(text).toContain('欢迎来到第五季，开拓者！');
        expect(text).toContain('奖励池：');
        expect(container.querySelector('strong')).toBeNull();
        expect(container.querySelector('em')).toBeNull();
    });

    it('parses literal strong markers left in Paragraph HTML text', () => {
        const { container } = render(
            createElement(ArticleExcerptPreview, {
                article: article({
                    platform: ArticlePlatform.Paragraph,
                    title: '开拓者第五季来了！',
                    content: '<p>第四季将于**6 月 16 日 12:00:00 UTC（中午）**结束。</p>',
                }),
            }),
        );

        expect(container.textContent).not.toContain('**');
        expect(container.querySelector('strong')).toBeNull();
        expect(container.textContent).toContain('6 月 16 日 12:00:00 UTC（中午）');
    });

    it('flattens HTML emphasis into the same inline preview', () => {
        const { container } = render(
            createElement(ArticleExcerptPreview, {
                article: article({
                    platform: ArticlePlatform.Paragraph,
                    title: 'Intro',
                    content: '<h1>Intro</h1><p>Hello <strong>world</strong>.</p>',
                }),
            }),
        );

        expect(container.querySelector('h1')).toBeNull();
        expect(container.querySelector('p')).toBeNull();
        expect(container.querySelector('strong')).toBeNull();
        expect(container.textContent).toContain('Hello world.');
    });
});
