import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useTokenBalanceForLoggedInLensProfile } from '#/hooks/useTokenBalanceForCurrentProfile.js';

const mocks = vi.hoisted(() => ({ fetchBalances: vi.fn() }));
vi.mock('@tanstack/react-query', () => ({ useQuery: (options: unknown) => options }));
vi.mock('#/hooks/useCurrentProfile.js', () => ({ useCurrentProfile: () => ({ profileId: 'account' }) }));
vi.mock('#/providers/lens/LensSessionClientHolder.js', () => ({ lensSessionClientHolder: { sessionClient: {} } }));
vi.mock('#/providers/lens/lensAccountReadApi.js', () => ({ fetchLensAccountBalances: mocks.fetchBalances }));

const native = '0x000000000000000000000000000000000000800A';
const token = '0x1234567890123456789012345678901234567890';

function queryBalance(address: string) {
    const options = useTokenBalanceForLoggedInLensProfile(address) as unknown as { queryFn: () => Promise<number> };
    return options.queryFn();
}

beforeEach(() => vi.resetAllMocks());

describe('Lens account token balance', () => {
    it('queries native currency separately and reads NativeAmount', async () => {
        mocks.fetchBalances.mockResolvedValue([{ __typename: 'NativeAmount', value: '2.5' }]);
        await expect(queryBalance(native)).resolves.toBe(2.5);
        expect(mocks.fetchBalances).toHaveBeenCalledWith([], true);
    });

    it('matches ERC-20 balances by address instead of response order', async () => {
        mocks.fetchBalances.mockResolvedValue([
            { __typename: 'NativeAmount', value: '99' },
            { __typename: 'Erc20Amount', asset: { contract: { address: token } }, value: '3.5' },
        ]);
        await expect(queryBalance(token)).resolves.toBe(3.5);
        expect(mocks.fetchBalances).toHaveBeenCalledWith([token], false);
    });

    it.each([
        [native, { __typename: 'NativeBalanceError', reason: 'RPC unavailable' }],
        [token, { __typename: 'Erc20BalanceError', token, reason: 'Could not get token name' }],
    ])('rejects balance errors for %s instead of reporting zero', async (address, error) => {
        mocks.fetchBalances.mockResolvedValue([error]);
        await expect(queryBalance(address)).rejects.toThrow(error.reason);
    });

    it('rejects a missing balance', async () => {
        mocks.fetchBalances.mockResolvedValue([]);
        await expect(queryBalance(native)).rejects.toThrow('No Lens balance returned');
    });

    it('preserves a successful zero balance', async () => {
        mocks.fetchBalances.mockResolvedValue([{ __typename: 'NativeAmount', value: '0' }]);
        await expect(queryBalance(native)).resolves.toBe(0);
    });
});
