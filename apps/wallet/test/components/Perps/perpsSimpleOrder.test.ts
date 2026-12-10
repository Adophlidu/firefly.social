import { describe, expect, it } from 'vitest';

import {
    computePerpsSimpleOrder,
    getPerpsOpenFeeRate,
    getPerpsSimpleDefaultLeverage,
    getPerpsSimpleLeverageOptions,
    getPerpsSimpleMaxAmount,
    getPerpsSimpleMinimumAmount,
    getPerpsSimpleQuickAmounts,
} from '#/components/Perps/perpsSimpleOrder.js';

const base = { leverage: 3, price: '100', szDecimals: 3, feeRate: '0.001', minimumOrderValue: 10 };

describe('computePerpsSimpleOrder', () => {
    it('turns the amount put in into a position of amount × leverage', () => {
        const order = computePerpsSimpleOrder({ ...base, amount: '5' });

        expect(order.size).toBe('0.15');
        expect(order.notional.toFixed()).toBe('15');
        expect(order.margin.toFixed()).toBe('5');
        expect(order.fee.toFixed()).toBe('0.015');
        expect(order.error).toBeNull();
    });

    it('rounds the size down to the market precision, so the margin never exceeds the amount', () => {
        const order = computePerpsSimpleOrder({ ...base, amount: '5', price: '70000', szDecimals: 5, leverage: 5 });

        expect(order.size).toBe('0.00035');
        expect(order.notional.toFixed()).toBe('24.5');
        expect(order.margin.lte(5)).toBe(true);
    });

    it('flags a position below the minimum order value', () => {
        expect(computePerpsSimpleOrder({ ...base, amount: '3' }).error).toBe('below-minimum');
        expect(computePerpsSimpleOrder({ ...base, amount: '3.34' }).error).toBeNull();
    });

    it('asks for an amount and for a price before anything else', () => {
        expect(computePerpsSimpleOrder({ ...base, amount: '' }).error).toBe('enter-amount');
        expect(computePerpsSimpleOrder({ ...base, amount: '0' }).error).toBe('enter-amount');
        expect(computePerpsSimpleOrder({ ...base, amount: '5', price: undefined }).error).toBe('price-unavailable');
        expect(computePerpsSimpleOrder({ ...base, amount: '5', szDecimals: undefined }).error).toBe(
            'price-unavailable',
        );
        expect(computePerpsSimpleOrder({ ...base, amount: '5', price: '100' }).size).toBe('0.15');
    });
});

describe('Simple ticket amounts', () => {
    it('keeps the fee to open out of Max', () => {
        // 10 / (1 + 0.001 × 3) = 9.970...
        expect(getPerpsSimpleMaxAmount({ available: '10', leverage: 3, feeRate: '0.001' })).toBe('9.97');
        expect(getPerpsSimpleMaxAmount({ available: undefined, leverage: 3, feeRate: '0.001' })).toBe('0');
        expect(getPerpsSimpleMaxAmount({ available: '0', leverage: 3, feeRate: '0.001' })).toBe('0');
    });

    it('offers at most three quick amounts the balance covers', () => {
        const any = () => true;
        expect(getPerpsSimpleQuickAmounts('9.97', any)).toEqual([5]);
        expect(getPerpsSimpleQuickAmounts('4', any)).toEqual([]);
        expect(getPerpsSimpleQuickAmounts('1000', any)).toEqual([5, 10, 25]);
    });

    it('leaves out quick amounts whose position rounds below the minimum order value', () => {
        // 2x at 70,000 with 3 size decimals: $5, $10 and $25 all round to a size of 0.
        const reachesMinimum = (value: number) =>
            computePerpsSimpleOrder({ ...base, amount: String(value), leverage: 2, price: '70000' }).error === null;
        expect(getPerpsSimpleQuickAmounts('1000', reachesMinimum)).toEqual([50, 100]);
        // 3x at 100: $5 is a $15 position, above the minimum.
        const atThreeX = (value: number) => computePerpsSimpleOrder({ ...base, amount: String(value) }).error === null;
        expect(getPerpsSimpleQuickAmounts('1000', atThreeX)).toEqual([5, 10, 25]);
    });

    it('Max passes the fee-aware margin check', () => {
        const max = getPerpsSimpleMaxAmount({ available: '10', leverage: 3, feeRate: '0.001' });
        const order = computePerpsSimpleOrder({ ...base, amount: max });
        expect(order.margin.plus(order.fee).lte(10)).toBe(true);
        const full = computePerpsSimpleOrder({ ...base, amount: '10' });
        expect(full.margin.plus(full.fee).gt(10)).toBe(true);
    });

    it('rounds the minimum amount up to the cent', () => {
        expect(getPerpsSimpleMinimumAmount(10, 3)).toBe('3.34');
        expect(getPerpsSimpleMinimumAmount(10, 5)).toBe('2.00');
    });
});

describe('Simple ticket leverage', () => {
    it('starts at 3x, or the market maximum when that is lower', () => {
        expect(getPerpsSimpleDefaultLeverage(50)).toBe(3);
        expect(getPerpsSimpleDefaultLeverage(2)).toBe(2);
    });

    it('offers the choices the market allows', () => {
        expect(getPerpsSimpleLeverageOptions(50)).toEqual([2, 3, 5, 10]);
        expect(getPerpsSimpleLeverageOptions(5)).toEqual([2, 3, 5]);
        expect(getPerpsSimpleLeverageOptions(1)).toEqual([1]);
    });
});

describe('getPerpsOpenFeeRate', () => {
    it('adds the builder fee to the taker fee, doubled on HIP-3 markets', () => {
        expect(getPerpsOpenFeeRate({ isHip3: false, builderFee: 50 }).toFixed()).toBe('0.00095');
        expect(getPerpsOpenFeeRate({ isHip3: true, builderFee: 50 }).toFixed()).toBe('0.0014');
        expect(getPerpsOpenFeeRate({ isHip3: false }).toFixed()).toBe('0.00045');
    });
});
