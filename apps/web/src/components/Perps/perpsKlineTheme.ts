import { DARK_THEME, type KlineTheme, LIGHT_THEME } from '@dimensiondev/kline-core';

export const FIREFLY_LIGHT_KLINE_THEME: KlineTheme = {
    ...LIGHT_THEME,
    background: '#ffffff',
    grid: '#f4f4f4',
    axisLine: '#e7e7e7',
    axisText: '#767676',
    upColor: '#3dc233',
    downColor: '#ff3545',
    volumeUp: 'rgba(61, 194, 51, 0.4)',
    volumeDown: 'rgba(255, 53, 69, 0.4)',
    crosshair: '#b1b1b1',
    crosshairLabelBg: '#181818',
    crosshairLabelText: '#ffffff',
    lastPriceLabelText: '#ffffff',
    legendText: '#07101b',
    tooltipBg: 'rgba(24, 24, 24, 0.9)',
    tooltipText: '#ffffff',
    areaLine: '#4c4aa9',
    areaTop: 'rgba(76, 74, 169, 0.2)',
    areaBottom: 'rgba(76, 74, 169, 0)',
    drawingLine: '#4c4aa9',
    drawingHandle: '#181818',
    orderLine: '#4c4aa9',
};

export const FIREFLY_DARK_KLINE_THEME: KlineTheme = {
    ...DARK_THEME,
    background: '#030303',
    grid: 'rgba(255, 255, 255, 0.18)',
    axisLine: 'rgba(255, 255, 255, 0.25)',
    axisText: 'rgba(255, 255, 255, 0.78)',
    upColor: '#3dc233',
    downColor: '#ff3545',
    // 0.7, not 0.4: on #030303 the 40% bars were 1.7:1 (red) and 2.1:1 (green), below the 3:1 a
    // chart mark needs; 0.7 gives 3.2:1 and 4.6:1 (#11829 M24). The candles are 5.7:1 and 8.8:1.
    volumeUp: 'rgba(61, 194, 51, 0.7)',
    volumeDown: 'rgba(255, 53, 69, 0.7)',
    crosshair: 'rgba(255, 255, 255, 0.44)',
    crosshairLabelBg: 'rgba(255, 255, 255, 0.9)',
    crosshairLabelText: '#181818',
    lastPriceLabelText: '#ffffff',
    legendText: '#f5f5f5',
    tooltipBg: 'rgba(255, 255, 255, 0.9)',
    tooltipText: '#181818',
    areaLine: '#ac9df6',
    areaTop: 'rgba(172, 157, 246, 0.28)',
    areaBottom: 'rgba(172, 157, 246, 0)',
    drawingLine: '#ac9df6',
    drawingHandle: '#ffffff',
    orderLine: '#ac9df6',
};

/**
 * The chart paints its own background on a canvas, so it cannot follow `--color-bottom`. These
 * are that token's values under the Christmas skin (packages/design/styles/festive.css); without
 * them the chart sits on the card as a slab of a different colour. Everything else is shared:
 * the skin leaves trading colours alone.
 */
const FESTIVE_LIGHT_BACKGROUND = '#fbfdff';
const FESTIVE_DARK_BACKGROUND = '#060e18';

const FIREFLY_FESTIVE_LIGHT_KLINE_THEME: KlineTheme = {
    ...FIREFLY_LIGHT_KLINE_THEME,
    background: FESTIVE_LIGHT_BACKGROUND,
};

const FIREFLY_FESTIVE_DARK_KLINE_THEME: KlineTheme = {
    ...FIREFLY_DARK_KLINE_THEME,
    background: FESTIVE_DARK_BACKGROUND,
};

/**
 * Colours of the trading lines the chart draws over the candles (position, orders, liquidation).
 * Long/short follow the candle colours; the liquidation line uses the `--color-warn` token of each
 * theme (#875600 light, #ffb100 dark) so it never reads as one of the user's own orders.
 */
export interface PerpsChartLineColors {
    long: string;
    short: string;
    liquidation: string;
}

const LIGHT_CHART_LINE_COLORS: PerpsChartLineColors = { long: '#3dc233', short: '#ff3545', liquidation: '#875600' };
const DARK_CHART_LINE_COLORS: PerpsChartLineColors = { long: '#3dc233', short: '#ff3545', liquidation: '#ffb100' };

export function resolvePerpsChartLineColors(isDarkMode: boolean): PerpsChartLineColors {
    return isDarkMode ? DARK_CHART_LINE_COLORS : LIGHT_CHART_LINE_COLORS;
}

/**
 * Colours of another trader's buys and sells (`?trader=`) and of their position line. Blue and
 * orange, not the candle green and red, so they never read as the viewer's own fills. The badge
 * letter is drawn in the theme's `tooltipText` (white in light mode, #181818 in dark mode), so the
 * light pair is dark enough for white text and the dark pair light enough for near-black text.
 */
export interface PerpsChartOverlayColors {
    buy: string;
    sell: string;
}

const LIGHT_CHART_OVERLAY_COLORS: PerpsChartOverlayColors = { buy: '#2f5bd3', sell: '#b85400' };
const DARK_CHART_OVERLAY_COLORS: PerpsChartOverlayColors = { buy: '#7ea6ff', sell: '#ffa94d' };

export function resolvePerpsChartOverlayColors(isDarkMode: boolean): PerpsChartOverlayColors {
    return isDarkMode ? DARK_CHART_OVERLAY_COLORS : LIGHT_CHART_OVERLAY_COLORS;
}

export function resolvePerpsKlineTheme(isDarkMode: boolean, isFestiveSkin: boolean): KlineTheme {
    if (isFestiveSkin) return isDarkMode ? FIREFLY_FESTIVE_DARK_KLINE_THEME : FIREFLY_FESTIVE_LIGHT_KLINE_THEME;
    return isDarkMode ? FIREFLY_DARK_KLINE_THEME : FIREFLY_LIGHT_KLINE_THEME;
}
