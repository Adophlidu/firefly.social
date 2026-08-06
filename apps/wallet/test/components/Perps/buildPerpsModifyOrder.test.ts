import type { FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';
import { describe, expect, it } from 'vitest';

import { buildPerpsModifyOrder } from '#/components/Perps/buildPerpsModifyOrder.js';

const limitOrder = {
    coin: 'ETH',
    side: 'B',
    limitPx: '1814.1',
    sz: '0.0322',
    oid: 7,
    timestamp: 0,
    origSz: '0.0322',
    triggerCondition: 'N/A',
    isTrigger: false,
    triggerPx: '0',
    children: [],
    isPositionTpsl: false,
    reduceOnly: false,
    orderType: 'Limit',
    tif: 'Gtc',
    cloid: null,
} satisfies FrontendOpenOrdersResponse[number];

describe('buildPerpsModifyOrder', () => {
    it('changes only the remaining size for a limit order', () => {
        expect(
            buildPerpsModifyOrder({ order: limitOrder, asset: 1, szDecimals: 4, field: 'size', value: '0.02' }),
        ).toEqual({
            oid: 7,
            order: { a: 1, b: true, p: '1814.1', s: '0.02', r: false, t: { limit: { tif: 'Gtc' } } },
        });
    });

    it('does not reuse the original client order ID for the replacement order', () => {
        const orderWithClientId = {
            ...limitOrder,
            cloid: '0x00000000000000000000000000000007',
        };

        expect(
            buildPerpsModifyOrder({
                order: orderWithClientId,
                asset: 1,
                szDecimals: 4,
                field: 'size',
                value: '0.02',
            }).order,
        ).not.toHaveProperty('c');
    });

    it('canonicalizes the unchanged fields before signing the replacement order', () => {
        const orderWithTrailingZeros = {
            ...limitOrder,
            limitPx: '1814.10',
            sz: '0.03220',
        };

        expect(
            buildPerpsModifyOrder({
                order: orderWithTrailingZeros,
                asset: 1,
                szDecimals: 4,
                field: 'price',
                value: '1900.0',
            }),
        ).toMatchObject({ order: { p: '1900', s: '0.0322' } });
    });

    it('changes only the price and enforces the market tick size', () => {
        expect(
            buildPerpsModifyOrder({ order: limitOrder, asset: 1, szDecimals: 4, field: 'price', value: '1918.1' }),
        ).toMatchObject({ order: { p: '1918.1', s: '0.0322' } });
        expect(() =>
            buildPerpsModifyOrder({ order: limitOrder, asset: 1, szDecimals: 4, field: 'price', value: '1918.05' }),
        ).toThrow('Enter a valid order price.');
        expect(
            buildPerpsModifyOrder({ order: limitOrder, asset: 1, szDecimals: 4, field: 'price', value: '1900.0' }),
        ).toMatchObject({ order: { p: '1900' } });
    });

    it('rejects a replacement order below the minimum order value', () => {
        const order = { ...limitOrder, limitPx: '100', sz: '0.2', origSz: '0.2' };

        expect(() => buildPerpsModifyOrder({ order, asset: 1, szDecimals: 4, field: 'size', value: '0.0999' })).toThrow(
            'Minimum order value is 10 USDC.',
        );
        expect(() => buildPerpsModifyOrder({ order, asset: 1, szDecimals: 4, field: 'price', value: '49' })).toThrow(
            'Minimum order value is 10 USDC.',
        );
    });

    it('allows a replacement order at the minimum order value', () => {
        const order = { ...limitOrder, limitPx: '100', sz: '0.2', origSz: '0.2' };

        expect(buildPerpsModifyOrder({ order, asset: 1, szDecimals: 4, field: 'size', value: '0.1' })).toMatchObject({
            order: { p: '100', s: '0.1' },
        });
        expect(buildPerpsModifyOrder({ order, asset: 1, szDecimals: 4, field: 'price', value: '50' })).toMatchObject({
            order: { p: '50', s: '0.2' },
        });
    });

    it('preserves trigger order parameters when changing its size', () => {
        const triggerOrder = {
            ...limitOrder,
            side: 'A' as const,
            limitPx: '1800',
            triggerPx: '1809.5',
            isTrigger: true,
            reduceOnly: true,
            orderType: 'Stop Market' as const,
            tif: null,
        };

        expect(
            buildPerpsModifyOrder({ order: triggerOrder, asset: 1, szDecimals: 4, field: 'size', value: '0.01' }),
        ).toMatchObject({
            order: {
                b: false,
                p: '1800',
                s: '0.01',
                r: true,
                t: { trigger: { isMarket: true, triggerPx: '1809.5', tpsl: 'sl' } },
            },
        });
    });

    it('rejects changing the size of a full-position TP/SL order', () => {
        const positionTpslOrder = {
            ...limitOrder,
            side: 'A' as const,
            limitPx: '1800',
            sz: '0',
            origSz: '0',
            triggerPx: '1809.5',
            isTrigger: true,
            isPositionTpsl: true,
            reduceOnly: true,
            orderType: 'Stop Market' as const,
            tif: null,
        };

        expect(() =>
            buildPerpsModifyOrder({
                order: positionTpslOrder,
                asset: 1,
                szDecimals: 4,
                field: 'size',
                value: '0.01',
            }),
        ).toThrow('Close-position TP/SL size cannot be modified.');
    });

    it('allows changing the price of a full-position TP/SL order', () => {
        const positionTpslOrder = {
            ...limitOrder,
            side: 'A' as const,
            limitPx: '1800',
            sz: '0',
            origSz: '0',
            triggerPx: '1809.5',
            isTrigger: true,
            isPositionTpsl: true,
            reduceOnly: true,
            orderType: 'Stop Limit' as const,
            tif: null,
        };

        expect(
            buildPerpsModifyOrder({
                order: positionTpslOrder,
                asset: 1,
                szDecimals: 4,
                field: 'price',
                value: '1810',
            }),
        ).toMatchObject({ order: { p: '1810', s: '0' } });
    });
});
