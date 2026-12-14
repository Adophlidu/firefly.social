import { FireflyApiError } from '@dimensiondev/utils/error';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { FetchError, FireflyApiDataError } from '#/constants/error.js';
import { createRenaissAccount } from '#/providers/firefly/cards/createRenaissAccount.js';
import { getBuybackOffers } from '#/providers/firefly/cards/getBuybackOffers.js';
import { getCard } from '#/providers/firefly/cards/getCard.js';
import { getCardPack } from '#/providers/firefly/cards/getCardPack.js';
import { getCardPackContents } from '#/providers/firefly/cards/getCardPackContents.js';
import { getCardPackPullHistory } from '#/providers/firefly/cards/getCardPackPullHistory.js';
import { getCardPacks } from '#/providers/firefly/cards/getCardPacks.js';
import { getGachaPullSession } from '#/providers/firefly/cards/getGachaPullSession.js';
import { getRenaissAccount } from '#/providers/firefly/cards/getRenaissAccount.js';
import { getRenaissActivities } from '#/providers/firefly/cards/getRenaissActivities.js';
import { getRenaissUser } from '#/providers/firefly/cards/getRenaissUser.js';
import { getRenaissUserCards } from '#/providers/firefly/cards/getRenaissUserCards.js';
import { getRenaissWalletFunding } from '#/providers/firefly/cards/getRenaissWalletFunding.js';
import { getUserPullHistory } from '#/providers/firefly/cards/getUserPullHistory.js';
import { prepareGachaPull } from '#/providers/firefly/cards/prepareGachaPull.js';
import { startGachaPull } from '#/providers/firefly/cards/startGachaPull.js';
import { submitBuyback } from '#/providers/firefly/cards/submitBuyback.js';

const { fetchMock, fetchJsonMock, getAccessTokenMock } = vi.hoisted(() => ({
    fetchMock: vi.fn(),
    fetchJsonMock: vi.fn(),
    getAccessTokenMock: vi.fn(),
}));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: { fetch: fetchMock, getAccessToken: getAccessTokenMock },
}));
vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: fetchJsonMock }));
vi.mock('#/settings/index.js', () => ({
    settings: { FIREFLY_ROOT_URL: 'https://api.example' },
}));
vi.mock('#/constants/cards.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/constants/cards.js')>()),
    RENAISS_NETWORK: 'testnet',
}));

function lastCall() {
    const [url, init, options] = fetchMock.mock.calls.at(-1) ?? [];
    return { url: new URL(String(url)), init: init as RequestInit, options: options as { withSession?: boolean } };
}

function lastSingleShotCall() {
    const [url, init] = fetchJsonMock.mock.calls.at(-1) ?? [];
    return { url: new URL(String(url)), init: init as RequestInit };
}

beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ code: 0, data: {} });
    fetchJsonMock.mockReset();
    fetchJsonMock.mockResolvedValue({ code: 0, data: {} });
    getAccessTokenMock.mockReset();
    getAccessTokenMock.mockResolvedValue('jwt');
});

describe('public GET routes', () => {
    test.each([
        [
            'getCardPacks',
            () => getCardPacks({ stage: 'active', limit: 20, offset: 0 }),
            '/v1/renaiss/gacha/packs',
            { stage: 'active', limit: '20', offset: '0' },
        ],
        ['getCardPack', () => getCardPack('pandora-28'), '/v1/renaiss/gacha/packs/pandora-28', {}],
        [
            'getCardPackContents',
            () => getCardPackContents('pandora-28', { tier: 'S', limit: 5 }),
            '/v1/renaiss/gacha/packs/pandora-28/contents',
            { tier: 'S', limit: '5' },
        ],
        [
            'getCardPackPullHistory',
            () => getCardPackPullHistory('adventure-pack', { limit: 20, offset: 40 }),
            '/v1/renaiss/gacha/packs/adventure-pack/pull-history',
            { limit: '20', offset: '40' },
        ],
        [
            'getCard',
            () => getCard('101453'),
            '/v1/renaiss/cards/101453',
            { includeActivities: 'true', verbosePrice: 'true' },
        ],
        ['getRenaissUser', () => getRenaissUser('0xAbC'), '/v1/renaiss/users/0xAbC', {}],
        [
            'getRenaissUserCards',
            () => getRenaissUserCards('0xsafe', { limit: 20, offset: 20 }),
            '/v1/renaiss/users/0xsafe/cards',
            { limit: '20', offset: '20' },
        ],
        [
            'getRenaissActivities',
            () => getRenaissActivities('0xsafe', { limit: 100, cursor: 'c1' }),
            '/v1/renaiss/users/0xsafe/activities',
            { filter: 'all', limit: '50', cursor: 'c1' },
        ],
        [
            'getUserPullHistory',
            () => getUserPullHistory('0xsafe', { limit: 21 }),
            '/v1/renaiss/users/0xsafe/pull-history',
            { limit: '21' },
        ],
        [
            'getRenaissWalletFunding',
            () => getRenaissWalletFunding('0xsafe'),
            '/v1/renaiss/wallet/funding',
            { walletAddress: '0xsafe' },
        ],
        [
            'getBuybackOffers',
            () => getBuybackOffers('0xsafe', { limit: 20, offset: 0 }),
            '/v1/renaiss/gacha/buyback/offers',
            { walletAddress: '0xsafe', limit: '20', offset: '0' },
        ],
    ])('%s', async (_, call, pathname, query) => {
        await call();

        const { url, init, options } = lastCall();
        expect(url.origin).toBe('https://api.example');
        expect(url.pathname).toBe(pathname);
        expect(Object.fromEntries(url.searchParams)).toEqual({ ...query, network: 'testnet' });
        expect(init.method).toBe('GET');
        expect(options.withSession).toBe(false);
    });

    test('encodes path parameters', async () => {
        await getCardPack('a/b');
        expect(lastCall().url.pathname).toBe('/v1/renaiss/gacha/packs/a%2Fb');
    });

    test('drops undefined query parameters', async () => {
        await getCardPacks();
        expect(Object.fromEntries(lastCall().url.searchParams)).toEqual({ network: 'testnet' });
    });
});

