import { describe, expect, it } from 'vitest';

import {
    AVERAGE_SERIES,
    collectMarketCharts,
    formatMarketDelta,
    formatMarketInterval,
    formatMarketRange,
    marketChartCategory,
    marketChartInterval,
    marketChartPanels,
    marketPanelRows,
    marketSeriesChange,
    marketSeriesSum,
    marketZoneAt,
    OTHERS_SERIES,
    panelHeadlineSeries,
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
        expect(marketSeriesLabel('long/short_ratio')).toBe('All accounts');
        expect(marketSeriesLabel('number_of_transactions')).toBe('Number Of Transactions');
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

function daily(chart: string, rows: Array<Record<string, number>>) {
    return parseMarketChart(
        { operation: 'chart' },
        { chart, rows: rows.map((row, index) => ({ time: `2026-11-${String(index + 1).padStart(2, '0')}`, ...row })) },
    )!;
}

describe('marketChartPanels', () => {
    it('overlays every exchange in one spread panel and drops the price', () => {
        const [panel, ...rest] = marketChartPanels(parseMarketChart(chartInput, fundingRate)!);
        expect(rest).toEqual([]);
        expect(panel!.view).toEqual({ kind: 'spread', series: ['binance', 'okx', 'bybit'], baseline: 0 });
        expect(panel!.price).toBeNull();
        expect(panelHeadlineSeries(panel!.view, null)).toBe('binance');
        expect(panelHeadlineSeries(panel!.view, 'okx')).toBe('okx');
    });

    it('draws ETF flows as bars against net assets', () => {
        const chart = daily('total_crypto_spot_etf_fund_flow', [
            { btc_etf_net_inflow: 5, btc_etf_net_assets: 100, btc_price: 70 },
        ]);
        const [panel] = marketChartPanels(chart);
        expect(panel!.view).toEqual({ kind: 'flow', series: 'btc_etf_net_inflow', balance: 'btc_etf_net_assets' });
        expect(panel!.price).toBeNull();
    });

    it('keeps the price overlay when the flow has no balance line', () => {
        const chart = daily('total_crypto_spot_etf_fund_flow', [{ btc_etf_net_inflow: 5, btc_price: 70 }]);
        expect(marketChartPanels(chart)[0]!.price).toBe('btc_price');
    });

    it('splits a chart into tabs when its series have different units', () => {
        const chart = daily('total_crypto_spot_btc_eth_etf_fund_flow_1d', [
            {
                bitcoin_daily_total_net_inflow: 1,
                ethereum_daily_total_net_inflow: 2,
                bitcoin_price: 70,
                ethereum_price: 3,
            },
        ]);
        expect(marketChartPanels(chart).map((panel) => [panel.label, panel.price])).toEqual([
            ['BTC', 'bitcoin_price'],
            ['ETH', 'ethereum_price'],
        ]);
    });

    it('stacks the largest stablecoins and folds the rest into others', () => {
        const chart = daily('stablecoin_total_market_cap', [
            { mcap: 100, usdt: 50, usdc: 20, usds: 10, usde: 8, dai: 5, pyusd: 1 },
        ]);
        const [panel] = marketChartPanels(chart);
        expect(panel!.view).toEqual({
            kind: 'composition',
            series: ['usdt', 'usdc', 'usds', 'usde', OTHERS_SERIES],
            total: 'mcap',
        });
        expect(marketPanelRows(chart.rows, panel!)[0]![OTHERS_SERIES]).toBe(12);
    });

    it('averages daily counts when the chart publishes no average', () => {
        const chart = daily('btc_new_addresses', [
            { number_of_new_addresses: 10 },
            { number_of_new_addresses: 20 },
            { number_of_new_addresses: 30 },
        ]);
        const [panel] = marketChartPanels(chart);
        expect(panel!.view).toMatchObject({ kind: 'count', average: AVERAGE_SERIES });
        expect(marketPanelRows(chart.rows, panel!).map((row) => row[AVERAGE_SERIES])).toEqual([10, 15, 20]);
    });

    it('falls back to one tab per series for a chart it does not know', () => {
        const chart = daily('new_provider_chart', [{ a_inflow: 1, b: 2, c_price: 3 }]);
        expect(marketChartPanels(chart).map((panel) => [panel.label, panel.view.kind, panel.price])).toEqual([
            ['A Inflow', 'flow', 'c_price'],
            ['B', 'level', 'c_price'],
        ]);
    });

    it('falls back when a known chart is missing its main series', () => {
        const chart = daily('btc_hashrate', [{ other: 1 }]);
        expect(marketChartPanels(chart)[0]!.view).toEqual({ kind: 'level', series: 'other' });
    });
});

describe('headline helpers', () => {
    const rows = daily('x', [{ v: 10 }, { w: 1 }, { v: 15 }]).rows;

    it('measures change from the first value the series has', () => {
        expect(marketSeriesChange(rows, 'v', 2)).toEqual({ delta: 5, percent: 50 });
        expect(marketSeriesChange(rows, 'v', 0)).toBeNull();
        expect(marketSeriesChange(rows, 'v', 1)).toBeNull();
    });

    it('sums a flow over the rows that carry it', () => {
        expect(marketSeriesSum(rows, 'v')).toBe(25);
    });

    it('finds the zone a value falls in', () => {
        const chart = daily('fgi_indicator', [{ 'crypto_fear_&_greed_index': 1 }]);
        const view = marketChartPanels(chart)[0]!.view;
        if (view.kind !== 'zones') throw new Error('expected zones');
        expect(marketZoneAt(view.zones, 10).label()).toBe('Extreme fear');
        expect(marketZoneAt(view.zones, 50).label()).toBe('Neutral');
        expect(marketZoneAt(view.zones, 100).label()).toBe('Extreme greed');
    });

    it('categorizes charts, known or not', () => {
        expect(marketChartCategory('funding_rate')).toBe('derivatives');
        expect(marketChartCategory('new_sol_etf_flow')).toBe('etf');
        expect(marketChartCategory('something_else')).toBe('market');
    });
});

describe('header formatting', () => {
    it('reads the row interval past weekend gaps', () => {
        const day = 86_400_000;
        const rows = [0, 1, 2, 5, 6, 7].map((offset) => ({ time: offset * day }));
        expect(marketChartInterval(rows)).toBe(day);
        expect(marketChartInterval(rows.slice(0, 1))).toBeNull();
        expect(formatMarketInterval(day, 'en')).toBe('1d');
        expect(formatMarketInterval(8 * 3_600_000, 'en')).toBe('8h');
    });

    it('formats the date range without a year unless it crosses one', () => {
        // Intl puts thin spaces around the range dash.
        const range = (start: number, end: number) => formatMarketRange(start, end, 'en').replace(/\s/g, ' ');
        expect(range(Date.UTC(2026, 9, 12), Date.UTC(2026, 10, 11))).toBe('Oct 12 – Nov 11');
        expect(range(Date.UTC(2025, 11, 1), Date.UTC(2026, 0, 5))).toBe('Dec 1, 2025 – Jan 5, 2026');
    });

    it('signs deltas', () => {
        expect(formatMarketDelta(1_200_000_000, 'en')).toBe('+1.2B');
        expect(formatMarketDelta(-340_000_000, 'en')).toBe('-340M');
        expect(formatMarketDelta(0, 'en')).toBe('0');
    });
});
