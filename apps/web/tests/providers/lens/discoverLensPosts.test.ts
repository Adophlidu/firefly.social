import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { LENS_MIN_ACCOUNT_SCORE } from '#/providers/lens/createLensQualityFilter.js';
import { PageSize } from '#/providers/lens/lensEnums.js';

const { fetchLensPosts } = vi.hoisted(() => ({ fetchLensPosts: vi.fn() }));

vi.mock('#/providers/lens/lensPostQueryApi.js', () => ({ fetchLensPosts }));
vi.mock('#/providers/lens/formatLensPost.js', () => ({
    filterFeedsV3: (items: unknown[]) => items,
    formatLensPostV3: (item: unknown) => item,
}));

import { discoverLensPosts } from '#/providers/lens/discoverLensPosts.js';

describe('discoverLensPosts', () => {
    beforeEach(() => {
        fetchLensPosts.mockReset();
        fetchLensPosts.mockResolvedValue({ items: [], pageInfo: { next: null } });
    });

    test('uses the Lens ten-item page size for a ten-item request', async () => {
        await discoverLensPosts(createIndicator(undefined, '', 10));

        expect(fetchLensPosts).toHaveBeenCalledWith(
            expect.objectContaining({ cursor: undefined, pageSize: PageSize.Ten }),
            undefined,
            true,
        );
    });

    test('applies the shared account score filter', async () => {
        await discoverLensPosts(createIndicator(undefined, '', 10));

        expect(fetchLensPosts).toHaveBeenCalledWith(
            expect.objectContaining({
                filter: expect.objectContaining({ accountScore: { atLeast: LENS_MIN_ACCOUNT_SCORE } }),
            }),
            undefined,
            true,
        );
    });

    test('keeps the direct query path when an anonymous request is requested', async () => {
        await discoverLensPosts(createIndicator(undefined, '', 10), { withSession: false });

        expect(fetchLensPosts).toHaveBeenCalledWith(expect.any(Object), undefined, false);
    });
});
