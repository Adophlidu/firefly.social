import { describe, expect, it } from 'vitest';

import {
    formatPerpsFundingPaymentUsd,
    formatPerpsMarginUsd,
    formatPerpsMarketUsd,
    formatPerpsPnlUsd,
} from '@/components/Perps/perpsNumberPresentation.js';

describe('formatPerpsMarketUsd', () => {
    it('compacts million and billion values while preserving the exact value', () => {
        expect(formatPerpsMarketUsd('930897388')).toEqual({
            display: '$930.9M',
            exact: '$930,897,388',
        });
        expect(formatPerpsMarketUsd('2248135668')).toEqual({
            display: '$2.25B',
            exact: '$2,248,135,668',
        });
    });

    it('keeps values below one million unabridged', () => {
        expect(formatPerpsMarketUsd('999999')).toEqual({
            display: '$999,999',
            exact: '$999,999',
        });
    });
});

describe('formatPerpsMarginUsd', () => {
    it('compacts large margin values while preserving cents in the exact value', () => {
        expect(formatPerpsMarginUsd('66666666666.666')).toEqual({
            display: '$66.67B',
            exact: '$66,666,666,666.67',
        });
        expect(formatPerpsMarginUsd('1234.56')).toEqual({
            display: '$1.23K',
            exact: '$1,234.56',
        });
    });

    it('keeps smaller margin values unabridged', () => {
        expect(formatPerpsMarginUsd('999.99')).toEqual({
            display: '$999.99',
            exact: '$999.99',
        });
    });
});

describe('formatPerpsFundingPaymentUsd', () => {
    it('compacts large funding payments while preserving the exact value', () => {
        expect(formatPerpsFundingPaymentUsd('-226206.55')).toEqual({
            display: '$226.21K',
            exact: '$226,206.55',
        });
        expect(formatPerpsFundingPaymentUsd('226206.55')).toEqual({
            display: '-$226.21K',
            exact: '-$226,206.55',
        });
    });

    it('keeps smaller funding payments unabridged', () => {
        expect(formatPerpsFundingPaymentUsd('-999.99')).toEqual({
            display: '$999.99',
            exact: '$999.99',
        });
    });
});

describe('formatPerpsPnlUsd', () => {
    it('compacts large profit and loss values while preserving the exact value', () => {
        expect(formatPerpsPnlUsd('587845.8')).toEqual({
            display: '+$587.85K',
            exact: '+$587,845.80',
        });
        expect(formatPerpsPnlUsd('-587845.8')).toEqual({
            display: '-$587.85K',
            exact: '-$587,845.80',
        });
    });

    it('keeps smaller profit and loss values unabridged', () => {
        expect(formatPerpsPnlUsd('999.99')).toEqual({
            display: '+$999.99',
            exact: '+$999.99',
        });
    });
});
