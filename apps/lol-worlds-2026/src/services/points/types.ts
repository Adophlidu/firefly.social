/**
 * Contest membership state reported by the backend. Registration is instantly
 * `active`; `pending`/`closed` only appear on legacy rows.
 */
export type ContestStatus = 'pending' | 'active' | 'eliminated' | 'closed';

/**
 * My contest entry — everything the dashboard + floating rank bar render.
 * `null`-valued ranks mean "unranked" (pending / eliminated rows show `-`).
 */
export interface ContestProfile {
    /** false when the account never joined (signup CTA state). */
    joined: boolean;
    /** Backend entry id — also the withdraw `entryId` and the leaderboard identity. */
    entryId: number | null;
    status: ContestStatus;
    /** The Polymarket trading address this entry scores on; '' once eliminated/closed. */
    depositAddress: string;
    /** Signup deposit in USD. */
    initialDeposit: number;
    /** USD per point at signup — initialDeposit / minDepositUsd. */
    pointRatio: number;
    /** Total points right now (available + in-play). */
    currentPoints: number;
    /** Points locked in open positions. */
    frozenPoints: number;
    /** currentPoints - frozenPoints, straight from the card. */
    availablePoints: number;
    /** Points PnL vs the signup baseline (minDepositUsd). */
    pnl: number;
    /** Contest-normalized USD PnL = points PnL × pointRatio — what the UI renders. */
    pnlUsd: number;
    pnlPercent: number;
    /** 0–100. */
    winningPercent: number;
    rank: number | null;
    /** PnL-rate gap to the rank above, in percentage points; null at #1 or unranked. */
    rankGap: number | null;
    /** ISO timestamp of when the entry started scoring. */
    startedAt: string | null;
}

/**
 * One leaderboard row. Server `list` rows are active entries only — the backend
 * drops eliminated ones; the client appends the signed-in eliminated entry.
 */
export interface LeaderboardEntry {
    entryId: number;
    /** null only on the synthesized non-active self row; server `list` rows are always ranked. */
    rank: number | null;
    /** The participant's Polymarket deposit address — the only identity. */
    depositAddress: string;
    currentPoints: number;
    winningPercent: number;
    /** Points PnL vs the signup baseline (minDepositUsd). */
    pnl: number;
    /** Contest-normalized USD PnL = points PnL × pointRatio — what the UI renders. */
    pnlUsd: number;
    pnlPercent: number;
    /** Client-side decoration: true on the signed-in participant's row. */
    isMe?: boolean;
    /** Social identity from profileinfo/list enrichment; absent → address identity. */
    displayName?: string | null;
    handle?: string | null;
    avatar?: string | null;
}

export interface LeaderboardPage {
    items: LeaderboardEntry[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

/** Signup bounds from `GET /v1/lol-worlds/deposit-rules` (public). */
export interface DepositRules {
    minDepositUsd: number;
    maxDepositUsd: number;
    /** Valid amounts step from the minimum in this many USD: min + n·step. */
    stepUsd: number;
}
