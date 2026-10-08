import { describe, expect, it } from 'vitest';

import { extractPerpsWithdrawFeeUsd } from '#/helpers/perpsWithdrawFee.js';
import { resolvePerpsWithdrawOutcome } from '#/helpers/perpsWithdrawStatus.js';

describe('extractPerpsWithdrawFeeUsd', () => {
    it('sums every step fee in USD', () => {
        const quote = {
            steps: [
                { id: 'authorize', fees: [{ amountInUsd: '0.11' }] },
                { id: 'deposit', fees: [{ amountInUsd: 0.22 }, { amountInUsd: 0.33 }] },
            ],
        };
        expect(extractPerpsWithdrawFeeUsd(quote)).toBeCloseTo(0.66, 8);
    });

    it('returns null when no fee fields are present', () => {
        expect(extractPerpsWithdrawFeeUsd({ steps: [{ id: 'deposit' }] })).toBeNull();
        expect(extractPerpsWithdrawFeeUsd({})).toBeNull();
        expect(extractPerpsWithdrawFeeUsd(null)).toBeNull();
    });

    it('treats an explicit 0 fee as known (fee-free relay route)', () => {
        expect(extractPerpsWithdrawFeeUsd({ steps: [{ fees: [{ amountInUsd: 0 }] }] })).toBe(0);
    });
});

describe('resolvePerpsWithdrawOutcome', () => {
    it('maps the eight relay statuses onto four outcomes', () => {
        expect(resolvePerpsWithdrawOutcome('waiting')).toBe('pending');
        expect(resolvePerpsWithdrawOutcome('depositing')).toBe('pending');
        expect(resolvePerpsWithdrawOutcome('pending')).toBe('pending');
        expect(resolvePerpsWithdrawOutcome('submitted')).toBe('pending');
        expect(resolvePerpsWithdrawOutcome('success')).toBe('success');
        expect(resolvePerpsWithdrawOutcome('delayed')).toBe('delayed');
        expect(resolvePerpsWithdrawOutcome('refund')).toBe('failed');
        expect(resolvePerpsWithdrawOutcome('failure')).toBe('failed');
    });
});
