import { t } from '@lingui/core/macro';

/**
 * Parses the agent's `market_data` `chart` results (firefly_agent doc/api.md "Market charts")
 * into chronological rows for the chat's chart card.
 */

export interface MarketChartRow {
    /** Epoch ms, UTC. */
    readonly time: number;
    /** A series missing from a row has no value at that time; the chart draws a gap. */
    readonly [series: string]: number;
}

export interface MarketChart {
    readonly chart: string;
    /** Backend-written description, English. */
    readonly about: string | null;
    readonly fetchedAt: string | null;
    readonly stale: boolean;
    /** True when any row is intraday (`YYYY-MM-DDTHH:MMZ`), so labels need the hour. */
    readonly intraday: boolean;
    /** Series in first-seen order, excluding `time`. */
    readonly series: readonly string[];
    /** Oldest first. */
    readonly rows: readonly MarketChartRow[];
}

interface ToolPartLike {
    readonly type: string;
    readonly state?: string;
    readonly toolName?: string;
    readonly input?: unknown;
    readonly output?: unknown;
}

function asRecord(value: unknown): Record<string, unknown> | null {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

function parseJson(value: unknown): unknown {
    if (typeof value !== 'string') return value;
    try {
        return JSON.parse(value);
    } catch {
        return value;
    }
}

const ROW_TIME = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}Z)?$/;

export function parseMarketChart(input: unknown, output: unknown): MarketChart | null {
    if (asRecord(input)?.operation !== 'chart') return null;
    const record = asRecord(parseJson(output));
    const chart = record?.chart;
    if (typeof chart !== 'string' || !chart || !Array.isArray(record?.rows)) return null;

    const series: string[] = [];
    const seen = new Set<string>();
    const rows: MarketChartRow[] = [];
    let intraday = false;
    for (const raw of record.rows) {
        const row = asRecord(raw);
        const time = row?.time;
        if (typeof time !== 'string' || !ROW_TIME.test(time)) continue;
        const ms = Date.parse(time);
        if (Number.isNaN(ms)) continue;
        if (time.includes('T')) intraday = true;

        const values: Record<string, number> = { time: ms };
        for (const [key, value] of Object.entries(row!)) {
            if (key === 'time' || typeof value !== 'number' || !Number.isFinite(value)) continue;
            values[key] = value;
            if (!seen.has(key)) {
                seen.add(key);
                series.push(key);
            }
        }
        rows.push(values as MarketChartRow);
    }
    if (rows.length === 0 || series.length === 0) return null;
    rows.sort((a, b) => a.time - b.time);

    return {
        chart,
        about: typeof record.about === 'string' && record.about ? record.about : null,
        fetchedAt: typeof record.fetched_at === 'string' ? record.fetched_at : null,
        stale: Boolean(record.stale),
        intraday,
        series,
        rows,
    };
}

/** Charts read in these parts, in call order; a later read of the same chart replaces the earlier one. */
export function collectMarketCharts(parts: Iterable<ToolPartLike>): MarketChart[] {
    const byChart = new Map<string, MarketChart>();
    for (const part of parts) {
        if (part.type !== 'dynamic-tool' || part.toolName !== 'market_data' || part.state !== 'output-available') {
            continue;
        }
        const chart = parseMarketChart(part.input, part.output);
        if (!chart) continue;
        byChart.delete(chart.chart);
        byChart.set(chart.chart, chart);
    }
    return [...byChart.values()];
}

/** The asset price most charts carry for context; drawn as a muted overlay, not offered as a tab. */
export function isPriceSeries(name: string): boolean {
    return /(^|_)price$/.test(name);
}

/** Daily flows swing around zero, so they read better as bars. */
export function isFlowSeries(name: string): boolean {
    return /inflow|net_mint/.test(name);
}

export function primarySeries(chart: Pick<MarketChart, 'series'>): string[] {
    const primary = chart.series.filter((name) => !isPriceSeries(name));
    return primary.length > 0 ? primary : [...chart.series];
}

export function priceSeries(chart: Pick<MarketChart, 'series'>): string | null {
    const primary = primarySeries(chart);
    return chart.series.find((name) => isPriceSeries(name) && !primary.includes(name)) ?? null;
}

