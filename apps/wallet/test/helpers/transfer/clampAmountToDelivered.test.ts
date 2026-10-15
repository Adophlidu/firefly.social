import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FundsNotArrivedError } from '#/constants/error.js';
import { clampAmountToDelivered } from '#/helpers/transfer/clampAmountToDelivered.js';

const readContract = vi.fn();

vi.mock('@dimensiondev/web3/actions/createWagmiPublicClient', () => ({
    createWagmiPublicClient: () => ({ readContract }),
}));

const ARGS = {
    walletAddress: '0x9fEA8Aff3ba7c6fe0370Cd8f1A8adA73fD48C9c2',
    tokenAddress: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    chainId: 42161,
    decimals: 6,
};

describe('clampAmountToDelivered', () => {
    beforeEach(() => {
        readContract.mockReset();
        vi.useRealTimers();
    });

    it('caps the deposit at the on-chain balance when the bridge fee shrank it', async () => {
        readContract.mockResolvedValue(9_940_000n); // 9.94 USDC arrived of a typed 10
        await expect(clampAmountToDelivered({ ...ARGS, amount: '10' })).resolves.toBe('9.94');
    });

    it('keeps the typed amount when the full delivery (or more) is there', async () => {
        readContract.mockResolvedValue(10_000_000n);
        await expect(clampAmountToDelivered({ ...ARGS, amount: '10' })).resolves.toBe('10');
        readContract.mockResolvedValue(25_000_000n);
        await expect(clampAmountToDelivered({ ...ARGS, amount: '10' })).resolves.toBe('10');
    });

    it('counts only what arrived since the baseline, not funds the EOA already held', async () => {
        readContract.mockResolvedValue(12_940_000n); // 3 USDC already there + 9.94 delivered
        await expect(clampAmountToDelivered({ ...ARGS, amount: '10', baseline: 3_000_000n })).resolves.toBe('9.94');
    });

    it('retries while a lagging node still reports only the baseline', async () => {
        vi.useFakeTimers();
        readContract.mockResolvedValueOnce(3_000_000n).mockResolvedValueOnce(12_940_000n);
        const pending = clampAmountToDelivered({ ...ARGS, amount: '10', baseline: 3_000_000n });
        const assertion = expect(pending).resolves.toBe('9.94');
        await vi.advanceTimersByTimeAsync(4_000);
        await assertion;
        expect(readContract).toHaveBeenCalledTimes(2);
    });

    it('reports not-arrived when the balance never rose above the baseline', async () => {
        vi.useFakeTimers();
        readContract.mockResolvedValue(3_000_000n);
        const pending = clampAmountToDelivered({ ...ARGS, amount: '10', baseline: 3_000_000n });
        const assertion = expect(pending).rejects.toThrow(FundsNotArrivedError);
        await vi.advanceTimersByTimeAsync(8_000);
        await assertion;
    });

    it('retries a zero balance in case the node lags the chain tip', async () => {
        vi.useFakeTimers();
        readContract.mockResolvedValueOnce(0n).mockResolvedValueOnce(9_940_000n);
        const pending = clampAmountToDelivered({ ...ARGS, amount: '10' });
        const assertion = expect(pending).resolves.toBe('9.94');
        await vi.advanceTimersByTimeAsync(4_000);
        await assertion;
        expect(readContract).toHaveBeenCalledTimes(2);
    });

    it('retries a failing read', async () => {
        vi.useFakeTimers();
        readContract.mockRejectedValueOnce(new Error('node unreachable')).mockResolvedValueOnce(10_000_000n);
        const pending = clampAmountToDelivered({ ...ARGS, amount: '10' });
        const assertion = expect(pending).resolves.toBe('10');
        await vi.advanceTimersByTimeAsync(4_000);
        await assertion;
        expect(readContract).toHaveBeenCalledTimes(2);
    });

    it('refuses to deposit nothing', async () => {
        vi.useFakeTimers();
        readContract.mockResolvedValue(0n);
        const pending = clampAmountToDelivered({ ...ARGS, amount: '10' });
        const assertion = expect(pending).rejects.toThrow(FundsNotArrivedError);
        await vi.advanceTimersByTimeAsync(8_000);
        await assertion;
        expect(readContract).toHaveBeenCalledTimes(3);
        await expect(pending).rejects.toThrow('The withdrawn funds have not arrived in your wallet yet');
    });

    it('reports not-arrived when a successful read saw zero amid failures', async () => {
        vi.useFakeTimers();
        readContract
            .mockResolvedValueOnce(0n)
            .mockRejectedValueOnce(new Error('node unreachable'))
            .mockResolvedValueOnce(0n);
        const pending = clampAmountToDelivered({ ...ARGS, amount: '10' });
        const assertion = expect(pending).rejects.toThrow(FundsNotArrivedError);
        await vi.advanceTimersByTimeAsync(8_000);
        await assertion;
        expect(readContract).toHaveBeenCalledTimes(3);
    });

    it('rethrows the RPC error when every attempt failed', async () => {
        vi.useFakeTimers();
        readContract.mockRejectedValue(new Error('RPC unreachable'));
        const pending = clampAmountToDelivered({ ...ARGS, amount: '10' });
        const assertion = expect(pending).rejects.toThrow('RPC unreachable');
        await vi.advanceTimersByTimeAsync(8_000);
        await assertion;
        expect(readContract).toHaveBeenCalledTimes(3);
    });
});
