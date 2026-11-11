import { beforeEach, describe, expect, test, vi } from 'vitest';

import { PageSize, PostType } from '#/providers/lens/lensEnums.js';

const { fetchLensPosts } = vi.hoisted(() => ({ fetchLensPosts: vi.fn() }));

vi.mock('#/providers/lens/lensPostQueryApi.js', () => ({ fetchLensPosts }));
vi.mock('#/providers/lens/formatLensPost.js', () => ({
    formatLensPostV3: (item: unknown) => item,
}));

import { getLensMediaPostsByProfileId } from '#/providers/lens/getLensMediaPostsByProfileId.js';
import { getLensPostsByProfileId } from '#/providers/lens/getLensPostsByProfileId.js';
import { getLensRepliesPostsByProfileId } from '#/providers/lens/getLensRepliesPostsByProfileId.js';

const PROFILE_ID = '0x3771Cb6264850949e42d7930a0739e358CC0824c';

describe('Lens profile timeline account-score filter', () => {
    beforeEach(() => {
        fetchLensPosts.mockReset();
        fetchLensPosts.mockResolvedValue({ items: [], pageInfo: { next: null } });
    });

    test('getLensPostsByProfileId passes no account score, matching iOS', async () => {
        await getLensPostsByProfileId(PROFILE_ID);

        expect(fetchLensPosts).toHaveBeenCalledWith(
            expect.objectContaining({
                pageSize: PageSize.Fifty,
                filter: expect.objectContaining({
                    authors: [PROFILE_ID],
                    postTypes: [PostType.Root, PostType.Repost, PostType.Quote],
                }),
            }),
        );
        expect(fetchLensPosts.mock.calls[0]?.[0]?.filter).not.toHaveProperty('accountScore');
    });

    test('getLensMediaPostsByProfileId passes no account score, matching iOS', async () => {
        await getLensMediaPostsByProfileId(PROFILE_ID);

        expect(fetchLensPosts).toHaveBeenCalledWith(
            expect.objectContaining({
                filter: expect.objectContaining({
                    authors: [PROFILE_ID],
                }),
            }),
        );
        expect(fetchLensPosts.mock.calls[0]?.[0]?.filter).not.toHaveProperty('accountScore');
    });

    test('getLensRepliesPostsByProfileId passes no account score, matching iOS', async () => {
        await getLensRepliesPostsByProfileId(PROFILE_ID);

        expect(fetchLensPosts).toHaveBeenCalledWith(
            expect.objectContaining({
                filter: expect.objectContaining({
                    authors: [PROFILE_ID],
                    postTypes: [PostType.Comment],
                }),
            }),
        );
        expect(fetchLensPosts.mock.calls[0]?.[0]?.filter).not.toHaveProperty('accountScore');
    });
});
