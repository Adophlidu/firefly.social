import { afterEach, describe, expect, it, vi } from 'vitest';

import { AccountsOrderBy, ManagedAccountsVisibility, PageSize } from '#/providers/lens/lensEnums.js';
import {
    fetchLensAccount,
    fetchLensAccountRecommendations,
    fetchLensAccounts,
    fetchLensAccountsAvailable,
    fetchLensAccountsBulk,
    fetchLensAccountsByUsernames,
    fetchLensAccountWithStats,
    fetchLensFollowers,
    fetchLensFollowersYouKnow,
    fetchLensFollowing,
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

    it('resolves usernames publicly even when a Lens session exists', async () => {
        const accounts = [{ address: '0x1234', username: { localName: 'alice', value: 'lens/alice' } }];
        mocks.getSessionFromStorage.mockReturnValue({ token: 'private-token' });
        mocks.fetchJson.mockResolvedValue({ data: { accountsBulk: accounts } });

        await expect(
            fetchLensAccountsByUsernames({ usernames: [{ localName: 'alice' }] }, undefined, { withSession: false }),
        ).resolves.toBe(accounts);

        const { init, body } = getRequest();
        expect(init.headers).toBeUndefined();
        expect(mocks.getSessionFromStorage).not.toHaveBeenCalled();
        expect(body.variables).toMatchObject({ request: { usernames: [{ localName: 'alice' }] } });
        expect(body.query).not.toContain('autoResolve');
    });

    it('refreshes an authenticated username lookup and retains mute operations', async () => {
        const accounts = [{ address: '0x1234', operations: { isMutedByMe: true } }];
        mocks.getSessionFromStorage.mockReturnValue({ token: 'expired-token' });
        mocks.retryOnAutoRefreshError.mockResolvedValue({ accessToken: 'refreshed-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({ errors: [{ message: 'Expired', extensions: { code: 'UNAUTHENTICATED' } }] })
            .mockResolvedValueOnce({ data: { accountsBulk: accounts } });

        await expect(fetchLensAccountsByUsernames({ usernames: [{ localName: 'alice' }] })).resolves.toBe(accounts);

        expect(mocks.fetchJson).toHaveBeenCalledTimes(2);
        expect(getRequest().init.headers).toEqual({ 'X-Access-Token': 'refreshed-token' });
        expect(getRequest().body.query).toContain('isMutedByMe');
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

    it('fetches followers and following with direct Lens requests', async () => {
        const followers = { items: [{ follower: { address: '0x1234' } }], pageInfo: { next: 'followers-next' } };
        const following = { items: [{ following: { address: '0x5678' } }], pageInfo: { next: 'following-next' } };
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValueOnce({ data: { followers } }).mockResolvedValueOnce({ data: { following } });

        await expect(
            fetchLensFollowers({ account: '0x1234', pageSize: PageSize.Fifty, cursor: 'followers-cursor' }),
        ).resolves.toBe(followers);
        expect(getRequest().body).toMatchObject({
            operationName: 'FireflyLensFollowers',
            variables: {
                request: { account: '0x1234', pageSize: 'FIFTY', cursor: 'followers-cursor' },
            },
        });

        await expect(fetchLensFollowing({ account: '0x1234', pageSize: PageSize.Fifty })).resolves.toBe(following);
        expect(getRequest().body).toMatchObject({
            operationName: 'FireflyLensFollowing',
            variables: { request: { account: '0x1234', pageSize: 'FIFTY' } },
        });
    });

    it('fetches mutual followers and recommendations with their resolver variables', async () => {
        const mutual = { items: [{ follower: { address: '0x1234' } }], pageInfo: { next: null } };
        const recommendations = { items: [{ address: '0x5678' }], pageInfo: { next: null } };
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({ data: { followersYouKnow: mutual } })
            .mockResolvedValueOnce({ data: { mlAccountRecommendations: recommendations } });

        await expect(
            fetchLensFollowersYouKnow({
                observer: '0x1111',
                target: '0x2222',
                pageSize: PageSize.Fifty,
            }),
        ).resolves.toBe(mutual);
        expect(getRequest().body).toMatchObject({
            operationName: 'FireflyLensFollowersYouKnow',
            variables: { request: { observer: '0x1111', target: '0x2222', pageSize: 'FIFTY' } },
        });
        expect(getRequest().init.headers).toEqual({ 'X-Access-Token': 'lens-access-token' });

        await expect(fetchLensAccountRecommendations({ account: '0x1111', pageSize: PageSize.Fifty })).resolves.toBe(
            recommendations,
        );
        expect(getRequest().body.operationName).toBe('FireflyLensAccountRecommendations');
        expect(getRequest().body.variables).toMatchObject({
            request: { account: '0x1111', pageSize: 'FIFTY' },
        });
    });

    it('fetches managed and owned accounts with direct inline fragments', async () => {
        const accounts = {
            items: [{ __typename: 'AccountManaged', account: { address: '0x1234' } }],
            pageInfo: { next: null },
        };
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ data: { accountsAvailable: accounts } });

        await expect(
            fetchLensAccountsAvailable({
                managedBy: '0xabcd',
                includeOwned: true,
                hiddenFilter: ManagedAccountsVisibility.All,
                pageSize: PageSize.Fifty,
            }),
        ).resolves.toBe(accounts);

        const { body } = getRequest();
        expect(body.operationName).toBe('FireflyLensAccountsAvailable');
        expect(body.variables).toMatchObject({
            request: {
                managedBy: '0xabcd',
                includeOwned: true,
                hiddenFilter: ManagedAccountsVisibility.All,
                pageSize: 'FIFTY',
            },
        });
        expect(body.query).toContain('... on AccountManaged');
        expect(body.query).toContain('... on AccountOwned');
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
