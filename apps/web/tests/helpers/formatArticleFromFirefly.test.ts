import { ArticlePlatform, ArticleType, WatchType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';
import type { Address } from 'viem';

import { formatArticleFromFirefly } from '#/helpers/formatArticleFromFirefly.js';
import type { Article as FireflyArticle, FireflyDisplayInfo } from '#/providers/types/Firefly.js';

const AUTHOR_ADDRESS = '0x1111111111111111111111111111111111111111' as Address;
const OTHER_ADDRESS = '0x2222222222222222222222222222222222222222' as Address;

function createFollowingSource(overrides: Partial<FireflyDisplayInfo> = {}): FireflyDisplayInfo {
    return {
        id: null,
        handle: null,
        name: null,
        avatar: null,
        type: null,
        socialId: null,
        walletAddress: null,
        ...overrides,
    };
}

function createArticle(overrides: Partial<FireflyArticle> = {}): FireflyArticle {
    return {
        timestamp: '0',
        hash: 'hash',
        owner: AUTHOR_ADDRESS,
        digest: '',
        type: ArticleType.Post,
        platform: ArticlePlatform.Limo,
        content: { body: '', title: '' },
        contents: { body: '', title: '' },
        author: 'https://vitalik.eth.limo/',
        displayInfo: createFollowingSource(),
        authorship: null,
        related_urls: [],
        article_id: 'id',
        cover_img_url: null,
        custom_payload: { posts: [] },
        followingSources: [],
        ...overrides,
    };
}

describe('formatArticleFromFirefly', () => {
    // FW-7696 — `isFollowing` must reflect the viewer's own relationship to this
    // author, not the author's own displayInfo (which trivially matches itself).
    test('isFollowing is false when the viewer follows through no linked platform', () => {
        const article = createArticle();
        expect(formatArticleFromFirefly(article).author.isFollowing).toBe(false);
    });

    test('isFollowing is true when a Wallet-type followingSources entry matches the author', () => {
        const article = createArticle({
            followingSources: [createFollowingSource({ type: WatchType.Wallet, walletAddress: AUTHOR_ADDRESS })],
        });
        expect(formatArticleFromFirefly(article).author.isFollowing).toBe(true);
    });

    test('isFollowing is false when the Wallet-type followingSources entry is for a different wallet', () => {
        const article = createArticle({
            followingSources: [createFollowingSource({ type: WatchType.Wallet, walletAddress: OTHER_ADDRESS })],
        });
        expect(formatArticleFromFirefly(article).author.isFollowing).toBe(false);
    });

    test('isFollowing is false when the viewer follows the author only through a non-wallet platform', () => {
        const article = createArticle({
            followingSources: [createFollowingSource({ type: WatchType.Twitter, socialId: 'abc' })],
        });
        expect(formatArticleFromFirefly(article).author.isFollowing).toBe(false);
    });
});
