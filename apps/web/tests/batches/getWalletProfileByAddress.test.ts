import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getWalletProfileByAddress } from '#/batches/getWalletProfileByAddress.js';

const mocks = vi.hoisted(() => ({ getWalletProfilesByAddresses: vi.fn() }));

vi.mock('#/providers/firefly/endpoint/getWalletProfilesByAddresses.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/providers/firefly/endpoint/getWalletProfilesByAddresses.js')>()),
    getWalletProfilesByAddresses: mocks.getWalletProfilesByAddresses,
}));

function profile(name: string) {
    return { account: { displayName: name } };
}

describe('getWalletProfileByAddress', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('batches N traders into one profileinfo request and dedupes by address', async () => {
        mocks.getWalletProfilesByAddresses.mockImplementation(async (addresses: string[]) =>
            Object.fromEntries(addresses.map((address, i) => [address, i === 2 ? null : profile(`trader${i}`)])),
        );
        const traders = Array.from({ length: 10 }, (_, i) => `0xABCDEF000000000000000000000000000000000${i}`);

        const results = await Promise.all(
            [...traders, ...traders].map((address) => getWalletProfileByAddress(address)),
        );

        expect(mocks.getWalletProfilesByAddresses).toHaveBeenCalledTimes(1);
        expect(mocks.getWalletProfilesByAddresses.mock.calls[0][0]).toEqual(traders.map((a) => a.toLowerCase()));
        expect(results[0]).toEqual(profile('trader0'));
        expect(results[2]).toBeNull();
        expect(results[10]).toEqual(profile('trader0'));
    });

    it('treats an address the response leaves out as having no profile', async () => {
        mocks.getWalletProfilesByAddresses.mockResolvedValue({});
        await expect(getWalletProfileByAddress('0x0000000000000000000000000000000000000001')).resolves.toBeNull();
    });

    it('keeps a Solana address as is', async () => {
        const solana = 'So11111111111111111111111111111111111111112';
        mocks.getWalletProfilesByAddresses.mockResolvedValue({ [solana]: profile('sol') });
        await expect(getWalletProfileByAddress(solana)).resolves.toEqual(profile('sol'));
        expect(mocks.getWalletProfilesByAddresses.mock.calls[0][0]).toEqual([solana]);
    });

    it('rejects when the request fails', async () => {
        mocks.getWalletProfilesByAddresses.mockRejectedValue(new Error('down'));
        await expect(getWalletProfileByAddress('0x000000000000000000000000000000000000dEaD')).rejects.toThrow();
    });

    it('resolves an address that is no wallet address to null without a request', async () => {
        await expect(getWalletProfileByAddress('0xdead')).resolves.toBeNull();
        expect(mocks.getWalletProfilesByAddresses).not.toHaveBeenCalled();
    });

    it('splits a failed batch so one bad address fails only its own caller', async () => {
        const traders = Array.from({ length: 8 }, (_, i) => `0xabcdef000000000000000000000000000000000${i}`);
        const bad = traders[5];
        mocks.getWalletProfilesByAddresses.mockImplementation(async (addresses: string[]) => {
            if (addresses.includes(bad)) throw new Error('bad address');
            return Object.fromEntries(addresses.map((address) => [address, profile(address)]));
        });

        const results = await Promise.allSettled(traders.map((address) => getWalletProfileByAddress(address)));

        expect(results.map((result) => result.status)).toEqual(
            traders.map((address) => (address === bad ? 'rejected' : 'fulfilled')),
        );
        expect(results[0]).toEqual({ status: 'fulfilled', value: profile(traders[0]) });
        // 8 → 4 + 4 → 2 + 2 → 1 + 1: one failing request per level, plus the halves that succeed.
        expect(mocks.getWalletProfilesByAddresses).toHaveBeenCalledTimes(7);
    });

    it('caps the extra requests when every request fails', async () => {
        mocks.getWalletProfilesByAddresses.mockRejectedValue(new Error('down'));
        const traders = Array.from({ length: 50 }, (_, i) => `0x${i.toString(16).padStart(40, '0')}`);

        const results = await Promise.allSettled(traders.map((address) => getWalletProfileByAddress(address)));

        expect(results.every((result) => result.status === 'rejected')).toBe(true);
        expect(mocks.getWalletProfilesByAddresses).toHaveBeenCalledTimes(17);
    });
});
