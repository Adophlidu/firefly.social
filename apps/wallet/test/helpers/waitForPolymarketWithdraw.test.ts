import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { waitForPolymarketWithdraw } from '#/helpers/waitForPolymarketWithdraw.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: vi.fn(),
}));

type Status = Awaited<ReturnType<ReturnType<typeof getFireflyEndpoint>['getPolymarketWithdrawStatus']>>;

function mockStatuses(...statuses: Array<Status['status'] | 'unknown'>) {
    const getPolymarketWithdrawStatus = vi.fn();
    for (const status of statuses) getPolymarketWithdrawStatus.mockResolvedValueOnce({ hash: '0xhash', status });
    vi.mocked(getFireflyEndpoint).mockReturnValue({ getPolymarketWithdrawStatus } as unknown as ReturnType<
        typeof getFireflyEndpoint
    >);
    return getPolymarketWithdrawStatus;
}

async function settle<T>(promise: Promise<T>) {
    const outcome = promise.then(
        (value) => ({ value }),
        (error: unknown) => ({ error }),
    );
    await vi.runAllTimersAsync();
    return outcome;
}

describe('waitForPolymarketWithdraw', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('keeps polling through pending, delayed and unknown statuses, then returns the success status', async () => {
        const poll = mockStatuses('pending', 'delayed', 'unknown', 'success');

        const outcome = await settle(waitForPolymarketWithdraw('0xhash', true, true));

        expect(outcome).toEqual({ value: { hash: '0xhash', status: 'success' } });
        expect(poll).toHaveBeenCalledTimes(4);
        expect(poll).toHaveBeenCalledWith('0xhash', true, true);
    });

    it('throws on fail', async () => {
        mockStatuses('pending', 'fail');

        const outcome = await settle(waitForPolymarketWithdraw('0xhash', true, false));

        expect(outcome).toMatchObject({ error: new Error('Polymarket withdraw failed') });
    });

    it('throws on refund instead of polling until the timeout', async () => {
        const poll = mockStatuses('refund');

        const outcome = await settle(waitForPolymarketWithdraw('0xhash', true, true));

        expect(outcome).toMatchObject({ error: new Error('Polymarket withdraw was refunded') });
        expect(poll).toHaveBeenCalledTimes(1);
    });
});
