import { afterEach, describe, expect, it, vi } from 'vitest';

import { loadFireflyLinkDisplay } from '#/fireflyLinkFetch.js';

function stubResponse(body: unknown) {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => Response.json(body));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
}

function requestedUrl(fetchMock: ReturnType<typeof stubResponse>): URL {
    return new URL(String(fetchMock.mock.calls[0]?.[0]));
}

function requestedGraphQL(fetchMock: ReturnType<typeof stubResponse>): { query: string; variables: unknown } {
    return JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('loadFireflyLinkDisplay: X', () => {
    it('reads a profile from Nitter and proxies the avatar', async () => {
        const fetchMock = stubResponse({
            data: {
                user: {
                    username: 'elonmusk',
                    fullname: 'Elon Musk',
                    userPic: 'https://pbs.twimg.com/profile_images/1/a.jpg',
                },
            },
        });

        await expect(loadFireflyLinkDisplay({ kind: 'profile', source: 'x', handle: 'ElonMusk' })).resolves.toEqual({
            primary: 'Elon Musk',
            secondary: '@elonmusk',
            image: 'https://nitter.r2d2.to/pic/profile_images%2F1%2Fa.jpg',
        });
        expect(requestedUrl(fetchMock).pathname).toBe('/api/elonmusk/profile');
    });

    it('reads a post author and text from Nitter', async () => {
        const fetchMock = stubResponse({
            data: {
                tweet: {
                    available: true,
                    text: 'Hello world',
                    user: { username: 'cz_binance', fullname: 'CZ', userPic: 'pbs.twimg.com/profile_images/2/b.png' },
                },
            },
        });

        await expect(loadFireflyLinkDisplay({ kind: 'post', source: 'x', id: '1900000000000000001' })).resolves.toEqual(
            {
                primary: 'CZ',
                secondary: 'Hello world',
                image: 'https://nitter.r2d2.to/pic/profile_images%2F2%2Fb.png',
            },
        );
        expect(requestedUrl(fetchMock).pathname).toBe('/api/web/status/1900000000000000001');
    });

    it('returns null for an unavailable post', async () => {
        stubResponse({ data: { tweet: { available: false, user: { fullname: 'Gone' } } } });
        await expect(
            loadFireflyLinkDisplay({ kind: 'post', source: 'x', id: '1900000000000000002' }),
        ).resolves.toBeNull();
    });
});

describe('loadFireflyLinkDisplay: Lens', () => {
    it('reads a profile by username and resolves a lens:// picture', async () => {
        const fetchMock = stubResponse({
            data: {
                account: {
                    address: '0x1111111111111111111111111111111111111111',
                    username: { localName: 'stani' },
                    metadata: { name: 'Stani', picture: 'lens://abc' },
                },
            },
        });

        await expect(loadFireflyLinkDisplay({ kind: 'profile', source: 'lens', handle: 'stani' })).resolves.toEqual({
            primary: 'Stani',
            secondary: '@stani',
            image: 'https://api.grove.storage/abc',
        });
        expect(requestedGraphQL(fetchMock).variables).toEqual({ request: { username: { localName: 'stani' } } });
    });

    it('looks a profile up by address when the handle is one', async () => {
        const address = '0x2222222222222222222222222222222222222222';
        const fetchMock = stubResponse({ data: { account: { address, metadata: null } } });

        await expect(loadFireflyLinkDisplay({ kind: 'profile', source: 'lens', handle: address })).resolves.toEqual({
            primary: '0x2222…2222',
            secondary: undefined,
            image: undefined,
        });
        expect(requestedGraphQL(fetchMock).variables).toEqual({ request: { address } });
    });

    it('reads a post author and content', async () => {
        stubResponse({
            data: {
                post: {
                    author: { username: { localName: 'lens' }, metadata: { picture: 'ipfs://Qmabc' } },
                    metadata: { content: 'gm  lens' },
                },
            },
        });

        await expect(loadFireflyLinkDisplay({ kind: 'post', source: 'lens', id: 'post-1' })).resolves.toEqual({
            primary: 'lens',
            secondary: 'gm lens',
            image: 'https://gw.ipfs-lens.dev/ipfs/Qmabc',
        });
    });

    it('reads a group name and icon', async () => {
        stubResponse({ data: { group: { metadata: { name: 'Builders', icon: 'https://example.com/i.png' } } } });

        await expect(loadFireflyLinkDisplay({ kind: 'club', source: 'lens', id: '0xgroup' })).resolves.toEqual({
            primary: 'Builders',
            image: 'https://example.com/i.png',
        });
    });

    it('returns null when GraphQL reports an error', async () => {
        stubResponse({ data: null, errors: [{ message: 'not found' }] });
        await expect(loadFireflyLinkDisplay({ kind: 'club', source: 'lens', id: '0xmissing' })).resolves.toBeNull();
    });
});