const ACRONYMS: Readonly<Record<string, string>> = {
    btc: 'BTC',
    eth: 'ETH',
    etf: 'ETF',
    hk: 'HK',
    usd: 'USD',
    usdt: 'USDT',
    usdc: 'USDC',
    usds: 'USDS',
    usde: 'USDe',
    dai: 'DAI',
    usd1: 'USD1',
    pyusd: 'PYUSD',
    usdg: 'USDG',
    rlusd: 'RLUSD',
    usdf: 'USDf',
    mcap: 'Market Cap',
    okx: 'OKX',
    okex: 'OKX',
    cme: 'CME',
    ahr999: 'AHR999',
    '24h': '24h',
    '1d': '1D',
};

/** Keys whose title-cased form reads badly; called at render time so `t` sees the active locale. */
const SERIES_LABELS: Readonly<Record<string, () => string>> = {
    'long/short_ratio': () => t`All accounts`,
    'top_trader_long/short_ratio_(accounts)': () => t`Top traders (accounts)`,
    'top_trader_long/short_ratio_(positions)': () => t`Top traders (positions)`,
    '30_day_average_number_of_transactions': () => t`30-day average`,
    staking: () => t`Staked`,
    non_staked: () => t`Not staked`,
    __others: () => t`Others`,
    __average: () => t`7-day average`,
    __total: () => t`Total`,
};

