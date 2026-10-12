import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    MainContentFocus,
    PageSize,
    PostReferenceType,
    PostType,
    PostVisibilityFilter,
    ReferenceRelevancyFilter,
    TimelineEventItemType,
} from '#/providers/lens/lensEnums.js';
import {
    fetchLensPost,
    fetchLensPostBookmarks,
    fetchLensPostReferences,
    fetchLensPosts,
    fetchLensTimeline,
} from '#/providers/lens/lensPostQueryApi.js';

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

describe('lensPostQueryApi', () => {
    it('fetches an individual post directly through Lens GraphQL', async () => {
        const post = { id: 'post-1' };
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({ data: { value: post } });

        await expect(fetchLensPost({ post: 'post-1' })).resolves.toBe(post);

        const [{ url, init, body }] = getRequests();
        expect(url).toBe('https://api.lens.xyz/graphql');
        expect(init.method).toBe('POST');
        expect(init.headers).toEqual({ 'X-Access-Token': 'lens-access-token' });
        expect(body.operationName).toBe('FireflyLensPost');
        expect(body.variables).toMatchObject({ request: { post: 'post-1' } });
        expect(body.query).toContain('fragment FireflyLensAnyPost on AnyPost');
    });

    it('preserves post pagination and filters', async () => {
        const page = { items: [{ id: 'post-1' }], pageInfo: { next: 'next-page' } };
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ data: { posts: page } });

        await expect(
            fetchLensPosts({
                cursor: 'current-page',
                pageSize: PageSize.Fifty,
                filter: {
                    authors: ['0x1234567890123456789012345678901234567890'],
                    accountScore: { atLeast: 9000 },
                    collectedBy: { account: '0x1234567890123456789012345678901234567890' },
                    metadata: { mainContentFocus: [MainContentFocus.Image] },
                    postTypes: [PostType.Root, PostType.Comment],
                    searchQuery: 'lens',
                },
            }),
        ).resolves.toBe(page);

        const [{ url, init, body }] = getRequests();
        expect(url).toBe('https://api.lens.xyz/graphql');
        expect(init.headers).toBeUndefined();
        expect(body.operationName).toBe('FireflyLensPosts');
        expect(body.variables).toMatchObject({
            request: {
                cursor: 'current-page',
                pageSize: 'FIFTY',
                filter: {
                    authors: ['0x1234567890123456789012345678901234567890'],
                    collectedBy: { account: '0x1234567890123456789012345678901234567890' },
                    metadata: { mainContentFocus: ['IMAGE'] },
                    postTypes: ['ROOT', 'COMMENT'],
                    searchQuery: 'lens',
                    accountScore: { atLeast: 9000 },
                },
            },
        });
    });

    it('supports transaction hash post lookups', async () => {
        const post = { id: 'post-1' };
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ data: { value: post } });

        await expect(fetchLensPost({ txHash: '0xtransaction' })).resolves.toBe(post);

        const [{ body }] = getRequests();
        expect(body.variables).toMatchObject({ request: { txHash: '0xtransaction' } });
    });

    it('can omit the stored session for public post queries', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'stored-token' });
        mocks.fetchJson.mockResolvedValue({ data: { posts: { items: [], pageInfo: { next: null } } } });

        await fetchLensPosts(
            {
                pageSize: PageSize.Ten,
                filter: { postTypes: [PostType.Root] },
            },
            undefined,
            false,
        );

        const [{ init }] = getRequests();
        expect(init.headers).toBeUndefined();
        expect(mocks.getSessionFromStorage).not.toHaveBeenCalled();
    });

    it('fetches account timeline items directly through Lens GraphQL', async () => {
        const page = { items: [], pageInfo: { next: null } };
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({ data: { value: page } });

        await expect(
            fetchLensTimeline({
                account: '0x1234567890123456789012345678901234567890',
                cursor: 'current-page',
                filter: {
                    eventType: [TimelineEventItemType.Post, TimelineEventItemType.Quote, TimelineEventItemType.Repost],
                },
            }),
        ).resolves.toBe(page);

        const [{ url, init, body }] = getRequests();
        expect(url).toBe('https://api.lens.xyz/graphql');
        expect(init.headers).toEqual({ 'X-Access-Token': 'lens-access-token' });
        expect(body.operationName).toBe('FireflyLensTimeline');
        expect(body.variables).toMatchObject({
            request: {
                account: '0x1234567890123456789012345678901234567890',
                cursor: 'current-page',
                filter: { eventType: ['POST', 'QUOTE', 'REPOST'] },
            },
        });
        expect(body.query).toContain('timeline(request: $request)');
        expect(body.query).toContain('primary {\n                    ...FireflyLensPost\n                }');
        expect(body.query).toContain('comments {\n                    ...FireflyLensPost\n                }');
        expect(body.query).not.toContain('fragment FireflyLensAnyPost on AnyPost');
    });

    it('fetches bookmarked posts directly through Lens GraphQL', async () => {
        const page = { items: [{ id: 'post-1' }], pageInfo: { next: null } };
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({ data: { postBookmarks: page } });

        await expect(fetchLensPostBookmarks({ cursor: 'current-page', pageSize: PageSize.Fifty })).resolves.toBe(page);

        const [{ url, init, body }] = getRequests();
        expect(url).toBe('https://api.lens.xyz/graphql');
        expect(init.headers).toEqual({ 'X-Access-Token': 'lens-access-token' });
        expect(body.operationName).toBe('FireflyLensPostBookmarks');
        expect(body.variables).toMatchObject({
            request: { cursor: 'current-page', pageSize: 'FIFTY' },
        });
    });

    it('fetches post comments with reference filters', async () => {
        const page = { items: [], pageInfo: { next: null } };
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ data: { postReferences: page } });

        await expect(
            fetchLensPostReferences({
                pageSize: PageSize.Fifty,
                referencedPost: 'post-1',
                referenceTypes: [PostReferenceType.CommentOn],
                relevancyFilter: ReferenceRelevancyFilter.Relevant,
                visibilityFilter: PostVisibilityFilter.Visible,
            }),
        ).resolves.toBe(page);

        const [{ body }] = getRequests();
        expect(body.operationName).toBe('FireflyLensPostReferences');
        expect(body.variables).toMatchObject({
            request: {
                pageSize: 'FIFTY',
                referencedPost: 'post-1',
                referenceTypes: ['COMMENT_ON'],
                relevancyFilter: 'RELEVANT',
                visibilityFilter: 'VISIBLE',
            },
        });
    });

    it('refreshes once and retries with the new Lens session token', async () => {
        const post = { id: 'post-1' };
        mocks.getSessionFromStorage.mockReturnValue({ token: 'expired-token' });
        mocks.retryOnAutoRefreshError.mockResolvedValue({ accessToken: 'fresh-token' });
        mocks.fetchJson
            .mockResolvedValueOnce({ errors: [{ message: 'Expired', extensions: { code: 'UNAUTHENTICATED' } }] })
            .mockResolvedValueOnce({ data: { value: post } });

        await expect(fetchLensPost({ post: 'post-1' })).resolves.toBe(post);

        expect(mocks.fetchJson).toHaveBeenCalledTimes(2);
        expect((mocks.fetchJson.mock.calls[0]?.[1] as RequestInit).headers).toEqual({
            'X-Access-Token': 'expired-token',
        });
        expect((mocks.fetchJson.mock.calls[1]?.[1] as RequestInit).headers).toEqual({
            'X-Access-Token': 'fresh-token',
        });
    });

    it('surfaces Lens GraphQL failures', async () => {
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ errors: [{ message: 'Invalid post request' }] });

        await expect(fetchLensPost({ post: 'post-1' })).rejects.toThrow('Invalid post request');
    });
});
