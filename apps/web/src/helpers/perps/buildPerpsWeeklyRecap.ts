import BigNumber from 'bignumber.js';

import type { PerpsPortfolioPeriods } from '#/helpers/perps/selectPerpsPortfolioSeries.js';

/** The recap covers the 7 days up to now. */
export const PERPS_WEEKLY_RECAP_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** The fields of a Hyperliquid user fill that the recap reads. */
export interface PerpsRecapFill {
    coin: string;
    px: string;
    sz: string;
    time: number;
    /** Signed position size before this fill. */
    startPosition: string;
    /** "Open Long", "Close Long", "Long > Short", "Buy" (spot), ... */
    dir: string;
    /** Realised PnL of the closing part of the fill, fees not deducted. */
    closedPnl: string;
    oid: number;
}

/**
 * A week of perps trading in percentages and counts only. There is deliberately no dollar figure
 * (PnL, volume, account value): the recap is made to be shared, and a dollar amount would give
 * away the size of the account. A field that cannot be computed from trustworthy data is left out.
 */
export interface PerpsWeeklyRecap {
    /** Orders that closed (part of) a position in the window. */
    closedTrades: number;
    /** Percent (0–100) of the closed trades whose realised PnL was above zero. */
    winRate: number;
    /** Percent (0–100) of the closed trades that closed a long; the rest closed a short. */
    longShare: number;
    /** Raw Hyperliquid market name traded the most by notional, opens included. */
    mostTradedCoin?: string;
    /** The closed trade with the highest price move in the trade's favour, in percent, unleveraged. */
    bestTrade?: { coin: string; percent: number };
    /** The perps account's return over the week in percent (Modified Dietz, see below). */
    weekReturn?: number;
    /** Start and end of the window, unix milliseconds. */
    startTime: number;
    endTime: number;
}

/** Spot fills (`PURR/USDC`, `@107`) share the fills endpoint with perps; the recap is perps only. */
function isPerpsCoin(coin: string) {
    return !!coin && !coin.startsWith('@') && !coin.includes('/');
}

/**
 * The side of the position a fill closed (part of): from `dir` when it says so ("Close Long",
 * "Long > Short"), otherwise from the position it started from when the fill still realised PnL
 * (liquidations and auto-deleveraging carry their own `dir` labels). Null for a fill that closed
 * nothing.
 */
function closedSideOf(fill: PerpsRecapFill): 'long' | 'short' | null {
    if (fill.dir === 'Close Long' || fill.dir.startsWith('Long >')) return 'long';
    if (fill.dir === 'Close Short' || fill.dir.startsWith('Short >')) return 'short';
    if (fill.dir.startsWith('Open')) return null;
    const pnl = new BigNumber(fill.closedPnl);
    const start = new BigNumber(fill.startPosition);
    if (!pnl.isFinite() || pnl.isZero() || !start.isFinite() || start.isZero()) return null;
    return start.gt(0) ? 'long' : 'short';
}

interface ClosedTrade {
    coin: string;
    side: 'long' | 'short';
    pnl: BigNumber;
    /** Closed size × entry price, from the realised PnL; null when it cannot be derived. */
    entryNotional: BigNumber | null;
}

/**
 * One closed trade per order: all closing fills of the same order on the same market are summed.
 * The closing size of a flip (`Long > Short`) is only the old position's size.
 *
 * Entry notional: `closedPnl = (exit − entry) × size` for a long and `(entry − exit) × size` for
 * a short, so `entry × size = exit × size − closedPnl` (long) or `exit × size + closedPnl` (short).
 */
function collectClosedTrades(fills: readonly PerpsRecapFill[]): ClosedTrade[] {
    const groups = new Map<string, { coin: string; side: 'long' | 'short'; fills: PerpsRecapFill[] }>();
    for (const fill of fills) {
        if (!isPerpsCoin(fill.coin)) continue;
        const side = closedSideOf(fill);
        if (!side) continue;
        const key = `${fill.coin}:${fill.oid}:${side}`;
        const group = groups.get(key);
        if (group) group.fills.push(fill);
        else groups.set(key, { coin: fill.coin, side, fills: [fill] });
    }

    return [...groups.values()].map(({ coin, side, fills: closing }) => {
        let size = new BigNumber(0);
        let exitNotional = new BigNumber(0);
        let pnl = new BigNumber(0);
        for (const fill of closing) {
            const fillSize = fill.dir.startsWith('Close')
                ? new BigNumber(fill.sz)
                : BigNumber.min(new BigNumber(fill.startPosition).abs(), fill.sz);
            const fillPnl = new BigNumber(fill.closedPnl);
            if (fillPnl.isFinite()) pnl = pnl.plus(fillPnl);
            if (!fillSize.isFinite() || fillSize.lte(0) || !new BigNumber(fill.px).isFinite()) continue;
            size = size.plus(fillSize);
            exitNotional = exitNotional.plus(fillSize.times(fill.px));
        }

        const entryNotional = side === 'long' ? exitNotional.minus(pnl) : exitNotional.plus(pnl);
        return {
            coin,
            side,
            pnl,
            entryNotional: size.gt(0) && entryNotional.isFinite() && entryNotional.gt(0) ? entryNotional : null,
        };
    });
}

/** Percent rounded to two decimals, so the card and the prefilled text agree. */
function toPercent(value: BigNumber) {
    return Math.round(value.times(10_000).toNumber()) / 100;
}

