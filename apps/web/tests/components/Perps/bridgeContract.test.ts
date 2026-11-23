import {
    decodePerpsMutationStarted,
    decodePerpsFavoriteChanged,
    decodePerpsIntent,
    decodePerpsMutationSettled,
    decodePerpsPageMarketChanged,
    encodePerpsIntent,
    type PerpsIntent,
    toPerpsWalletPath,
} from '@dimensiondev/iframe-bridge';
import { describe, expect, it } from 'vitest';

function roundTrip(intent: PerpsIntent) {
    return decodePerpsIntent(encodePerpsIntent(intent));
}

describe('perpetual batch notification contract', () => {
    const payload = {
        type: 'PERPS_MUTATION_STARTED',
        requestId: 'batch-1',
        address: '0x1111111111111111111111111111111111111111',
        operation: 'cancel-all',
        coins: ['BTC', 'xyz:XYZ100'],
    };

    it('accepts a batch with explicit account and market targets', () => {
        expect(decodePerpsMutationStarted(payload)).toEqual({ ok: true, value: payload });
    });

    it.each([
        { coins: [] },
        { coins: [1] },
        { address: 'bad' },
        { requestId: '' },
        { operation: 'invalid' },
        { orderIds: ['1'] },
    ])('rejects malformed batch targets: %j', (overrides) => {
        expect(decodePerpsMutationStarted({ ...payload, ...overrides })).toMatchObject({ ok: false });
    });
});

describe('perpetual acknowledgement notification correlation', () => {
    const payload = {
        type: 'PERPS_MUTATION_SETTLED',
        operation: 'cancel-all',
        status: 'success',
        address: '0x1111111111111111111111111111111111111111',
        orderNotifications: [{ orderId: 12, status: 'canceled' }],
        keepWalletOpen: true,
    };

    it('preserves the account, order status and wallet presentation fields', () => {
        expect(decodePerpsMutationSettled(payload)).toEqual({ ok: true, value: payload });
    });

    it('accepts a boolean silent flag only', () => {
        expect(decodePerpsMutationSettled({ ...payload, silent: true }).ok).toBe(true);
        expect(decodePerpsMutationSettled({ ...payload, silent: 'yes' }).ok).toBe(false);
    });

    it('accepts a boolean opensPosition flag only', () => {
        expect(decodePerpsMutationSettled({ ...payload, opensPosition: true }).ok).toBe(true);
        expect(decodePerpsMutationSettled({ ...payload, opensPosition: 'yes' }).ok).toBe(false);
    });

    it('accepts child cancellation IDs and rejects invalid or non-cancellation families', () => {
        const order = { orderId: 12, status: 'canceled', childOrderIds: [13, 14] };
        expect(decodePerpsMutationSettled({ ...payload, orderNotifications: [order] }).ok).toBe(true);
        for (const invalid of [
            { childOrderIds: ['13'] },
            { childOrderIds: [-1] },
            { childOrderIds: null },
            { status: 'filled' },
            { status: 'open' },
        ]) {
            expect(decodePerpsMutationSettled({ ...payload, orderNotifications: [{ ...order, ...invalid }] }).ok).toBe(
                false,
            );
        }
    });

    it('validates execution details crossing the iframe boundary', () => {
        const details = {
            orderId: 12,
            status: 'filled',
            coin: 'BTC',
            side: 'B',
            amount: '1',
            total: '2',
            averagePrice: '100',
        };
        expect(decodePerpsMutationSettled({ ...payload, orderNotifications: [details] }).ok).toBe(true);
        for (const invalid of [
            { amount: '-1' },
            { total: 'NaN' },
            { averagePrice: 100 },
            { side: 'buy' },
            { coin: '' },
        ]) {
            expect(
                decodePerpsMutationSettled({ ...payload, orderNotifications: [{ ...details, ...invalid }] }).ok,
            ).toBe(false);
        }
    });

    it.each([null, {}, [null], [{ orderId: '12', status: 'filled' }], [{ orderId: 12, status: 'wrong' }]])(
        'rejects malformed correlation data: %j',
        (orderNotifications) => {
            expect(decodePerpsMutationSettled({ ...payload, orderNotifications })).toMatchObject({ ok: false });
        },
    );
});

