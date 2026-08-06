import type { OrderSuccessResponse } from '@nktkas/hyperliquid/api/exchange';
import { describe, expect, it } from 'vitest';

import { resolvePerpsOrderOutcome } from '#/components/Perps/resolvePerpsOrderOutcome.js';

function response(statuses: OrderSuccessResponse['response']['data']['statuses']): OrderSuccessResponse {
    return { status: 'ok', response: { type: 'order', data: { statuses } } };
}

describe('resolvePerpsOrderOutcome', () => {
    it('resolves a filled primary order', () => {
        expect(resolvePerpsOrderOutcome(response([{ filled: { totalSz: '0.1', avgPx: '100', oid: 1 } }]))).toBe(
            'filled',
        );
    });

    it('resolves a resting primary order', () => {
        expect(resolvePerpsOrderOutcome(response([{ resting: { oid: 1 } }]))).toBe('resting');
    });

    it('uses the primary order before attached TP/SL orders', () => {
        expect(
            resolvePerpsOrderOutcome(
                response([{ filled: { totalSz: '0.1', avgPx: '100', oid: 1 } }, { resting: { oid: 2 } }]),
            ),
        ).toBe('filled');
    });

    it('leaves asynchronous exchange statuses unresolved', () => {
        expect(resolvePerpsOrderOutcome(response(['waitingForFill']))).toBeUndefined();
    });
});
