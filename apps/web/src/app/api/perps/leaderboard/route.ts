import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';

import { PERPS_LEADERBOARD_CACHE_CONTROL } from '#/components/Perps/perpsLeaderboardQuery.js';
import { buildPerpsLeaderboard, type HyperliquidLeaderboardRow } from '#/helpers/perps/buildPerpsLeaderboard.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';

// The file behind Hyperliquid's own leaderboard page. It is not part of the documented
// info API, so a change of shape upstream surfaces here as an error, not as bad rows.
const HYPERLIQUID_LEADERBOARD_URL = 'https://stats-data.hyperliquid.xyz/Mainnet/leaderboard';
// The file is tens of megabytes; the download alone can take several seconds.
const REQUEST_TIMEOUT_MS = 20_000;

export const maxDuration = 60;

/**
 * The top traders the trading page lists, per window and per ranking. Downloads the full
 * leaderboard and keeps a few hundred accounts of it, so the browser never sees the file.
 */
export const GET = compose(withRequestErrorHandler(), async (_request: NextRequest) => {
    const response = await fetch(HYPERLIQUID_LEADERBOARD_URL, {
        cache: 'no-store',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Hyperliquid leaderboard failed with ${response.status}`);
    const payload = (await response.json()) as { leaderboardRows?: HyperliquidLeaderboardRow[] };
    if (!Array.isArray(payload.leaderboardRows) || !payload.leaderboardRows.length) {
        throw new Error('Hyperliquid leaderboard returned no rows');
    }

    return createSuccessResponseJson(buildPerpsLeaderboard(payload.leaderboardRows), {
        headers: { 'Cache-Control': PERPS_LEADERBOARD_CACHE_CONTROL },
    });
});