describe('Perpetuals web-to-wallet intent contract', () => {
    it.each([{ kind: 'account' }, { kind: 'deposit' }, { kind: 'withdraw' }] satisfies PerpsIntent[])(
        'round-trips the $kind wallet destination',
        (intent) => {
            expect(roundTrip(intent)).toEqual({ ok: true, value: intent }); // ASSERTION (frozen)
        },
    );

    it.each([
        [{ kind: 'account' }, '/perps?openId=open-1'],
        [{ kind: 'deposit' }, '/perps/deposit?openId=open-1'],
        [{ kind: 'withdraw' }, '/perps/withdraw?openId=open-1'],
        [
            { kind: 'place-order', coin: 'BTC-USDC', direction: 'buy' },
            '/perps?kind=place-order&coin=BTC-USDC&direction=buy&openId=open-1',
        ],
    ] satisfies [PerpsIntent, string][])('adds a fresh open id to the $0 destination', (intent, expectedPath) => {
        expect(toPerpsWalletPath(intent, { openId: 'open-1' })).toBe(expectedPath); // ASSERTION (frozen)
    });

    it('marks account opens that were already tracked at the source', () => {
        expect(toPerpsWalletPath({ kind: 'account' }, { openId: 'open-1', accountOpenTracked: true })).toBe(
            '/perps?openId=open-1&accountOpenTracked=true',
        ); // ASSERTION (frozen)
    });

    it.each([
        { kind: 'place-order', coin: 'BTC-USDC', direction: 'buy', orderType: 'market', favorite: true },
        {
            kind: 'place-order',
            coin: 'BTC-USDC',
            direction: 'sell',
            orderType: 'limit',
            limitPrice: '65123.5',
            requestId: 'order-book-click-1',
        },
    ] satisfies PerpsIntent[])('round-trips an explicit $direction order intent', (intent) => {
        expect(roundTrip(intent)).toEqual({ ok: true, value: intent }); // ASSERTION (frozen)
    });

    it.each([
        'kind=place-order&coin=BTC-USDC&direction=buy&orderType=limit&limitPrice=0',
        'kind=place-order&coin=BTC-USDC&direction=buy&orderType=limit&limitPrice=invalid',
        'kind=place-order&coin=BTC-USDC&direction=buy&orderType=market&limitPrice=65123.5',
    ])('rejects an invalid limit-price intent: %s', (encodedIntent) => {
        expect(decodePerpsIntent(encodedIntent)).toMatchObject({ ok: false }); // ASSERTION (frozen)
    });

    it.each(['add-margin', 'edit-tpsl', 'market-close', 'limit-close'] as const)(
        'round-trips a %s intent with a stable position identifier',
        (kind) => {
            const positionIntent = { kind, coin: 'ETH-USDC', positionId: 'position-42' } satisfies PerpsIntent;

            expect(roundTrip(positionIntent)).toEqual({ ok: true, value: positionIntent }); // ASSERTION (frozen)
            expect(encodePerpsIntent(positionIntent)).not.toContain('entryPrice'); // ASSERTION (frozen)
            expect(encodePerpsIntent(positionIntent)).not.toContain('size'); // ASSERTION (frozen)
        },
    );

    it('round-trips an edit-tpsl intent that carries a prefilled trigger price', () => {
        const tpIntent = {
            kind: 'edit-tpsl',
            coin: 'BTC-USDC',
            positionId: 'BTC',
            tpPrice: '84000',
        } satisfies PerpsIntent;
        const slIntent = {
            kind: 'edit-tpsl',
            coin: 'BTC-USDC',
            positionId: 'BTC',
            slPrice: '82000.5',
        } satisfies PerpsIntent;

        expect(roundTrip(tpIntent)).toEqual({ ok: true, value: tpIntent }); // ASSERTION (frozen)
        expect(roundTrip(slIntent)).toEqual({ ok: true, value: slIntent }); // ASSERTION (frozen)
    });

    it.each([
        'kind=edit-tpsl&coin=BTC-USDC&positionId=BTC&tpPrice=0',
        'kind=edit-tpsl&coin=BTC-USDC&positionId=BTC&slPrice=abc',
        'kind=edit-tpsl&coin=BTC-USDC&positionId=BTC&tpPrice=-1',
    ])('rejects an edit-tpsl intent with an invalid prefilled price: %s', (encodedIntent) => {
        expect(decodePerpsIntent(encodedIntent)).toMatchObject({ ok: false, error: { recoverable: true } }); // ASSERTION (frozen)
    });

    it('round-trips cancel-order with a stable order identifier instead of a mutable snapshot', () => {
        const orderIntent = {
            kind: 'cancel-order',
            coin: 'ETH-USDC',
            orderId: 'order-7',
        } satisfies PerpsIntent;

        expect(roundTrip(orderIntent)).toEqual({ ok: true, value: orderIntent }); // ASSERTION (frozen)
        expect(encodePerpsIntent(orderIntent)).not.toContain('size'); // ASSERTION (frozen)
    });

    it.each(['size', 'price'] as const)('round-trips a %s modify-order intent', (field) => {
        const orderIntent = {
            kind: 'modify-order',
            coin: 'ETH-USDC',
            orderId: 'order-7',
            field,
            value: field === 'size' ? '0.02' : '1918.1',
        } satisfies PerpsIntent;

        expect(roundTrip(orderIntent)).toEqual({ ok: true, value: orderIntent }); // ASSERTION (frozen)
    });

    it.each([
        { kind: 'cancel-all' },
        { kind: 'cancel-all', coin: 'BTC-USDC' },
        { kind: 'close-all' },
        { kind: 'close-all', coin: 'BTC-USDC' },
    ] satisfies PerpsIntent[])('round-trips the $kind batch intent with an optional coin scope', (intent) => {
        expect(roundTrip(intent)).toEqual({ ok: true, value: intent }); // ASSERTION (frozen)
    });

    it('rejects a targeted action when its stable identifier is missing', () => {
        expect(decodePerpsIntent('kind=market-close&coin=BTC-USDC')).toMatchObject({
            ok: false,
            error: { recoverable: true },
        }); // ASSERTION (frozen)
        expect(decodePerpsIntent('kind=cancel-order&coin=BTC-USDC')).toMatchObject({
            ok: false,
            error: { recoverable: true },
        }); // ASSERTION (frozen)
        expect(decodePerpsIntent('kind=modify-order&coin=BTC-USDC&orderId=1')).toMatchObject({
            ok: false,
            error: { recoverable: true },
        }); // ASSERTION (frozen)
    });
});

