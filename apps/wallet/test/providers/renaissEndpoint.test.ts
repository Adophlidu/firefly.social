import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getRenaissOwnedCards, submitRenaissWithdraw } from '#/providers/renaiss/renaissApi.js';
import { RenaissApiError, renaissGet, renaissPost } from '#/providers/renaiss/renaissEndpoint.js';

vi.mock('#/store/fireflySession.js', async () => {
    const { atom } = await import('jotai');
    return { fireflySessionTokenAtom: atom<string | null>('session-token') };
});

const fetchMock = vi.fn<typeof fetch>();

function lastRequest() {
    const [input, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit];
    return { url: new URL(input), init, headers: (init.headers ?? {}) as Record<string, string> };
}

describe('renaissEndpoint', () => {
    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('GETs /v1/renaiss/<path> with the query, the network and no token on public routes', async () => {
        fetchMock.mockResolvedValueOnce(Response.json({ code: 0, data: { ok: true } }));

        await expect(renaissGet('wallet/funding', { walletAddress: '0xsafe', limit: undefined })).resolves.toEqual({
            ok: true,
        });

        const { url, init, headers } = lastRequest();
        expect(url.pathname).toBe('/v1/renaiss/wallet/funding');
        expect(Object.fromEntries(url.searchParams)).toEqual({ walletAddress: '0xsafe', network: 'mainnet' });
        expect(init.method).toBe('GET');
        expect(headers.Authorization).toBeUndefined();
    });

    it('fills :path segments and sends the session token on JWT routes', async () => {
        fetchMock.mockResolvedValueOnce(Response.json({ code: 0, data: { collection: [{ tokenId: '1' }] } }));

        await expect(getRenaissOwnedCards('0xSafe', { limit: 20, offset: 40 })).resolves.toMatchObject({
            cards: [{ tokenId: '1' }],
        });
        expect(lastRequest().url.pathname).toBe('/v1/renaiss/users/0xSafe/cards');
        expect(Object.fromEntries(lastRequest().url.searchParams)).toEqual({
            limit: '20',
            offset: '40',
            network: 'mainnet',
        });

        fetchMock.mockResolvedValueOnce(Response.json({ code: 0, data: { ready: true } }));
        await renaissGet('account', undefined, { auth: true });
        expect(lastRequest().headers.Authorization).toBe('Bearer session-token');
    });

    it('POSTs JSON with the network merged into the body and the token by default', async () => {
        fetchMock.mockResolvedValueOnce(Response.json({ code: 0, data: { hash: '0xhash' } }));

        await expect(submitRenaissWithdraw({ amount: '1000', toAddress: '0xme' })).resolves.toEqual({
            hash: '0xhash',
        });

        const { url, init, headers } = lastRequest();
        expect(url.pathname).toBe('/v1/renaiss/wallet/withdraw');
        expect(url.search).toBe('');
        expect(init.method).toBe('POST');
        expect(JSON.parse(init.body as string)).toEqual({ amount: '1000', toAddress: '0xme', network: 'mainnet' });
        expect(headers['Content-Type']).toBe('application/json');
        expect(headers.Authorization).toBe('Bearer session-token');
    });

    it('throws RenaissApiError with the Firefly code and the upstream data.code from an error envelope', async () => {
        fetchMock.mockResolvedValueOnce(
            Response.json(
                {
                    code: 2700,
                    error: ['Account creation in progress'],
                    data: { code: 'RATE_LIMITED', message: 'slow down', path: '/x' },
                },
                { status: 429 },
            ),
        );

        const error = await renaissPost('createAccount').catch((caught: unknown) => caught);
        expect(error).toBeInstanceOf(RenaissApiError);
        expect(error).toMatchObject({
            message: 'Account creation in progress',
            code: 2700,
            upstreamCode: 'RATE_LIMITED',
            status: 429,
        });
    });

    it('falls back to data.message and to the HTTP status when there is no envelope', async () => {
        fetchMock.mockResolvedValueOnce(Response.json({ code: 2703, data: { message: 'Safe not deployed' } }));
        await expect(renaissGet('wallet/funding')).rejects.toMatchObject({
            message: 'Safe not deployed',
            code: 2703,
            upstreamCode: undefined,
        });

        fetchMock.mockResolvedValueOnce(new Response('Bad gateway', { status: 502 }));
        await expect(renaissGet('wallet/funding')).rejects.toMatchObject({
            name: 'RenaissApiError',
            status: 502,
        });
    });
});
