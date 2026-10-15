import { describe, expect, it } from 'vitest';

import { extractPerpsWithdrawFeeUsd } from '#/helpers/perpsWithdrawFee.js';
import { resolvePerpsWithdrawOutcome } from '#/helpers/perpsWithdrawStatus.js';

describe('extractPerpsWithdrawFeeUsd', () => {
    it('sums the top-level fee breakdown (gas + relayer + app)', () => {
        const quote = {
            fees: {
                gas: { amountUsd: '0.11' },
                relayer: { amountUsd: 0.22 },
                app: { amountUsd: '0.33' },
                subsidized: { amountUsd: '0' },
            },
        };
        expect(extractPerpsWithdrawFeeUsd(quote)).toBeCloseTo(0.66, 8);
    });

    it('subtracts the subsidized part the sponsor pays', () => {
        const quote = {
            fees: {
                gas: { amountUsd: '1' },
                relayer: { amountUsd: '2' },
                app: { amountUsd: '0' },
                subsidized: { amountUsd: '1.5' },
            },
        };
        expect(extractPerpsWithdrawFeeUsd(quote)).toBe(1.5);
    });

    it('reads the real Hyperliquid quote shape: fees on top, null on every step', () => {
        const quote = {
            fees: {
                gas: { amountUsd: '0' },
                relayer: { amountUsd: '0.003869' },
                app: { amountUsd: '0' },
                subsidized: { amountUsd: '0' },
            },
            steps: [
                { id: 'authorize', fees: null },
                { id: 'deposit', fees: null },
            ],
        };
        expect(extractPerpsWithdrawFeeUsd(quote)).toBeCloseTo(0.003869, 8);
    });

    it('returns null when no fee fields are present', () => {
        expect(extractPerpsWithdrawFeeUsd({ steps: [{ id: 'deposit' }] })).toBeNull();
        expect(extractPerpsWithdrawFeeUsd({})).toBeNull();
        expect(extractPerpsWithdrawFeeUsd(null)).toBeNull();
    });

    it('treats an explicit 0 fee as known (fee-free relay route)', () => {
        expect(extractPerpsWithdrawFeeUsd({ fees: { gas: { amountUsd: 0 }, relayer: { amountUsd: '0' } } })).toBe(0);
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
