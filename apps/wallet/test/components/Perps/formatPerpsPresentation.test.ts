import { describe, expect, it } from 'vitest';

import {
    formatPerpsPnlUsdc,
    formatPerpsPriceUsd,
    getPerpsFundingPaymentPresentation,
    getPerpsNetClosedPnl,
} from '@/components/Perps/formatPerpsPresentation.js';

describe('getPerpsNetClosedPnl', () => {
    it('uses the fee as the net loss for an opening fill', () => {
        expect(getPerpsNetClosedPnl('0', '0.02').toFixed(2)).toBe('-0.02');
    });

    it('subtracts the fee from realized pnl for a closing fill', () => {
        expect(getPerpsNetClosedPnl('0.03', '0.02').toFixed(2)).toBe('0.01');
    });

    it('includes a maker rebate in net closed pnl', () => {
        expect(getPerpsNetClosedPnl('1', '-0.01').toFixed(2)).toBe('1.01');
    });
});

describe('getPerpsFundingPaymentPresentation', () => {
    it('uses payment direction before formatting rounds the amount', () => {
        expect(getPerpsFundingPaymentPresentation('0.004')).toEqual({
            formatted: '-$0.00',
            direction: 'negative',
        });
        expect(getPerpsFundingPaymentPresentation('-0.004')).toEqual({
            formatted: '$0.00',
            direction: 'positive',
        });
    });

    it('uses a neutral direction for zero and unavailable values', () => {
        expect(getPerpsFundingPaymentPresentation('0')).toEqual({
            formatted: '$0.00',
            direction: 'neutral',
        });
        expect(getPerpsFundingPaymentPresentation(undefined)).toEqual({
            formatted: '--',
            direction: 'neutral',
        });
    });
});

describe('formatPerpsPriceUsd', () => {
    it('uses contract-dependent price precision', () => {
        expect(formatPerpsPriceUsd('29781.3', 5)).toBe('$29,781');
        expect(formatPerpsPriceUsd('1882.74', 4)).toBe('$1,882.7');
        expect(formatPerpsPriceUsd('0.00123456', 2)).toBe('$0.0012');
    });

    it('does not prefix the empty placeholder with a currency symbol', () => {
        expect(formatPerpsPriceUsd(undefined, 5)).toBe('--');
    });
});

describe('formatPerpsPnlUsdc', () => {
    it('preserves the semantic sign after rounding', () => {
        expect(formatPerpsPnlUsdc('-0.004')).toBe('-0.00 USDC');
        expect(formatPerpsPnlUsdc('0')).toBe('0.00 USDC');
        expect(formatPerpsPnlUsdc('0.004')).toBe('+0.00 USDC');
    });

    it('formats unavailable values as a USDC placeholder', () => {
        expect(formatPerpsPnlUsdc(undefined)).toBe('-- USDC');
    });
});
