interface LeaderboardRow {
    user_id?: unknown;
    profile_image?: unknown;
}

function getRows(page: unknown): LeaderboardRow[] {
    if (Array.isArray(page)) return page;
    const data = (page as { data?: unknown } | null)?.data;
    return Array.isArray(data) ? data : [];
}

/**
 * Reads the Polymarket avatars out of the raw official leaderboard pages the rank endpoint passes
 * through. The backend does not document that field, so every level of it is treated as optional.
 * Keys are lowercased proxy addresses; traders without an uploaded image are left out.
 */
export function resolvePolymarketLeaderboardAvatars(leaderboard: unknown): Map<string, string> {
    const avatars = new Map<string, string>();
    if (!Array.isArray(leaderboard)) return avatars;

    for (const row of leaderboard.flatMap(getRows)) {
        const address = row?.user_id;
        const avatar = row?.profile_image;
        if (typeof address !== 'string' || typeof avatar !== 'string') continue;
        if (!address || !avatar.startsWith('https://')) continue;
        avatars.set(address.toLowerCase(), avatar);
    }

    return avatars;
}
