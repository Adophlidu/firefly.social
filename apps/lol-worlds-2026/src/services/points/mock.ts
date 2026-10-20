/**
 * Deterministic mock data for the points contest — served only while
 * POINTS_MOCK_ENABLED is on (see constants/lolConfig.ts). Mirrors the real
 * `/v1/lol-worlds/*` shapes: identity is the Polymarket trading address, the
 * list is active-only and ranks are page-offset math.
 */

import { INITIAL_POINTS, LEADERBOARD_PAGE_SIZE } from '#/constants/lolConfig.js';
import type { ContestProfile, LeaderboardEntry, LeaderboardPage } from '#/services/points/types.js';

const MOCK_TOTAL_COUNT = 137;
const MOCK_ME_RANK = 7;
const MOCK_ME_ENTRY_ID = 1007;

/** Small deterministic PRNG so every render shows the same table. */
function seededRandom(seed: number): () => number {
    let state = seed % 2147483647;
    if (state <= 0) state += 2147483646;
    return () => {
        state = (state * 16807) % 2147483647;
        return (state - 1) / 2147483646;
    };
}

/** Deterministic 40-hex pseudo address so each row keeps a stable identity. */
function mockDepositAddress(seed: number): string {
    const random = seededRandom(seed * 7919 + 17);
    let hex = '';
    for (let i = 0; i < 40; i += 1) {
        hex += Math.floor(random() * 16).toString(16);
    }

    return `0x${hex}`;
}

/**
 * Deterministic display names on odd ranks only, so QA sees both the named
 * and the address-only row states in one mock page.
 */
const MOCK_NAMES = ['Faker', 'Ruler', 'Chovy', 'Zeus', 'Oner', 'Keria', 'Caps', 'Bin', 'Knight', 'Canyon'];

function entryAt(rank: number): LeaderboardEntry {
    const random = seededRandom(rank * 977 + 13);
    const points = Math.max(0, Math.round(9000 * Math.pow(0.82, rank - 1) + random() * 60));
    const pnlPercent = Math.max(-100, Math.round((points - INITIAL_POINTS) * 10) / 10);
    const pnl = Math.round(((points - INITIAL_POINTS) * 1.2 + random() * 40) * 100) / 100;
    // Rank-derived ratio (1–9) so the mock exercises pnlUsd = pnl × ratio ≠ pnl.
    const pointRatio = 1 + ((rank * 2) % 9);
    return {
        entryId: 1000 + rank,
        rank,
        depositAddress: mockDepositAddress(rank),
        currentPoints: points,
        winningPercent: Math.round((38 + random() * 44) * 10) / 10,
        pnl,
        pnlUsd: Math.round(pnl * pointRatio * 100) / 100,
        pnlPercent,
        displayName: rank % 2 === 1 ? MOCK_NAMES[(rank - 1) % MOCK_NAMES.length] : null,
    };
}

export function mockLeaderboardPage(page: number): LeaderboardPage {
    const safePage = Math.max(1, Math.floor(page));
    const totalPages = Math.ceil(MOCK_TOTAL_COUNT / LEADERBOARD_PAGE_SIZE);
    const start = (safePage - 1) * LEADERBOARD_PAGE_SIZE + 1;
    const end = Math.min(MOCK_TOTAL_COUNT, safePage * LEADERBOARD_PAGE_SIZE);
    const items: LeaderboardEntry[] = [];
    for (let rank = start; rank <= end; rank += 1) {
        items.push(rank === MOCK_ME_RANK ? { ...entryAt(rank), entryId: MOCK_ME_ENTRY_ID } : entryAt(rank));
    }

    return {
        items,
        totalCount: MOCK_TOTAL_COUNT,
        page: safePage,
        pageSize: LEADERBOARD_PAGE_SIZE,
        totalPages,
    };
}

export function mockContestProfile(joined: boolean): ContestProfile {
    if (!joined) {
        return {
            joined: false,
            entryId: null,
            status: 'active',
            depositAddress: '',
            initialDeposit: 0,
            pointRatio: 0,
            currentPoints: 0,
            frozenPoints: 0,
            availablePoints: 0,
            pnl: 0,
            pnlUsd: 0,
            pnlPercent: 0,
            winningPercent: 0,
            rank: null,
            rankGap: null,
            startedAt: null,
        };
    }

    return {
        joined: true,
        entryId: MOCK_ME_ENTRY_ID,
        status: 'active',
        depositAddress: mockDepositAddress(MOCK_ME_RANK),
        initialDeposit: 1000,
        pointRatio: 10,
        currentPoints: 180,
        frozenPoints: 100,
        availablePoints: 80,
        pnl: 42.5,
        pnlUsd: 425,
        pnlPercent: 42.5,
        winningPercent: 66.7,
        rank: MOCK_ME_RANK,
        rankGap: 18,
        startedAt: '2026-10-20T10:00:00.000Z',
    };
}
