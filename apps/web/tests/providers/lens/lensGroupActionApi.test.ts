import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    joinLensGroupDirect,
    leaveLensGroupDirect,
    requestLensGroupMembershipDirect,
} from '#/providers/lens/lensGroupActionApi.js';

const mocks = vi.hoisted(() => ({
    fetchJson: vi.fn(),
    getSessionFromStorage: vi.fn(),
    retryOnAutoRefreshError: vi.fn(),
    sendSelfFundedTransaction: vi.fn(),
    sendSponsoredTransaction: vi.fn(),
}));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: mocks.fetchJson }));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({ getSessionFromStorage: mocks.getSessionFromStorage }));
vi.mock('#/providers/lens/createLensSessionClient.js', () => ({
    retryOnAutoRefreshError: mocks.retryOnAutoRefreshError,
}));
vi.mock('#/providers/lens/sendSelfFundedTransaction.js', () => ({
    sendSelfFundedTransaction: mocks.sendSelfFundedTransaction,
}));
vi.mock('#/providers/lens/sendSponsoredTransaction.js', () => ({
    sendSponsoredTransaction: mocks.sendSponsoredTransaction,
}));

function getRequests() {
    return mocks.fetchJson.mock.calls.map((call) => {
        const [url, init] = call as [string, RequestInit];
        return {
            url,
            init,
            body: JSON.parse(String(init.body)) as {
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

describe('lensGroupActionApi', () => {
    it('executes join, leave, and membership request mutations directly', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({ data: { value: { __typename: 'JoinGroupResponse', hash: '0xjoin' } } })
            .mockResolvedValueOnce({ data: { value: { __typename: 'FinishedTransactionStatus' } } })
            .mockResolvedValueOnce({ data: { value: { __typename: 'LeaveGroupResponse', hash: '0xleave' } } })
            .mockResolvedValueOnce({ data: { value: { __typename: 'FinishedTransactionStatus' } } })
            .mockResolvedValueOnce({
                data: { value: { __typename: 'RequestGroupMembershipResponse', hash: '0xrequest' } },
            })
            .mockResolvedValueOnce({ data: { value: { __typename: 'FinishedTransactionStatus' } } });

        await joinLensGroupDirect('0x1234567890123456789012345678901234567890');
        await leaveLensGroupDirect('0x1234567890123456789012345678901234567890');
        await requestLensGroupMembershipDirect('0x1234567890123456789012345678901234567890');

        const requests = getRequests();
        expect(requests.map(({ url }) => url)).toEqual([
            'https://api.lens.xyz/graphql',
            'https://api.lens.xyz/graphql',
            'https://api.lens.xyz/graphql',
            'https://api.lens.xyz/graphql',
            'https://api.lens.xyz/graphql',
            'https://api.lens.xyz/graphql',
        ]);
        expect(requests.map(({ init }) => init.headers)).toEqual([
            { 'X-Access-Token': 'lens-access-token' },
            { 'X-Access-Token': 'lens-access-token' },
            { 'X-Access-Token': 'lens-access-token' },
            { 'X-Access-Token': 'lens-access-token' },
            { 'X-Access-Token': 'lens-access-token' },
            { 'X-Access-Token': 'lens-access-token' },
        ]);
        expect(requests.map(({ body }) => body.operationName)).toEqual([
            'FireflyLensJoinGroup',
            'FireflyLensTransactionStatus',
            'FireflyLensLeaveGroup',
            'FireflyLensTransactionStatus',
            'FireflyLensRequestGroupMembership',
            'FireflyLensTransactionStatus',
        ]);
        expect(requests[0]?.body.variables).toMatchObject({
            request: { group: '0x1234567890123456789012345678901234567890' },
        });
        expect(requests[0]?.body.query).toContain('joinGroup(request: $request)');
        expect(requests[2]?.body.query).toContain('leaveGroup(request: $request)');
        expect(requests[4]?.body.query).toContain('requestGroupMembership(request: $request)');
    });

    it('sends a self-funded transaction and waits for its status', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.sendSelfFundedTransaction.mockResolvedValue('0xsubmitted');
        mocks.fetchJson
            .mockResolvedValueOnce({
                data: {
                    value: {
                        __typename: 'SelfFundedTransactionRequest',
                        reason: 'fallback',
                        raw: {},
                    },
                },
            })
            .mockResolvedValueOnce({ data: { value: { __typename: 'FinishedTransactionStatus' } } });

        await joinLensGroupDirect('0x1234567890123456789012345678901234567890');

        expect(mocks.sendSelfFundedTransaction).toHaveBeenCalledWith({});
        expect(getRequests()[1]?.body.variables).toMatchObject({ request: { txHash: '0xsubmitted' } });
    });

    it('surfaces Lens group operation failures', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({
            data: { value: { __typename: 'GroupOperationValidationFailed', reason: 'Membership is restricted' } },
        });

        await expect(joinLensGroupDirect('0x1234567890123456789012345678901234567890')).rejects.toThrow(
            'Membership is restricted',
        );
    });
});
