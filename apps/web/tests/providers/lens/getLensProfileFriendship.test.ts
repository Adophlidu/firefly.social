import { afterEach, describe, expect, it, vi } from 'vitest';

import { getLensProfileFriendship } from '#/providers/lens/getLensProfileFriendship.js';

const { fetchLensAccount } = vi.hoisted(() => ({ fetchLensAccount: vi.fn() }));

vi.mock('#/providers/lens/lensProfileApi.js', () => ({ fetchLensAccount }));

afterEach(() => {
    vi.clearAllMocks();
});

describe('getLensProfileFriendship', () => {
    it('maps Lens account operations to friendship state', async () => {
        fetchLensAccount.mockResolvedValue({
            operations: {
                isFollowedByMe: true,
                isFollowingMe: false,
            },
        });

        await expect(getLensProfileFriendship('0x1234')).resolves.toEqual({
            isFollowing: true,
            isFollowedBack: false,
        });
        expect(fetchLensAccount).toHaveBeenCalledWith({ address: '0x1234' });
    });

    it.each([null, {}, { operations: null }])('defaults missing account operations to false', async (account) => {
        fetchLensAccount.mockResolvedValue(account);

        await expect(getLensProfileFriendship('0x1234')).resolves.toEqual({
            isFollowing: false,
            isFollowedBack: false,
        });
    });
});
