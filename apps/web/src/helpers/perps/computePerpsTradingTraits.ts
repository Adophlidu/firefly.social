/** The fields of a Hyperliquid fill the traits are computed from. */
export interface PerpsTraitFill {
    coin: string;
    px: string;
    sz: string;
    /** `Open Long`, `Close Short`, `Long > Short`, ...; spot fills say `Buy` or `Sell`. */
    dir: string;
    closedPnl: string;
    fee: string;
    oid: number;
    time: number;
    /** `B` for a buy, `A` for a sell. */
    side: string;
}

export interface PerpsTradingTraits {
    /** Perps fills the numbers below are based on. */
    fills: number;
    /** Time of the oldest of those fills, in ms. */
    since?: number;
    /** Closing orders in the sample; one order filled in several pieces counts once. */
    closedTrades: number;
    /** Share of closing orders that made money after fees. Unset while there are too few to mean anything. */
    winRate?: number;
    /** Realized PnL of the sample after fees, in USD. */
    realizedPnl: number;
    /** Whether each of the latest closing orders made money after fees, oldest first. */
    recentResults: boolean[];
    /** Up to five markets by traded notional, with their share of the sample and their realized PnL after fees. */
    topCoins: Array<{ coin: string; share: number; realizedPnl: number }>;
}

// A win rate over a handful of trades says nothing about the trader.
const MIN_CLOSED_TRADES_FOR_WIN_RATE = 5;
const TOP_COINS = 5;
const RECENT_RESULTS = 20;

/** Spot fills come through the same endpoint: pairs like `PURR/USDC`, `@107`, or a plain Buy/Sell. */
export function isPerpsFill({ coin, dir }: PerpsTraitFill) {
    return dir !== 'Buy' && dir !== 'Sell' && !coin.startsWith('@') && !coin.includes('/');
}

/**
 * How an account trades, from its most recent fills (Hyperliquid returns at most 2000):
 * win rate, realized PnL and favorite markets. Spot fills are ignored.
 */
export function computePerpsTradingTraits(allFills: PerpsTraitFill[]): PerpsTradingTraits {
    const fills = allFills.filter(isPerpsFill);
    let realizedPnl = 0;
    let totalNotional = 0;
    let since: number | undefined;
    const notionalByCoin = new Map<string, number>();
    const pnlByCoin = new Map<string, number>();
    const closingOrders = new Map<string, { pnl: number; time: number }>();

    for (const fill of fills) {
        const notional = Number(fill.px) * Number(fill.sz);
        const closedPnl = Number(fill.closedPnl) || 0;
        const fee = Number(fill.fee) || 0;
        if (!Number.isFinite(notional)) continue;

        realizedPnl += closedPnl - fee;
        totalNotional += notional;
        notionalByCoin.set(fill.coin, (notionalByCoin.get(fill.coin) ?? 0) + notional);
        pnlByCoin.set(fill.coin, (pnlByCoin.get(fill.coin) ?? 0) + closedPnl - fee);
        if (since === undefined || fill.time < since) since = fill.time;

        if (closedPnl !== 0) {
            const key = `${fill.coin}:${fill.oid}`;
            const order = closingOrders.get(key);
            closingOrders.set(key, {
                pnl: (order?.pnl ?? 0) + closedPnl - fee,
                time: Math.max(order?.time ?? 0, fill.time),
            });
        }
    }

    const orders = [...closingOrders.values()].toSorted((first, second) => first.time - second.time);
    const closedTrades = orders.length;
    const wins = orders.filter(({ pnl }) => pnl > 0).length;

    return {
        fills: fills.length,
        since,
        closedTrades,
        winRate: closedTrades >= MIN_CLOSED_TRADES_FOR_WIN_RATE ? wins / closedTrades : undefined,
        realizedPnl,
        recentResults: orders.slice(-RECENT_RESULTS).map(({ pnl }) => pnl > 0),
        topCoins: [...notionalByCoin]
            .toSorted(([, first], [, second]) => second - first)
            .slice(0, TOP_COINS)
            .map(([coin, notional]) => ({
                coin,
                share: totalNotional > 0 ? notional / totalNotional : 0,
                realizedPnl: pnlByCoin.get(coin) ?? 0,
            })),
    };
}

export interface PerpsRecentTrade {
    /** Stable across refetches: the market and the order that traded. */
    key: string;
    coin: string;
    dir: string;
    side: string;
    /** Time of the order's last fill, in ms. */
    time: number;
    /** Notional traded by the order, in USD. */
    value: number;
    /** Realized PnL before fees; `null` for an order that only opened. */
    closedPnl: number | null;
}

/**
 * The latest perps orders of an account, newest first. An order that filled in pieces is
 * one trade here, otherwise a single market order fills the list with fragments.
 */
export function groupPerpsFillsByOrder(allFills: PerpsTraitFill[], limit: number): PerpsRecentTrade[] {
    const trades = new Map<string, PerpsRecentTrade>();
    for (const fill of allFills) {
        if (!isPerpsFill(fill)) continue;
        const key = `${fill.coin}:${fill.oid}:${fill.dir}`;
        const value = Number(fill.px) * Number(fill.sz);
        const closedPnl = Number(fill.closedPnl) || 0;
        const closes = closedPnl !== 0 || fill.dir.startsWith('Close');
        const trade = trades.get(key);
        if (!trade) {
            trades.set(key, {
                key,
                coin: fill.coin,
                dir: fill.dir,
                side: fill.side,
                time: fill.time,
                value,
                closedPnl: closes ? closedPnl : null,
            });
            continue;
        }
        trade.time = Math.max(trade.time, fill.time);
        trade.value += value;
        if (closes) trade.closedPnl = (trade.closedPnl ?? 0) + closedPnl;
    }

    return [...trades.values()].toSorted((first, second) => second.time - first.time).slice(0, limit);
}
