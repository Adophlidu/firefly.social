import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getTakeAuthorWallets } from '#/batches/getTakeAuthorWallets.js';

const mocks = vi.hoisted(() => ({ getWalletProfilesByLensAccounts: vi.fn() }));

vi.mock('#/providers/firefly/endpoint/getWalletProfilesByLensAccounts.js', () => ({
    getWalletProfilesByLensAccounts: mocks.getWalletProfilesByLensAccounts,
}));

function profile(evm: string) {
    return { walletProfiles: [{ address: evm, dataSource: 'privy' }], solanaWalletProfiles: [] };
}

describe('getTakeAuthorWallets', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('batches N authors into one profileinfo request', async () => {
        mocks.getWalletProfilesByLensAccounts.mockImplementation(async (accounts: string[]) =>
            Object.fromEntries(accounts.map((account, i) => [account, i === 2 ? null : profile(`0x${i}`)])),
        );
        const authors = Array.from({ length: 10 }, (_, i) => `0xAUTHOR${i}`);

        const results = await Promise.all([...authors, ...authors].map((author) => getTakeAuthorWallets(author)));

        expect(mocks.getWalletProfilesByLensAccounts).toHaveBeenCalledTimes(1);
        expect(mocks.getWalletProfilesByLensAccounts.mock.calls[0][0]).toEqual(authors.map((a) => a.toLowerCase()));
        expect(results[0]).toEqual({ evm: '0x0', solana: null });
        expect(results[2]).toBeNull();
    });

    it('rejects when the request fails, so the badge keeps its snapshot', async () => {
        mocks.getWalletProfilesByLensAccounts.mockRejectedValue(new Error('down'));
        await expect(getTakeAuthorWallets('0xdead')).rejects.toThrow();
    });
});
