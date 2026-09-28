import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { LENS_MIN_ACCOUNT_SCORE } from '#/providers/lens/createLensQualityFilter.js';

const { fetchPosts, getLensClient } = vi.hoisted(() => ({ fetchPosts: vi.fn(), getLensClient: vi.fn(() => ({})) }));

vi.mock('@lens-protocol/client/actions', () => ({ fetchPosts }));
vi.mock('#/providers/lens/getLensClient.js', () => ({ getLensClient }));
vi.mock('#/providers/lens/ensureLensResult.js', () => ({ ensureLensResult: (value: unknown) => value }));
vi.mock('#/providers/lens/formatLensPost.js', () => ({
    formatLensPostV3: (item: unknown) => item,
}));

import { searchLensPosts } from '#/providers/lens/searchLensPosts.js';

describe('searchLensPosts', () => {
    beforeEach(() => {
        fetchPosts.mockReset();
        fetchPosts.mockResolvedValue({ items: [], pageInfo: { next: null } });
    });

    test('applies the shared account score filter alongside the search query', async () => {
        await searchLensPosts('firefly', createIndicator(undefined, '', 10));

        expect(fetchPosts).toHaveBeenCalledWith(
            {},
            expect.objectContaining({
                filter: expect.objectContaining({
                    accountScore: { atLeast: LENS_MIN_ACCOUNT_SCORE },
                    searchQuery: 'firefly',
                }),
            }),
        );
    });
});
