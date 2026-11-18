'use client';

import { parseMarketChart } from '@dimensiondev/ui/marketChart';
import { MarketChartCard } from '@dimensiondev/ui/MarketChartCard';
import { memo } from 'react';

const DAY = 86_400_000;
const END = Date.UTC(2026, 10, 11);

function day(offset: number) {
    return new Date(END - offset * DAY).toISOString().slice(0, 10);
}

function isWeekend(offset: number) {
    const weekday = new Date(END - offset * DAY).getUTCDay();
    return weekday === 0 || weekday === 6;
}

/** Deterministic wobble so the catalog renders the same every time. */
function wave(index: number, period: number, amplitude: number) {
    return Math.sin(index / period) * amplitude + Math.cos(index / (period * 0.37)) * amplitude * 0.3;
}

type Row = Record<string, number | string>;

function result(chart: string, about: string, rows: Row[], extra = {}) {
    return parseMarketChart({ operation: 'chart', params: { chart } }, { chart, about, rows, ...extra })!;
}

function daily(length: number, build: (index: number) => Record<string, number>): Row[] {
    return Array.from({ length }, (_, index) => ({ time: day(index), ...build(index) }));
}

const FUNDING_RATE = result(
    'funding_rate',
    'BTC perpetual funding rate per exchange, in percent per funding interval (0.01 is 0.01%), with the BTC price.',
    Array.from({ length: 90 }, (_, index) => {
        const time = new Date(END - index * 8 * 3_600_000).toISOString().slice(0, 16) + 'Z';
        const row: Row = {
            time,
            binance: 0.004 + wave(index, 6, 0.006),
            okx: 0.005 + wave(index + 3, 6, 0.005),
            bybit: 0.0045 + wave(index + 5, 7, 0.0055),
            btc_price: 73_000 + wave(index, 14, 2_500),
        };
        // `bitmex` stopped arriving; older rows still carry it.
        if (index > 60) row.bitmex = 0.003 + wave(index, 5, 0.004);
        return row;
    }),
);

const ETF_FLOWS = result(
    'total_crypto_spot_etf_fund_flow',
    'US spot BTC ETFs: daily net inflow and total net assets, USD, with the BTC price.',
    daily(60, (index): Record<string, number> => {
        const price = 73_000 + wave(index, 9, 4_000);
        // Flow series exist on trading days only.
        if (isWeekend(index)) return { btc_price: price };
        return {
            btc_price: price,
            btc_etf_net_inflow: wave(index, 3, 420_000_000) + 60_000_000,
            btc_etf_net_assets: 118_000_000_000 + wave(index, 12, 6_000_000_000) - index * 50_000_000,
        };
    }),
);

const STABLECOINS = result(
    'stablecoin_total_market_cap',
    'Stablecoin supply in USD; mcap is the total.',
    daily(30, (index) => ({
        mcap: 312_000_000_000 - index * 400_000_000 + wave(index, 4, 600_000_000),
        usdt: 186_000_000_000 - index * 250_000_000,
        usdc: 76_000_000_000 - index * 90_000_000,
        usds: 11_200_000_000 + wave(index, 7, 200_000_000),
        usde: 9_400_000_000 + wave(index, 5, 300_000_000),
        dai: 4_800_000_000 + wave(index, 6, 90_000_000),
        usd1: 2_600_000_000,
        pyusd: 1_100_000_000,
    })),
    { stale: true },
);

const FEAR_GREED = result(
    'fgi_indicator',
    'Crypto Fear & Greed Index, 0 (extreme fear) to 100 (extreme greed).',
    daily(60, (index) => ({ 'crypto_fear_&_greed_index': Math.round(48 + wave(index, 6, 30)) })),
);

const MARKET_CAP = result(
    'total_crypto_market_cap',
    'Total crypto market cap and 24h volume, USD.',
    daily(45, (index) => ({
        total_crypto_market_cap: 2_480_000_000_000 + wave(index, 8, 120_000_000_000) + index * 3_000_000_000,
        volume_24h: 96_000_000_000 + Math.abs(wave(index, 2, 40_000_000_000)),
    })),
);

const TRANSACTIONS = result(
    'btc_transactions',
    'Bitcoin transactions per day and their 30-day average.',
    daily(40, (index) => ({
        number_of_transactions: Math.round(420_000 + wave(index, 1.3, 70_000)),
        '30_day_average_number_of_transactions': Math.round(425_000 + wave(index, 9, 12_000)),
        btc_price: 73_000 + wave(index, 9, 4_000),
    })),
);

const STAKING_RATIO = result(
    'eth_staking_ratio',
    'Share of ETH supply staked and not staked, as fractions summing to 1.',
    daily(60, (index) => {
        const staking = 0.284 - index * 0.0004 + wave(index, 8, 0.002);
        return { staking, non_staked: 1 - staking };
    }),
);

const HK_ETF = result(
    'total_crypto_hk_btc_etf_fund_flow',
    'Hong Kong spot BTC ETFs: daily inflow and holdings in BTC, net assets in USD, with the BTC price.',
    daily(40, (index) => ({
        '1d_btc_inflow': isWeekend(index) ? 0 : Math.round(wave(index, 2, 180)),
        total_btc_in_hk_etf: 6_200 - index * 6 + wave(index, 10, 40),
        total_net_assets: 452_000_000 + wave(index, 9, 30_000_000),
        btc_price: 73_000 + wave(index, 9, 4_000),
    })),
);

const UNKNOWN = result(
    'new_provider_chart',
    'A chart the card has no view for yet: it falls back to one tab per series.',
    daily(30, (index) => ({ first_metric: 120 + wave(index, 5, 18), second_metric: 40 + wave(index, 3, 9) })),
);

function demo(chart: ReturnType<typeof result>) {
    return memo(function MarketChartDemo() {
        return (
            <div className="flex w-full flex-col gap-4">
                <MarketChartCard chart={chart} />
            </div>
        );
    });
}

export const MarketChartCardDemo = demo(FUNDING_RATE);
export const MarketChartCardFlowsDemo = demo(ETF_FLOWS);
export const MarketChartCardStaleDemo = demo(STABLECOINS);
export const MarketChartCardZonesDemo = demo(FEAR_GREED);
export const MarketChartCardLevelDemo = demo(MARKET_CAP);
export const MarketChartCardCountDemo = demo(TRANSACTIONS);
export const MarketChartCardShareDemo = demo(STAKING_RATIO);
export const MarketChartCardPanelsDemo = demo(HK_ETF);
export const MarketChartCardFallbackDemo = demo(UNKNOWN);
