import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { LENS_MIN_ACCOUNT_SCORE } from '#/providers/lens/createLensQualityFilter.js';

const { fetchLensPosts } = vi.hoisted(() => ({ fetchLensPosts: vi.fn() }));

vi.mock('#/providers/lens/lensPostQueryApi.js', () => ({ fetchLensPosts }));
vi.mock('#/providers/lens/formatLensPost.js', () => ({
    formatLensPostV3: (item: unknown) => item,
}));

import { searchLensPosts } from '#/providers/lens/searchLensPosts.js';

describe('searchLensPosts', () => {
    beforeEach(() => {
        fetchLensPosts.mockReset();
        fetchLensPosts.mockResolvedValue({ items: [], pageInfo: { next: null } });
    });

    test('applies the shared account score filter alongside the search query', async () => {
        await searchLensPosts('firefly', createIndicator(undefined, '', 10));

        expect(fetchLensPosts).toHaveBeenCalledWith(
            expect.objectContaining({
                pageSize: 'TEN',
                filter: expect.objectContaining({
                    accountScore: { atLeast: LENS_MIN_ACCOUNT_SCORE },
                    searchQuery: 'firefly',
                }),
            }),
        );
    });
});
