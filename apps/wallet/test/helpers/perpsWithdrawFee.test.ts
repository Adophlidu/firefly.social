import { describe, expect, it } from 'vitest';

import {
    extractPerpsWithdrawFeeUsd,
    extractPerpsWithdrawMinReceive,
    extractPerpsWithdrawReceive,
    resolvePerpsWithdrawSendAmount,
} from '#/helpers/perpsWithdrawFee.js';
import { resolvePerpsWithdrawOutcome } from '#/helpers/perpsWithdrawStatus.js';
import type { PerpsWithdrawStatus } from '#/providers/types/Firefly.js';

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
    it('maps the relay statuses older backends passed through onto four outcomes', () => {
        expect(resolvePerpsWithdrawOutcome({ status: 'waiting' })).toBe('pending');
        expect(resolvePerpsWithdrawOutcome({ status: 'depositing' })).toBe('pending');
        expect(resolvePerpsWithdrawOutcome({ status: 'pending' })).toBe('pending');
        expect(resolvePerpsWithdrawOutcome({ status: 'submitted' })).toBe('pending');
        expect(resolvePerpsWithdrawOutcome({ status: 'success' })).toBe('success');
        expect(resolvePerpsWithdrawOutcome({ status: 'delayed' })).toBe('delayed');
        expect(resolvePerpsWithdrawOutcome({ status: 'refund' })).toBe('failed');
        expect(resolvePerpsWithdrawOutcome({ status: 'failure' })).toBe('failed');
    });

    it('reads the mapped statuses and the raw relay status the backend returns now', () => {
        expect(resolvePerpsWithdrawOutcome({ status: 'fail', relayStatus: 'refund' })).toBe('failed');
        expect(resolvePerpsWithdrawOutcome({ status: 'pending', relayStatus: 'delayed' })).toBe('delayed');
        expect(resolvePerpsWithdrawOutcome({ status: 'pending', relayStatus: 'waiting' })).toBe('pending');
        expect(resolvePerpsWithdrawOutcome({ status: 'success', relayStatus: 'success' })).toBe('success');
    });

    it('keeps polling on a status it does not know', () => {
        expect(resolvePerpsWithdrawOutcome({ status: 'unknown' as unknown as PerpsWithdrawStatus['status'] })).toBe(
            'pending',
        );
    });
});

describe('extractPerpsWithdrawReceive', () => {
    const currency = { symbol: 'pUSD', decimals: 6 };

    it('prefers the minimum after slippage, in decimal units', () => {
        expect(
            extractPerpsWithdrawReceive({
                details: { currencyOut: { currency, amountFormatted: '4.88', minimumAmount: '4870000' } },
            }),
        ).toEqual({ amount: '4.87', symbol: 'pUSD' });
    });

    it('falls back to the estimate without a usable minimum', () => {
        expect(
            extractPerpsWithdrawReceive({ details: { currencyOut: { currency, amountFormatted: '4.88' } } }),
        ).toEqual({
            amount: '4.88',
            symbol: 'pUSD',
        });
        expect(
            extractPerpsWithdrawReceive({
                details: {
                    currencyOut: { currency: { symbol: 'pUSD' }, amountFormatted: '4.88', minimumAmount: '4870000' },
                },
            }),
        ).toEqual({ amount: '4.88', symbol: 'pUSD' });
    });

    it('gives no estimate without a token or a positive amount', () => {
        expect(extractPerpsWithdrawReceive(undefined)).toBeNull();
        expect(extractPerpsWithdrawReceive({ fees: {} })).toBeNull();
        expect(extractPerpsWithdrawReceive({ details: { currencyOut: { amountFormatted: '4.88' } } })).toBeNull();
        expect(
            extractPerpsWithdrawReceive({ details: { currencyOut: { currency, amountFormatted: '0' } } }),
        ).toBeNull();
    });
});

describe('resolvePerpsWithdrawSendAmount', () => {
    it('sends the amount less the 1 USDC transfer gas', () => {
        // The prod case: the whole 7.95 balance leaves the account, 6.95 of it is sent.
        expect(resolvePerpsWithdrawSendAmount('7.95')).toBe('6.95');
        expect(resolvePerpsWithdrawSendAmount('1.01')).toBe('0.01');
    });

    it('sends nothing when the amount does not cover the gas', () => {
        expect(resolvePerpsWithdrawSendAmount('1')).toBe('0');
        expect(resolvePerpsWithdrawSendAmount('0.5')).toBe('0');
        expect(resolvePerpsWithdrawSendAmount('')).toBe('0');
    });
});

describe('extractPerpsWithdrawMinReceive', () => {
    it('reads currencyOut.minimumAmount in the currency decimals', () => {
        const quote = {
            details: { currencyOut: { currency: { decimals: 18 }, minimumAmount: '4950000000000000000' } },
        };
        expect(extractPerpsWithdrawMinReceive(quote, 6)).toBe('4.95');
    });

    it('falls back to the estimate and to the given decimals', () => {
        expect(extractPerpsWithdrawMinReceive({ details: { currencyOut: { amount: '4990000' } } }, 6)).toBe('4.99');
    });

    it('is null without a usable amount', () => {
        expect(extractPerpsWithdrawMinReceive(null, 6)).toBeNull();
        expect(extractPerpsWithdrawMinReceive({ steps: [] }, 6)).toBeNull();
        expect(extractPerpsWithdrawMinReceive({ details: { currencyOut: { minimumAmount: '1.5' } } }, 6)).toBeNull();
    });
});
