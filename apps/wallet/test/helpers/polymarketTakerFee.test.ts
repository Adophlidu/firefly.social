import { BigNumber } from 'bignumber.js';
import { describe, expect, it } from 'vitest';

import {
    computePolymarketMarketBuyFeeUsd,
    computePolymarketMarketBuyMaxInputUsd,
    parsePolymarketTakerFeeRate,
} from '#/helpers/polymarketTakerFee';

describe('parsePolymarketTakerFeeRate', () => {
    it('returns 0 when fees are disabled', () => {
        expect(parsePolymarketTakerFeeRate(false, { rate: 0.02 }).toNumber()).toBe(0);
        expect(parsePolymarketTakerFeeRate(null, { rate: 0.02 }).toNumber()).toBe(0);
    });

    it('returns 0 without a schedule rate', () => {
        expect(parsePolymarketTakerFeeRate(true, null).toNumber()).toBe(0);
        expect(parsePolymarketTakerFeeRate(true, {}).toNumber()).toBe(0);
        expect(parsePolymarketTakerFeeRate(true, { rate: null }).toNumber()).toBe(0);
    });

    it('parses the enabled rate', () => {
        expect(parsePolymarketTakerFeeRate(true, { rate: 0.02 }).toNumber()).toBe(0.02);
    });

    it('clamps invalid rates to 0', () => {
        expect(parsePolymarketTakerFeeRate(true, { rate: -1 }).toNumber()).toBe(0);
        expect(parsePolymarketTakerFeeRate(true, { rate: Number.NaN }).toNumber()).toBe(0);
    });
});

describe('computePolymarketMarketBuyFeeUsd', () => {
    it('fee = input · feeRate · (1 - avgPrice), rounded to 5dp', () => {
        // shares = 13.4495 / 0.5 = 26.899; fee = 26.899 · 0.02 · 0.25 = 0.134495 → 0.1345
        expect(computePolymarketMarketBuyFeeUsd('13.4495', 0.02, 0.5).toNumber()).toBe(0.1345);
    });

    it('returns 0 for fee-free markets', () => {
        expect(computePolymarketMarketBuyFeeUsd('13.4495', 0, 0.5).toNumber()).toBe(0);
    });

    it('returns 0 for an invalid avg price', () => {
        expect(computePolymarketMarketBuyFeeUsd('13.4495', 0.02, 0).toNumber()).toBe(0);
        expect(computePolymarketMarketBuyFeeUsd('13.4495', 0.02, 1).toNumber()).toBe(0);
    });
});

describe('computePolymarketMarketBuyMaxInputUsd', () => {
    it('fee-free markets fall back to the balance, truncated to cents', () => {
        // FW-8144: feeRate 0 must keep today's behavior — full balance, cents-truncated.
        expect(computePolymarketMarketBuyMaxInputUsd('13.4495', 0, 0.5)).toBe('13.44');
    });

    it('subtracts the taker fee a full-balance order would incur (MX-18819 parity)', () => {
        // fee(13.4495) = 0.1345 → 13.4495 - 0.1345 = 13.315 → truncated to cents
        expect(computePolymarketMarketBuyMaxInputUsd('13.4495', 0.02, 0.5)).toBe('13.31');
    });

    it('handles an exact-2dp balance', () => {
        // fee(13.44) = 0.1344 → 13.44 - 0.1344 = 13.3056 → '13.30'
        expect(computePolymarketMarketBuyMaxInputUsd('13.44', 0.02, 0.5)).toBe('13.30');
    });

    it('accepts numeric balances (form passes availableAmount || 0)', () => {
        expect(computePolymarketMarketBuyMaxInputUsd(13.4495, 0.02, 0.5)).toBe('13.31');
        expect(computePolymarketMarketBuyMaxInputUsd(0, 0.02, 0.5)).toBe('0');
    });

    it('returns 0 when the fee eats the whole balance', () => {
        // feeRate 2 at p=0.5 → k = feeRate·(1-p) = 1 → fee = balance exactly
        expect(computePolymarketMarketBuyMaxInputUsd('13.44', 2, 0.5)).toBe('0');
    });

    it('returns 0 for zero, negative, or invalid balances', () => {
        expect(computePolymarketMarketBuyMaxInputUsd('0', 0.02, 0.5)).toBe('0');
        expect(computePolymarketMarketBuyMaxInputUsd('-5', 0.02, 0.5)).toBe('0');
        expect(computePolymarketMarketBuyMaxInputUsd(Number.NaN, 0.02, 0.5)).toBe('0');
    });

    it('falls back to the balance when the avg price is unusable (fee computes as 0)', () => {
        expect(computePolymarketMarketBuyMaxInputUsd('13.4495', 0.02, 0)).toBe('13.44');
        expect(computePolymarketMarketBuyMaxInputUsd('13.4495', 0.02, 1)).toBe('13.44');
    });

    it('never fills past the balance: result + fee(result) ≤ balance (FW-8144 invariant)', () => {
        const balances = ['13.4495', '13.44', '100', '1234.56', '2', '0.03', '0.004'];
        const feeRates = [0, 0.02, 0.05];
        const prices = [0.13, 0.5, 0.97];
        for (const balance of balances) {
            for (const feeRate of feeRates) {
                for (const price of prices) {
                    const max = computePolymarketMarketBuyMaxInputUsd(balance, feeRate, price);
                    const totalSpend = BigNumber(max).plus(computePolymarketMarketBuyFeeUsd(max, feeRate, price));
                    expect(totalSpend.lte(BigNumber(balance))).toBe(true);
                }
            }
        }
    });
});