/** Series keys are published names (`long/short_ratio`, `crypto_fear_&_greed_index`); title-case them. */
export function marketSeriesLabel(name: string): string {
    const label = SERIES_LABELS[name];
    if (label) return label();
    return name
        .split('_')
        .filter(Boolean)
        .map((word) => ACRONYMS[word] ?? word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

/** Display titles for the charts doc/api.md lists. Call at render time so `t` sees the active locale. */
const CHART_TITLES: Readonly<Record<string, () => string>> = {
    total_crypto_market_cap: () => t`Total Crypto Market Cap`,
    altcoin_market_cap_volume: () => t`Altcoin Market Cap and Volume`,
    fgi_indicator: () => t`Fear and Greed Index`,
    ahr_999_indicator: () => t`AHR999 Indicator`,
    stablecoin_total_market_cap: () => t`Stablecoin Market Cap`,
    fiat_backed_stablecoins_usd_pegged_mcap_net_inflows: () => t`Fiat-Backed Stablecoins`,
    asset_backed_stablecoins_usd_pegged_mcap_net_mint_amount: () => t`Asset-Backed Stablecoins`,
    total_crypto_spot_btc_eth_etf_fund_flow_1d: () => t`US Spot BTC and ETH ETF Flows`,
    total_crypto_spot_etf_fund_flow: () => t`US Spot BTC ETF Flows`,
    total_crypto_eth_etf_fund_flow: () => t`US Spot ETH ETF Flows`,
    total_crypto_hk_btc_etf_fund_flow: () => t`Hong Kong Spot BTC ETF Flows`,
    total_crypto_hk_eth_etf_fund_flow: () => t`Hong Kong Spot ETH ETF Flows`,
    futures_open_interest: () => t`BTC Futures Open Interest`,
    bitcoin_futures_volume_open_interest: () => t`BTC Futures Volume and Open Interest`,
    funding_rate: () => t`BTC Funding Rate`,
    binance_btcusdt_futures_long_short_ratio_1h: () => t`Binance BTC Long/Short Ratio (1h)`,
    binance_btcusdt_futures_long_short_ratio_4h: () => t`Binance BTC Long/Short Ratio (4h)`,
    binance_btcusdt_futures_long_short_ratio_12h: () => t`Binance BTC Long/Short Ratio (12h)`,
    binance_btcusdt_futures_long_short_ratio_1d: () => t`Binance BTC Long/Short Ratio (1d)`,
    btc_hashrate: () => t`BTC Hashrate`,
    btc_mining_difficulty: () => t`BTC Mining Difficulty`,
    btc_price_block_reward: () => t`BTC Block Reward`,
    btc_transactions: () => t`BTC Transactions`,
    btc_active_addresses: () => t`BTC Active Addresses`,
    btc_new_addresses: () => t`BTC New Addresses`,
    eth_staking_amount: () => t`ETH Staked`,
    eth_staking_ratio: () => t`ETH Staking Ratio`,
};

/** A chart the provider adds later has no title here yet; it falls back to its humanized name. */
export function marketChartTitle(chart: string): string {
    return CHART_TITLES[chart]?.() ?? marketSeriesLabel(chart);
}

/** Compact in the reader's locale: `1.2B`, `-340M`, `0.007965`. */
export function formatMarketValue(value: number, locale?: string): string {
    const abs = Math.abs(value);
    const options: Intl.NumberFormatOptions =
        abs >= 10_000
            ? { notation: 'compact', maximumFractionDigits: 2 }
            : abs >= 1
              ? { maximumFractionDigits: 2 }
              : { maximumSignificantDigits: 4 };
    return new Intl.NumberFormat(locale, options).format(value);
}

/** Rows are UTC; daily rows sit at UTC midnight, so they are labelled in UTC to keep their date. */
export function formatMarketTime(time: number, intraday: boolean, locale?: string): string {
    return new Intl.DateTimeFormat(locale, {
        timeZone: 'UTC',
        month: 'short',
        day: 'numeric',
        ...(intraday ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : { year: 'numeric' }),
    }).format(time);
}

/** Derived series the card adds to the rows; never published by the backend. */
export const OTHERS_SERIES = '__others';
export const AVERAGE_SERIES = '__average';
const TOTAL_SERIES = '__total';

/** Composition charts stack the largest parts and fold the rest into `OTHERS_SERIES`. */
const COMPOSITION_PARTS = 4;
const AVERAGE_WINDOW = 7;

export type MarketChartCategory =
    | 'market'
    | 'sentiment'
    | 'stablecoins'
    | 'etf'
    | 'derivatives'
    | 'network'
    | 'staking';

export type MarketTone = 'success' | 'highlight' | 'neutral' | 'warn' | 'danger';

export interface MarketZone {
    /** Upper bound; the last zone is open-ended. */
    readonly below: number;
    readonly tone: MarketTone;
    /** Extremes get a stronger band. */
    readonly strong?: boolean;
    readonly label: () => string;
}

export type MarketView =
    /** One level series as an area; `volume` as low bars underneath. */
    | { readonly kind: 'level'; readonly series: string; readonly volume?: string; readonly step?: boolean }
    /** Signed bars around zero; `balance` as a line on its own axis. */
    | { readonly kind: 'flow'; readonly series: string; readonly balance?: string }
    /** Daily counts as bars with a moving average. */
    | { readonly kind: 'count'; readonly series: string; readonly average: string }
    /** A bounded indicator over its interpretation bands. */
    | {
          readonly kind: 'zones';
          readonly series: string;
          readonly zones: readonly MarketZone[];
          readonly domain?: readonly [number, number];
      }
    /** Comparable series overlaid around a baseline. */
    | { readonly kind: 'spread'; readonly series: readonly string[]; readonly baseline: number }
    /** Parts stacked under their total. */
    | { readonly kind: 'composition'; readonly series: readonly string[]; readonly total: string }
    /** A fraction of a whole; `rest` is its complement. */
    | { readonly kind: 'share'; readonly series: string; readonly rest?: string };

export interface MarketPanel {
    readonly id: string;
    /** Tab label; null when the chart has one panel. */
    readonly label: string | null;
    readonly view: MarketView;
    /** Dashed overlay on a hidden axis. */
    readonly price: string | null;
}

interface PanelSpec {
    readonly label?: () => string;
    readonly view: MarketView;
    /** Overrides the chart's first price series; null drops the overlay. */
    readonly price?: string | null;
}

interface ChartSpec {
    readonly category: MarketChartCategory;
    readonly panels: readonly PanelSpec[];
}

const FEAR_GREED_ZONES: readonly MarketZone[] = [
    { below: 25, tone: 'danger', strong: true, label: () => t`Extreme fear` },
    { below: 45, tone: 'danger', label: () => t`Fear` },
    { below: 55, tone: 'neutral', label: () => t`Neutral` },
    { below: 75, tone: 'success', label: () => t`Greed` },
    { below: Number.POSITIVE_INFINITY, tone: 'success', strong: true, label: () => t`Extreme greed` },
];

// AHR999 reads below 0.45 as a bottom and 0.45-1.2 as a range to dollar-cost average in.
const AHR999_ZONES: readonly MarketZone[] = [
    { below: 0.45, tone: 'success', strong: true, label: () => t`Bottom zone` },
    { below: 1.2, tone: 'highlight', label: () => t`DCA zone` },
    { below: Number.POSITIVE_INFINITY, tone: 'warn', label: () => t`Wait zone` },
];

const LONG_SHORT: ChartSpec = {
    category: 'derivatives',
    panels: [
        {
            view: {
                kind: 'spread',
                series: [
                    'long/short_ratio',
                    'top_trader_long/short_ratio_(accounts)',
                    'top_trader_long/short_ratio_(positions)',
                ],
                baseline: 1,
            },
        },
    ],
};

function hkEtf(asset: 'btc' | 'eth'): ChartSpec {
    return {
        category: 'etf',
        panels: [
            {
                label: () => t`Flows`,
                view: { kind: 'flow', series: `1d_${asset}_inflow`, balance: `total_${asset}_in_hk_etf` },
            },
            { label: () => t`Net assets`, view: { kind: 'level', series: 'total_net_assets' } },
        ],
    };
}

/** How each chart in doc/api.md "Market charts" is drawn; others fall back to `fallbackPanels`. */
const CHART_SPECS: Readonly<Record<string, ChartSpec>> = {
    total_crypto_market_cap: {
        category: 'market',
        panels: [{ view: { kind: 'level', series: 'total_crypto_market_cap', volume: 'volume_24h' } }],
    },
    altcoin_market_cap_volume: {
        category: 'market',
        panels: [{ view: { kind: 'level', series: 'altcoin_market_cap', volume: 'altcoin_volume' } }],
    },
    fgi_indicator: {
        category: 'sentiment',
        panels: [
            {
                view: {
                    kind: 'zones',
                    series: 'crypto_fear_&_greed_index',
                    zones: FEAR_GREED_ZONES,
                    domain: [0, 100],
                },
            },
        ],
    },
    ahr_999_indicator: {
        category: 'sentiment',
        panels: [{ view: { kind: 'zones', series: 'ahr999', zones: AHR999_ZONES } }],
    },
    stablecoin_total_market_cap: {
        category: 'stablecoins',
        panels: [
            {
                view: {
                    kind: 'composition',
                    series: ['usdt', 'usdc', 'usds', 'usde', 'dai', 'usd1', 'pyusd', 'usdg', 'rlusd', 'usdf'],
                    total: 'mcap',
                },
            },
        ],
    },
    fiat_backed_stablecoins_usd_pegged_mcap_net_inflows: {
        category: 'stablecoins',
        panels: [
            {
                view: {
                    kind: 'flow',
                    series: 'fiat_backed_stablecoins_net_inflows',
                    balance: 'fiat_backed_stablecoins_mcap',
                },
            },
        ],
    },
    asset_backed_stablecoins_usd_pegged_mcap_net_mint_amount: {
        category: 'stablecoins',
        panels: [
            {
                view: {
                    kind: 'flow',
                    series: 'asset_backed_stablecoins_net_mint_amount',
                    balance: 'asset_backed_stablecoins_mcap',
                },
            },
        ],
    },
    total_crypto_spot_btc_eth_etf_fund_flow_1d: {
        category: 'etf',
        panels: [
            {
                label: () => 'BTC',
                view: { kind: 'flow', series: 'bitcoin_daily_total_net_inflow' },
                price: 'bitcoin_price',
            },
            {
                label: () => 'ETH',
                view: { kind: 'flow', series: 'ethereum_daily_total_net_inflow' },
                price: 'ethereum_price',
            },
        ],
    },
    total_crypto_spot_etf_fund_flow: {
        category: 'etf',
        panels: [{ view: { kind: 'flow', series: 'btc_etf_net_inflow', balance: 'btc_etf_net_assets' } }],
    },
    total_crypto_eth_etf_fund_flow: {
        category: 'etf',
        panels: [{ view: { kind: 'flow', series: 'eth_etf_net_inflow', balance: 'eth_etf_net_assets' } }],
    },
    total_crypto_hk_btc_etf_fund_flow: hkEtf('btc'),
    total_crypto_hk_eth_etf_fund_flow: hkEtf('eth'),
    futures_open_interest: {
        category: 'derivatives',
        panels: [
            {
                view: {
                    kind: 'composition',
                    series: ['binance', 'cme', 'okex', 'bybit', 'bitget', 'deribit'],
                    total: 'all',
                },
            },
        ],
    },
    bitcoin_futures_volume_open_interest: {
        category: 'derivatives',
        panels: [{ view: { kind: 'level', series: 'open_interest', volume: 'volume' } }],
    },
    funding_rate: {
        category: 'derivatives',
        panels: [{ view: { kind: 'spread', series: ['binance', 'okx', 'bybit', 'bitmex'], baseline: 0 } }],
    },
    binance_btcusdt_futures_long_short_ratio_1h: LONG_SHORT,
    binance_btcusdt_futures_long_short_ratio_4h: LONG_SHORT,
    binance_btcusdt_futures_long_short_ratio_12h: LONG_SHORT,
    binance_btcusdt_futures_long_short_ratio_1d: LONG_SHORT,
    btc_hashrate: { category: 'network', panels: [{ view: { kind: 'level', series: 'btc_hashrate' } }] },
    btc_mining_difficulty: {
        category: 'network',
        panels: [{ view: { kind: 'level', series: 'btc_mining_difficulty', step: true } }],
    },
    btc_price_block_reward: {
        category: 'network',
        panels: [{ view: { kind: 'level', series: 'block_rewards', step: true } }],
    },
    btc_transactions: {
        category: 'network',
        panels: [
            {
                view: {
                    kind: 'count',
                    series: 'number_of_transactions',
                    average: '30_day_average_number_of_transactions',
                },
            },
        ],
    },
    btc_active_addresses: {
        category: 'network',
        panels: [{ view: { kind: 'count', series: 'number_of_active_addresses', average: AVERAGE_SERIES } }],
    },
    btc_new_addresses: {
        category: 'network',
        panels: [{ view: { kind: 'count', series: 'number_of_new_addresses', average: AVERAGE_SERIES } }],
    },
    eth_staking_amount: {
        category: 'staking',
        panels: [
            { label: () => 'ETH', view: { kind: 'level', series: 'eth_staking_amount' } },
            { label: () => 'USD', view: { kind: 'level', series: 'eth_staked_usd' } },
        ],
    },
    eth_staking_ratio: {
        category: 'staking',
        panels: [{ view: { kind: 'share', series: 'staking', rest: 'non_staked' } }],
    },
};

export function marketChartCategory(chart: string): MarketChartCategory {
    const spec = CHART_SPECS[chart];
    if (spec) return spec.category;
    if (/etf/.test(chart)) return 'etf';
    if (/stablecoin/.test(chart)) return 'stablecoins';
    if (/futures|funding|long_short|open_interest/.test(chart)) return 'derivatives';
    if (/staking/.test(chart)) return 'staking';
    if (/^btc_/.test(chart)) return 'network';
    return 'market';
}

/** Latest value of a series at or before `index`, scanning back over rows that omit it. */
function lastValue(rows: readonly MarketChartRow[], series: string, index = rows.length - 1) {
    for (let at = index; at >= 0; at -= 1) {
        const value = rows[at]![series];
        if (value !== undefined) return value;
    }
    return undefined;
}

/** Drops the series a view names that no row carries; null when its main series is missing. */
function resolveView(view: MarketView, chart: MarketChart): MarketView | null {
    const has = (name: string | undefined): name is string => name !== undefined && chart.series.includes(name);

    switch (view.kind) {
        case 'level': {
            if (!has(view.series)) return null;
            return {
                kind: 'level',
                series: view.series,
                step: view.step,
                volume: has(view.volume) ? view.volume : undefined,
            };
        }
        case 'flow': {
            if (!has(view.series)) return null;
            return { kind: 'flow', series: view.series, balance: has(view.balance) ? view.balance : undefined };
        }
        case 'count': {
            if (!has(view.series)) return null;
            return { ...view, average: has(view.average) ? view.average : AVERAGE_SERIES };
        }
        case 'zones':
            return has(view.series) ? view : null;
        case 'spread': {
            const series = view.series.filter(has);
            return series.length > 0 ? { ...view, series } : null;
        }
        case 'composition': {
            const parts = view.series.filter(has);
            if (parts.length === 0) return has(view.total) ? { kind: 'level', series: view.total } : null;
            const ranked = [...parts].sort((a, b) => (lastValue(chart.rows, b) ?? 0) - (lastValue(chart.rows, a) ?? 0));
            const top = ranked.slice(0, COMPOSITION_PARTS);
            const series = ranked.length > top.length ? [...top, OTHERS_SERIES] : top;
            return { kind: 'composition', series, total: has(view.total) ? view.total : TOTAL_SERIES };
        }
        case 'share': {
            if (!has(view.series)) return null;
            return { kind: 'share', series: view.series, rest: has(view.rest) ? view.rest : undefined };
        }
    }
}

/** A price overlay only goes on a view with one plotted series. */
function takesPrice(view: MarketView) {
    switch (view.kind) {
        case 'level':
            return !view.volume;
        case 'flow':
            return !view.balance;
        case 'count':
        case 'zones':
            return true;
        default:
            return false;
    }
}

function fallbackPanels(chart: MarketChart): MarketPanel[] {
    const price = priceSeries(chart);
    const names = primarySeries(chart);
    return names.map((name) => ({
        id: name,
        label: names.length > 1 ? marketSeriesLabel(name) : null,
        view: isFlowSeries(name) ? { kind: 'flow', series: name } : { kind: 'level', series: name },
        price,
    }));
}

/** The panels a chart's card offers as tabs, each with the series it actually carries. */
export function marketChartPanels(chart: MarketChart): MarketPanel[] {
    const spec = CHART_SPECS[chart.chart];
    if (!spec) return fallbackPanels(chart);

    const resolved = spec.panels.flatMap((panel, index) => {
        const view = resolveView(panel.view, chart);
        return view ? [{ panel, view, index }] : [];
    });
    if (resolved.length === 0) return fallbackPanels(chart);

    const chartPrice = priceSeries(chart);
    return resolved.map(({ panel, view, index }) => {
        const price = panel.price === undefined ? chartPrice : panel.price;
        return {
            id: String(index),
            label: resolved.length > 1 ? (panel.label?.() ?? marketSeriesLabel(panelHeadlineSeries(view, null))) : null,
            view,
            price: price && chart.series.includes(price) && takesPrice(view) ? price : null,
        };
    });
}

/** The rows a panel plots: the chart's rows plus the derived others, total or moving-average series. */
export function marketPanelRows(rows: readonly MarketChartRow[], panel: MarketPanel): readonly MarketChartRow[] {
    const { view } = panel;
    if (view.kind === 'composition') {
        const parts = view.series.filter((name) => name !== OTHERS_SERIES);
        const withOthers = view.series.includes(OTHERS_SERIES);
        if (!withOthers && view.total !== TOTAL_SERIES) return rows;
        return rows.map((row) => {
            const next: Record<string, number> = { ...row };
            const shown = parts.reduce((sum, name) => sum + (row[name] ?? 0), 0);
            const total =
                view.total === TOTAL_SERIES
                    ? Object.entries(row).reduce(
                          (sum, [key, value]) => (key === 'time' || isPriceSeries(key) ? sum : sum + value),
                          0,
                      )
                    : row[view.total];
            if (view.total === TOTAL_SERIES) next[TOTAL_SERIES] = total!;
            if (withOthers && total !== undefined) next[OTHERS_SERIES] = Math.max(0, total - shown);
            return next as MarketChartRow;
        });
    }
    if (view.kind === 'count' && view.average === AVERAGE_SERIES) {
        const window: number[] = [];
        return rows.map((row) => {
            const value = row[view.series];
            if (value === undefined) return row;
            window.push(value);
            if (window.length > AVERAGE_WINDOW) window.shift();
            const average = window.reduce((sum, item) => sum + item, 0) / window.length;
            return { ...row, [AVERAGE_SERIES]: average } as MarketChartRow;
        });
    }
    return rows;
}

/** The series the headline figure follows. */
export function panelHeadlineSeries(view: MarketView, highlighted: string | null): string {
    switch (view.kind) {
        case 'spread':
            return highlighted && view.series.includes(highlighted) ? highlighted : view.series[0]!;
        case 'composition':
            return view.total;
        default:
            return view.series;
    }
}

/** Index of the latest row that carries the series, or -1. */
export function latestRowIndex(rows: readonly MarketChartRow[], series: string): number {
    for (let index = rows.length - 1; index >= 0; index -= 1) {
        if (rows[index]![series] !== undefined) return index;
    }
    return -1;
}

/** Change from the series' first value to its value at `index`; `percent` is null from a zero start. */
export function marketSeriesChange(rows: readonly MarketChartRow[], series: string, index: number) {
    const end = rows[index]?.[series];
    const startIndex = rows.findIndex((row) => row[series] !== undefined);
    if (end === undefined || startIndex === -1 || startIndex >= index) return null;
    const start = rows[startIndex]![series]!;
    const delta = end - start;
    return { delta, percent: start === 0 ? null : (delta / Math.abs(start)) * 100 };
}

export function marketSeriesSum(rows: readonly MarketChartRow[], series: string): number {
    return rows.reduce((sum, row) => sum + (row[series] ?? 0), 0);
}

export function marketZoneAt(zones: readonly MarketZone[], value: number): MarketZone {
    return zones.find((zone) => value < zone.below) ?? zones[zones.length - 1]!;
}

/** Typical spacing between rows in ms; the median, so ETF weekend gaps don't skew it. */
export function marketChartInterval(rows: readonly MarketChartRow[]): number | null {
    const gaps: number[] = [];
    for (let index = 1; index < rows.length; index += 1) gaps.push(rows[index]!.time - rows[index - 1]!.time);
    if (gaps.length === 0) return null;
    gaps.sort((a, b) => a - b);
    return gaps[Math.floor(gaps.length / 2)]!;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** `8h`, `1d` in the reader's locale. */
export function formatMarketInterval(ms: number, locale?: string): string {
    const daily = ms >= DAY;
    const amount = Math.max(1, Math.round(ms / (daily ? DAY : HOUR)));
    return new Intl.NumberFormat(locale, {
        style: 'unit',
        unit: daily ? 'day' : 'hour',
        unitDisplay: 'narrow',
    }).format(amount);
}

/** `Oct 12 – Nov 11`; the year only when the range crosses one. */
export function formatMarketRange(start: number, end: number, locale?: string): string {
    const crossesYear = new Date(start).getUTCFullYear() !== new Date(end).getUTCFullYear();
    return new Intl.DateTimeFormat(locale, {
        timeZone: 'UTC',
        month: 'short',
        day: 'numeric',
        ...(crossesYear ? { year: 'numeric' } : {}),
    }).formatRange(start, end);
}

/** Axis label: the hour for a range under two days, otherwise the date. */
export function formatMarketTick(time: number, span: number, locale?: string): string {
    return new Intl.DateTimeFormat(locale, {
        timeZone: 'UTC',
        ...(span < 2 * DAY
            ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
            : { month: 'short', day: 'numeric' }),
    }).format(time);
}

/** A fraction as a percent: `0.284` → `28.4%`. */
export function formatMarketPercent(fraction: number, locale?: string): string {
    return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 }).format(fraction);
}

/** Signed compact value: `+1.2B`, `-340M`. */
export function formatMarketDelta(value: number, locale?: string): string {
    const formatted = formatMarketValue(Math.abs(value), locale);
    return value > 0 ? `+${formatted}` : value < 0 ? `-${formatted}` : formatted;
}

/** Categorical colors for overlaid and stacked series; the first follows the theme's highlight. */
const MARKET_SERIES_COLORS = [
    'rgb(var(--color-highlight))',
    '#2f80ed',
    '#00a39a',
    '#f2994a',
    '#d45fa0',
] as const;

const MARKET_OTHERS_COLOR = 'var(--color-third)';

export function marketSeriesColor(series: string, index: number): string {
    return series === OTHERS_SERIES ? MARKET_OTHERS_COLOR : MARKET_SERIES_COLORS[index % MARKET_SERIES_COLORS.length]!;
}

export const MARKET_TONE_COLORS: Readonly<Record<MarketTone, string>> = {
    success: 'rgb(var(--color-success))',
    highlight: 'rgb(var(--color-highlight))',
    neutral: 'var(--color-second)',
    warn: 'rgb(var(--color-warn))',
    danger: 'rgb(var(--color-danger))',
};
