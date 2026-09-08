import type { OrderSuccessResponse } from '@nktkas/hyperliquid/api/exchange';
import { describe, expect, it } from 'vitest';

import { getPerpsOrderNotificationResults } from '#/components/Perps/getPerpsOrderNotificationResults.js';

function response(statuses: OrderSuccessResponse['response']['data']['statuses']): OrderSuccessResponse {
    return { status: 'ok', response: { type: 'order', data: { statuses } } };
}

describe('order acknowledgement notification keys', () => {
    it('keeps every order in a batch close, including resting close orders', () => {
        expect(
            getPerpsOrderNotificationResults(
                response([{ filled: { oid: 11, totalSz: '1', avgPx: '100' } }, { resting: { oid: 12 } }]),
            ),
        ).toEqual([
            { orderId: 11, status: 'filled', amount: '1', averagePrice: '100' },
            { orderId: 12, status: 'open' },
        ]);
    });

    it('does not claim attached TP/SL orders along with the primary placement', () => {
        expect(
            getPerpsOrderNotificationResults(response([{ resting: { oid: 11 } }, { resting: { oid: 12 } }]), true),
        ).toEqual([{ orderId: 11, status: 'open' }]);
    });

    it('does not mistake a child order for an asynchronous primary acknowledgement', () => {
        expect(getPerpsOrderNotificationResults(response(['waitingForFill', { resting: { oid: 12 } }]), true)).toEqual(
            [],
        );
    });
    it('retains actual execution details and the requested size for partial market fills', () => {
        expect(
            getPerpsOrderNotificationResults(
                response([{ filled: { oid: 11, totalSz: '0.5', avgPx: '123.45' } }]),
                true,
                [{ coin: 'xyz:XYZ100', side: 'A', total: '2' }],
            ),
        ).toEqual([
            {
                orderId: 11,
                status: 'filled',
                coin: 'xyz:XYZ100',
                side: 'A',
                total: '2',
                amount: '0.5',
                averagePrice: '123.45',
            },
        ]);
    });
});
