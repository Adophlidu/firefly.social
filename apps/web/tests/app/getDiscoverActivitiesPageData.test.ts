import { ActivitiesPlatform, Source } from '@dimensiondev/enums';
import { createPageable } from '@dimensiondev/utils/pageable';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { cacheLife, getForYouActivities, recordHomeFeedServeTrace, traceHomeFeed } = vi.hoisted(() => {
    const traceHomeFeed = vi.fn(
        async (
            _name: string,
            _attributes: Record<string, unknown>,
            load: (span: { setAttribute: ReturnType<typeof vi.fn> }) => Promise<unknown>,
        ) => load({ setAttribute: vi.fn() }),
    );
    return {
        cacheLife: vi.fn(),
        getForYouActivities: vi.fn(),
        recordHomeFeedServeTrace: vi.fn(async (attributes: Record<string, unknown>, failure?: { error: unknown }) => {
            await traceHomeFeed('home.feed.serve', attributes, async () => {
                if (failure) throw failure.error;
            }).catch(() => undefined);
        }),
        traceHomeFeed,
    };
});

vi.mock('next/cache.js', () => ({ cacheLife }));
vi.mock('#/components/Activities/getActivities.js', () => ({ getForYouActivities }));
vi.mock('#/helpers/compactArticleForPageTransfer.js', () => ({
    compactArticleForPageTransfer: (article: unknown) => article,
}));
vi.mock('#/helpers/homeFeedTracing.js', () => ({
    getHomeFeedCacheAge: () => 0,
    getHomeFeedTelemetryTimestamp: () => 0,
    HomeFeedProviderTimeoutError: class HomeFeedProviderTimeoutError extends Error {},
    recordHomeFeedServeTrace,
    traceHomeFeed,
}));

import { getDiscoverActivitiesPageData } from '#/app/[locale]/(normal)/(home)/(discover)/activities/getDiscoverActivitiesPageData.js';
import { HOME_PUBLIC_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import type { ActivitiesItem } from '#/providers/types/Firefly.js';

const article = {
    data: {
        author: { isFollowing: true },
        followingSources: [{ type: 'wallet' }],
        hasBookmarked: true,
        isLiked: true,
    },
    id: 'article',
    source: Source.Article,
    timestamp: 1,
} as ActivitiesItem;

const snapshot = {
    data: {
        author: { isFollowing: true },
        hasBookmarked: true,
        isLiked: true,
    },
    id: 'snapshot',
    source: Source.DAOs,
    timestamp: 2,
} as ActivitiesItem;

describe('getDiscoverActivitiesPageData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getForYouActivities.mockImplementation((source: Source, _platforms, _pageParam, options) =>
            Promise.resolve(createPageable(source === Source.Article ? [article] : [snapshot], options.indicator)),
        );
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test('builds an anonymous complete seed with the five-plus-five request budget', async () => {
        const seed = await getDiscoverActivitiesPageData(
            [],
            [ActivitiesPlatform.Snapshot, ActivitiesPlatform.Paragraph],
            'en',
        );

        expect(seed.status).toBe('complete');
        expect(seed.data.pages[0]?.data.map((item) => item.id)).toEqual(['snapshot', 'article']);
        expect(seed.data.pages[0]?.data[0]?.data).toMatchObject({
            author: { isFollowing: false },
            hasBookmarked: false,
            isLiked: false,
        });
        expect(seed.data.pages[0]?.data[1]?.data).toMatchObject({
            author: { isFollowing: false },
            followingSources: [],
            hasBookmarked: undefined,
            isLiked: undefined,
        });
        expect(getForYouActivities).toHaveBeenCalledTimes(2);
        for (const call of getForYouActivities.mock.calls) {
            expect(call[1]).toBeUndefined();
            expect(call[3]).toMatchObject({
                indicator: expect.objectContaining({ size: 5 }),
                language: 'en',
                withSession: false,
            });
        }
        expect(cacheLife).toHaveBeenCalledWith('homeFeed');
        expect(seed).not.toHaveProperty('generatedAt');
        expect(traceHomeFeed.mock.calls.map(([name]) => name)).toContain('home.feed.serve');
        expect(recordHomeFeedServeTrace).toHaveBeenCalledWith({
            cache_age_ms: 0,
            duration_ms: expect.any(Number),
            route: 'activities',
        });
    });

    test('returns the fast source at the deadline and short-caches the partial seed', async () => {
        vi.useFakeTimers();
        getForYouActivities.mockImplementation((source: Source, _platforms, _pageParam, options) => {
            if (source === Source.DAOs) return new Promise(() => undefined);
            return Promise.resolve(createPageable([article], options.indicator));
        });

        const pending = getDiscoverActivitiesPageData(
            [],
            [ActivitiesPlatform.Snapshot, ActivitiesPlatform.Paragraph],
            'en',
        );
        await vi.advanceTimersByTimeAsync(HOME_PUBLIC_FEED_TIMEOUT_MS);
        const seed = await pending;

        expect(seed.status).toBe('partial');
        expect(seed.data.pages[0]?.data.map((item) => item.id)).toEqual(['article']);
        expect(cacheLife).toHaveBeenCalledWith('homeFeedPartial');
    });

    test('does not cache an all-provider failure', async () => {
        getForYouActivities.mockRejectedValue(new Error('Unavailable'));

        await expect(
            getDiscoverActivitiesPageData([], [ActivitiesPlatform.Snapshot, ActivitiesPlatform.Paragraph], 'en'),
        ).rejects.toThrow('All pageable queries failed.');
        expect(cacheLife).not.toHaveBeenCalled();
        expect(recordHomeFeedServeTrace).toHaveBeenCalledWith(
            { duration_ms: expect.any(Number), route: 'activities' },
            { error: expect.any(Error) },
        );
    });
});