describe('JWT routes', () => {
    test('getRenaissAccount forces the session', async () => {
        await getRenaissAccount();

        const { url, init, options } = lastCall();
        expect(url.pathname).toBe('/v1/renaiss/account');
        expect(url.searchParams.get('network')).toBe('testnet');
        expect(init.method).toBe('GET');
        expect(options.withSession).toBe(true);
    });

    test('getGachaPullSession forces the session and carries the network', async () => {
        await getGachaPullSession('3fa85f64-5717-4562-b3fc-2c963f66afa6');

        const { url, init, options } = lastCall();
        expect(url.pathname).toBe('/v1/renaiss/gacha/pull/sessions/3fa85f64-5717-4562-b3fc-2c963f66afa6');
        expect(Object.fromEntries(url.searchParams)).toEqual({ network: 'testnet' });
        expect(init.method).toBe('GET');
        expect(options.withSession).toBe(true);
    });

    test.each([
        ['createRenaissAccount', () => createRenaissAccount(), '/v1/renaiss/createAccount', { network: 'testnet' }],
        [
            'prepareGachaPull',
            () => prepareGachaPull({ packSlug: 'pandora-28', quantity: 5 }),
            '/v1/renaiss/gacha/pull/prepare',
            { packSlug: 'pandora-28', quantity: 5, network: 'testnet' },
        ],
    ])('%s POSTs the body with network', async (_, call, pathname, body) => {
        await call();

        const { url, init, options } = lastCall();
        expect(url.pathname).toBe(pathname);
        expect(url.search).toBe('');
        expect(init.method).toBe('POST');
        expect(JSON.parse(String(init.body))).toEqual(body);
        expect(options.withSession).toBe(true);
    });
});

describe('Safe submissions', () => {
    test.each([
        [
            'startGachaPull',
            () =>
                startGachaPull({
                    permit2TypedData: { primaryType: 'PermitTransferFrom' },
                    unsignedPullPayload: {
                        packId: 'pack',
                        builderCode: 'b',
                        numOfTokens: 1,
                        amountPerToken: '1',
                        nonce: '7',
                        deadline: 1,
                    },
                }),
            '/v1/renaiss/gacha/pull/stream',
            {
                permit2TypedData: { primaryType: 'PermitTransferFrom' },
                unsignedPullPayload: {
                    packId: 'pack',
                    builderCode: 'b',
                    numOfTokens: 1,
                    amountPerToken: '1',
                    nonce: '7',
                    deadline: 1,
                },
                network: 'testnet',
            },
        ],
        [
            'submitBuyback',
            () =>
                submitBuyback({
                    cardPackId: 'pack-uuid',
                    buybackAuth: { buybackIds: ['1'], token: '0xusdt', amount: '17000000000000000000' },
                }),
            '/v1/renaiss/gacha/buyback',
            {
                cardPackId: 'pack-uuid',
                buybackAuth: { buybackIds: ['1'], token: '0xusdt', amount: '17000000000000000000' },
                network: 'testnet',
            },
        ],
    ])('%s POSTs once with the JWT, bypassing the session refresh-and-retry', async (_, call, pathname, body) => {
        await call();

        expect(fetchMock).not.toHaveBeenCalled();
        expect(fetchJsonMock).toHaveBeenCalledTimes(1);
        const { url, init } = lastSingleShotCall();
        expect(url.pathname).toBe(pathname);
        expect(url.search).toBe('');
        expect(init.method).toBe('POST');
        expect(init.headers).toMatchObject({ Authorization: 'Bearer jwt' });
        expect(init.headers).not.toHaveProperty('Accept');
        expect(JSON.parse(String(init.body))).toEqual(body);
    });

    test.each([
        [
            'startGachaPull',
            (hash: string) =>
                startGachaPull(
                    {
                        permit2TypedData: {},
                        unsignedPullPayload: {
                            packId: 'p',
                            builderCode: 'b',
                            numOfTokens: 1,
                            amountPerToken: '1',
                            nonce: '1',
                            deadline: 1,
                        },
                    },
                    hash,
                ),
        ],
        [
            'submitBuyback',
            (hash: string) =>
                submitBuyback(
                    { cardPackId: 'pack-uuid', buybackAuth: { buybackIds: ['1'], token: '0x', amount: '1' } },
                    hash,
                ),
        ],
    ])('%s carries the payment PIN hash as privy_code_hash', async (_, call) => {
        await call('d41d8cd98f00b204e9800998ecf8427e');

        const { init } = lastSingleShotCall();
        expect(JSON.parse(String(init.body))).toMatchObject({ privy_code_hash: 'd41d8cd98f00b204e9800998ecf8427e' });
    });

    test('startGachaPull returns the session to poll', async () => {
        fetchJsonMock.mockResolvedValue({ code: 0, data: { sessionId: 's1', status: 'pending' } });
        await expect(
            startGachaPull({
                permit2TypedData: {},
                unsignedPullPayload: {
                    packId: 'p',
                    builderCode: 'b',
                    numOfTokens: 1,
                    amountPerToken: '1',
                    nonce: '1',
                    deadline: 1,
                },
            }),
        ).resolves.toEqual({ sessionId: 's1', status: 'pending' });
    });

    test('a 401 payment-PIN envelope is a FireflyApiDataError, not a session error', async () => {
        fetchJsonMock.mockRejectedValue(
            new FetchError(
                'failed',
                'u',
                401,
                'Unauthorized',
                JSON.stringify({ code: 2653, error: ['privy_code_hash required'] }),
            ),
        );

        const error = await submitBuyback({
            cardPackId: 'pack-uuid',
            buybackAuth: { buybackIds: ['1'], token: '0xusdt', amount: '1' },
        }).catch((err: unknown) => err);
        expect(error).toBeInstanceOf(FireflyApiDataError);
        expect(error).toMatchObject({ code: 2653, status: 401 });
        expect(fetchJsonMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).not.toHaveBeenCalled();
    });
});

