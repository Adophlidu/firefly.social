'use client';

import { parseMarketChart } from '@dimensiondev/ui/marketChart';
import { MarketChartCard } from '@dimensiondev/ui/MarketChartCard';
import { memo } from 'react';

const DAY = 86_400_000;
const END = Date.UTC(2026, 10, 11);

function day(offset: number) {
    return new Date(END - offset * DAY).toISOString().slice(0, 10);
}

/** Deterministic wobble so the catalog renders the same every time. */
function wave(index: number, period: number, amplitude: number) {
    return Math.sin(index / period) * amplitude + Math.cos(index / (period * 0.37)) * amplitude * 0.3;
}

function result(chart: string, about: string, rows: Array<Record<string, number | string>>, extra = {}) {
    return parseMarketChart({ operation: 'chart', params: { chart } }, { chart, about, rows, ...extra })!;
}

const FUNDING_RATE = result(
    'funding_rate',
    'BTC perpetual funding rate per exchange, in percent per funding interval (0.01 is 0.01%), with the BTC price.',
    Array.from({ length: 90 }, (_, index) => {
        const time = new Date(END - index * 8 * 3_600_000).toISOString().slice(0, 16) + 'Z';
        const row: Record<string, number | string> = {
            time,
            binance: 0.006 + wave(index, 6, 0.004),
            okx: 0.007 + wave(index + 3, 6, 0.004),
            bybit: 0.0065 + wave(index + 5, 7, 0.0035),
            btc_price: 73_000 + wave(index, 14, 2_500),
        };
        // `bitmex` stopped arriving; older rows still carry it.
        if (index > 60) row.bitmex = 0.005 + wave(index, 5, 0.003);
        return row;
    }),
);

const ETF_FLOWS = result(
    'total_crypto_spot_etf_fund_flow',
    'US spot BTC ETFs: daily net inflow and total net assets, USD, with the BTC price.',
    Array.from({ length: 60 }, (_, index) => {
        const weekday = new Date(END - index * DAY).getUTCDay();
        const row: Record<string, number | string> = { time: day(index), btc_price: 73_000 + wave(index, 9, 4_000) };
        // Flow series exist on trading days only.
        if (weekday !== 0 && weekday !== 6) {
            row.btc_etf_net_inflow = wave(index, 3, 420_000_000);
            row.btc_etf_net_assets = 118_000_000_000 + wave(index, 12, 6_000_000_000);
        }
        return row;
    }),
);

const STABLECOINS = result(
    'stablecoin_total_market_cap',
    'Stablecoin supply in USD; mcap is the total.',
    Array.from({ length: 30 }, (_, index) => ({
        time: day(index),
        mcap: 312_000_000_000 - index * 400_000_000 + wave(index, 4, 600_000_000),
        usdt: 186_000_000_000 - index * 250_000_000,
        usdc: 76_000_000_000 - index * 90_000_000,
        usde: 9_400_000_000 + wave(index, 5, 300_000_000),
        dai: 4_800_000_000 + wave(index, 6, 90_000_000),
    })),
    { stale: true },
);

export const MarketChartCardDemo = memo(function MarketChartCardDemo() {
    return (
        <div className="flex w-full flex-col gap-4">
            <MarketChartCard chart={FUNDING_RATE} />
        </div>
    );
});

export const MarketChartCardFlowsDemo = memo(function MarketChartCardFlowsDemo() {
    return (
        <div className="flex w-full flex-col gap-4">
            <MarketChartCard chart={ETF_FLOWS} />
        </div>
    );
});

export const MarketChartCardStaleDemo = memo(function MarketChartCardStaleDemo() {
    return (
        <div className="flex w-full flex-col gap-4">
            <MarketChartCard chart={STABLECOINS} />
        </div>
    );
});
