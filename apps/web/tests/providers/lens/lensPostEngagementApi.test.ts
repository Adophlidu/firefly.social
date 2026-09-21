import { afterEach, describe, expect, it, vi } from 'vitest';

import { PageSize, PostReactionType } from '#/providers/lens/lensEnums.js';
import { fetchLensPostReactions, fetchLensWhoReferencedPost } from '#/providers/lens/lensPostEngagementApi.js';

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

describe('lensPostEngagementApi', () => {
    it('fetches upvote reactors directly through Lens GraphQL', async () => {
        const page = { items: [{ account: { address: '0x1234' } }], pageInfo: { next: 'next-page' } };
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({ data: { postReactions: page } });

        await expect(
            fetchLensPostReactions({
                cursor: 'current-page',
                pageSize: PageSize.Fifty,
                post: 'post-1',
                filter: { anyOf: [PostReactionType.Upvote] },
            }),
        ).resolves.toBe(page);

        const [{ url, init, body }] = getRequests();
        expect(url).toBe('https://api.lens.xyz/graphql');
        expect(init.headers).toEqual({ 'X-Access-Token': 'lens-access-token' });
        expect(body.operationName).toBe('FireflyLensPostReactions');
        expect(body.variables).toMatchObject({
            request: {
                cursor: 'current-page',
                pageSize: 'FIFTY',
                post: 'post-1',
                filter: { anyOf: [PostReactionType.Upvote] },
            },
        });
    });

    it('fetches repost reactors directly through Lens GraphQL', async () => {
        const page = { items: [{ address: '0x1234' }], pageInfo: { next: null } };
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ data: { whoReferencedPost: page } });

        await expect(
            fetchLensWhoReferencedPost({
                pageSize: PageSize.Fifty,
                post: 'post-1',
                referenceTypes: ['REPOST_OF'],
            }),
        ).resolves.toBe(page);

        const [{ url, init, body }] = getRequests();
        expect(url).toBe('https://api.lens.xyz/graphql');
        expect(init.headers).toBeUndefined();
        expect(body.operationName).toBe('FireflyLensWhoReferencedPost');
        expect(body.variables).toMatchObject({
            request: {
                pageSize: 'FIFTY',
                post: 'post-1',
                referenceTypes: ['REPOST_OF'],
            },
        });
    });

    it('surfaces GraphQL failures', async () => {
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ errors: [{ message: 'Invalid post request' }] });

        await expect(
            fetchLensPostReactions({
                pageSize: PageSize.Fifty,
                post: 'post-1',
                filter: { anyOf: [PostReactionType.Upvote] },
            }),
        ).rejects.toThrow('Invalid post request');
    });
});
