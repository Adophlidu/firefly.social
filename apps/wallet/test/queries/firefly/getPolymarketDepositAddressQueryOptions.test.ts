import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FireflyApiError } from '@dimensiondev/utils/error';

import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';
import { getPolymarketDepositAddressQueryOptions } from '#/queries/firefly/getPolymarketDepositAddressQueryOptions.js';

vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: vi.fn(),
}));

const endpoint = vi.mocked(getFireflyEndpoint);

/** The endpoint instance the queryFn under test talked to (one call per test). */
function lastInstance() {
    return endpoint.mock.results.at(-1)?.value as {
        createPolymarketAccount: ReturnType<typeof vi.fn>;
        getPolymarketDepositAddress: ReturnType<typeof vi.fn>;
    };
}

function runQueryFn() {
    return getPolymarketDepositAddressQueryOptions().queryFn({ queryKey: ['polymarket-deposit-address'] });
}

describe('getPolymarketDepositAddressQueryOptions — missing-account self-heal (FW-8270)', () => {
    beforeEach(() => {
        endpoint.mockReset();
    });

    it('creates the Polymarket account and reads the address again on code 2606', async () => {
        const addresses = { evm: '0xevm', svm: '0xsvm' };
        endpoint.mockReturnValue({
            getPolymarketDepositAddress: vi
                .fn()
                .mockRejectedValueOnce(new FireflyApiError('Polymarket account not found', 2606))
                .mockResolvedValueOnce(addresses),
            createPolymarketAccount: vi.fn().mockResolvedValue({ address: '0xa', proxyAddress: '0xb' }),
        } as ReturnType<typeof getFireflyEndpoint>);

        await expect(runQueryFn()).resolves.toBe(addresses);
        expect(lastInstance().createPolymarketAccount).toHaveBeenCalledTimes(1);
        expect(lastInstance().getPolymarketDepositAddress).toHaveBeenCalledTimes(2);
    });

    it('rethrows any other error without creating an account', async () => {
        endpoint.mockReturnValue({
            getPolymarketDepositAddress: vi.fn().mockRejectedValue(new FireflyApiError('PIN code required', 2653)),
            createPolymarketAccount: vi.fn(),
        } as ReturnType<typeof getFireflyEndpoint>);

        await expect(runQueryFn()).rejects.toThrow('PIN code required');
        expect(lastInstance().createPolymarketAccount).not.toHaveBeenCalled();
        expect(lastInstance().getPolymarketDepositAddress).toHaveBeenCalledTimes(1);
    });

    it('propagates a failed account creation', async () => {
        endpoint.mockReturnValue({
            getPolymarketDepositAddress: vi
                .fn()
                .mockRejectedValue(new FireflyApiError('Polymarket account not found', 2606)),
            createPolymarketAccount: vi.fn().mockRejectedValue(new Error('create failed')),
        } as ReturnType<typeof getFireflyEndpoint>);

        await expect(runQueryFn()).rejects.toThrow('create failed');
    });
});
