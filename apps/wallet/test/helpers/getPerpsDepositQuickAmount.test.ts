import { describe, expect, it } from 'vitest';

import { getPerpsDepositQuickAmount, getPerpsDepositQuickInputValue } from '#/helpers/getPerpsDepositQuickAmount.js';

describe(getPerpsDepositQuickAmount, () => {
    it('uses the full token balance when gas is paid with another token', () => {
        expect(getPerpsDepositQuickAmount('20.2049', 1, 6, null)).toBe('20.2049');
    });

    it('reserves gas when depositing the native token', () => {
        expect(getPerpsDepositQuickAmount('1', 1, 18, '0.0125')).toBe('0.9875');
    });

    it('does not apply the gas reserve to percentage shortcuts', () => {
        expect(getPerpsDepositQuickAmount('20.2049', 0.75, 6, '0.01')).toBe('15.153675');
    });

    it('never returns a negative maximum amount', () => {
        expect(getPerpsDepositQuickAmount('0.001', 1, 18, '0.002')).toBe('0');
    });
});

describe(getPerpsDepositQuickInputValue, () => {
    it('formats the USD input value to two decimal places', () => {
        expect(getPerpsDepositQuickInputValue('20.204864', true, 1)).toBe('20.20');
        expect(getPerpsDepositQuickInputValue('20.204864', true, 0.9995)).toBe('20.19');
    });

    it('preserves token precision in token input mode', () => {
        expect(getPerpsDepositQuickInputValue('20.204864', false, 0.9995)).toBe('20.204864');
    });
});
