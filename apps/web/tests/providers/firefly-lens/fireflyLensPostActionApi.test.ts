import { afterEach, describe, expect, it, vi } from 'vitest';

import { PostRuleUnsatisfiedReason } from '@lens-protocol/client';

import {
    commentFireflyLensPostDirect,
    publishFireflyLensPostDirect,
} from '#/providers/firefly-lens/fireflyLensPostActionApi.js';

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

describe('Firefly Lens post actions', () => {
    it('publishes and indexes a post through the Firefly Lens transport', async () => {
        mocks.queryFireflyLensGraphQL
            .mockResolvedValueOnce({ value: { __typename: 'PostResponse', hash: '0xpost' } })
            .mockResolvedValueOnce({ value: { __typename: 'Post', id: 'post-1' } });
        mocks.handleOperationWithLensChain.mockResolvedValue('0xpost');

        await expect(
            publishFireflyLensPostDirect(
                'lens://metadata',
                { required: [{ followersOnlyRule: { repliesRestricted: true } }] },
                '0xfeed',
            ),
        ).resolves.toEqual({ postId: 'post-1' });

        const [operationName, query, variables] = getRequest(mocks.queryFireflyLensGraphQL.mock.calls[0]);
        expect(operationName).toBe('FireflyLensCreatePost');
        expect(variables).toEqual({
            request: {
                contentUri: 'lens://metadata',
                feed: '0xfeed',
                rules: { required: [{ followersOnlyRule: { repliesRestricted: true } }] },
            },
        });
        expect(query).toContain('SponsoredTransactionRequest');
        expect(query).toContain('sponsoredReason');
        expect(query).toContain('SelfFundedTransactionRequest');
        expect(query).toContain('selfFundedReason');
        expect(query).toContain('paymasterInput');
        expect(mocks.handleOperationWithLensChain).toHaveBeenCalledWith(
            { __typename: 'PostResponse', hash: '0xpost' },
            true,
            { name: 'firefly-session-client' },
        );

        const [indexOperationName, indexQuery, indexVariables] = getRequest(
            mocks.queryFireflyLensGraphQL.mock.calls[1],
        );
        expect(indexOperationName).toBe('FireflyLensPostByTransaction');
        expect(indexQuery).toContain('query FireflyLensPostByTransaction');
        expect(indexVariables).toEqual({ request: { txHash: '0xpost' } });
    });

    it('creates a comment with the existing content URI and feed', async () => {
        mocks.queryFireflyLensGraphQL
            .mockResolvedValueOnce({ value: { __typename: 'PostResponse', hash: '0xcomment' } })
            .mockResolvedValueOnce({ value: { __typename: 'Post', id: 'comment-1' } });
        mocks.handleOperationWithLensChain.mockResolvedValue('0xcomment');

        await expect(commentFireflyLensPostDirect('post-1', 'lens://comment', '0xfeed')).resolves.toEqual({
            postId: 'comment-1',
        });

        expect(getRequest(mocks.queryFireflyLensGraphQL.mock.calls[0])[2]).toEqual({
            request: {
                contentUri: 'lens://comment',
                commentOn: { post: 'post-1' },
                feed: '0xfeed',
            },
        });
    });

    it('preserves the club gate error for post validation failures', async () => {
        mocks.queryFireflyLensGraphQL.mockResolvedValueOnce({
            value: {
                __typename: 'PostOperationValidationFailed',
                reason: 'Membership required',
                unsatisfiedRules: {
                    required: [
                        {
                            reason: PostRuleUnsatisfiedReason.FeedGroupGatedNotAMember,
                            config: [{ __typename: 'AddressKeyValue', key: 'group', address: '0xclub' }],
                        },
                    ],
                    anyOf: [],
                },
            },
        });

        await expect(publishFireflyLensPostDirect('lens://metadata')).rejects.toMatchObject({
            name: 'LensClubGatedError',
            clubAddress: '0xclub',
        });
        expect(mocks.handleOperationWithLensChain).not.toHaveBeenCalled();
    });
});
