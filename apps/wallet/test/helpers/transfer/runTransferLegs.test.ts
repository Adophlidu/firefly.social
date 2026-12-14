import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS } from '#/constants/hyperliquid.js';
import { getDirectTransferLeg } from '#/helpers/transfer/accounts/registry.js';
import type { LegResult, TransferAccountLegs } from '#/helpers/transfer/accounts/types.js';
import { runTransferLegs } from '#/helpers/transfer/runTransferLegs.js';

vi.mock('#/helpers/transfer/accounts/registry.js', async (importOriginal) => {
    const actual = await importOriginal<typeof import('#/helpers/transfer/accounts/registry.js')>();
    return { ...actual, getDirectTransferLeg: vi.fn(actual.getDirectTransferLeg) };
});

const ARB_USDC = expect.objectContaining({ chainId: ARBITRUM_CHAIN_ID, address: ARBITRUM_USDC_ADDRESS });
const BSC_USDT = expect.objectContaining({
    chainId: 56,
    address: '0x55d398326f99059fF775485246999027B3197955',
    decimals: 18,
});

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

    it('a direct leg moves the amount in one hop and hands its result back', async () => {
        const leg: LegResult = { status: 'success', successMessage: 'Moved.' };
        const from = { ...account(), transferDirect: vi.fn(async () => leg) };
        const to = account();
        const outcome = await runTransferLegs({ fromId: 'perps', toId: 'predictions', from, to, amount: '5' });

        expect(outcome).toEqual({ kind: 'done', leg });
        expect(from.transferDirect).toHaveBeenCalledWith({ amount: '5', to: 'predictions' });
        expect(from.withdrawToEoa).not.toHaveBeenCalled();
        expect(to.depositFromEoa).not.toHaveBeenCalled();
    });

    it('a failing direct leg resolves `failed`, as does a source without the primitive', async () => {
        const error = new Error('nope');
        const from = { ...account(), transferDirect: vi.fn(async () => Promise.reject(error)) };
        await expect(
            runTransferLegs({ fromId: 'predictions', toId: 'perps', from, to: account(), amount: '5' }),
        ).resolves.toEqual({ kind: 'failed', error });

        const outcome = await runTransferLegs({
            fromId: 'predictions',
            toId: 'perps',
            from: account(),
            to: account(),
            amount: '5',
        });
        expect(outcome).toMatchObject({ kind: 'failed' });
    });

    // No pair runs through the EOA today (Predictions ↔ Perps went direct), so these switch the
    // direct route off to keep the composite machinery covered for the next account that needs it.
    describe('composite, with the direct route switched off', () => {
        beforeEach(() => {
            vi.mocked(getDirectTransferLeg).mockReturnValue(undefined);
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
});

describe('runTransferLegs — the Cards composites', () => {
    it.each(['perps', 'predictions'] as const)(
        'Cards → %s withdraws Arbitrum USDC from Cards, then deposits it',
        async (toId) => {
            const from = account(async () => ({ status: 'success', hash: '0xbsc', received: '4.95' }));
            const to = account();
            const outcome = await runTransferLegs({
                fromId: 'cards',
                toId,
                from,
                to,
                amount: '5',
            });

            expect(outcome).toEqual({ kind: 'done', leg: { status: 'success' } });
            expect(from.withdrawToEoa).toHaveBeenCalledWith({
                amount: '5',
                destination: ARB_USDC,
            });
            expect(to.depositFromEoa).toHaveBeenCalledWith({ amount: '5' });
        },
    );

    it.each(['perps', 'predictions'] as const)(
        '%s → Cards withdraws BSC USDT, then deposits it into Cards',
        async (fromId) => {
            const from = account(async () => ({ status: 'success', received: '4.9' }));
            const to = account();
            await runTransferLegs({ fromId, toId: 'cards', from, to, amount: '5' });

            expect(from.withdrawToEoa).toHaveBeenCalledWith({
                amount: '5',
                destination: BSC_USDT,
            });
            expect(to.depositFromEoa).toHaveBeenCalledWith({ amount: '5' });
        },
    );

    it('stops after a Cards leg A still pending at the deadline', async () => {
        const from = account(async () => ({ status: 'pending', hash: '0xbsc' }));
        const to = account();
        const outcome = await runTransferLegs({
            fromId: 'cards',
            toId: 'perps',
            from,
            to,
            amount: '5',
        });

        expect(outcome).toEqual({ kind: 'stopped-after-a', leg: { status: 'pending', hash: '0xbsc' } });
        expect(to.depositFromEoa).not.toHaveBeenCalled();
    });

    it('reports a failing Cards deposit after Perps delivered as b-failed', async () => {
        const error = new Error('no gas');
        const outcome = await runTransferLegs({
            fromId: 'perps',
            toId: 'cards',
            from: account(),
            to: account(undefined, async () => Promise.reject(error)),
            amount: '5',
        });

        expect(outcome).toEqual({ kind: 'b-failed', error });
    });
});
