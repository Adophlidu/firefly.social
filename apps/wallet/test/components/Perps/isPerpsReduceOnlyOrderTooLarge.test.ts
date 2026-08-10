import { describe, expect, it } from 'vitest';

import { isPerpsReduceOnlyOrderTooLarge } from '#/components/Perps/isPerpsReduceOnlyOrderTooLarge.js';

describe('isPerpsReduceOnlyOrderTooLarge', () => {
    it('rejects reduce-only orders without a position', () => {
        expect(isPerpsReduceOnlyOrderTooLarge({ isBuy: true, orderSize: '1' })).toBe(true);
        expect(isPerpsReduceOnlyOrderTooLarge({ isBuy: false, orderSize: '1' })).toBe(true);
    });

    it('rejects reduce-only orders in the same direction as the position', () => {
        expect(isPerpsReduceOnlyOrderTooLarge({ isBuy: true, orderSize: '1', positionSize: '2' })).toBe(true);
        expect(isPerpsReduceOnlyOrderTooLarge({ isBuy: false, orderSize: '1', positionSize: '-2' })).toBe(true);
    });

    it('accepts orders that partially or fully reduce the position', () => {
        expect(isPerpsReduceOnlyOrderTooLarge({ isBuy: true, orderSize: '1', positionSize: '-2' })).toBe(false);
        expect(isPerpsReduceOnlyOrderTooLarge({ isBuy: false, orderSize: '2', positionSize: '2' })).toBe(false);
    });

    it('rejects orders larger than the position they would reduce', () => {
        expect(isPerpsReduceOnlyOrderTooLarge({ isBuy: true, orderSize: '3', positionSize: '-2' })).toBe(true);
        expect(isPerpsReduceOnlyOrderTooLarge({ isBuy: false, orderSize: '3', positionSize: '2' })).toBe(true);
    });
});
