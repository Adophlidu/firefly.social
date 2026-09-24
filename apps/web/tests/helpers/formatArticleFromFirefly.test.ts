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

    // `type: firefly` authors carry the numeric account uid in `handle`; the readable name is in `name`.
    test('author handle prefers displayInfo.name over a numeric displayInfo.handle', () => {
        const article = createArticle({
            platform: ArticlePlatform.Paragraph,
            author: 'https://paragraph.com/@thehiddeni',
            displayInfo: createFollowingSource({ handle: '1645438155', name: 'mismir' }),
        });
        expect(formatArticleFromFirefly(article).author.handle).toBe('mismir');
    });

    test('author handle falls back to displayInfo.handle when name is empty', () => {
        const article = createArticle({ displayInfo: createFollowingSource({ handle: 'vitalik.eth' }) });
        expect(formatArticleFromFirefly(article).author.handle).toBe('vitalik.eth');
    });

    test('author handle keeps displayInfo.name when mirror authorship has a contributor', () => {
        const article = createArticle({
            platform: ArticlePlatform.Mirror,
            displayInfo: createFollowingSource({ name: 'GAL.LOVE/Tabi', handle: 'trim3488875196' }),
            authorship: {
                contributor: AUTHOR_ADDRESS,
                signingKey: '',
                signature: '',
                signingKeySignature: '',
                signingKeyMessage: '',
                algorithm: { name: 'ECDSA', hash: 'SHA-256' },
            },
        });
        expect(formatArticleFromFirefly(article).author.handle).toBe('GAL.LOVE/Tabi');
        expect(formatArticleFromFirefly(article).author.displayName).toBe('GAL.LOVE/Tabi');
    });

    test('author handle keeps displayInfo.name when matters authorship has a display name', () => {
        const article = createArticle({
            platform: ArticlePlatform.Matters,
            displayInfo: createFollowingSource({ name: 'matters-author', handle: '12345' }),
            authorship: {
                id: 'id',
                avatar: '',
                userName: 'matters-user',
                displayName: 'Matters Display',
                info: { ethAddress: AUTHOR_ADDRESS },
            },
        });
        const author = formatArticleFromFirefly(article).author;
        expect(author.handle).toBe('matters-author');
        expect(author.displayName).toBe('matters-author');
        expect(author.info.ethAddress).toBe(AUTHOR_ADDRESS);
    });
});
