import { describe, expect, it } from 'vitest';

import { resolvePerpsOrderErrorMessage } from '@/components/Perps/resolvePerpsOrderErrorMessage.js';

describe('resolvePerpsOrderErrorMessage', () => {
    it('removes the SDK order index from a single-order failure', () => {
        expect(
            resolvePerpsOrderErrorMessage('Order 0: Order price cannot be more than 95% away from the reference price'),
        ).toBe('Order price cannot be more than 95% away from the reference price');
    });

    it('preserves the friendly minimum order value message', () => {
        expect(resolvePerpsOrderErrorMessage('Order 0: Order must have minimum value of $10.')).toBe(
            'Minimum order value is 10 USDC.',
        );
    });
});
