import type { RenaissTransferStatusResponse } from '@dimensiondev/renaiss/types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { waitForRenaissTransferStatus } from '#/helpers/cards/waitForRenaissTransferStatus.js';
import { getRenaissDepositStatus, getRenaissWithdrawStatus } from '#/providers/renaiss/renaissApi.js';

vi.mock('#/providers/renaiss/renaissApi.js', () => ({
    getRenaissDepositStatus: vi.fn(),
    getRenaissWithdrawStatus: vi.fn(),
}));

const withdrawStatus = vi.mocked(getRenaissWithdrawStatus);
const depositStatus = vi.mocked(getRenaissDepositStatus);

function status(value: string, extra?: Partial<RenaissTransferStatusResponse>): RenaissTransferStatusResponse {
    return {
        hash: '0xhash',
        status: value,
        method: 'onchain',
        chainId: 56,
        destinationChainId: 56,
        destinationHash: null,
        error: null,
        ...extra,
    };
}

describe('waitForRenaissTransferStatus', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        withdrawStatus.mockReset();
        depositStatus.mockReset();
        vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('polls every 3 s until success', async () => {
        withdrawStatus
            .mockResolvedValueOnce(status('pending'))
            .mockRejectedValueOnce(new Error('flaky'))
            .mockResolvedValueOnce(status('success'));

        const result = waitForRenaissTransferStatus('withdraw', '0xhash');
        await vi.advanceTimersByTimeAsync(6_000);

        await expect(result).resolves.toMatchObject({ status: 'success' });
        expect(withdrawStatus).toHaveBeenCalledTimes(3);
        expect(withdrawStatus).toHaveBeenLastCalledWith('0xhash', undefined);
        expect(depositStatus).not.toHaveBeenCalled();
    });

    it('resolves a fail status with its error', async () => {
        depositStatus.mockResolvedValueOnce(status('fail', { error: 'reverted' }));

        await expect(waitForRenaissTransferStatus('deposit', '0xhash', { chainId: 56 })).resolves.toMatchObject({
            status: 'fail',
            error: 'reverted',
        });
        expect(depositStatus).toHaveBeenCalledWith('0xhash', 56);
    });

    it('resolves pending after the 5 minute deadline instead of failing', async () => {
        withdrawStatus.mockResolvedValue(status('pending'));

        const result = waitForRenaissTransferStatus('withdraw', '0xhash');
        await vi.advanceTimersByTimeAsync(5 * 60 * 1_000);

        await expect(result).resolves.toMatchObject({ hash: '0xhash', status: 'pending', error: null });
        // t = 0 s, 3 s, …, 300 s.
        expect(withdrawStatus).toHaveBeenCalledTimes(101);
    });

    it('with requireRelayDelivery, keeps polling an onchain success until Relay reports success', async () => {
        withdrawStatus
            .mockResolvedValueOnce(status('success'))
            .mockResolvedValueOnce(status('success', { method: 'relay', destinationHash: '0xarb' }));

        const result = waitForRenaissTransferStatus('withdraw', '0xhash', { requireRelayDelivery: true });
        await vi.advanceTimersByTimeAsync(3_000);

        await expect(result).resolves.toMatchObject({ status: 'success', method: 'relay', destinationHash: '0xarb' });
        expect(withdrawStatus).toHaveBeenCalledTimes(2);
    });

    it('with requireRelayDelivery, an onchain success until the deadline resolves pending', async () => {
        withdrawStatus.mockResolvedValue(status('success'));

        const result = waitForRenaissTransferStatus('withdraw', '0xhash', { requireRelayDelivery: true });
        await vi.advanceTimersByTimeAsync(5 * 60 * 1_000);

        await expect(result).resolves.toMatchObject({ status: 'pending' });
    });

    it('with requireRelayDelivery, a fail still settles at once', async () => {
        withdrawStatus.mockResolvedValueOnce(status('fail', { error: 'refunded' }));

        await expect(
            waitForRenaissTransferStatus('withdraw', '0xhash', { requireRelayDelivery: true }),
        ).resolves.toMatchObject({ status: 'fail', error: 'refunded' });
    });
});
