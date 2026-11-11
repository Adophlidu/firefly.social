import { describe, expect, it } from 'vitest';

import {
    collectMarketCharts,
    formatMarketTime,
    formatMarketValue,
    isFlowSeries,
    marketChartTitle,
    marketSeriesLabel,
    parseMarketChart,
    priceSeries,
    primarySeries,
} from '#/marketChart.js';

const fundingRate = {
    chart: 'funding_rate',
    about: 'BTC perpetual funding rate per exchange.',
    fetched_at: '2026-11-11T07:29:40.000Z',
    order: 'newest first',
    rows: [
        { time: '2026-11-11', okx: 0.01, bybit: 0.01, binance: 0.007965, btc_price: 73776.9 },
        { time: '2026-11-10T16:00Z', okx: 0.00484086, bybit: 0.004101, btc_price: 73218.3 },
    ],
};

const chartInput = { operation: 'chart', params: { chart: 'funding_rate', limit: 30 } };

function marketPart(input: unknown, output: unknown, state = 'output-available') {
    return { type: 'dynamic-tool', toolName: 'market_data', state, input, output };
}

describe('parseMarketChart', () => {
    it('turns newest-first rows into an oldest-first series', () => {
        const chart = parseMarketChart(chartInput, fundingRate)!;
        expect(chart.chart).toBe('funding_rate');
        expect(chart.intraday).toBe(true);
        expect(chart.series).toEqual(['okx', 'bybit', 'binance', 'btc_price']);
        expect(chart.rows.map((row) => row.time)).toEqual([Date.UTC(2026, 10, 10, 16), Date.UTC(2026, 10, 11)]);
    });

    it('leaves a missing series out of the row so the line shows a gap', () => {
        const chart = parseMarketChart(chartInput, fundingRate)!;
        expect('binance' in chart.rows[0]!).toBe(false);
        expect(chart.rows[1]!.binance).toBe(0.007965);
    });

    it('reads a JSON string result and the stale flag', () => {
        const chart = parseMarketChart(chartInput, JSON.stringify({ ...fundingRate, stale: true }))!;
        expect(chart.stale).toBe(true);
    });

    it('ignores other operations and empty results', () => {
        expect(parseMarketChart({ operation: 'etf_flows' }, fundingRate)).toBeNull();
        expect(parseMarketChart(chartInput, { ...fundingRate, rows: [] })).toBeNull();
        expect(parseMarketChart(chartInput, { chart: 'x', rows: [{ time: 'yesterday', a: 1 }] })).toBeNull();
        expect(parseMarketChart(chartInput, 'Unknown chart')).toBeNull();
    });
});

describe('collectMarketCharts', () => {
    it('keeps one card per chart, at its latest read', () => {
        const fgi = { chart: 'fgi_indicator', rows: [{ time: '2026-11-11', 'crypto_fear_&_greed_index': 42 }] };
        const parts = [
            marketPart(chartInput, fundingRate),
            marketPart({ operation: 'chart', params: { chart: 'fgi_indicator' } }, fgi),
            marketPart(chartInput, { ...fundingRate, rows: fundingRate.rows.slice(0, 1) }),
            marketPart(chartInput, fundingRate, 'input-available'),
            marketPart({ operation: 'charts' }, { charts: [] }),
        ];
        const charts = collectMarketCharts(parts);
        expect(charts.map((chart) => [chart.chart, chart.rows.length])).toEqual([
            ['fgi_indicator', 1],
            ['funding_rate', 1],
        ]);
    });
});

describe('series helpers', () => {
    it('keeps price series out of the tabs and draws them as the overlay', () => {
        const chart = { series: ['btc_etf_net_inflow', 'btc_etf_net_assets', 'btc_price'] };
        expect(primarySeries(chart)).toEqual(['btc_etf_net_inflow', 'btc_etf_net_assets']);
        expect(priceSeries(chart)).toBe('btc_price');
    });

    it('falls back to the price itself when a chart has nothing else', () => {
        const chart = { series: ['btc_price'] };
        expect(primarySeries(chart)).toEqual(['btc_price']);
        expect(priceSeries(chart)).toBeNull();
    });

    it('draws flows as bars', () => {
        expect(isFlowSeries('bitcoin_daily_total_net_inflow')).toBe(true);
        expect(isFlowSeries('1d_btc_inflow')).toBe(true);
        expect(isFlowSeries('asset_backed_stablecoins_net_mint_amount')).toBe(true);
        expect(isFlowSeries('btc_etf_net_assets')).toBe(false);
    });

    it('labels published keys', () => {
        expect(marketSeriesLabel('btc_etf_net_inflow')).toBe('BTC ETF Net Inflow');
        expect(marketSeriesLabel('long/short_ratio')).toBe('Long/short Ratio');
        expect(marketSeriesLabel('mcap')).toBe('Market Cap');
    });

    it('titles known charts and humanizes new ones', () => {
        expect(marketChartTitle('funding_rate')).toBe('BTC Funding Rate');
        expect(marketChartTitle('new_provider_chart')).toBe('New Provider Chart');
    });
});

describe('formatting', () => {
    it('abbreviates large values and keeps small ones precise', () => {
        expect(formatMarketValue(1_234_000_000, 'en')).toBe('1.23B');
        expect(formatMarketValue(-340_000_000, 'en')).toBe('-340M');
        expect(formatMarketValue(73776.9, 'en')).toBe('73.78K');
        expect(formatMarketValue(42, 'en')).toBe('42');
        expect(formatMarketValue(0.007965, 'en')).toBe('0.007965');
    });

    it('labels daily rows by their UTC date', () => {
        expect(formatMarketTime(Date.UTC(2026, 10, 11), false, 'en')).toBe('Nov 11, 2026');
        expect(formatMarketTime(Date.UTC(2026, 10, 10, 16), true, 'en')).toBe('Nov 10, 16:00');
    });
});
