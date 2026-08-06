import { describe, expect, it } from 'vitest';

import { getOpenOrderPresentation, getOpenOrderTpslChildren } from '#/components/Perps/openOrderPresentation.js';

describe('open order presentation', () => {
    it('presents a stop-market order as a market close-long trigger', () => {
        expect(
            getOpenOrderPresentation({
                side: 'A',
                limitPx: '59800',
                sz: '0.00107',
                origSz: '0.00107',
                triggerPx: '65000',
                reduceOnly: true,
                orderType: 'Stop Market',
            }),
        ).toEqual({
            direction: 'close-long',
            isClosePosition: false,
            canEditSize: true,
            originalSize: '0.00107',
            value: undefined,
            price: undefined,
        });
    });

    it('presents a full-position TP/SL as a non-editable close-position order', () => {
        expect(
            getOpenOrderPresentation({
                side: 'A',
                limitPx: '1750',
                sz: '0',
                origSz: '0',
                triggerPx: '1800',
                isPositionTpsl: true,
                reduceOnly: true,
                orderType: 'Stop Market',
            }),
        ).toEqual({
            direction: 'close-long',
            isClosePosition: true,
            canEditSize: false,
            originalSize: undefined,
            value: undefined,
            price: undefined,
        });
    });

    it('presents a take-profit-market order without exposing its protection limit price', () => {
        expect(
            getOpenOrderPresentation({
                side: 'A',
                limitPx: '62560',
                sz: '0.00107',
                origSz: '0.00107',
                triggerPx: '68000',
                reduceOnly: true,
                orderType: 'Take Profit Market',
            }),
        ).toMatchObject({
            direction: 'close-long',
            value: undefined,
            price: undefined,
        });
    });

    it('presents the original size for a partially filled limit order', () => {
        expect(
            getOpenOrderPresentation({
                side: 'B',
                limitPx: '65281',
                sz: '0.0007',
                origSz: '0.00107',
                triggerPx: '0',
                reduceOnly: false,
                orderType: 'Limit',
            }),
        ).toMatchObject({
            direction: 'long',
            originalSize: '0.00107',
            value: '69.85067',
            price: '65281',
        });
    });

    it('normalizes attached take-profit and stop-loss orders for the parent details view', () => {
        const order = {
            oid: 1,
            side: 'B' as const,
            limitPx: '1824.1',
            sz: '0.0322',
            origSz: '0.0322',
            triggerPx: '0',
            reduceOnly: false,
            orderType: 'Limit' as const,
            children: [
                {
                    oid: 2,
                    side: 'A',
                    limitPx: '0',
                    sz: '0.0322',
                    origSz: '0.0322',
                    orderType: 'Take Profit Market',
                    triggerPx: '1918.6',
                    triggerCondition: 'Price above 1918.6',
                },
                {
                    order: {
                        oid: 3,
                        side: 'A',
                        limitPx: '0',
                        sz: '0.0322',
                        origSz: '0.0322',
                        orderType: 'Stop Market',
                        triggerPx: '1809.5',
                        triggerCondition: 'Price below 1809.5',
                    },
                },
            ],
        };

        expect(getOpenOrderTpslChildren(order)).toEqual([
            {
                oid: 2,
                side: 'A',
                limitPx: '0',
                sz: '0.0322',
                origSz: '0.0322',
                orderType: 'Take Profit Market',
                triggerPx: '1918.6',
                triggerCondition: 'Price above 1918.6',
            },
            {
                oid: 3,
                side: 'A',
                limitPx: '0',
                sz: '0.0322',
                origSz: '0.0322',
                orderType: 'Stop Market',
                triggerPx: '1809.5',
                triggerCondition: 'Price below 1809.5',
            },
        ]);
    });

    it('does not treat a standalone trigger order as a parent with attached TP/SL', () => {
        expect(
            getOpenOrderTpslChildren({
                oid: 2,
                side: 'A',
                limitPx: '0',
                sz: '0.0322',
                origSz: '0.0322',
                triggerPx: '1918.6',
                reduceOnly: true,
                orderType: 'Take Profit Market',
            }),
        ).toEqual([]);
    });
});
