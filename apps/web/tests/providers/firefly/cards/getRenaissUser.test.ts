import { FireflyApiError } from '@dimensiondev/utils/error';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getRenaissUser } from '#/providers/firefly/cards/getRenaissUser.js';

const mocks = vi.hoisted(() => ({
    network: { current: 'mainnet' as 'mainnet' | 'testnet' },
    renaissGet: vi.fn(),
    warn: vi.fn(),
}));

vi.mock('#/constants/cards.js', () => ({
    get RENAISS_NETWORK() {
        return mocks.network.current;
    },
}));
vi.mock('#/providers/firefly/cards/renaissRequest.js', () => ({ renaissGet: mocks.renaissGet }));
vi.mock('#/libs/Logger.js', () => ({ logger: { warn: mocks.warn } }));

beforeEach(() => {
    mocks.network.current = 'mainnet';
    mocks.renaissGet.mockReset();
    mocks.warn.mockReset();
});

describe('getRenaissUser', () => {
    test('returns the account', async () => {
        mocks.renaissGet.mockResolvedValue({ address: '0xabc', depositAddress: '0xsafe' });

        await expect(getRenaissUser('0xabc')).resolves.toMatchObject({ depositAddress: '0xsafe' });
        expect(mocks.renaissGet).toHaveBeenCalledWith('users/:address', { address: '0xabc' });
    });

    // Runs first among the 1000 cases: the warning is logged once per page load.
    test('treats code 1000 as no account on mainnet and logs it once', async () => {
        mocks.renaissGet.mockRejectedValue(new FireflyApiError('Unknown exception', 1000));

        await expect(getRenaissUser('0xabc')).resolves.toBeNull();
        await expect(getRenaissUser('0xdef')).resolves.toBeNull();
        expect(mocks.warn).toHaveBeenCalledTimes(1);
    });

    test('surfaces code 1000 on testnet', async () => {
        mocks.network.current = 'testnet';
        mocks.renaissGet.mockRejectedValue(new FireflyApiError('Unknown exception', 1000));

        await expect(getRenaissUser('0xabc')).rejects.toMatchObject({ code: 1000 });
        expect(mocks.warn).not.toHaveBeenCalled();
    });

    test('rethrows other codes on mainnet', async () => {
        mocks.renaissGet.mockRejectedValue(new FireflyApiError('invalid', 1001));

        await expect(getRenaissUser('0xabc')).rejects.toMatchObject({ code: 1001 });
    });
});