/**
 * The account's return over the window, Modified Dietz on the `perpWeek` history: deposits and
 * withdrawals move the account value but not the PnL, so the cash flow between two points is
 * `Δ account value − Δ PnL`, and each flow counts for the share of the window it was invested.
 *
 *   return = PnL / (V₀ + Σ flowᵢ × (T_end − tᵢ) / (T_end − T₀))
 *
 * where PnL is the PnL history's last value minus its first and V₀ the first account value.
 * Undefined when the history is missing, its two series do not line up, or the capital base is
 * not positive (an account funded from zero within the week has no meaningful percent).
 */
export function computePerpsWeekReturn(periods: PerpsPortfolioPeriods | undefined): number | undefined {
    const data = periods?.find(([period]) => period === 'perpWeek')?.[1];
    if (!data) return undefined;
    const pnlByTime = new Map(data.pnlHistory.map(([time, value]) => [time, new BigNumber(value)]));
    const points = data.accountValueHistory
        .map(([time, value]) => ({ time, value: new BigNumber(value), pnl: pnlByTime.get(time) }))
        .filter(
            (point): point is { time: number; value: BigNumber; pnl: BigNumber } =>
                !!point.pnl?.isFinite() && point.value.isFinite(),
        )
        .toSorted((first, second) => first.time - second.time);
    if (points.length < 2) return undefined;

    const first = points[0];
    const last = points[points.length - 1];
    const span = last.time - first.time;
    if (span <= 0) return undefined;

    let base = first.value;
    for (let index = 1; index < points.length; index += 1) {
        const previous = points[index - 1];
        const point = points[index];
        const flow = point.value.minus(previous.value).minus(point.pnl.minus(previous.pnl));
        base = base.plus(flow.times(last.time - point.time).div(span));
    }

    if (!base.isFinite() || base.lte(0)) return undefined;

    const result = toPercent(last.pnl.minus(first.pnl).div(base));
    return Number.isFinite(result) ? result : undefined;
}

/**
 * Builds the weekly recap from the user's fills in `[now − 7 days, now]` and, when given, the
 * `portfolio` response. Null when no trade closed in the window.
 *
 * - `closedTrades`: closing orders, see `collectClosedTrades`.
 * - `winRate`: closed trades with realised PnL above zero ÷ closed trades × 100 (fees not
 *   deducted, as Hyperliquid's `closedPnl`).
 * - `longShare`: closed trades that closed a long ÷ closed trades × 100.
 * - `mostTradedCoin`: the market with the largest Σ price × size over every perps fill in the
 *   window (ties: more fills, then name). Only the name is shown.
 * - `bestTrade`: the largest `closedPnl ÷ entry notional × 100` (the price move in the trade's
 *   favour, without leverage: the fills do not say which leverage the position used). Left out
 *   when no closed trade's entry can be derived.
 * - `weekReturn`: `computePerpsWeekReturn`.
 */
export function buildPerpsWeeklyRecap({
    fills,
    portfolio,
    now,
}: {
    fills: readonly PerpsRecapFill[];
    portfolio?: PerpsPortfolioPeriods;
    now: number;
}): PerpsWeeklyRecap | null {
    const startTime = now - PERPS_WEEKLY_RECAP_WINDOW_MS;
    const inWindow = fills.filter((fill) => fill.time >= startTime && fill.time <= now);
    const trades = collectClosedTrades(inWindow);
    if (!trades.length) return null;

    const wins = trades.filter((trade) => trade.pnl.gt(0)).length;
    const longs = trades.filter((trade) => trade.side === 'long').length;

    const volumeByCoin = new Map<string, { notional: BigNumber; count: number }>();
    for (const fill of inWindow) {
        if (!isPerpsCoin(fill.coin)) continue;
        const notional = new BigNumber(fill.px).times(fill.sz).abs();
        if (!notional.isFinite()) continue;
        const entry = volumeByCoin.get(fill.coin) ?? { notional: new BigNumber(0), count: 0 };
        volumeByCoin.set(fill.coin, { notional: entry.notional.plus(notional), count: entry.count + 1 });
    }

    const mostTradedCoin = [...volumeByCoin.entries()].toSorted(
        ([firstCoin, first], [secondCoin, second]) =>
            second.notional.comparedTo(first.notional) ||
            second.count - first.count ||
            firstCoin.localeCompare(secondCoin),
    )[0]?.[0];

    let bestTrade: PerpsWeeklyRecap['bestTrade'];
    for (const trade of trades) {
        if (!trade.entryNotional) continue;
        const percent = toPercent(trade.pnl.div(trade.entryNotional));
        if (!Number.isFinite(percent)) continue;
        if (!bestTrade || percent > bestTrade.percent) bestTrade = { coin: trade.coin, percent };
    }

    const recap: PerpsWeeklyRecap = {
        closedTrades: trades.length,
        winRate: Math.round((wins / trades.length) * 100),
        longShare: Math.round((longs / trades.length) * 100),
        startTime,
        endTime: now,
    };
    if (mostTradedCoin) recap.mostTradedCoin = mostTradedCoin;
    if (bestTrade) recap.bestTrade = bestTrade;
    const weekReturn = computePerpsWeekReturn(portfolio);
    if (weekReturn !== undefined) recap.weekReturn = weekReturn;
    return recap;
}
