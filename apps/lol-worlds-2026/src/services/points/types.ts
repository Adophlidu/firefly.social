/** Contest membership state reported by the backend. */
export type ContestStatus = 'active' | 'eliminated';

/**
 * My contest profile — everything the dashboard + floating rank bar render.
 * `null`-valued ranks mean "unranked" (eliminated rows show `-`).
 */
export interface ContestProfile {
    /** false when the address never joined (signup CTA state). */
    joined: boolean;
    status: ContestStatus;
    /** Signup deposit in USDC. */
    initialDeposit: number;
    /** USD per point at signup — R = initialDeposit / 100. */
    pointRatio: number;
    /** Total points right now (available + in-play). */
    currentPoints: number;
    /** Points locked in open positions. */
    frozenPoints: number;
    pnl: number;
    pnlPercent: number;
    /** 0–100. */
    winningPercent: number;
    rank: number | null;
    /** Points needed to reach the rank above; null at #1 or unranked. */
    rankGap: number | null;
    /** Recent points history, oldest first — sparkline source. */
    pnlCurve: number[];
}

/** One leaderboard row. */
export interface LeaderboardEntry {
    rank: number;
    proxyAddress: string;
    nickname: string;
    avatarUrl: string;
    currentPoints: number;
    winningPercent: number;
    pnl: number;
    pnlPercent: number;
    isEliminated: boolean;
    /** Recent points history, oldest first — sparkline source. */
    pnlCurve: number[];
    /** Client-side decoration: true on the signed-in participant's row. */
    isMe?: boolean;
}

export interface LeaderboardPage {
    items: LeaderboardEntry[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
}
