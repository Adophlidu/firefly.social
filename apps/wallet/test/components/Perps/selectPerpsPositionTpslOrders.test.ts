import type { FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';
import { describe, expect, it } from 'vitest';

import { selectPerpsPositionTpslOrders } from '#/components/Perps/selectPerpsPositionTpslOrders.js';

type OpenOrder = FrontendOpenOrdersResponse[number];

function createTriggerOrder(oid: number, overrides: Partial<OpenOrder> = {}): OpenOrder {
    return {
        coin: 'BTC',
        side: 'A',
        limitPx: '100500',
        sz: '0.25',
        oid,
        timestamp: 0,
        origSz: '0.25',
        triggerCondition: 'Price above 100000',
        isTrigger: true,
        triggerPx: '100000',
        children: [],
        isPositionTpsl: true,
        reduceOnly: true,
        orderType: 'Take Profit Market',
        tif: null,
        cloid: null,
        ...overrides,
    } as OpenOrder;
}

describe('selectPerpsPositionTpslOrders', () => {
    it('recognizes full-size position TP and SL orders', () => {
        const takeProfit = createTriggerOrder(11, { sz: '0.2500' });
        const stopLoss = createTriggerOrder(12, {
            orderType: 'Stop Market',
            triggerCondition: 'Price below 90000',
            triggerPx: '90000',
        });

        expect(selectPerpsPositionTpslOrders({ coin: 'BTC', orders: [takeProfit, stopLoss] })).toEqual({
            tp: takeProfit,
            sl: stopLoss,
            hasAttachedTpslOrders: false,
        });
    });

    it('identifies attached TP/SL without treating it as position TP/SL', () => {
        const fixedSize = createTriggerOrder(21, { isPositionTpsl: false });
        const otherCoin = createTriggerOrder(22, { coin: 'ETH' });

        expect(selectPerpsPositionTpslOrders({ coin: 'BTC', orders: [fixedSize, otherCoin] })).toEqual({
            tp: undefined,
            sl: undefined,
            hasAttachedTpslOrders: true,
        });
    });

    it('classifies Trigger-form position TP/SL from its condition and side', () => {
        const takeProfit = createTriggerOrder(31, {
            orderType: 'Trigger' as OpenOrder['orderType'],
            triggerCondition: 'Price above 100000',
        });
        const stopLoss = createTriggerOrder(32, {
            orderType: 'Trigger' as OpenOrder['orderType'],
            triggerCondition: 'Price below 90000',
        });

        expect(selectPerpsPositionTpslOrders({ coin: 'BTC', orders: [takeProfit, stopLoss] })).toEqual({
            tp: takeProfit,
            sl: stopLoss,
            hasAttachedTpslOrders: false,
        });
    });
});
