import { afterEach, describe, expect, it, vi } from 'vitest';

import { AccountsOrderBy, PageSize } from '#/providers/lens/lensEnums.js';
import {
    fetchLensAccount,
    fetchLensAccounts,
    fetchLensAccountsBulk,
    fetchLensAccountWithStats,
} from '#/providers/lens/lensProfileApi.js';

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

function getRequest() {
    const [url, init] = mocks.fetchJson.mock.calls.at(-1) as [string, RequestInit];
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
    vi.clearAllMocks();
});

describe('lensProfileApi', () => {
    it('fetches an account by address directly from Lens', async () => {
        const account = { address: '0x1234' };
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ data: { account } });

        await expect(fetchLensAccount({ address: '0x1234' })).resolves.toBe(account);

        const { url, init, body } = getRequest();
        expect(url).toBe('https://api.lens.xyz/graphql');
        expect(init.method).toBe('POST');
        expect(init.headers).toBeUndefined();
        expect(body.operationName).toBe('FireflyLensAccount');
        expect(body.variables).toMatchObject({ request: { address: '0x1234' } });
        expect(body.query).toContain('fragment FireflyLensProfile on Account');
    });

    it('fetches non-empty account batches without a social-api hop', async () => {
        const accounts = [{ address: '0x1234' }, { address: '0x5678' }];
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({ data: { accountsBulk: accounts } });

        await expect(fetchLensAccountsBulk(['0x1234', '0x5678'])).resolves.toBe(accounts);

        const { url, init, body } = getRequest();
        expect(url).toBe('https://api.lens.xyz/graphql');
        expect(init.headers).toEqual({ 'X-Access-Token': 'lens-access-token' });
        expect(body.operationName).toBe('FireflyLensAccountsBulk');
        expect(body.variables).toMatchObject({ request: { addresses: ['0x1234', '0x5678'] } });
    });

    it('preserves search pagination and ordering variables', async () => {
        const page = { items: [{ address: '0x1234' }], pageInfo: { next: 'next-page' } };
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ data: { accounts: page } });

        await expect(
            fetchLensAccounts({
                cursor: 'current-page',
                pageSize: PageSize.Fifty,
                orderBy: AccountsOrderBy.BestMatch,
                filter: { searchBy: { localNameQuery: 'alice' } },
            }),
        ).resolves.toBe(page);

        const { body } = getRequest();
        expect(body.operationName).toBe('FireflyLensAccounts');
        expect(body.variables).toMatchObject({
            request: {
                cursor: 'current-page',
                pageSize: 'FIFTY',
                orderBy: 'BEST_MATCH',
                filter: { searchBy: { localNameQuery: 'alice' } },
            },
        });
    });

    it('fetches profile and graph stats in one direct request', async () => {
        const result = {
            account: { address: '0x1234' },
            accountStats: { graphFollowStats: { followers: 3, following: 4 } },
        };
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ data: result });

        await expect(fetchLensAccountWithStats({ address: '0x1234' }, { account: '0x1234' })).resolves.toBe(result);

        const { body } = getRequest();
        expect(body.operationName).toBe('FireflyLensAccountWithStats');
        expect(body.variables).toMatchObject({
            accountRequest: { address: '0x1234' },
            accountStatsRequest: { account: '0x1234' },
        });
    });

    it('refreshes once and retries an authenticated request', async () => {
        const account = { address: '0x1234' };
        mocks.getSessionFromStorage.mockReturnValue({ token: 'expired-token' });
        mocks.retryOnAutoRefreshError.mockResolvedValue({ accessToken: 'fresh-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({
                errors: [{ message: 'Expired', extensions: { code: 'UNAUTHENTICATED' } }],
            })
            .mockResolvedValueOnce({ data: { account } });

        await expect(fetchLensAccount({ address: '0x1234' })).resolves.toBe(account);

        expect(mocks.fetchJson).toHaveBeenCalledTimes(2);
        expect((mocks.fetchJson.mock.calls[0]?.[1] as RequestInit).headers).toEqual({
            'X-Access-Token': 'expired-token',
        });
        expect((mocks.fetchJson.mock.calls[1]?.[1] as RequestInit).headers).toEqual({
            'X-Access-Token': 'fresh-token',
        });
    });

    it('shares one refresh across concurrent authenticated requests', async () => {
        const account = { address: '0x1234' };
        mocks.getSessionFromStorage.mockReturnValue({ token: 'expired-token' });
        mocks.retryOnAutoRefreshError.mockResolvedValue({ accessToken: 'fresh-token' });
        mocks.fetchJson.mockImplementation((_url: string, init: RequestInit) => {
            if ((init.headers as Record<string, string>)['X-Access-Token'] === 'fresh-token') {
                return Promise.resolve({ data: { account } });
            }
            return Promise.resolve({ errors: [{ message: 'Expired', extensions: { code: 'UNAUTHENTICATED' } }] });
        });

        await expect(
            Promise.all([fetchLensAccount({ address: '0x1234' }), fetchLensAccount({ address: '0x5678' })]),
        ).resolves.toEqual([account, account]);

        expect(mocks.retryOnAutoRefreshError).toHaveBeenCalledTimes(1);
        expect(mocks.fetchJson).toHaveBeenCalledTimes(4);
    });

    it('surfaces the authentication error when refresh fails', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'expired-token' });
        mocks.retryOnAutoRefreshError.mockResolvedValue(null);
        mocks.fetchJson.mockResolvedValue({
            errors: [{ message: 'Expired', extensions: { code: 'UNAUTHENTICATED' } }],
        });

        await expect(fetchLensAccount({ address: '0x1234' })).rejects.toThrow('Expired');
        expect(mocks.fetchJson).toHaveBeenCalledTimes(1);
    });

    it('surfaces Lens GraphQL errors', async () => {
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ errors: [{ message: 'Invalid account request' }] });

        await expect(fetchLensAccount({ address: '0x1234' })).rejects.toThrow('Invalid account request');
    });
});