describe('Perpetuals wallet-to-web result contract', () => {
    it('decodes favorite changes for cross-frame cache synchronization', () => {
        const payload = {
            type: 'PERPS_FAVORITE_CHANGED',
            name: 'xyz:TSLA',
            favorite: true,
        };

        expect(decodePerpsFavoriteChanged(payload)).toEqual({ ok: true, value: payload }); // ASSERTION (frozen)
        expect(decodePerpsFavoriteChanged({ ...payload, favorite: 'yes' })).toMatchObject({ ok: false }); // ASSERTION (frozen)
    });

    it('decodes a typed completion with operation, status, coin, and stable identifiers', () => {
        const payload = {
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'cancel-order',
            status: 'success',
            coin: 'BTC-USDC',
            orderId: 'order-7',
        };

        expect(decodePerpsMutationSettled(payload)).toEqual({ ok: true, value: payload }); // ASSERTION (frozen)
    });

    it.each(['filled', 'resting'] as const)('preserves a %s order outcome', (orderOutcome) => {
        const payload = {
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'place-order',
            status: 'success',
            coin: 'BTC-USDC',
            orderOutcome,
        };

        expect(decodePerpsMutationSettled(payload)).toEqual({ ok: true, value: payload }); // ASSERTION (frozen)
    });

    it('rejects an invalid order outcome', () => {
        expect(
            decodePerpsMutationSettled({
                type: 'PERPS_MUTATION_SETTLED',
                operation: 'place-order',
                status: 'success',
                orderOutcome: 'pending',
            }),
        ).toMatchObject({ ok: false }); // ASSERTION (frozen)
    });

    it('rejects an order outcome on a non-order mutation', () => {
        expect(
            decodePerpsMutationSettled({
                type: 'PERPS_MUTATION_SETTLED',
                operation: 'deposit',
                status: 'success',
                orderOutcome: 'filled',
            }),
        ).toMatchObject({ ok: false }); // ASSERTION (frozen)
    });

    it.each(['failed', 'cancelled'] as const)('preserves a %s terminal status for web reconciliation', (status) => {
        const payload = {
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'place-order',
            status,
            coin: 'BTC-USDC',
        };

        expect(decodePerpsMutationSettled(payload)).toEqual({ ok: true, value: payload }); // ASSERTION (frozen)
    });

    it('preserves a typed partial-success marker', () => {
        const payload = {
            type: 'PERPS_MUTATION_SETTLED',
            operation: 'close-all',
            status: 'failed',
            partial: true,
        };

        expect(decodePerpsMutationSettled(payload)).toEqual({ ok: true, value: payload }); // ASSERTION (frozen)
        expect(decodePerpsMutationSettled({ ...payload, partial: 'yes' })).toMatchObject({ ok: false }); // ASSERTION (frozen)
    });
});

describe('perpetual page market contract', () => {
    const payload = { type: 'PERPS_PAGE_MARKET_CHANGED', coin: 'xyz:TSLA-USDC' };

    it('accepts a market with or without its pinned state', () => {
        expect(decodePerpsPageMarketChanged(payload)).toEqual({ ok: true, value: payload });
        expect(decodePerpsPageMarketChanged({ ...payload, favorite: true }).ok).toBe(true);
    });

    it('rejects a missing market, a non-boolean pinned state and other notifications', () => {
        expect(decodePerpsPageMarketChanged({ ...payload, coin: '' }).ok).toBe(false);
        expect(decodePerpsPageMarketChanged({ ...payload, favorite: 'yes' }).ok).toBe(false);
        expect(decodePerpsPageMarketChanged({ ...payload, type: 'PERPS_FAVORITE_CHANGED' }).ok).toBe(false);
        expect(decodePerpsPageMarketChanged(null).ok).toBe(false);
    });
});
