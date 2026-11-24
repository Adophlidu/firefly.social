type PerpsHotMarketReason = 'trades' | 'move' | 'funding' | 'volume';

export interface PerpsHotMarket {
    /** Raw Hyperliquid market name: `BTC`, or `xyz:TSLA` for a builder-deployed dex. */
    coin: string;
    /** Why the market made the list; the strip shows a matching tag. */
    reason: PerpsHotMarketReason;
    /** Trades in the last hour over the hourly average of the day before it. Set when `reason` is `trades`. */
    surge?: number;
}

export interface PerpsHotMarketStats {
    coin: string;
    /** 24h notional volume in USD. */
    volume: number;
    /** 24h price change as a ratio (0.05 = +5%). */
    changeRatio: number;
    /** Hourly funding rate as a ratio. */
    funding: number;
}

export interface PerpsTradeCandle {
    /** Candle open time in ms. */
    t: number;
    /** Number of trades in the candle. */
    n: number;
}

const HOUR_MS = 60 * 60 * 1000;
const CANDLE_MS = 15 * 60 * 1000;

/** How far back the candles of one market must reach: the last hour plus a day of baseline. */
export const PERPS_TRADE_SURGE_WINDOW_MS = 25 * HOUR_MS + CANDLE_MS;

// Below this a market is too thin for any of its numbers to mean much.
const MIN_VOLUME_USD = 1_000_000;
// A quiet market doubling from a handful of trades is noise, not a surge.
const MIN_BASELINE_TRADES_PER_HOUR = 100;
const MIN_SURGE = 2;
const MIN_MOVE_RATIO = 0.05;
// 0.01% an hour is about eight times Hyperliquid's baseline rate (0.00125%).
const MIN_FUNDING_RATIO = 0.0001;

const SURGE_CANDIDATES_BY_VOLUME = 20;
const SURGE_CANDIDATES_BY_MOVE = 10;
const MAX_HOT_MARKETS = 8;
const MAX_SURGE_MARKETS = 3;
const MAX_MOVE_MARKETS = 3;
const MAX_FUNDING_MARKETS = 2;

function isEligible({ volume, changeRatio, funding }: PerpsHotMarketStats) {
    return volume >= MIN_VOLUME_USD && Number.isFinite(changeRatio) && Number.isFinite(funding);
}

/** `xyz:TSLA` and `para:TSLA` are the same asset on two dexes and read the same on a chip. */
function toAssetName(coin: string) {
    return coin.slice(coin.indexOf(':') + 1);
}

function byVolume(first: PerpsHotMarketStats, second: PerpsHotMarketStats) {
    return second.volume - first.volume;
}

function byMove(first: PerpsHotMarketStats, second: PerpsHotMarketStats) {
    return Math.abs(second.changeRatio) - Math.abs(first.changeRatio);
}

/**
 * The markets worth one candle request each: a trade surge is only looked for among the
 * most traded markets and the biggest movers, not across the whole universe.
 */
export function pickPerpsSurgeCandidates(stats: PerpsHotMarketStats[]): string[] {
    const eligible = stats.filter(isEligible);
    const coins = [
        ...eligible.toSorted(byVolume).slice(0, SURGE_CANDIDATES_BY_VOLUME),
        ...eligible.toSorted(byMove).slice(0, SURGE_CANDIDATES_BY_MOVE),
    ].map(({ coin }) => coin);
    return [...new Set(coins)];
}

/**
 * Trades in the last complete hour over the hourly average of the 24 hours before it,
 * from 15-minute candles. Windows are cut by time, so a candle Hyperliquid left out
 * (no trades) counts as zero. `undefined` when the baseline is too thin to compare with.
 */
export function computePerpsTradeSurge(candles: PerpsTradeCandle[], now: number): number | undefined {
    // The candle still being filled is left out: it would understate the last hour.
    const end = Math.floor(now / CANDLE_MS) * CANDLE_MS;
    const recentStart = end - HOUR_MS;
    const baselineStart = recentStart - 24 * HOUR_MS;
    let recent = 0;
    let baseline = 0;
    for (const { t, n } of candles) {
        if (t >= recentStart && t < end) recent += n;
        else if (t >= baselineStart && t < recentStart) baseline += n;
    }

    const hourlyBaseline = baseline / 24;
    if (hourlyBaseline < MIN_BASELINE_TRADES_PER_HOUR) return undefined;
    return recent / hourlyBaseline;
}

/**
 * Up to eight markets, most unusual first: trade surges, then the biggest 24h moves, then
 * extreme funding, and the most traded markets fill what is left. An asset appears once,
 * under the first reason it qualifies for, even when several dexes list it.
 */
export function selectPerpsHotMarkets(
    stats: PerpsHotMarketStats[],
    surgeByCoin: ReadonlyMap<string, number>,
): PerpsHotMarket[] {
    const eligible = stats.filter(isEligible);
    const result: PerpsHotMarket[] = [];
    const add = (markets: PerpsHotMarket[], limit: number) => {
        let room = Math.min(limit, MAX_HOT_MARKETS - result.length);
        for (const market of markets) {
            if (room <= 0) break;
            if (result.some(({ coin }) => toAssetName(coin) === toAssetName(market.coin))) continue;
            result.push(market);
            room -= 1;
        }
    };

    add(
        eligible
            .flatMap(({ coin }) => {
                const surge = surgeByCoin.get(coin);
                return surge !== undefined && surge >= MIN_SURGE
                    ? [{ coin, reason: 'trades' as const, surge: Math.round(surge * 10) / 10 }]
                    : [];
            })
            .toSorted((first, second) => second.surge - first.surge),
        MAX_SURGE_MARKETS,
    );
    add(
        eligible
            .filter(({ changeRatio }) => Math.abs(changeRatio) >= MIN_MOVE_RATIO)
            .toSorted(byMove)
            .map(({ coin }) => ({ coin, reason: 'move' as const })),
        MAX_MOVE_MARKETS,
    );
    add(
        eligible
            .filter(({ funding }) => Math.abs(funding) >= MIN_FUNDING_RATIO)
            .toSorted((first, second) => Math.abs(second.funding) - Math.abs(first.funding))
            .map(({ coin }) => ({ coin, reason: 'funding' as const })),
        MAX_FUNDING_MARKETS,
    );
    add(
        eligible.toSorted(byVolume).map(({ coin }) => ({ coin, reason: 'volume' as const })),
        MAX_HOT_MARKETS,
    );
    return result;
}
