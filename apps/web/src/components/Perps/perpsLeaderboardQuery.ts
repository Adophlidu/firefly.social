import type { PerpsLeaderboard } from '#/helpers/perps/buildPerpsLeaderboard.js';

/**
 * Hyperliquid's leaderboard file is tens of megabytes and the same for every viewer, so
 * the route trims it once and the CDN serves repeats (see `api/perps/leaderboard`). The
 * shortest window is a day; ten minutes of staleness does not change who is on it.
 */
export const PERPS_LEADERBOARD_CACHE_CONTROL = 'public, s-maxage=600, stale-while-revalidate=3600';

export const PERPS_LEADERBOARD_STALE_MS = 10 * 60 * 1000;

interface LeaderboardResponse {
    success: boolean;
    data: PerpsLeaderboard;
}

export async function fetchPerpsLeaderboard(): Promise<PerpsLeaderboard> {
    const response = await fetch('/api/perps/leaderboard');
    if (!response.ok) throw new Error(`Perps leaderboard failed with ${response.status}`);
    const payload = (await response.json()) as LeaderboardResponse;
    if (!payload.success) throw new Error('Perps leaderboard failed');
    return payload.data;
}
