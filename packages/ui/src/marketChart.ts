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

/** Series keys are published names (`long/short_ratio`, `crypto_fear_&_greed_index`); title-case them. */
export function marketSeriesLabel(name: string): string {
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
