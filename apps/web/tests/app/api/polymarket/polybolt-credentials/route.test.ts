import { NextRequest } from 'next/server.js';
import { mnemonicToAccount } from 'viem/accounts';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

const internal = vi.hoisted(() => ({
    POLYBOLT_MNEMONIC: undefined as string | undefined,
    POLYBOLT_WALLET_COUNT: undefined as number | undefined,
}));

vi.mock('@dimensiondev/envs/web', () => ({
    envs: { internal, external: {}, shared: {} },
    SITE_URL: 'https://firefly.social',
}));

// Well-known test mnemonic (Hardhat/Anvil); never funded on Polygon.
const MNEMONIC = 'test test test test test test test test test test test junk';
const credentials = { apiKey: 'key-1', secret: 'secret-1', passphrase: 'pass-1' };

const request = () => new NextRequest('http://localhost/api/polymarket/polybolt-credentials');

async function loadRoute() {
    // The route caches derived credentials per module instance.
    vi.resetModules();
    return import('#/app/api/polymarket/polybolt-credentials/route.js');
}

function calledUrls(fetchMock: ReturnType<typeof vi.fn>) {
    return fetchMock.mock.calls.map(([input]) => String(input));
}

describe('PolyBolt credentials route', () => {
    // Pay the cold transform/import once, outside the 5s per-test budget; under
    // full-suite load it can exceed it and leak a late fetch into the next test.
    beforeAll(async () => {
        await import('#/app/api/polymarket/polybolt-credentials/route.js');
    }, 60_000);

    let fetchMock: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        internal.POLYBOLT_MNEMONIC = MNEMONIC;
        fetchMock = vi.fn().mockImplementation(async () => Response.json(credentials));
        vi.stubGlobal('fetch', fetchMock);
        vi.spyOn(Math, 'random').mockReturnValue(0);
    });

    afterEach(() => {
        internal.POLYBOLT_MNEMONIC = undefined;
        internal.POLYBOLT_WALLET_COUNT = undefined;
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    test('derives the wallet credentials with a CLOB L1 signature and serves them without caching', async () => {
        const { GET } = await loadRoute();

        const response = await GET(request());

        expect(response.status).toBe(200);
        expect(response.headers.get('Cache-Control')).toBe('private, no-store');
        await expect(response.json()).resolves.toMatchObject({ data: credentials });
        expect(calledUrls(fetchMock)).toEqual(['https://clob.polymarket.com/auth/derive-api-key']);
        expect(fetchMock.mock.calls[0][1].headers).toMatchObject({
            POLY_ADDRESS: mnemonicToAccount(MNEMONIC, { addressIndex: 0 }).address,
            POLY_NONCE: '0',
            POLY_SIGNATURE: expect.stringMatching(/^0x[0-9a-f]{130}$/),
        });
    });

    test('creates the API key when the wallet has never had one', async () => {
        fetchMock
            .mockResolvedValueOnce(Response.json({ error: 'Could not derive api key!' }, { status: 400 }))
            .mockResolvedValueOnce(Response.json(credentials));
        const { GET } = await loadRoute();

        const response = await GET(request());

        await expect(response.json()).resolves.toMatchObject({ data: credentials });
        expect(calledUrls(fetchMock)).toEqual([
            'https://clob.polymarket.com/auth/derive-api-key',
            'https://clob.polymarket.com/auth/api-key',
        ]);
        expect(fetchMock.mock.calls[1][1].method).toBe('POST');
    });

    test('picks a wallet within POLYBOLT_WALLET_COUNT and reuses its credentials', async () => {
        internal.POLYBOLT_WALLET_COUNT = 5;
        vi.spyOn(Math, 'random').mockReturnValue(0.99);
        const { GET } = await loadRoute();

        await GET(request());
        await GET(request());

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock.mock.calls[0][1].headers.POLY_ADDRESS).toBe(
            mnemonicToAccount(MNEMONIC, { addressIndex: 4 }).address,
        );
    });

    test('does not cache a failed derivation', async () => {
        fetchMock.mockResolvedValueOnce(new Response('upstream down', { status: 500 }));
        const { GET } = await loadRoute();

        const failed = await GET(request());
        const retried = await GET(request());

        expect(failed.status).toBe(500);
        expect(retried.status).toBe(200);
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    test('answers 503 when no mnemonic is configured', async () => {
        internal.POLYBOLT_MNEMONIC = undefined;
        const { GET } = await loadRoute();

        const response = await GET(request());

        expect(response.status).toBe(503);
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
