import { describe, expect, it } from 'vitest';

import { getPerpsOrderBookSubscriptionParams } from '@/components/Perps/usePerpsOrderBook.js';

describe('perps order book subscription', () => {
    it('uses full precision for the first price step', () => {
        expect(getPerpsOrderBookSubscriptionParams(0)).toEqual({});
    });

    it('uses Hyperliquid aggregation parameters for larger price steps', () => {
        expect(getPerpsOrderBookSubscriptionParams(1)).toEqual({ nSigFigs: 5, mantissa: 2 });
        expect(getPerpsOrderBookSubscriptionParams(3)).toEqual({ nSigFigs: 4 });
    });
});
