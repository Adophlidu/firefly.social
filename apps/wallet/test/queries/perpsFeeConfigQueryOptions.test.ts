import { beforeEach, describe, expect, it, vi } from 'vitest';

import { perpsFeeConfigQueryOptions } from '#/queries/perpsFeeConfigQueryOptions.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: vi.fn(),
}));

const endpoint = vi.mocked(getFireflyEndpoint);

function mockPerpsConfig(getPerpsConfig: ReturnType<typeof vi.fn>) {
    endpoint.mockReturnValue({ getPerpsConfig } as unknown as ReturnType<typeof getFireflyEndpoint>);
}

function runQueryFn() {
    const options = perpsFeeConfigQueryOptions();
    return options.queryFn!({ queryKey: options.queryKey } as Parameters<NonNullable<typeof options.queryFn>>[0]);
}

const FALLBACK = {
    builder: { address: '0x0dc7de089e145ecd11f2388efac04ce54d5b054e', fee: 50 },
    referralCode: 'FIREFLYAPP',
};

describe('perpsFeeConfigQueryOptions', () => {
    beforeEach(() => {
        endpoint.mockReset();
    });

    it('uses the backend config', async () => {
        mockPerpsConfig(
            vi.fn().mockResolvedValue({
                builderCode: '0x2222222222222222222222222222222222222222',
                rate: 30,
                referralCode: 'REMOTE',
            }),
        );

        await expect(runQueryFn()).resolves.toEqual({
            builder: { address: '0x2222222222222222222222222222222222222222', fee: 30 },
            referralCode: 'REMOTE',
        });
    });

    it('asks with a timeout so a slow backend cannot hold the Perps guard', async () => {
        const getPerpsConfig = vi.fn().mockResolvedValue({ builderCode: '', rate: 0, referralCode: '' });
        mockPerpsConfig(getPerpsConfig);

        await runQueryFn();

        expect(getPerpsConfig).toHaveBeenCalledWith(expect.any(AbortSignal));
    });

    it('falls back when the backend has nothing configured', async () => {
        mockPerpsConfig(vi.fn().mockResolvedValue({ builderCode: '', rate: 0, referralCode: '' }));

        await expect(runQueryFn()).resolves.toEqual(FALLBACK);
    });

    it('falls back when the request fails', async () => {
        mockPerpsConfig(vi.fn().mockRejectedValue(new Error('Cannot GET /v1/perps/config')));

        await expect(runQueryFn()).resolves.toEqual(FALLBACK);
    });

    it('falls back when the endpoint throws synchronously', async () => {
        mockPerpsConfig(
            vi.fn(() => {
                throw new TypeError('endpoint unavailable');
            }),
        );

        await expect(runQueryFn()).resolves.toEqual(FALLBACK);
    });
});
