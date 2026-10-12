import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    blockLensAccount,
    followLensAccount,
    muteLensAccount,
    reportLensAccount,
    unblockLensAccount,
    unfollowLensAccount,
    unmuteLensAccount,
} from '#/providers/lens/lensProfileActionApi.js';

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

function getRequests() {
    return mocks.fetchJson.mock.calls.map((call) => {
        const [url, init] = call as [string, RequestInit];
        return {
            url,
            init,
            body: JSON.parse(init.body as string) as {
                operationName: string;
                variables: Record<string, unknown>;
                query: string;
            },
        };
    });
}

afterEach(() => {
    vi.clearAllMocks();
});

describe('lensProfileActionApi', () => {
    it('follows and unfollows directly through Lens GraphQL', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({ data: { value: { __typename: 'FollowResponse' } } })
            .mockResolvedValueOnce({ data: { value: { __typename: 'UnfollowResponse' } } });

        await followLensAccount('0x1234');
        await unfollowLensAccount('0x1234');

        const requests = getRequests();
        expect(requests.map(({ url }) => url)).toEqual([
            'https://api.lens.xyz/graphql',
            'https://api.lens.xyz/graphql',
        ]);
        expect(requests.map(({ init }) => init.headers)).toEqual([
            { 'X-Access-Token': 'lens-access-token' },
            { 'X-Access-Token': 'lens-access-token' },
        ]);
        expect(requests.map(({ body }) => [body.operationName, body.variables])).toEqual([
            ['FireflyLensFollowAccount', { request: { account: '0x1234' } }],
            ['FireflyLensUnfollowAccount', { request: { account: '0x1234' } }],
        ]);
    });

    it('mutes, unmutes, and reports directly through Lens GraphQL', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({ data: { value: null } });

        await muteLensAccount('0x1234');
        await unmuteLensAccount('0x1234');
        await reportLensAccount('0x1234');

        expect(getRequests().map(({ body }) => [body.operationName, body.variables])).toEqual([
            ['FireflyLensMuteAccount', { request: { account: '0x1234' } }],
            ['FireflyLensUnmuteAccount', { request: { account: '0x1234' } }],
            ['FireflyLensReportAccount', { request: { account: '0x1234', reason: 'REPETITIVE_SPAM' } }],
        ]);
    });

    it('preserves idempotent follow and unfollow behavior', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({
                data: {
                    value: {
                        __typename: 'AccountFollowOperationValidationFailed',
                        reason: 'Account is already following target',
                    },
                },
            })
            .mockResolvedValueOnce({
                errors: [{ message: 'Account is not following target' }],
            });

        await expect(followLensAccount('0x1234')).resolves.toBeUndefined();
        await expect(unfollowLensAccount('0x1234')).resolves.toBeUndefined();
    });

    it('blocks and unblocks directly through Lens GraphQL', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({ data: { value: { __typename: 'AccountBlockedResponse', hash: '0xblock' } } })
            .mockResolvedValueOnce({
                data: { value: { __typename: 'AccountUnblockedResponse', hash: '0xunblock' } },
            });

        await blockLensAccount('0x1234');
        await unblockLensAccount('0x1234');

        expect(getRequests().map(({ body }) => [body.operationName, body.variables])).toEqual([
            ['FireflyLensBlockAccount', { request: { account: '0x1234' } }],
            ['FireflyLensUnblockAccount', { request: { account: '0x1234' } }],
        ]);
        expect(getRequests().map(({ body }) => body.query)).toEqual([
            expect.stringContaining('mutation FireflyLensBlockAccount($request: BlockRequest!)'),
            expect.stringContaining('mutation FireflyLensUnblockAccount($request: UnblockRequest!)'),
        ]);
    });

    it('preserves idempotent block and unblock behavior', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({ errors: [{ message: 'Account is already blocked' }] })
            .mockResolvedValueOnce({ errors: [{ message: 'Account has not blocked target' }] });

        await expect(blockLensAccount('0x1234')).resolves.toBeUndefined();
        await expect(unblockLensAccount('0x1234')).resolves.toBeUndefined();
    });

    it('surfaces follow validation failures and transaction fallbacks', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({
                data: {
                    value: {
                        __typename: 'AccountFollowOperationValidationFailed',
                        reason: 'Follow rule rejected',
                    },
                },
            })
            .mockResolvedValueOnce({
                data: {
                    value: {
                        __typename: 'SelfFundedTransactionRequest',
                        reason: 'Self-funded transaction required',
                    },
                },
            });

        await expect(followLensAccount('0x1234')).rejects.toThrow('Follow rule rejected');
        await expect(unfollowLensAccount('0x1234')).rejects.toThrow('Self-funded transaction required');
    });

    it('surfaces block transaction failures', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({
            data: { value: { __typename: 'TransactionWillFail', reason: 'Block transaction rejected' } },
        });

        await expect(blockLensAccount('0x1234')).rejects.toThrow('Block transaction rejected');
    });

    it('rejects non-void profile action responses', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({ data: { value: false } });

        await expect(muteLensAccount('0x1234')).rejects.toThrow('Lens FireflyLensMuteAccount failed');
        await expect(unmuteLensAccount('0x1234')).rejects.toThrow('Lens FireflyLensUnmuteAccount failed');
        await expect(reportLensAccount('0x1234')).rejects.toThrow('Lens FireflyLensReportAccount failed');
    });
});
