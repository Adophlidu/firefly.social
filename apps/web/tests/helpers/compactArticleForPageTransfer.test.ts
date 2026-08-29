import { ArticlePlatform, ArticleType } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { compactArticleForPageTransfer } from '#/helpers/compactArticleForPageTransfer.js';
import type { Article } from '#/providers/types/Article.js';

function article(overrides: Partial<Article>): Article {
    return {
        platform: ArticlePlatform.Mirror,
        title: 'title',
        content: 'plain text body',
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
            avatarUrl: 'https://example.com/a.png',
            ensHandle: 'alice.eth',
            fireflyName: 'Alice',
            fireflyUid: '1',
            fireflyAvatarUrl: 'https://example.com/fa.png',
        },
        timestamp: '0',
        id: 'id',
        coverUrl: null,
        followingSources: [],
        ...overrides,
    };
}

describe('compactArticleForPageTransfer', () => {
    it('keeps Matters HTML body instead of the plaintext content fallback', () => {
        const compacted = compactArticleForPageTransfer(
            article({
                platform: ArticlePlatform.Matters,
                content: 'plain text body',
                htmlContent: '<p>店主燙傷未癒，需休息多幾天</p>',
            }),
        );

        expect(compacted.htmlContent).toBe('<p>店主燙傷未癒，需休息多幾天</p>');
    });

    it('still drops heavy Paragraph json and custom payload', () => {
        const compacted = compactArticleForPageTransfer(
            article({
                platform: ArticlePlatform.Paragraph,
                json: '{"content":[]}',
                customPayload: { posts: [] },
            }),
        );

        expect(compacted.json).toBeUndefined();
        expect(compacted.customPayload).toBeUndefined();
    });
});
