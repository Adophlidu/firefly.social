import { describe, expect, test, vi } from 'vitest';

const { fetchLensPosts } = vi.hoisted(() => ({ fetchLensPosts: vi.fn() }));
vi.mock('#/providers/lens/lensPostQueryApi.js', () => ({ fetchLensPosts }));

import { getLensTakesByTags } from '#/providers/lens/getLensTakesByTags.js';
import { PostType } from '#/providers/lens/lensEnums.js';

describe('getLensTakesByTags', () => {
    test('asks for top-level posts and quotes only, so a tagged reply does not list its parent twice', async () => {
        fetchLensPosts.mockResolvedValueOnce({ items: [], pageInfo: { next: null, prev: null } });
        const tags = { oneOf: ['ltp1/entity/BTC'] };

        await getLensTakesByTags(tags);

        expect(fetchLensPosts).toHaveBeenCalledWith(
            expect.objectContaining({
                filter: { postTypes: [PostType.Root, PostType.Quote], metadata: { tags } },
            }),
        );
    });
});
