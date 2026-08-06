import { describe, expect, it } from 'vitest';

import { computePerpsDepositExecutionFee } from '@/helpers/perpsDepositExecutionFee.js';

describe(computePerpsDepositExecutionFee, () => {
    it('returns the difference between the input and estimated received amounts', () => {
        expect(computePerpsDepositExecutionFee('10', '8.75')).toBe('1.25');
    });

    it('uses the displayed received amount so the displayed total remains consistent', () => {
        expect(computePerpsDepositExecutionFee('1', '0.979467')).toBe('0.03');
    });

    it.each([
        ['', '8'],
        ['10', ''],
        ['invalid', '8'],
        ['10', 'invalid'],
        ['0', '0'],
        ['10', '0'],
        ['10', '10'],
        ['10', '11'],
        ['-10', '8'],
        ['10', '-8'],
    ])('returns null for unsupported values (%s, %s)', (inputUsd, estimatedReceivedUsd) => {
        expect(computePerpsDepositExecutionFee(inputUsd, estimatedReceivedUsd)).toBeNull();
    });
});
