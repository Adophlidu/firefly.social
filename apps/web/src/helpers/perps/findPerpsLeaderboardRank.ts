import type { PerpsLeaderboard, PerpsLeaderboardWindow } from '#/helpers/perps/buildPerpsLeaderboard.js';

// The longest window is the most telling place to be ranked.
const WINDOW_PRIORITY: PerpsLeaderboardWindow[] = ['allTime', 'month', 'week', 'day'];

export interface PerpsLeaderboardPlacement {
    /** 1-based place in the PnL ranking of `window`; unset when the address is in no PnL ranking. */
    rank?: number;
    window?: PerpsLeaderboardWindow;
    /** The name the trader set on Hyperliquid. */
    displayName?: string;
}

/** Where an address stands in the PnL rankings of the trimmed leaderboard, longest window first. */
export function findPerpsLeaderboardRank(
    leaderboard: PerpsLeaderboard | undefined,
    address: string,
): PerpsLeaderboardPlacement {
    if (!leaderboard) return {};
    const target = address.toLowerCase();
    const index = leaderboard.traders.findIndex((trader) => trader.address.toLowerCase() === target);
    if (index === -1) return {};

    const { displayName } = leaderboard.traders[index];
    for (const window of WINDOW_PRIORITY) {
        const position = leaderboard.rankings[window]?.pnl.indexOf(index) ?? -1;
        if (position !== -1) return { rank: position + 1, window, displayName };
    }

    return { displayName };
}
