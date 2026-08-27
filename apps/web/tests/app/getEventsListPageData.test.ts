import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { cacheLife, getFireflyActivityList } = vi.hoisted(() => ({
    cacheLife: vi.fn(),
    getFireflyActivityList: vi.fn(),
}));

vi.mock('next/cache.js', () => ({ cacheLife }));
vi.mock('#/providers/firefly/activity/getFireflyActivityList.js', () => ({ getFireflyActivityList }));

import { getEventsListPageData } from '#/app/[locale]/(event)/events/getEventsListPageData.js';

describe('getEventsListPageData', () => {
    beforeEach(() => {
        cacheLife.mockClear();
        getFireflyActivityList.mockReset();
    });

    it('returns a stable empty Seed when the provider fails', async () => {
        getFireflyActivityList.mockRejectedValue(new Error('Unavailable'));

        const seed = await getEventsListPageData();

        expect(seed.pages[0]?.data).toEqual([]);
        expect(seed.pages[0]?.indicator.id).toBe('');
        expect(seed.pageParams).toEqual(['']);
        expect(cacheLife).toHaveBeenCalledWith({ revalidate: 60 });
    });

    it('preserves an empty provider page as initial data', async () => {
        const page = createPageable([], createIndicator(undefined, 'first'));
        getFireflyActivityList.mockResolvedValue(page);

        const seed = await getEventsListPageData();

        expect(seed.pages).toEqual([page]);
        expect(seed.pageParams).toEqual(['']);
    });
});
