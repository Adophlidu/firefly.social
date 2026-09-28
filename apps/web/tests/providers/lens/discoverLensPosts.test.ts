import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { LENS_MIN_ACCOUNT_SCORE } from '#/providers/lens/createLensQualityFilter.js';
import { PageSize } from '#/providers/lens/lensEnums.js';

const { fetchPosts, getLensClient } = vi.hoisted(() => ({ fetchPosts: vi.fn(), getLensClient: vi.fn(() => ({})) }));

vi.mock('@lens-protocol/client/actions', () => ({ fetchPosts }));
vi.mock('#/providers/lens/getLensClient.js', () => ({ getLensClient }));
vi.mock('#/providers/lens/ensureLensResult.js', () => ({ ensureLensResult: (value: unknown) => value }));
vi.mock('#/providers/lens/filterFeedsV3.js', () => ({}));
vi.mock('#/providers/lens/formatLensPost.js', () => ({
    filterFeedsV3: (items: unknown[]) => items,
    formatLensPostV3: (item: unknown) => item,
}));

import { discoverLensPosts } from '#/providers/lens/discoverLensPosts.js';

describe('discoverLensPosts', () => {
    beforeEach(() => {
        fetchPosts.mockReset();
        fetchPosts.mockResolvedValue({ items: [], pageInfo: { next: null } });
    });

    test('uses the Lens ten-item page size for a ten-item request', async () => {
        await discoverLensPosts(createIndicator(undefined, '', 10));

        expect(fetchPosts).toHaveBeenCalledWith(
            {},
            expect.objectContaining({ cursor: undefined, pageSize: PageSize.Ten }),
        );
    });

    test('applies the shared account score filter', async () => {
        await discoverLensPosts(createIndicator(undefined, '', 10));

        expect(fetchPosts).toHaveBeenCalledWith(
            {},
            expect.objectContaining({
                filter: expect.objectContaining({ accountScore: { atLeast: LENS_MIN_ACCOUNT_SCORE } }),
            }),
        );
    });

    test('uses the dedicated anonymous client when requested', async () => {
        await discoverLensPosts(createIndicator(undefined, '', 10), { withSession: false });

        expect(getLensClient).toHaveBeenCalledWith(false);
    });
});
