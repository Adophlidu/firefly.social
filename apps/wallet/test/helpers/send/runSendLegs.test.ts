import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FundsNotArrivedError } from '#/constants/error.js';
import { runSendLegs } from '#/helpers/send/runSendLegs.js';
import type { LegResult } from '#/helpers/transfer/accounts/types.js';

const readContract = vi.fn();

vi.mock('@dimensiondev/web3/actions/createWagmiPublicClient', () => ({
    createWagmiPublicClient: () => ({ readContract }),
}));
vi.mock('@dimensiondev/utils/delay', () => ({ delay: vi.fn() }));

const SIZING = {
    walletAddress: '0x9fEA8Aff3ba7c6fe0370Cd8f1A8adA73fD48C9c2',
    tokenAddress: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    chainId: 42161,
    decimals: 6,
};
const DESTINATION = { chainId: 42161, address: SIZING.tokenAddress, symbol: 'USDC', decimals: 6 };

function legs(withdraw?: () => Promise<LegResult>) {
    return { withdrawToEoa: vi.fn(withdraw ?? (async () => ({ status: 'success' }) as LegResult)) };
}

beforeEach(() => {
    // A baseline of 0 unless a test scripts the reads; queued values run first.
    readContract.mockReset().mockResolvedValue(0n);
});

describe('runSendLegs', () => {
    it('withdraws as quiet leg A, then sends what actually arrived', async () => {
        // The EOA already held 1 USDC before the send; the withdraw delivers 9.94 of a typed 10.
        readContract.mockResolvedValueOnce(1_000_000n).mockResolvedValueOnce(10_940_000n);
        const account = legs();
        const transferOnChain = vi.fn(async () => '0xhash');

        const outcome = await runSendLegs({
            from: 'predictions',
            legs: account,
            withdraw: { amount: '10', destination: DESTINATION },
            sizing: { ...SIZING, expectedAmount: '10' },
            transferOnChain,
        });

        expect(outcome).toEqual({ kind: 'done', hash: '0xhash', amount: '9.94' });
        expect(account.withdrawToEoa).toHaveBeenCalledWith({
            amount: '10',
            destination: DESTINATION,
            role: 'composite-a',
        });
        expect(transferOnChain).toHaveBeenCalledWith('9.94');
        // The baseline read runs before the withdraw: once the withdraw settles, its
        // funds have already landed and a later read would swallow them.
        expect(readContract.mock.invocationCallOrder[0]).toBeLessThan(
            account.withdrawToEoa.mock.invocationCallOrder[0]!,
        );
    });

    it('sends the whole delivered delta when there is no expected amount (perps)', async () => {
        readContract.mockResolvedValueOnce(0n).mockResolvedValueOnce(8_123_456n);
        const transferOnChain = vi.fn(async () => '0xhash');

        const outcome = await runSendLegs({
            from: 'perps',
            legs: legs(),
            withdraw: { amount: '8.5', destination: DESTINATION },
            // No expectedAmount: Relay's amount-out is unknown client-side.
            sizing: { ...SIZING },
            transferOnChain,
        });

        expect(outcome).toEqual({ kind: 'done', hash: '0xhash', amount: '8.123456' });
        expect(transferOnChain).toHaveBeenCalledWith('8.123456');
    });

    it('resolves `failed` before the withdraw when an uncapped send cannot read its baseline', async () => {
        // The EOA already holds 500 USDC; counting it as delivered would send it all.
        const error = new Error('rpc down');
        readContract.mockRejectedValueOnce(error).mockResolvedValue(500_000_000n);
        const account = legs();
        const transferOnChain = vi.fn(async () => '0xhash');

        const outcome = await runSendLegs({
            from: 'perps',
            legs: account,
            withdraw: { amount: '10', destination: DESTINATION },
            sizing: { ...SIZING },
            transferOnChain,
        });

        expect(outcome).toEqual({ kind: 'failed', error });
        expect(account.withdrawToEoa).not.toHaveBeenCalled();
        expect(transferOnChain).not.toHaveBeenCalled();
    });

    it('still runs a capped send whose baseline read failed', async () => {
        readContract.mockRejectedValueOnce(new Error('rpc down')).mockResolvedValue(10_000_000n);
        const transferOnChain = vi.fn(async () => '0xhash');

        const outcome = await runSendLegs({
            from: 'predictions',
            legs: legs(),
            withdraw: { amount: '10', destination: DESTINATION },
            sizing: { ...SIZING, expectedAmount: '9.5' },
            transferOnChain,
        });

        expect(outcome).toEqual({ kind: 'done', hash: '0xhash', amount: '9.5' });
    });

    it('resolves `failed` without touching leg B when the withdraw rejects', async () => {
        const error = new Error('signature denied');
        const transferOnChain = vi.fn(async () => '0xhash');

        await expect(
            runSendLegs({
                from: 'predictions',
                legs: legs(async () => Promise.reject(error)),
                withdraw: { amount: '10', destination: DESTINATION },
                sizing: { ...SIZING, expectedAmount: '10' },
                transferOnChain,
            }),
        ).resolves.toEqual({ kind: 'failed', error });

        expect(transferOnChain).not.toHaveBeenCalled();
    });

    it('stops after a delayed withdraw instead of sending blindly', async () => {
        const transferOnChain = vi.fn(async () => '0xhash');

        await expect(
            runSendLegs({
                from: 'perps',
                legs: legs(async () => ({ status: 'delayed' })),
                withdraw: { amount: '10', destination: DESTINATION },
                sizing: { ...SIZING },
                transferOnChain,
            }),
        ).resolves.toEqual({ kind: 'stopped-after-withdraw', leg: { status: 'delayed' } });

        expect(transferOnChain).not.toHaveBeenCalled();
    });

    it('reports a transfer failure after the withdraw delivered (funds safe in the EOA)', async () => {
        readContract.mockResolvedValueOnce(0n).mockResolvedValueOnce(10_000_000n);
        const error = new Error('reverted');
        const transferOnChain = vi.fn(async () => Promise.reject(error));

        await expect(
            runSendLegs({
                from: 'predictions',
                legs: legs(),
                withdraw: { amount: '10', destination: DESTINATION },
                sizing: { ...SIZING, expectedAmount: '10' },
                transferOnChain,
            }),
        ).resolves.toEqual({ kind: 'transfer-failed-after-withdraw', error });
    });

    it('a delivery that never reads back lands in the same bucket as a failed transfer', async () => {
        readContract.mockResolvedValue(0n);
        const transferOnChain = vi.fn(async () => '0xhash');

        const outcome = await runSendLegs({
            from: 'perps',
            legs: legs(),
            withdraw: { amount: '10', destination: DESTINATION },
            sizing: { ...SIZING },
            transferOnChain,
        });

        expect(outcome).toEqual({ kind: 'transfer-failed-after-withdraw', error: expect.any(FundsNotArrivedError) });
        expect(transferOnChain).not.toHaveBeenCalled();
    });

    it('resolves `failed` when the account has no withdraw primitive', async () => {
        await expect(
            runSendLegs({
                from: 'perps',
                legs: { isPending: false },
                withdraw: { amount: '10', destination: DESTINATION },
                sizing: { ...SIZING },
                transferOnChain: vi.fn(),
            }),
        ).resolves.toEqual({ kind: 'failed', error: expect.any(Error) });
    });
});
