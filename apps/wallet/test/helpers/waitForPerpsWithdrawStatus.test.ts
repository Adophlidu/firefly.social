import { describe, expect, it, vi } from 'vitest';

import { PerpsWithdrawFailedError, waitForPerpsWithdrawStatus } from '#/helpers/waitForPerpsWithdrawStatus.js';
import type { PerpsWithdrawStatus } from '#/providers/types/Firefly.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: vi.fn(),
}));

const statuses = vi.mocked(getFireflyEndpoint);

function withStatus(status: PerpsWithdrawStatus['status'], extra?: Partial<PerpsWithdrawStatus>): PerpsWithdrawStatus {
    return { status, ...extra };
}

describe('waitForPerpsWithdrawStatus', () => {
    it('resolves once the bridge reports success', async () => {
        statuses.mockReturnValue({
            getPerpsWithdrawStatus: vi
                .fn()
                .mockResolvedValueOnce(withStatus('submitted'))
                .mockResolvedValueOnce(withStatus('success')),
        } as ReturnType<typeof getFireflyEndpoint>);

        await expect(waitForPerpsWithdrawStatus('0xreq')).resolves.toMatchObject({ status: 'success' });
    });

    it('resolves delayed withdrawals (funds late, not lost)', async () => {
        statuses.mockReturnValue({
            getPerpsWithdrawStatus: vi.fn().mockResolvedValue(withStatus('delayed')),
        } as ReturnType<typeof getFireflyEndpoint>);

        await expect(waitForPerpsWithdrawStatus('0xreq')).resolves.toMatchObject({ status: 'delayed' });
    });

    it('throws the backend reason on terminal failure', async () => {
        statuses.mockReturnValue({
            getPerpsWithdrawStatus: vi.fn().mockResolvedValue(withStatus('failure', { failReason: 'bridge down' })),
        } as ReturnType<typeof getFireflyEndpoint>);

        const error = await waitForPerpsWithdrawStatus('0xreq').catch((error: unknown) => error);
        expect(error).toBeInstanceOf(PerpsWithdrawFailedError);
        expect((error as PerpsWithdrawFailedError).message).toBe('bridge down');
    });

    it('prefers the refund reason over the generic fail reason', async () => {
        statuses.mockReturnValue({
            getPerpsWithdrawStatus: vi
                .fn()
                .mockResolvedValue(
                    withStatus('refund', { failReason: 'x', refundFailReason: 'refunded: stale quote' }),
                ),
        } as ReturnType<typeof getFireflyEndpoint>);

        await expect(waitForPerpsWithdrawStatus('0xreq')).rejects.toThrow('refunded: stale quote');
    });

    it('resolves a delayed withdraw the backend reports as pending', async () => {
        statuses.mockReturnValue({
            getPerpsWithdrawStatus: vi.fn().mockResolvedValue(withStatus('pending', { relayStatus: 'delayed' })),
        } as ReturnType<typeof getFireflyEndpoint>);

        await expect(waitForPerpsWithdrawStatus('0xreq')).resolves.toMatchObject({ relayStatus: 'delayed' });
    });

    it('throws on the backend fail status', async () => {
        statuses.mockReturnValue({
            getPerpsWithdrawStatus: vi
                .fn()
                .mockResolvedValue(withStatus('fail', { relayStatus: 'refund', refundFailReason: 'refunded' })),
        } as ReturnType<typeof getFireflyEndpoint>);

        await expect(waitForPerpsWithdrawStatus('0xreq')).rejects.toThrow('refunded');
    });
});
