import { describe, expect, it } from 'vitest';

import {
    CRYPTO_PRICE_CHART_MARGIN,
    getLivePriceChartRightMargin,
} from '#/components/Prediction/AssetPriceChart/chartLayout.js';

describe('getLivePriceChartRightMargin', () => {
    it('keeps the shared margin while nothing is measured', () => {
        expect(getLivePriceChartRightMargin(0)).toBe(CRYPTO_PRICE_CHART_MARGIN.right);
        expect(getLivePriceChartRightMargin(Number.NaN)).toBe(CRYPTO_PRICE_CHART_MARGIN.right);
    });

    it('keeps the shared margin for short prices', () => {
        expect(getLivePriceChartRightMargin(20)).toBe(CRYPTO_PRICE_CHART_MARGIN.right);
    });

    it('fits the badge of a long price such as $123,456.78', () => {
        // 11 characters of 11px monospace ≈ 72.6px; the badge ends 18px past the text.
        expect(getLivePriceChartRightMargin(72.6)).toBe(93);
        expect(getLivePriceChartRightMargin(72.6)).toBeGreaterThanOrEqual(72.6 + 18);
    });
});
