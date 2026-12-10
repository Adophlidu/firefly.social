import { beforeEach, describe, expect, it, vi } from 'vitest';

import { isFollowingWallet } from '#/batches/isFollowingWallet.js';

const mocks = vi.hoisted(() => ({ getFollowedWallets: vi.fn() }));

vi.mock('#/providers/firefly/endpoint/isFollowingWallet.js', () => ({
    getFollowedWallets: mocks.getFollowedWallets,
}));

const wallet = (i: number) => `0xABCDEF000000000000000000000000000000000${i}`;

describe('isFollowingWallet', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('answers every visible row from one request and dedupes by address', async () => {
        mocks.getFollowedWallets.mockImplementation(async (addresses: string[]) => [addresses[1]]);
        const wallets = Array.from({ length: 8 }, (_, i) => wallet(i));

        const results = await Promise.all([...wallets, ...wallets].map((address) => isFollowingWallet(address)));

        expect(mocks.getFollowedWallets).toHaveBeenCalledTimes(1);
        expect(mocks.getFollowedWallets.mock.calls[0][0]).toEqual(wallets.map((address) => address.toLowerCase()));
        expect(results.slice(0, 3)).toEqual([false, true, false]);
        expect(results[9]).toBe(true);
    });

    it('rejects when the request fails so the query can retry', async () => {
        mocks.getFollowedWallets.mockRejectedValue(new Error('offline'));
        await expect(isFollowingWallet(wallet(1))).rejects.toThrow();
    });
});
