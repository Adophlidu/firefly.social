import { SOCIAL_DISCOVER_SOURCE } from '@dimensiondev/constants/computed';
import { Source } from '@dimensiondev/enums';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { buildDiscoverFeedInitialData, cacheLife, providerCalls } = vi.hoisted(() => {
    return {
        buildDiscoverFeedInitialData: vi.fn((page: unknown, pageParam: string) => ({
            pages: [page],
            pageParams: [pageParam],
        })),
        cacheLife: vi.fn(),
        providerCalls: {
            Bsky: vi.fn(),
            Farcaster: vi.fn(),
            Lens: vi.fn(),
        } as Record<string, ReturnType<typeof vi.fn>>,
    };
});

vi.mock('next/cache.js', () => ({ cacheLife }));
vi.mock('#/helpers/buildDiscoverFeedInitialData.js', () => ({ buildDiscoverFeedInitialData }));
vi.mock('#/helpers/resolveSocialMediaProvider.js', () => ({
    resolveSocialMediaProvider: (source: string) => ({ discoverPosts: providerCalls[source] }),
}));

import { getDiscoverPostsPageData } from '#/app/[locale]/(normal)/(tabs)/(home)/(discover)/posts/getDiscoverPostsPageData.js';
import { HOME_PUBLIC_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';

function createProviderPage(source: string) {
    return createPageable([{ postId: source }], createIndicator());
}

describe('getDiscoverPostsPageData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        for (const source of SOCIAL_DISCOVER_SOURCE) {
            providerCalls[source].mockResolvedValue(createProviderPage(source));
        }
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test('returns a complete seed once and uses the full cache profile', async () => {
        const result = await getDiscoverPostsPageData([...SOCIAL_DISCOVER_SOURCE]);

        expect(result.data?.pages[0]?.data.map((post) => post.postId)).toEqual(
            expect.arrayContaining(SOCIAL_DISCOVER_SOURCE),
        );
        expect(result.status).toBe('complete');
        expect(cacheLife).toHaveBeenCalledWith('homeFeed');
        for (const source of SOCIAL_DISCOVER_SOURCE) {
            expect(providerCalls[source]).toHaveBeenCalledWith(
                expect.objectContaining({ size: 10 }),
                expect.any(AbortSignal),
                { withSession: false },
            );
        }
    });

    test('fetches and full-caches only the normalized source subset', async () => {
        const result = await getDiscoverPostsPageData([Source.Bsky]);

        expect(result.status).toBe('complete');
        expect(result.data?.pages[0]?.data).toEqual([{ postId: Source.Bsky }]);
        expect(providerCalls[Source.Bsky]).toHaveBeenCalledOnce();
        expect(providerCalls[Source.Farcaster]).not.toHaveBeenCalled();
        expect(providerCalls[Source.Lens]).not.toHaveBeenCalled();
        expect(cacheLife).toHaveBeenCalledWith('homeFeed');
    });

    test('returns fast sources within the deadline and short-caches the partial seed', async () => {
        vi.useFakeTimers();
        let lensSignal: AbortSignal | undefined;
        providerCalls[Source.Lens].mockImplementation((_indicator, signal: AbortSignal) => {
            lensSignal = signal;
            return new Promise(() => undefined);
        });

        const pending = getDiscoverPostsPageData([...SOCIAL_DISCOVER_SOURCE]);
        await vi.advanceTimersByTimeAsync(HOME_PUBLIC_FEED_TIMEOUT_MS);
        const result = await pending;

        expect(result.data?.pages[0]?.data).toEqual(
            expect.arrayContaining([{ postId: Source.Farcaster }, { postId: Source.Bsky }]),
        );
        expect(result.data?.pages[0]?.data).not.toContainEqual({ postId: Source.Lens });
        expect(result.status).toBe('partial');
        expect(lensSignal?.aborted).toBe(true);
        expect(cacheLife).toHaveBeenCalledWith('homeFeedPartial');
    });

    test('keeps a complete empty response as seeded query data', async () => {
        for (const source of SOCIAL_DISCOVER_SOURCE) {
            providerCalls[source].mockResolvedValue(createPageable([], createIndicator()));
        }

        const result = await getDiscoverPostsPageData([...SOCIAL_DISCOVER_SOURCE]);

        expect(result.status).toBe('complete');
        expect(result.data).toEqual(
            expect.objectContaining({ pages: expect.any(Array), pageParams: expect.any(Array) }),
        );
        expect(buildDiscoverFeedInitialData).toHaveBeenCalledOnce();
    });

    test('keeps a partial empty response as seeded query data', async () => {
        providerCalls[Source.Farcaster].mockResolvedValue(createPageable([], createIndicator()));
        providerCalls[Source.Lens].mockRejectedValue(new Error('Lens unavailable'));
        providerCalls[Source.Bsky].mockRejectedValue(new Error('Bsky unavailable'));

        const result = await getDiscoverPostsPageData([...SOCIAL_DISCOVER_SOURCE]);

        expect(result.status).toBe('partial');
        expect(result.data).toEqual(
            expect.objectContaining({ pages: expect.any(Array), pageParams: expect.any(Array) }),
        );
        expect(cacheLife).toHaveBeenCalledWith('homeFeedPartial');
        expect(buildDiscoverFeedInitialData).toHaveBeenCalledOnce();
    });

    test('throws when every provider fails and does not cache the failure', async () => {
        for (const source of SOCIAL_DISCOVER_SOURCE) {
            providerCalls[source].mockRejectedValue(new Error(`${source} unavailable`));
        }

        await expect(getDiscoverPostsPageData([...SOCIAL_DISCOVER_SOURCE])).rejects.toThrow(
            'All pageable queries failed.',
        );
        expect(cacheLife).not.toHaveBeenCalled();
        expect(buildDiscoverFeedInitialData).not.toHaveBeenCalled();
    });
});
