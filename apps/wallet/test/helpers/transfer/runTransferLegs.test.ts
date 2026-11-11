import { describe, expect, it, vi } from 'vitest';

import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS } from '#/constants/hyperliquid.js';
import type { LegResult, TransferAccountLegs } from '#/helpers/transfer/accounts/types.js';
import { runTransferLegs } from '#/helpers/transfer/runTransferLegs.js';

const ARB_USDC = expect.objectContaining({ chainId: ARBITRUM_CHAIN_ID, address: ARBITRUM_USDC_ADDRESS });

function account(
    withdraw?: () => Promise<LegResult>,
    deposit?: () => Promise<LegResult>,
): TransferAccountLegs & { withdrawToEoa: ReturnType<typeof vi.fn>; depositFromEoa: ReturnType<typeof vi.fn> } {
    return {
        withdrawToEoa: vi.fn(withdraw ?? (async () => ({ status: 'success' }) as LegResult)),
        depositFromEoa: vi.fn(deposit ?? (async () => ({ status: 'success' }) as LegResult)),
        isPending: false,
    };
}

const HUB: TransferAccountLegs = { isPending: false };

describe('runTransferLegs', () => {
    it('Tokens → X deposits the amount on X and hands its result back', async () => {
        const leg: LegResult = { status: 'success', successMessage: 'Deposited.' };
        const to = account(undefined, async () => leg);
        const outcome = await runTransferLegs({
            fromId: 'tokens',
            toId: 'predictions',
            from: HUB,
            to,
            amount: '5',
        });

        expect(outcome).toEqual({ kind: 'done', leg });
        expect(to.depositFromEoa).toHaveBeenCalledWith({ amount: '5' });
        expect(to.withdrawToEoa).not.toHaveBeenCalled();
    });

    it('X → Tokens withdraws X to the EOA', async () => {
        const from = account(async () => ({ status: 'delayed' }));
        const outcome = await runTransferLegs({
            fromId: 'perps',
            toId: 'tokens',
            from,
            to: HUB,
            amount: '5',
        });

        expect(outcome).toEqual({ kind: 'done', leg: { status: 'delayed' } });
        expect(from.withdrawToEoa).toHaveBeenCalledWith({ amount: '5' });
    });

    it('a failing hub leg resolves `failed` instead of rejecting', async () => {
        const error = new Error('nope');
        const from = account(async () => Promise.reject(error));
        await expect(
            runTransferLegs({ fromId: 'predictions', toId: 'tokens', from, to: HUB, amount: '5' }),
        ).resolves.toEqual({ kind: 'failed', error });
    });

    it('a composite withdraws to the destination funding token, then deposits it', async () => {
        const from = account();
        const to = account(undefined, async () => ({ status: 'success' }));
        const onLegADelivered = vi.fn();
        const outcome = await runTransferLegs({
            fromId: 'perps',
            toId: 'predictions',
            from,
            to,
            amount: '5',
            onLegADelivered,
        });

        expect(outcome).toEqual({ kind: 'done', leg: { status: 'success' } });
        expect(from.withdrawToEoa).toHaveBeenCalledWith({ amount: '5', destination: ARB_USDC });
        expect(to.depositFromEoa).toHaveBeenCalledWith({ amount: '5' });
        expect(from.withdrawToEoa.mock.invocationCallOrder[0]).toBeLessThan(
            onLegADelivered.mock.invocationCallOrder[0]!,
        );
        expect(onLegADelivered.mock.invocationCallOrder[0]).toBeLessThan(
            to.depositFromEoa.mock.invocationCallOrder[0]!,
        );
    });

    it("reads the destination's baseline before leg A and hands it to leg B", async () => {
        const from = account();
        const to = { ...account(), readDepositBaseline: vi.fn(async () => 7n) };
        await runTransferLegs({ fromId: 'predictions', toId: 'perps', from, to, amount: '5' });

        expect(to.readDepositBaseline.mock.invocationCallOrder[0]).toBeLessThan(
            from.withdrawToEoa.mock.invocationCallOrder[0]!,
        );
        expect(to.depositFromEoa).toHaveBeenCalledWith({ amount: '5', baseline: 7n });
    });

    it('stops before any leg when the baseline read fails', async () => {
        const error = new Error('rpc');
        const from = account();
        const to = { ...account(), readDepositBaseline: vi.fn(async () => Promise.reject(error)) };
        const outcome = await runTransferLegs({
            fromId: 'predictions',
            toId: 'perps',
            from,
            to,
            amount: '5',
        });

        // Without the baseline leg B could spend what the EOA already held: nothing is sent.
        expect(outcome).toEqual({ kind: 'not-started', error });
        expect(from.withdrawToEoa).not.toHaveBeenCalled();
        expect(to.depositFromEoa).not.toHaveBeenCalled();
    });

    it.each(['delayed', 'pending'] as const)('stops after a %s leg A', async (status) => {
        const from = account(async () => ({ status }));
        const to = account();
        const onLegADelivered = vi.fn();
        const outcome = await runTransferLegs({
            fromId: 'perps',
            toId: 'predictions',
            from,
            to,
            amount: '5',
            onLegADelivered,
        });

        expect(outcome).toEqual({ kind: 'stopped-after-a', leg: { status } });
        expect(onLegADelivered).not.toHaveBeenCalled();
        expect(to.depositFromEoa).not.toHaveBeenCalled();
    });

    it('reports a throwing leg A without running leg B', async () => {
        const error = new Error('withdraw failed');
        const to = account();
        const outcome = await runTransferLegs({
            fromId: 'predictions',
            toId: 'perps',
            from: account(async () => Promise.reject(error)),
            to,
            amount: '5',
        });

        expect(outcome).toEqual({ kind: 'a-failed', error });
        expect(to.depositFromEoa).not.toHaveBeenCalled();
    });

    it('reports a throwing leg B after leg A delivered', async () => {
        const error = new Error('deposit failed');
        const outcome = await runTransferLegs({
            fromId: 'predictions',
            toId: 'perps',
            from: account(),
            to: account(undefined, async () => Promise.reject(error)),
            amount: '5',
        });

        expect(outcome).toEqual({ kind: 'b-failed', error });
    });
});
