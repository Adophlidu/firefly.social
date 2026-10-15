import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchLensAccountBalances, fetchLensLastLoggedInAccount } from '#/providers/lens/lensAccountReadApi.js';

const mocks = vi.hoisted(() => ({
    fetchJson: vi.fn(),
    getSessionFromStorage: vi.fn(),
    retryOnAutoRefreshError: vi.fn(),
}));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: mocks.fetchJson }));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({ getSessionFromStorage: mocks.getSessionFromStorage }));
vi.mock('#/providers/lens/createLensSessionClient.js', () => ({
    retryOnAutoRefreshError: mocks.retryOnAutoRefreshError,
}));

const address = '0x1234567890123456789012345678901234567890';

function getRequest(index = 0) {
    const [url, init] = mocks.fetchJson.mock.calls[index] as [string, RequestInit];
    return {
        url,
        init,
        body: JSON.parse(init.body as string) as {
            operationName: string;
            variables: Record<string, unknown>;
            query: string;
        },
    };
}

afterEach(() => {
    vi.resetAllMocks();
});

describe('lensAccountReadApi', () => {
    it('looks up the last account publicly even when another Lens account is logged in', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'other-account-token' });
        mocks.fetchJson.mockResolvedValue({ data: { value: { address } } });

        await expect(fetchLensLastLoggedInAccount(address)).resolves.toEqual({ address });

        const request = getRequest();
        expect(request.url).toBe('https://api.lens.xyz/graphql');
        expect(request.init.headers).toBeUndefined();
        expect(mocks.getSessionFromStorage).not.toHaveBeenCalled();
        expect(request.body.operationName).toBe('FireflyLensLastLoggedInAccount');
        expect(request.body.variables).toEqual({ request: { address } });
        expect(request.body.query).toContain('value: lastLoggedInAccount(request: $request)');
    });

    it('preserves a missing last logged-in account', async () => {
        mocks.fetchJson.mockResolvedValue({ data: { value: null } });
        await expect(fetchLensLastLoggedInAccount(address)).resolves.toBeNull();
    });

    it('reads balances for the current session and preserves every balance result kind', async () => {
        const balances = [
            { __typename: 'Erc20Amount', value: '12.5' },
            { __typename: 'NativeAmount', value: '0.5' },
            { __typename: 'Erc20BalanceError', reason: 'Unsupported token', token: address },
            { __typename: 'NativeBalanceError', reason: 'Unavailable' },
        ];
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({ data: { value: balances } });

        await expect(fetchLensAccountBalances([address])).resolves.toEqual(balances);

        const request = getRequest();
        expect(request.init.headers).toEqual({ 'X-Access-Token': 'lens-access-token' });
        expect(request.body.operationName).toBe('FireflyLensAccountBalances');
        expect(request.body.variables).toEqual({ request: { tokens: [address], includeNative: false } });
        for (const result of balances) {
            expect(request.body.query).toContain(`... on ${result.__typename}`);
        }
        expect(request.body.query).toContain('__typename');
    });

    it('requests native balances without treating the native currency as ERC-20', async () => {
        mocks.fetchJson.mockResolvedValue({ data: { value: [{ __typename: 'NativeAmount', value: '1.25' }] } });
        await expect(fetchLensAccountBalances([], true)).resolves.toEqual([
            { __typename: 'NativeAmount', value: '1.25' },
        ]);
        expect(getRequest().body.variables).toEqual({ request: { tokens: [], includeNative: true } });
    });

    it('refreshes an expired balance session and retries with the new token', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'expired-token' });
        mocks.retryOnAutoRefreshError.mockResolvedValue({ accessToken: 'renewed-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({ errors: [{ message: 'Expired', extensions: { code: 'UNAUTHENTICATED' } }] })
            .mockResolvedValueOnce({ data: { value: [{ __typename: 'Erc20Amount', value: '3' }] } });

        await expect(fetchLensAccountBalances([address])).resolves.toEqual([{ __typename: 'Erc20Amount', value: '3' }]);
        expect(mocks.retryOnAutoRefreshError).toHaveBeenCalledOnce();
        expect(getRequest(1).init.headers).toEqual({ 'X-Access-Token': 'renewed-token' });
    });

    it('propagates GraphQL failures for the existing caller error handling', async () => {
        mocks.fetchJson.mockResolvedValue({ errors: [{ message: 'Invalid request' }] });
        await expect(fetchLensAccountBalances([address])).rejects.toThrow('Invalid request');
        await expect(fetchLensLastLoggedInAccount(address)).rejects.toThrow('Invalid request');
    });
});
