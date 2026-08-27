import { NextRequest } from 'next/server.js';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { fetchJson, getPostByShortId, getTruthSocialPostById, getWalletProfileByAddressOrEns } = vi.hoisted(() => ({
    fetchJson: vi.fn(),
    getPostByShortId: vi.fn(),
    getTruthSocialPostById: vi.fn(),
    getWalletProfileByAddressOrEns: vi.fn(),
}));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson }));
vi.mock('#/providers/firefly/farcaster-hub-v3/getPostByShortId.js', () => ({ getPostByShortId }));
vi.mock('#/providers/firefly/endpoint/getTruthSocialPostById.js', () => ({ getTruthSocialPostById }));
vi.mock('#/providers/firefly/endpoint/getWalletProfileByAddressOrEns.js', () => ({
    getWalletProfileByAddressOrEns,
}));

import { POST } from '#/app/api/rpc-firefly/route.js';

function createRequest(method: string, params: Record<string, unknown>, authorization?: string) {
    return new NextRequest('https://firefly.social/api/rpc-firefly', {
        method: 'POST',
        body: JSON.stringify({ method, params }),
        headers: authorization ? { Authorization: authorization } : undefined,
    });
}

describe('rpc-firefly request auth', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        fetchJson.mockImplementation(async (_url, init) => ({
            authorization: new Headers(init?.headers).get('Authorization'),
        }));
        getTruthSocialPostById.mockImplementation((_truthId, fetcher) =>
            fetcher.fetch('https://api.firefly.land/truth'),
        );
        getPostByShortId.mockImplementation((_shortId, _handle, _profileId, fetcher) =>
            fetcher.fetch('https://api.firefly.land/post'),
        );
        getWalletProfileByAddressOrEns.mockImplementation((_address, isAuthRequired, fetcher) =>
            fetcher.fetch('https://api.firefly.land/wallet', undefined, { withSession: isAuthRequired }),
        );
    });

    test('keeps simultaneous bearer requests isolated', async () => {
        let releaseTokenA!: () => void;
        const tokenABarrier = new Promise<void>((resolve) => {
            releaseTokenA = resolve;
        });
        fetchJson.mockImplementation(async (_url, init) => {
            const authorization = new Headers(init?.headers).get('Authorization');
            if (authorization === 'Bearer token-a') await tokenABarrier;
            return { authorization };
        });

        const requestA = POST(createRequest('getTruthSocialPostById', { truthId: 'a' }, 'Bearer token-a'));
        await vi.waitFor(() => expect(fetchJson).toHaveBeenCalledOnce());
        const responseB = await POST(createRequest('getTruthSocialPostById', { truthId: 'b' }, 'Bearer token-b'));
        releaseTokenA();
        const responseA = await requestA;

        expect(JSON.stringify(await responseA.json())).toContain('Bearer token-a');
        expect(JSON.stringify(await responseB.json())).toContain('Bearer token-b');
    });

    test('passes the request fetcher through every RPC adapter', async () => {
        await POST(createRequest('getPostByShortId', { shortId: '1', handle: 'alice' }, 'Bearer token-a'));
        await POST(createRequest('getTruthSocialPostById', { truthId: '1' }, 'Bearer token-a'));
        await POST(
            createRequest(
                'getWalletProfileByAddressOrEns',
                { addressOrEns: '0x1', isAuthRequired: true },
                'Bearer token-a',
            ),
        );

        expect(getPostByShortId.mock.calls[0]?.[3]).toHaveProperty('fetch');
        expect(getTruthSocialPostById.mock.calls[0]?.[1]).toHaveProperty('fetch');
        expect(getWalletProfileByAddressOrEns.mock.calls[0]?.[2]).toHaveProperty('fetch');
    });

    test('keeps an explicitly public wallet lookup anonymous', async () => {
        const response = await POST(
            createRequest(
                'getWalletProfileByAddressOrEns',
                { addressOrEns: '0x1', isAuthRequired: false },
                'Bearer token-a',
            ),
        );

        expect(JSON.stringify(await response.json())).toContain('"authorization":null');
    });

    test('returns 401 when a wallet lookup requires a missing bearer', async () => {
        const response = await POST(
            createRequest('getWalletProfileByAddressOrEns', { addressOrEns: '0x1', isAuthRequired: true }),
        );

        expect(response.status).toBe(401);
        expect(fetchJson).not.toHaveBeenCalled();
    });

    test.each(['Basic token-a', 'token-a', 'Bearer ', 'Bearer token a'])(
        'rejects malformed Authorization: %s',
        async (authorization) => {
            const response = await POST(createRequest('getTruthSocialPostById', { truthId: 'a' }, authorization));

            expect(response.status).toBe(400);
            expect(getTruthSocialPostById).not.toHaveBeenCalled();
        },
    );
});