describe('response handling', () => {
    test('returns data of a success envelope', async () => {
        fetchMock.mockResolvedValue({ code: 0, data: { cardPacks: [], pagination: { total: 0 } } });
        await expect(getCardPacks()).resolves.toEqual({ cardPacks: [], pagination: { total: 0 } });
    });

    test('keeps the upstream data.code of a failed envelope', async () => {
        fetchMock.mockResolvedValue({
            code: 2697,
            error: ['INSUFFICIENT_USDT_AMOUNT'],
            data: { code: 'INSUFFICIENT_USDT_AMOUNT' },
        });

        const error = await prepareGachaPull({ packSlug: 'x', quantity: 1 }).catch((err: unknown) => err);
        expect(error).toBeInstanceOf(FireflyApiError);
        expect(error).toMatchObject({ code: 2697, dataCode: 'INSUFFICIENT_USDT_AMOUNT' });
    });

    test('turns a non-2xx envelope thrown by fetch into a FireflyApiDataError', async () => {
        fetchMock.mockRejectedValue(
            new FetchError('failed', 'u', 429, 'Too Many Requests', JSON.stringify({ code: 2700, error: ['busy'] })),
        );

        const error = await createRenaissAccount().catch((err: unknown) => err);
        expect(error).toBeInstanceOf(FireflyApiDataError);
        expect(error).toMatchObject({ code: 2700, status: 429, message: 'busy' });
    });

    test('rethrows fetch errors without an envelope', async () => {
        const failure = new FetchError('failed', 'u', 502, 'Bad Gateway', '<html />');
        fetchMock.mockRejectedValue(failure);
        await expect(getCardPacks()).rejects.toBe(failure);
    });

    test('getRenaissUser surfaces code 1000 on testnet', async () => {
        fetchMock.mockResolvedValue({ code: 1000, error: ['Unknown exception'] });
        await expect(getRenaissUser('0xabc')).rejects.toMatchObject({ code: 1000 });
    });

    test('getRenaissUser rethrows other errors', async () => {
        fetchMock.mockResolvedValue({ code: 1001, error: ['invalid'] });
        await expect(getRenaissUser('0xabc')).rejects.toMatchObject({ code: 1001 });
    });

    test('getRenaissUserCards reads collection, cards or items', async () => {
        fetchMock.mockResolvedValueOnce({ code: 0, data: { collection: [{ tokenId: '1' }] } });
        await expect(getRenaissUserCards('0xsafe')).resolves.toMatchObject({ cards: [{ tokenId: '1' }] });

        fetchMock.mockResolvedValueOnce({ code: 0, data: { items: [{ tokenId: '2' }] } });
        await expect(getRenaissUserCards('0xsafe')).resolves.toMatchObject({ cards: [{ tokenId: '2' }] });

        fetchMock.mockResolvedValueOnce({ code: 0, data: null });
        await expect(getRenaissUserCards('0xsafe')).resolves.toMatchObject({ cards: [] });
    });

    test('getBuybackOffers falls back to items', async () => {
        fetchMock.mockResolvedValueOnce({ code: 0, data: { items: [{ tokenId: '9', checkoutId: null }] } });
        const { offers } = await getBuybackOffers('0xsafe');
        expect(offers).toHaveLength(1);
    });
});
