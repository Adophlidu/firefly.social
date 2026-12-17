import { Source } from '@dimensiondev/enums';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createDummyChannel } from '#/helpers/createDummyChannel.js';
import { createDummyPost } from '#/helpers/createDummyPost.js';
import {
    actLensPostDirect,
    commentLensPostDirect,
    deleteLensPostDirect,
    publishLensPostDirect,
    quoteLensPostDirect,
    reportLensPostDirect,
    repostLensPostDirect,
    undoRepostLensPostDirect,
} from '#/providers/lens/lensPostActionApi.js';
import { quoteLensPost } from '#/providers/lens/quoteLensPost.js';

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

function mockCreatedPost(postId: string) {
    mocks.fetchJson
        .mockResolvedValueOnce({ data: { value: { __typename: 'PostResponse', hash: '0xtx' } } })
        .mockResolvedValueOnce({ data: { value: { __typename: 'Post', id: postId } } });
}

afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
});

describe('quoteLensPost', () => {
    const club = createDummyChannel(Source.Lens, '0x2222222222222222222222222222222222222222');
    const feedId = '0x3333333333333333333333333333333333333333';
    const draft = createDummyPost(Source.Lens, 'lens://quote');

    it('sends the club feed address directly when quoting a club post', async () => {
        mockCreatedPost('quote-1');
        await quoteLensPost('post-1', { ...draft, channel: { ...club, feedId } });

        expect(getRequests()[0].body).toMatchObject({
            operationName: 'FireflyLensCreatePost',
            variables: { request: { contentUri: 'lens://quote', quoteOf: { post: 'post-1' }, feed: feedId } },
        });
    });

    it('looks up the feed for a restored draft containing only a club address', async () => {
        mocks.fetchJson.mockResolvedValueOnce({ data: { group: { feed: { address: feedId } } } });
        mockCreatedPost('quote-1');
        await quoteLensPost('post-1', { ...draft, channel: club });

        const [lookup, create] = getRequests();
        expect(lookup.body.variables).toMatchObject({ groupRequest: { group: club.id } });
        expect(create.body.variables).toMatchObject({ request: { feed: feedId } });
    });

    it('stops before publishing when the club has no feed', async () => {
        mocks.fetchJson.mockResolvedValueOnce({ data: { group: { feed: null } } });
        await expect(quoteLensPost('post-1', { ...draft, channel: club })).rejects.toThrow('Lens club feed not found');
        expect(getRequests().map(({ body }) => body.operationName)).toEqual(['FireflyLensGroupWithStats']);
    });

    it('omits the feed for a quote outside a club', async () => {
        mockCreatedPost('quote-1');
        await quoteLensPost('post-1', draft);

        expect(getRequests()[0].body.variables).toEqual({
            request: { contentUri: 'lens://quote', quoteOf: { post: 'post-1' } },
        });
    });
});

