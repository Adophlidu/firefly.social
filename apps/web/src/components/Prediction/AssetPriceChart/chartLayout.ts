import { CRYPTO_PRICE_CHART_HEIGHT } from '#/constants/bets.js';

/** Shared chart margins — History (Recharts) and Live (liveline overlay) use the same plot box. */
export const CRYPTO_PRICE_CHART_MARGIN = { top: 8, right: 52, left: 0, bottom: 32 } as const;

export const CRYPTO_PRICE_CHART_LABEL_INSET = 6;

/** liveline's `labelFont`, used for its Y-axis labels and the current-price badge. */
export const LIVELINE_LABEL_FONT = '11px "SF Mono", Menlo, Monaco, "Cascadia Code", monospace';

/**
 * liveline draws Y-axis labels at `plotRight + 8` and the badge from `plotRight - 7` with 25px of
 * padding and tail around the text, so the badge ends 18px past the text width. Plus 2px slack.
 */
const LIVELINE_LABEL_OVERHANG = 20;

/**
 * Right margin for the live chart: wide enough that the price badge and Y-axis labels (both placed
 * right of the plot by liveline) stay inside the chart instead of widening the page.
 */
export function getLivePriceChartRightMargin(labelWidth: number): number {
    if (!Number.isFinite(labelWidth) || labelWidth <= 0) return CRYPTO_PRICE_CHART_MARGIN.right;
    return Math.max(CRYPTO_PRICE_CHART_MARGIN.right, Math.ceil(labelWidth) + LIVELINE_LABEL_OVERHANG);
}

export function getCryptoPricePlotHeight(): number {
    return CRYPTO_PRICE_CHART_HEIGHT - CRYPTO_PRICE_CHART_MARGIN.top - CRYPTO_PRICE_CHART_MARGIN.bottom;
}
