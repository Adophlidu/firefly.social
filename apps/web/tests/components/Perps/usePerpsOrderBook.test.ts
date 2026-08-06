import { describe, expect, it } from 'vitest';

import {
    getFastL2SubscriptionParams,
    getPerpsOrderBookSubscriptionParams,
} from '#/components/Perps/usePerpsOrderBook.js';

describe('perps order book subscription', () => {
    it('uses full precision for the first price step', () => {
        expect(getPerpsOrderBookSubscriptionParams(0)).toEqual({});
    });

    it('uses Hyperliquid aggregation parameters for larger price steps', () => {
        expect(getPerpsOrderBookSubscriptionParams(1)).toEqual({ nSigFigs: 5, mantissa: 2 });
        expect(getPerpsOrderBookSubscriptionParams(3)).toEqual({ nSigFigs: 4 });
    });

    it('maps public aggregation parameters to Fast L2 compact parameters', () => {
        expect(getFastL2SubscriptionParams('BTC', 0)).toEqual({ type: 'l2', c: 'BTC' });
        expect(getFastL2SubscriptionParams('BTC', 1)).toEqual({ type: 'l2', c: 'BTC', s: 5, m: 2 });
    });
});
