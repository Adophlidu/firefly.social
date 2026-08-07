import { describe, expect, it } from 'vitest';

import { resolvePerpsDepositTokenPrice } from '#/hooks/perps/usePerpsDepositToken.js';

describe(resolvePerpsDepositTokenPrice, () => {
    it('prefers the token detail market price over the wallet asset valuation price', () => {
        expect(resolvePerpsDepositTokenPrice(0.9994061525, 1.0009008107296566)).toBe(0.9994061525);
    });

    it('falls back to the wallet asset valuation price', () => {
        expect(resolvePerpsDepositTokenPrice(undefined, 1.0009008107296566)).toBe(1.0009008107296566);
    });

    it('falls back to zero when neither endpoint provides a price', () => {
        expect(resolvePerpsDepositTokenPrice()).toBe(0);
    });
});
