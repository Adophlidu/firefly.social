import { describe, expect, it } from 'vitest';

import {
    formatPerpsFundingPaymentUsd,
    formatPerpsMarginUsd,
    formatPerpsPnlUsd,
    formatPerpsPnlUsdc,
    formatPerpsPriceUsd,
    getPerpsClosedPnl,
    getPerpsFundingPaymentPresentation,
} from '@/components/Perps/formatPerpsPresentation.js';

describe('compact position amounts', () => {
    it('formats large PnL values and preserves the exact value', () => {
        expect(formatPerpsPnlUsd('587845.8')).toEqual({
            display: '+$587.85K',
            exact: '+$587,845.80',
        });
        expect(formatPerpsPnlUsd('-587845.8')).toEqual({
            display: '-$587.85K',
            exact: '-$587,845.80',
        });
    });

    it('formats large margin values and preserves the exact value', () => {
        expect(formatPerpsMarginUsd('66666666666.666')).toEqual({
            display: '$66.67B',
            exact: '$66,666,666,666.67',
        });
    });

    it('formats large funding payments and preserves the payment direction', () => {
        expect(formatPerpsFundingPaymentUsd('-226206.55')).toEqual({
            display: '$226.21K',
            exact: '$226,206.55',
        });
        expect(formatPerpsFundingPaymentUsd('226206.55')).toEqual({
            display: '-$226.21K',
            exact: '-$226,206.55',
        });
    });

    it('keeps smaller amounts unabridged', () => {
        expect(formatPerpsPnlUsd('999.99').display).toBe('+$999.99');
        expect(formatPerpsMarginUsd('999.99').display).toBe('$999.99');
        expect(formatPerpsFundingPaymentUsd('-999.99').display).toBe('$999.99');
    });
});

describe('getPerpsClosedPnl', () => {
    it.each(['Open Long', 'Open Short'])('omits pnl for an %s fill', (direction) => {
        expect(getPerpsClosedPnl(direction, '0')).toBeNull();
    });

    it.each(['Close Long', 'Close Short'])('uses the reported pnl for a %s fill', (direction) => {
        expect(getPerpsClosedPnl(direction, '0.03')?.toFixed(2)).toBe('0.03');
    });

    it('retains zero pnl for a break-even closing fill', () => {
        expect(getPerpsClosedPnl('Close Long', '0')?.toFixed(2)).toBe('0.00');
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
