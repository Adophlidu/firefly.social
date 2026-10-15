import { afterEach, describe, expect, it, vi } from 'vitest';

import { joinFireflyLensGroupDirect } from '#/providers/firefly-lens/fireflyLensGroupActionApi.js';

const mocks = vi.hoisted(() => ({
    handleOperationWithLensChain: vi.fn(),
    queryFireflyLensGraphQL: vi.fn(),
}));

vi.mock('#/providers/firefly-lens/fireflyLensGraphQL.js', () => ({
    queryFireflyLensGraphQL: mocks.queryFireflyLensGraphQL,
}));
vi.mock('#/providers/lens/handleOperationWithLensChain.js', () => ({
    handleOperationWithLensChain: mocks.handleOperationWithLensChain,
}));
vi.mock('#/providers/firefly-lens/LensSessionClientHolder.js', () => ({
    fireflyLensSessionClientHolder: { sessionClient: { name: 'firefly-session-client' } },
}));

function getRequest(call: unknown[]) {
    return call as [string, string, { request: Record<string, unknown> }, AbortSignal | undefined];
}

afterEach(() => {
    vi.clearAllMocks();
});

describe('Firefly Lens group actions', () => {
    it('joins a group through the Firefly Lens transport', async () => {
        mocks.queryFireflyLensGraphQL.mockResolvedValueOnce({
            value: { __typename: 'JoinGroupResponse', hash: '0xjoin' },
        });
        mocks.handleOperationWithLensChain.mockResolvedValue('0xjoin');

        await expect(joinFireflyLensGroupDirect('0x1234567890123456789012345678901234567890')).resolves.toBeUndefined();

        const [operationName, query, variables] = getRequest(mocks.queryFireflyLensGraphQL.mock.calls[0]);
        expect(operationName).toBe('FireflyLensJoinGroup');
        expect(query).toContain('joinGroup(request: $request)');
        expect(query).toContain('SponsoredTransactionRequest');
        expect(query).toContain('SelfFundedTransactionRequest');
        expect(variables).toEqual({
            request: { group: '0x1234567890123456789012345678901234567890' },
        });
        expect(mocks.handleOperationWithLensChain).toHaveBeenCalledWith(
            { __typename: 'JoinGroupResponse', hash: '0xjoin' },
            true,
            { name: 'firefly-session-client' },
        );
    });

    it('passes self-funded group operations to the wallet transaction handler', async () => {
        const raw = {
            __typename: 'Eip1559TransactionRequest',
            type: 'eip1559',
            from: '0xfrom',
            to: '0xto',
            nonce: '1',
            gasLimit: '2',
            maxPriorityFeePerGas: '3',
            maxFeePerGas: '4',
            data: '0xdata',
            value: '0',
            chainId: 37111,
        };
        mocks.queryFireflyLensGraphQL.mockResolvedValueOnce({
            value: {
                __typename: 'SelfFundedTransactionRequest',
                reason: 'Wallet signature required',
                selfFundedReason: 'Account is not sponsored',
                raw,
            },
        });

        await joinFireflyLensGroupDirect('0x1234567890123456789012345678901234567890');

        expect(mocks.handleOperationWithLensChain).toHaveBeenCalledWith(
            {
                __typename: 'SelfFundedTransactionRequest',
                reason: 'Wallet signature required',
                selfFundedReason: 'Account is not sponsored',
                raw,
            },
            true,
            { name: 'firefly-session-client' },
        );
    });
});
