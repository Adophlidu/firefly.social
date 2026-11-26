import { describe, expect, test, vi } from 'vitest';

const { fetchLensPosts } = vi.hoisted(() => ({ fetchLensPosts: vi.fn() }));
vi.mock('#/providers/lens/lensPostQueryApi.js', () => ({ fetchLensPosts }));

import { getLensPostsByLpt1Tags } from '#/providers/lens/getLensPostsByLpt1Tags.js';
import { PostType } from '#/providers/lens/lensEnums.js';

describe('getLensPostsByLpt1Tags', () => {
    test('asks for top-level posts and quotes only, so a tagged reply does not list its parent twice', async () => {
        fetchLensPosts.mockResolvedValueOnce({ items: [], pageInfo: { next: null, prev: null } });
        const tags = { oneOf: ['ltp1/entity/BTC'] };

        await getLensPostsByLpt1Tags(tags);

        expect(fetchLensPosts).toHaveBeenCalledWith(
            expect.objectContaining({
                filter: { postTypes: [PostType.Root, PostType.Quote], metadata: { tags } },
            }),
        );
    });
});
