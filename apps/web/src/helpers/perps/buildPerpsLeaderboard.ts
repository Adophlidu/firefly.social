export const PERPS_LEADERBOARD_WINDOWS = ['day', 'week', 'month', 'allTime'] as const;
export const PERPS_LEADERBOARD_SORTS = ['pnl', 'roi', 'volume'] as const;

export type PerpsLeaderboardWindow = (typeof PERPS_LEADERBOARD_WINDOWS)[number];
export type PerpsLeaderboardSort = (typeof PERPS_LEADERBOARD_SORTS)[number];

export interface PerpsLeaderboardPerformance {
    /** Profit and loss over the window, in USD. */
    pnl: number;
    /** Return over the window as a ratio (0.05 = +5%). */
    roi: number;
    /** Notional volume traded over the window, in USD. */
    volume: number;
}

export interface PerpsLeaderboardTrader {
    address: string;
    /** The name the trader set on Hyperliquid, when there is one. */
    displayName?: string;
    /** Account value in USD. */
    accountValue: number;
    performances: Record<PerpsLeaderboardWindow, PerpsLeaderboardPerformance>;
}

export interface PerpsLeaderboard {
    /** Every trader that appears in at least one ranking. */
    traders: PerpsLeaderboardTrader[];
    /** Best first, as indexes into `traders`. */
    rankings: Record<PerpsLeaderboardWindow, Record<PerpsLeaderboardSort, number[]>>;
}

/** One row of Hyperliquid's leaderboard file; everything numeric arrives as a string. */
export interface HyperliquidLeaderboardRow {
    ethAddress: string;
    accountValue: string;
    displayName?: string | null;
    windowPerformances: Array<[window: string, performance: { pnl: string; roi: string; vlm: string }]>;
}

const RANKING_SIZE = 100;
// Return on a small account is noise: a few thousand dollars doubling outranks every real trader.
const MIN_ACCOUNT_VALUE_FOR_ROI = 100_000;
const MAX_DISPLAY_NAME_LENGTH = 32;

function round(value: number, decimals: number) {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
}

function toTrader(row: HyperliquidLeaderboardRow): PerpsLeaderboardTrader | null {
    const accountValue = Number(row.accountValue);
    if (!row.ethAddress || !Number.isFinite(accountValue)) return null;
    const byWindow = new Map(row.windowPerformances);
    const performances: Partial<PerpsLeaderboardTrader['performances']> = {};
    for (const window of PERPS_LEADERBOARD_WINDOWS) {
        const raw = byWindow.get(window);
        const pnl = Number(raw?.pnl);
        const roi = Number(raw?.roi);
        const volume = Number(raw?.vlm);
        if (!Number.isFinite(pnl) || !Number.isFinite(roi) || !Number.isFinite(volume)) return null;
        // Whole dollars and a hundredth of a percent are all the table shows.
        performances[window] = { pnl: round(pnl, 0), roi: round(roi, 4), volume: round(volume, 0) };
    }

    const displayName = row.displayName?.trim().slice(0, MAX_DISPLAY_NAME_LENGTH);
    return {
        address: row.ethAddress.toLowerCase(),
        ...(displayName ? { displayName } : {}),
        accountValue: round(accountValue, 0),
        performances: performances as PerpsLeaderboardTrader['performances'],
    };
}

/**
 * Cuts Hyperliquid's full leaderboard (tens of thousands of accounts) down to the top 100
 * of each window by PnL, return and volume. A trader in several rankings is stored once.
 * An account with no volume in a window is left out of that window's rankings, and the
 * return ranking only considers accounts worth at least $100k.
 */
export function buildPerpsLeaderboard(rows: HyperliquidLeaderboardRow[]): PerpsLeaderboard {
    const candidates = rows.flatMap((row) => {
        const trader = toTrader(row);
        return trader ? [trader] : [];
    });
    const traders: PerpsLeaderboardTrader[] = [];
    const indexByAddress = new Map<string, number>();
    const indexOf = (trader: PerpsLeaderboardTrader) => {
        const known = indexByAddress.get(trader.address);
        if (known !== undefined) return known;
        const index = traders.push(trader) - 1;
        indexByAddress.set(trader.address, index);
        return index;
    };

    const rankings = {} as PerpsLeaderboard['rankings'];
    for (const window of PERPS_LEADERBOARD_WINDOWS) {
        // Hyperliquid's PnL also counts spot holdings moving in price, so the file ranks accounts
        // that never traded a contract. No volume in the window means no trading in it.
        const active = candidates.filter((trader) => trader.performances[window].volume > 0);
        const rank = (sort: PerpsLeaderboardSort, pool = active) =>
            pool
                .toSorted((first, second) => second.performances[window][sort] - first.performances[window][sort])
                .slice(0, RANKING_SIZE)
                .map(indexOf);
        rankings[window] = {
            pnl: rank('pnl'),
            roi: rank(
                'roi',
                active.filter(({ accountValue }) => accountValue >= MIN_ACCOUNT_VALUE_FOR_ROI),
            ),
            volume: rank('volume'),
        };
    }

    return { traders, rankings };
}
