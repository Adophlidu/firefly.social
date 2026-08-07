import { describe, expect, it } from 'vitest';

import { convertDepositUsdToTokenAmount } from '#/hooks/deposit/useDepositAmountConversion.js';

describe(convertDepositUsdToTokenAmount, () => {
    it('rounds down the Perps token amount to the token precision', () => {
        expect(convertDepositUsdToTokenAmount('2', 3, 6, true)).toBe('0.666666');
    });

    it('preserves the existing default rounding for other deposit flows', () => {
        expect(convertDepositUsdToTokenAmount('2', 3, 6, false)).toBe('0.666667');
    });
});
