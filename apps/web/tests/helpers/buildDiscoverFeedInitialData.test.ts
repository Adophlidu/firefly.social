import { Source } from '@dimensiondev/enums';
import { createIndicator, createNextIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { describe, expect, test } from 'vitest';

import { buildDiscoverFeedInitialData } from '#/helpers/buildDiscoverFeedInitialData.js';
import type { Post } from '#/providers/types/SocialMedia.js';

function createPost(index: number): Post {
    return {
        author: {
            displayName: `Author ${index}`,
            followerCount: 0,
            followingCount: 0,
            fullHandle: `author-${index}`,
            handle: `author-${index}`,
            pfp: '',
            profileId: `author-${index}`,
            profileSource: Source.Farcaster,
            source: Source.Farcaster,
            status: 'active',
            verified: false,
        },
        metadata: { content: { content: `Post ${index}` }, locale: 'en' },
        postId: `post-${index}`,
        publicationId: `post-${index}`,
        source: Source.Farcaster,
        timestamp: index,
    } as Post;
}

describe('buildDiscoverFeedInitialData', () => {
    test('preserves an empty successful page as initial query data', () => {
        const indicator = createIndicator(undefined, 'initial', 10);
        const nextIndicator = createNextIndicator(indicator, 'next', 10);
        const page = createPageable([], indicator, nextIndicator);

        const result = buildDiscoverFeedInitialData(page, 'page-param');

        expect(result.pages[0]?.data).toEqual([]);
        expect(result.pages[0]?.nextIndicator).toEqual(nextIndicator);
        expect(result.pageParams).toEqual(['page-param']);
    });

    test('transfers all three provider pages while preserving the aggregate cursor', () => {
        const indicator = createIndicator(undefined, 'initial', 10);
        const nextIndicator = createNextIndicator(indicator, 'next', 10);
        const page = createPageable(
            Array.from({ length: 30 }, (_, index) => createPost(index)),
            indicator,
            nextIndicator,
        );

        const result = buildDiscoverFeedInitialData(page, 'page-param');

        expect(result.pages[0]?.data).toHaveLength(30);
        expect(result.pages[0]?.data.map((post) => post.postId)).toEqual(
            Array.from({ length: 30 }, (_, index) => `post-${29 - index}`),
        );
        expect(result.pages[0]?.nextIndicator).toEqual(nextIndicator);
        expect(result.pageParams).toEqual(['page-param']);
    });
});
