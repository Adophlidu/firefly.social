import type { PerpsLeaderboard, PerpsLeaderboardWindow } from '#/helpers/perps/buildPerpsLeaderboard.js';

// Same order as `findPerpsLeaderboardRank`, so the tape and the trader page show the same place.
const WINDOW_PRIORITY: PerpsLeaderboardWindow[] = ['allTime', 'month', 'week', 'day'];

/**
 * Every address in the PnL rankings of the trimmed leaderboard mapped to its 1-based place in the
 * longest window it is ranked in. Built once per leaderboard so a fast-moving list can look up each
 * row in constant time instead of scanning the traders.
 */
export function buildPerpsLeaderboardRankIndex(leaderboard: PerpsLeaderboard | undefined): Map<string, number> {
    const index = new Map<string, number>();
    if (!leaderboard) return index;

    for (const window of WINDOW_PRIORITY) {
        const ranking = leaderboard.rankings[window]?.pnl ?? [];
        ranking.forEach((traderIndex, position) => {
            const address = leaderboard.traders[traderIndex]?.address.toLowerCase();
            if (address && !index.has(address)) index.set(address, position + 1);
        });
    }

    return index;
}
