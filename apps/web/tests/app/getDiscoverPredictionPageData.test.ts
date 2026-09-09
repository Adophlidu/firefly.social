import { Locale } from '@dimensiondev/enums';
import { createPageable } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { DeadlineResult } from '#/helpers/withDeadline.js';

const { cacheLife, getDiscoverPredictionList, withDeadline } = vi.hoisted(() => {
    return {
        cacheLife: vi.fn(),
        getDiscoverPredictionList: vi.fn(),
        withDeadline: vi.fn(
            async (load: (signal: AbortSignal) => Promise<unknown>): Promise<DeadlineResult<unknown>> => ({
                done: true,
                value: await load(new AbortController().signal),
            }),
        ),
    };
});

vi.mock('next/cache.js', () => ({ cacheLife }));
vi.mock('#/helpers/withDeadline.js', () => ({ withDeadline }));
vi.mock('#/providers/firefly/prediction/getDiscoverPredictionList.js', () => ({ getDiscoverPredictionList }));

import { getDiscoverPredictionPageData } from '#/app/[locale]/(normal)/(home)/(discover)/predictions/getDiscoverPredictionPageData.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

const activity = {
    followingSources: [{ type: 'wallet' }],
    has_bookmarked: true,
    hasBookmarked: true,
    is_like: true,
    isLiked: true,
    slug: 'prediction',
} as BetsActivity;

describe('getDiscoverPredictionPageData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        withDeadline.mockImplementation(
            async (load: (signal: AbortSignal) => Promise<unknown>): Promise<DeadlineResult<unknown>> => ({
                done: true,
                value: await load(new AbortController().signal),
            }),
        );
        getDiscoverPredictionList.mockImplementation((options) =>
            Promise.resolve(createPageable([activity], options.indicator)),
        );
    });

    test('uses the full locale and strips viewer state from the anonymous ten-item seed', async () => {
        const seed = await getDiscoverPredictionPageData(Locale.zhHant);

        expect(getDiscoverPredictionList).toHaveBeenCalledWith(
            expect.objectContaining({
                indicator: expect.objectContaining({ size: 10 }),
                locale: Locale.zhHant,
                withSession: false,
            }),
        );
        expect(seed).toEqual({
            data: {
                pages: [
                    expect.objectContaining({
                        data: [
                            expect.objectContaining({
                                followingSources: [],
                                has_bookmarked: false,
                                hasBookmarked: false,
                                is_like: false,
                                isLiked: false,
                            }),
                        ],
                    }),
                ],
                pageParams: [''],
            },
            status: 'complete',
        });
        expect(cacheLife).toHaveBeenCalledWith('homeFeed');
    });

    test('does not cache provider failures', async () => {
        getDiscoverPredictionList.mockRejectedValue(new Error('Unavailable'));

        await expect(getDiscoverPredictionPageData(Locale.en)).rejects.toThrow('Unavailable');
        expect(cacheLife).not.toHaveBeenCalled();
    });

    test('returns a short-cached empty seed when the provider misses the deadline', async () => {
        withDeadline.mockResolvedValue({ done: false });

        const seed = await getDiscoverPredictionPageData(Locale.en);

        expect(seed).toEqual({
            data: {
                pages: [expect.objectContaining({ data: [] })],
                pageParams: [''],
            },
            status: 'partial',
        });
        expect(cacheLife).toHaveBeenCalledWith('homeFeedPartial');
        expect(getDiscoverPredictionList).not.toHaveBeenCalled();
    });
});