describe('lensPostActionApi', () => {
    it('executes a simple collect action directly and waits for the transaction', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token', profileId: '0xauthor' });
        mocks.fetchJson
            .mockResolvedValueOnce({ data: { value: { __typename: 'ExecutePostActionResponse', hash: '0xaction' } } })
            .mockResolvedValueOnce({ data: { value: { __typename: 'FinishedTransactionStatus' } } });

        await expect(actLensPostDirect('post-1')).resolves.toBeUndefined();

        expect(getRequests().map(({ body }) => [body.operationName, body.variables])).toEqual([
            [
                'FireflyLensExecutePostAction',
                { request: { post: 'post-1', action: { simpleCollect: { selected: true } } } },
            ],
            ['FireflyLensTransactionStatus', { request: { txHash: '0xaction' } }],
        ]);
    });

    it('publishes directly and resolves the created post id from its transaction', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token', profileId: '0xauthor' });
        mockCreatedPost('post-1');

        await expect(
            publishLensPostDirect(
                'lens://metadata',
                { required: [{ followersOnlyRule: { repliesRestricted: true } }] },
                '0xfeed',
            ),
        ).resolves.toEqual({ postId: 'post-1' });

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
            [
                'FireflyLensCreatePost',
                {
                    request: {
                        contentUri: 'lens://metadata',
                        feed: '0xfeed',
                        rules: { required: [{ followersOnlyRule: { repliesRestricted: true } }] },
                    },
                },
            ],
            ['FireflyLensPostByTransaction', { request: { txHash: '0xtx' } }],
        ]);
    });

    it('creates comments and quotes with the existing metadata URI', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token', profileId: '0xauthor' });
        mockCreatedPost('comment-1');
        mockCreatedPost('quote-1');

        await expect(commentLensPostDirect('post-1', 'lens://comment', '0xfeed')).resolves.toEqual({
            postId: 'comment-1',
        });
        await expect(
            quoteLensPostDirect(
                'post-1',
                'lens://quote',
                { required: [{ followersOnlyRule: { repliesRestricted: true } }] },
                '0xfeed',
            ),
        ).resolves.toEqual({ postId: 'quote-1' });

        const createRequests = getRequests().filter(({ body }) => body.operationName === 'FireflyLensCreatePost');
        expect(createRequests.map(({ body }) => body.variables)).toEqual([
            {
                request: {
                    contentUri: 'lens://comment',
                    commentOn: { post: 'post-1' },
                    feed: '0xfeed',
                },
            },
            {
                request: {
                    contentUri: 'lens://quote',
                    quoteOf: { post: 'post-1' },
                    feed: '0xfeed',
                    rules: { required: [{ followersOnlyRule: { repliesRestricted: true } }] },
                },
            },
        ]);
    });

    it('creates a repost and returns its indexed post id', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token', profileId: '0xauthor' });
        mockCreatedPost('repost-1');

        await expect(repostLensPostDirect('post-1')).resolves.toBe('repost-1');

        expect(getRequests().map(({ body }) => [body.operationName, body.variables])).toEqual([
            ['FireflyLensCreateRepost', { request: { post: 'post-1' } }],
            ['FireflyLensPostByTransaction', { request: { txHash: '0xtx' } }],
        ]);
    });

    it('retries while the created post is not indexed', async () => {
        vi.useFakeTimers();
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token', profileId: '0xauthor' });
        mocks.fetchJson
            .mockResolvedValueOnce({ data: { value: { __typename: 'PostResponse', hash: '0xtx' } } })
            .mockResolvedValueOnce({ data: { value: null } })
            .mockResolvedValueOnce({ data: { value: { __typename: 'Post', id: 'post-1' } } });

        const result = publishLensPostDirect('lens://metadata');
        await vi.advanceTimersByTimeAsync(2_000);

        await expect(result).resolves.toEqual({ postId: 'post-1' });
        expect(mocks.fetchJson).toHaveBeenCalledTimes(3);
    });

    it('finds and deletes the current account repost', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token', profileId: '0xAuThOr' });
        mocks.fetchJson
            .mockResolvedValueOnce({
                data: {
                    value: {
                        items: [
                            { __typename: 'Repost', id: 'repost-other', author: { address: '0xother' } },
                            { __typename: 'Repost', id: 'repost-own', author: { address: '0xauthor' } },
                        ],
                    },
                },
            })
            .mockResolvedValueOnce({
                data: { value: { __typename: 'DeletePostResponse', hash: '0xdelete' } },
            });

        await expect(undoRepostLensPostDirect('post-1')).resolves.toBeUndefined();

        expect(getRequests().map(({ body }) => [body.operationName, body.variables])).toEqual([
            ['FireflyLensRepostReferences', { request: { referencedPost: 'post-1', referenceTypes: ['REPOST_OF'] } }],
            ['FireflyLensDeletePost', { request: { post: 'repost-own' } }],
        ]);
    });

    it('deletes a post directly through Lens GraphQL', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token', profileId: '0xauthor' });
        mocks.fetchJson.mockResolvedValue({
            data: { value: { __typename: 'DeletePostResponse', hash: '0xdelete' } },
        });

        await expect(deleteLensPostDirect('post-1')).resolves.toBeUndefined();

        expect(getRequests().map(({ body }) => [body.operationName, body.variables])).toEqual([
            ['FireflyLensDeletePost', { request: { post: 'post-1' } }],
        ]);
    });

    it('reports a post directly through Lens GraphQL', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token', profileId: '0xauthor' });
        mocks.fetchJson.mockResolvedValue({ data: { value: null } });

        await expect(reportLensPostDirect('post-1')).resolves.toBeUndefined();

        expect(getRequests().map(({ body }) => [body.operationName, body.variables])).toEqual([
            ['FireflyLensReportPost', { request: { post: 'post-1', reason: 'SCAM' } }],
        ]);
    });

    it('rejects failed delete and report operations', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token', profileId: '0xauthor' });
        mocks.fetchJson
            .mockResolvedValueOnce({
                data: { value: { __typename: 'TransactionWillFail', reason: 'Delete transaction rejected' } },
            })
            .mockResolvedValueOnce({ data: { value: false } });

        await expect(deleteLensPostDirect('post-1')).rejects.toThrow('Delete transaction rejected');
        await expect(reportLensPostDirect('post-1')).rejects.toThrow('Lens report post failed');
    });

    it('surfaces validation and transaction fallback failures', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token', profileId: '0xauthor' });
        mocks.fetchJson
            .mockResolvedValueOnce({
                data: { value: { __typename: 'PostOperationValidationFailed', reason: 'Posting is restricted' } },
            })
            .mockResolvedValueOnce({
                data: { value: { __typename: 'SelfFundedTransactionRequest', reason: 'Wallet signature required' } },
            });

        await expect(publishLensPostDirect('lens://metadata')).rejects.toThrow('Posting is restricted');
        await expect(repostLensPostDirect('post-1')).rejects.toThrow('Wallet signature required');
    });

    it('does not delete a repost belonging to another account', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token', profileId: '0xauthor' });
        mocks.fetchJson.mockResolvedValue({
            data: {
                value: {
                    items: [{ __typename: 'Repost', id: 'repost-other', author: { address: '0xother' } }],
                },
            },
        });

        await expect(undoRepostLensPostDirect('post-1')).rejects.toThrow(
            'Lens repost not found for the current account',
        );
        expect(mocks.fetchJson).toHaveBeenCalledTimes(1);
    });
});
