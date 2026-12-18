import { SupportedMethod } from '@dimensiondev/native-bridge';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { requestFireflyApi, requestNativeBridge, isEmbedded, nativeBridgeProvider } = vi.hoisted(() => ({
    requestFireflyApi: vi.fn(),
    requestNativeBridge: vi.fn(),
    isEmbedded: vi.fn(() => false),
    nativeBridgeProvider: { supported: false },
}));

vi.mock('#/app/wrapped-2026/campaign.js', () => ({
    campaign: { requestFireflyApi: (...args: unknown[]) => requestFireflyApi(...args) },
}));

vi.mock('@dimensiondev/campaign/bridge/isEmbedded', () => ({
    isEmbedded: () => isEmbedded(),
}));

vi.mock('@dimensiondev/campaign/bridge/requestNativeBridge', () => ({
    requestNativeBridge: (...args: unknown[]) => requestNativeBridge(...args),
}));

vi.mock('@dimensiondev/native-bridge', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@dimensiondev/native-bridge')>();
    return {
        ...actual,
        nativeBridgeProvider,
    };
});

const { fetchFriendsPage, readWebLoggedInAccounts } = await import('#/app/wrapped-2026/services/friends.js');

function createStorageMock() {
    const store = new Map<string, string>();
    return {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
            store.set(key, value);
        },
        removeItem: (key: string) => {
            store.delete(key);
        },
        clear: () => {
            store.clear();
        },
    };
}

function setProfileState(key: string, profile: { profileId: string; handle?: string } | null, session: string | null) {
    localStorage.setItem(
        key,
        JSON.stringify({
            state: {
                currentProfile: profile,
                currentProfileSession: session,
            },
            version: 1,
        }),
    );
}

describe('wrapped-2026 friends service (logged-in providers)', () => {
    const fetchMock = vi.fn();

    beforeEach(() => {
        requestFireflyApi.mockReset();
        requestNativeBridge.mockReset();
        isEmbedded.mockReset().mockReturnValue(false);
        nativeBridgeProvider.supported = false;
        fetchMock.mockReset();
        vi.stubGlobal('localStorage', createStorageMock());
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('web: reads only logged-in providers from persisted profile stores', () => {
        setProfileState('twitter-state', { profileId: '101', handle: 'alice_x' }, 'Twitter:token');
        setProfileState('farcaster-state', { profileId: '202', handle: 'alice_fc' }, 'Farcaster:token');
        setProfileState('lens-state', null, null);
        setProfileState('bsky-state', { profileId: 'did:plc:abc', handle: 'alice.bsky' }, null);

        expect(readWebLoggedInAccounts()).toEqual({
            twitter: '101',
            farcaster: '202',
        });
    });

    test('web: ignores internal managed ff-<uid> Lens handle in lens-state', () => {
        setProfileState('lens-state', { profileId: '0xinternal', handle: 'lens/ff-1234567890' }, 'Lens:token');

        expect(readWebLoggedInAccounts()).toEqual({});
    });

    test('web: fetches only X and Farcaster followings when logged into X and Farcaster', async () => {
        setProfileState('twitter-state', { profileId: '101' }, 'Twitter:token');
        setProfileState('farcaster-state', { profileId: '202' }, 'Farcaster:token');

        requestFireflyApi.mockImplementation(async (path: string) => {
            if (path === '/v1/twitter/followings') {
                return {
                    result: {
                        instructions: [
                            {
                                entries: [
                                    {
                                        content: {
                                            itemContent: {
                                                user_results: {
                                                    result: {
                                                        rest_id: 'x-1',
                                                        core: { screen_name: 'bob_x', name: 'Bob X' },
                                                    },
                                                },
                                            },
                                        },
                                    },
                                ],
                            },
                        ],
                    },
                };
            }
            if (path === '/v3/farcaster-hub/followings') {
                return {
                    items: [{ fid: 99, username: 'bob_fc', display_name: 'Bob FC' }],
                };
            }
            throw new Error(`Unexpected API call: ${path}`);
        });

        const page = await fetchFriendsPage(null);

        expect(page.friends).toEqual([
            { platform: 'twitter', id: 'x-1', handle: 'bob_x', name: 'Bob X', avatar: null },
            { platform: 'farcaster', id: '99', handle: 'bob_fc', name: 'Bob FC', avatar: null },
        ]);
        expect(requestFireflyApi).not.toHaveBeenCalledWith('/v2/accountConnection', expect.anything());
        expect(fetchMock).not.toHaveBeenCalled();
    });

    test('web: fetches only Lens followings when only Lens is logged in', async () => {
        setProfileState('lens-state', { profileId: '0xlens', handle: 'alice' }, 'Lens:token');

        fetchMock.mockResolvedValue({
            ok: true,
            json: async () => ({
                data: {
                    following: {
                        items: [
                            {
                                following: {
                                    address: '0xbob',
                                    username: { localName: 'bob_lens' },
                                    metadata: { name: 'Bob Lens', picture: null },
                                },
                            },
                        ],
                        pageInfo: { next: null },
                    },
                },
            }),
        });

        const page = await fetchFriendsPage(null);

        expect(page.friends).toEqual([
            { platform: 'lens', id: '0xbob', handle: 'bob_lens', name: 'Bob Lens', avatar: null },
        ]);
        expect(requestFireflyApi).not.toHaveBeenCalled();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.lens.xyz/graphql');
    });

    test('native: filters bound accounts by IS_PLATFORM_LOGIN', async () => {
        nativeBridgeProvider.supported = true;

        requestFireflyApi.mockImplementation(async (path: string) => {
            if (path === '/v2/accountConnection') {
                return {
                    twitter: { connected: [{ id: '101' }] },
                    lens: { connected: [{ lens: [{ id: '0xlens' }] }] },
                    farcaster: { connected: [{ fid: 202 }] },
                };
            }
            if (path === '/v1/twitter/followings') {
                return { result: { instructions: [] } };
            }
            if (path === '/v3/farcaster-hub/followings') {
                return { items: [{ fid: 77, username: 'carol_fc', display_name: 'Carol FC' }] };
            }
            throw new Error(`Unexpected API call: ${path}`);
        });

        requestNativeBridge.mockImplementation(async (method: SupportedMethod, params: { platform?: string }) => {
            if (method === SupportedMethod.GET_SUPPORTED_METHODS) {
                return [SupportedMethod.IS_PLATFORM_LOGIN];
            }
            if (method === SupportedMethod.IS_PLATFORM_LOGIN) {
                return params.platform === 'twitter' || params.platform === 'farcaster' ? 'true' : 'false';
            }
            return null;
        });

        const page = await fetchFriendsPage(null);

        expect(page.friends).toEqual([
            { platform: 'farcaster', id: '77', handle: 'carol_fc', name: 'Carol FC', avatar: null },
        ]);
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
