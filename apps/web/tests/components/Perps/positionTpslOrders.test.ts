import type { PerpsOpenOrdersData } from '@dimensiondev/perps-react';
import { describe, expect, it } from 'vitest';

import { selectPerpsPositionTpslOrders } from '@/components/Perps/selectPerpsPositionTpslOrders.js';

type OpenOrder = PerpsOpenOrdersData[number];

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
    it('selects only TP/SL orders that belong to the position', () => {
        const takeProfit = createTriggerOrder(11);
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

    it('identifies attached TP/SL without presenting their prices as position TP/SL', () => {
        const attachedTakeProfit = createTriggerOrder(21, { isPositionTpsl: false });

        expect(selectPerpsPositionTpslOrders({ coin: 'BTC', orders: [attachedTakeProfit] })).toEqual({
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
