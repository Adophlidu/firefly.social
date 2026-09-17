import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    addLensPostBookmark,
    addLensPostReaction,
    undoLensPostBookmark,
    undoLensPostReaction,
} from '#/providers/lens/lensPostInteractionApi.js';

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

describe('lensPostInteractionApi', () => {
    it('adds and removes an upvote directly through Lens GraphQL', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({ data: { value: { __typename: 'AddReactionResponse', success: true } } })
            .mockResolvedValueOnce({ data: { value: { __typename: 'UndoReactionResponse', success: true } } });

        await addLensPostReaction('post/1');
        await undoLensPostReaction('post/1');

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
            ['FireflyLensAddReaction', { request: { post: 'post/1', reaction: 'UPVOTE' } }],
            ['FireflyLensUndoReaction', { request: { post: 'post/1', reaction: 'UPVOTE' } }],
        ]);
    });

    it('adds and removes a bookmark directly through Lens GraphQL', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({ data: { value: null } })
            .mockResolvedValueOnce({ data: { value: null } });

        await addLensPostBookmark('post/1');
        await undoLensPostBookmark('post/1');

        expect(getRequests().map(({ body }) => [body.operationName, body.variables])).toEqual([
            ['FireflyLensBookmarkPost', { request: { post: 'post/1' } }],
            ['FireflyLensUndoBookmarkPost', { request: { post: 'post/1' } }],
        ]);
    });

    it('forwards the abort signal to the GraphQL request', async () => {
        const controller = new AbortController();
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({
            data: { value: { __typename: 'AddReactionResponse', success: true } },
        });

        await addLensPostReaction('post-1', controller.signal);

        expect(getRequests()[0]?.init.signal).toBe(controller.signal);
    });

    it('surfaces reaction failure reasons', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({
            data: { value: { __typename: 'AddReactionFailure', reason: 'Reaction rejected' } },
        });

        await expect(addLensPostReaction('post-1')).rejects.toThrow('Reaction rejected');
    });

    it('rejects bookmark responses that do not confirm success', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({ data: { value: false } });

        await expect(addLensPostBookmark('post-1')).rejects.toThrow('Lens bookmark failed');
        await expect(undoLensPostBookmark('post-1')).rejects.toThrow('Lens unbookmark failed');
    });

    it('surfaces GraphQL errors', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({ errors: [{ message: 'Invalid post request' }] });

        await expect(addLensPostReaction('post-1')).rejects.toThrow('Invalid post request');
    });
});
