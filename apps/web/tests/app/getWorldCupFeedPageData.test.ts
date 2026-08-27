import { createPageable } from '@dimensiondev/utils/pageable';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { cacheLife, compactPostsForPageTransfer, getLensWorldCupPosts, recordHomeFeedServeTrace, traceHomeFeed } =
    vi.hoisted(() => {
        const traceHomeFeed = vi.fn(
            async (
                _name: string,
                _attributes: Record<string, unknown>,
                load: (span: { setAttribute: ReturnType<typeof vi.fn> }) => Promise<unknown>,
            ) => load({ setAttribute: vi.fn() }),
        );
        return {
            cacheLife: vi.fn(),
            compactPostsForPageTransfer: vi.fn((posts: unknown[]) => posts),
            getLensWorldCupPosts: vi.fn(),
            recordHomeFeedServeTrace: vi.fn(
                async (attributes: Record<string, unknown>, failure?: { error: unknown }) => {
                    await traceHomeFeed('home.feed.serve', attributes, async () => {
                        if (failure) throw failure.error;
                    }).catch(() => undefined);
                },
            ),
            traceHomeFeed,
        };
    });

vi.mock('next/cache.js', () => ({ cacheLife }));
vi.mock('#/helpers/compactPostForPageTransfer.js', () => ({ compactPostsForPageTransfer }));
vi.mock('#/helpers/homeFeedTracing.js', () => ({
    getHomeFeedCacheAge: () => 0,
    getHomeFeedTelemetryTimestamp: () => 0,
    HomeFeedProviderTimeoutError: class HomeFeedProviderTimeoutError extends Error {},
    recordHomeFeedServeTrace,
    traceHomeFeed,
}));
vi.mock('#/providers/lens/getLensWorldCupPosts.js', () => ({ getLensWorldCupPosts }));

import { getWorldCupFeedPageData } from '#/app/[locale]/(normal)/(home)/(discover)/world-cup-feed/getWorldCupFeedPageData.js';
import { HOME_PUBLIC_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';

describe('getWorldCupFeedPageData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getLensWorldCupPosts.mockImplementation((indicator) =>
            Promise.resolve(createPageable([{ postId: 'post' }], indicator)),
        );
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test('builds a compact anonymous ten-item seed', async () => {
        const seed = await getWorldCupFeedPageData();

        expect(getLensWorldCupPosts).toHaveBeenCalledWith(expect.objectContaining({ size: 10 }), {
            withSession: false,
        });
        expect(compactPostsForPageTransfer).toHaveBeenCalledWith([{ postId: 'post' }]);
        expect(seed.data.pages[0]?.data).toEqual([{ postId: 'post' }]);
        expect(seed.status).toBe('complete');
        expect(cacheLife).toHaveBeenCalledWith('homeFeed');
        expect(seed).not.toHaveProperty('generatedAt');
        expect(traceHomeFeed.mock.calls.map(([name]) => name)).toContain('home.feed.serve');
        expect(recordHomeFeedServeTrace).toHaveBeenCalledWith({
            cache_age_ms: 0,
            duration_ms: expect.any(Number),
            route: 'world-cup-feed',
        });
    });

    test('stops waiting for an SDK that ignores cancellation at the public deadline', async () => {
        vi.useFakeTimers();
        getLensWorldCupPosts.mockReturnValue(new Promise(() => undefined));

        const pending = getWorldCupFeedPageData();
        const rejection = expect(pending).rejects.toBeInstanceOf(Error);
        await vi.advanceTimersByTimeAsync(HOME_PUBLIC_FEED_TIMEOUT_MS);

        await rejection;
        expect(cacheLife).not.toHaveBeenCalled();
        expect(recordHomeFeedServeTrace).toHaveBeenCalledWith(
            { duration_ms: expect.any(Number), route: 'world-cup-feed' },
            { error: expect.any(Error) },
        );
    });
});
