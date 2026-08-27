import { createIndicator } from '@dimensiondev/utils/pageable';
import { PageSize } from '@lens-protocol/client';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { fetchPosts, getLensClient } = vi.hoisted(() => ({
    fetchPosts: vi.fn(),
    getLensClient: vi.fn((withSession: boolean) => (withSession ? 'session-client' : 'anonymous-client')),
}));

vi.mock('@lens-protocol/client/actions', () => ({ fetchPosts }));
vi.mock('#/providers/lens/ensureCursor.js', () => ({ ensureCursor: () => 'cursor' }));
vi.mock('#/providers/lens/ensureLensResult.js', () => ({ ensureLensResult: (value: unknown) => value }));
vi.mock('#/providers/lens/formatLensPost.js', () => ({
    filterFeedsV3: (items: unknown[]) => items,
    formatLensPostV3: (item: { id: string }) => ({ postId: item.id }),
}));
vi.mock('#/providers/lens/getLensClient.js', () => ({ getLensClient }));

import { WORLD_CUP_TAG } from '#/helpers/lpt1.js';
import { getLensWorldCupPosts } from '#/providers/lens/getLensWorldCupPosts.js';

describe('getLensWorldCupPosts', () => {
    beforeEach(() => {
        fetchPosts.mockReset();
        fetchPosts.mockResolvedValue({ items: [{ id: 'post' }], pageInfo: { next: 'next' } });
        getLensClient.mockClear();
    });

    test('uses the ten-item anonymous Lens request for the public seed', async () => {
        const page = await getLensWorldCupPosts(createIndicator(undefined, '', 10), { withSession: false });

        expect(getLensClient).toHaveBeenCalledWith(false);
        expect(fetchPosts).toHaveBeenCalledWith('anonymous-client', {
            cursor: 'cursor',
            pageSize: PageSize.Ten,
            filter: { metadata: { tags: { all: [WORLD_CUP_TAG] } } },
        });
        expect(page.data).toEqual([{ postId: 'post' }]);
        expect(page.nextIndicator?.id).toBe('next');
    });
});
