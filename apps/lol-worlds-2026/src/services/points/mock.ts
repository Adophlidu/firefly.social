/**
 * Deterministic mock data for the points contest (FW-8288 backend not started).
 * Served only while POINTS_MOCK_ENABLED is on — see constants/lolConfig.ts.
 */

import { INITIAL_POINTS, LEADERBOARD_PAGE_SIZE } from '#/constants/lolConfig.js';
import type { ContestProfile, LeaderboardEntry, LeaderboardPage } from '#/services/points/types.js';

const MOCK_TOTAL_COUNT = 137;
const MOCK_ME_RANK = 7;

const MOCK_NICKNAMES = [
    'FakerGod.eth',
    'BinOx#999',
    'UziForever.sol',
    'TheShy#001',
    'GenGFanatic',
    'T1Telecom',
    'FakerFan#2026',
    'PentakillPete',
    'BaronNashor0x',
    'MidLaneMage',
    'JungleDiff',
    'SoloQueueKing',
    'DragonSoul_D',
    'VoidGrub',
    'HextechHunter',
    'RiftHerald',
];

/** Small deterministic PRNG so every render shows the same table. */
function seededRandom(seed: number): () => number {
    let state = seed % 2147483647;
    if (state <= 0) state += 2147483646;
    return () => {
        state = (state * 16807) % 2147483647;
        return (state - 1) / 2147483646;
    };
}

function mockCurve(seed: number, length = 12): number[] {
    const random = seededRandom(seed);
    const points: number[] = [];
    let value = 0;
    for (let i = 0; i < length; i += 1) {
        value += (random() - 0.42) * 30;
        points.push(Math.round(value));
    }

    return points;
}

function entryAt(rank: number): LeaderboardEntry {
    const random = seededRandom(rank * 977 + 13);
    const eliminated = rank > MOCK_TOTAL_COUNT - 6; // a few eliminated rows at the tail
    const points = Math.max(0, Math.round(9000 * Math.pow(0.82, rank - 1) + random() * 60));
    const pnlPercent = Math.max(-100, Math.round((points - INITIAL_POINTS) * 10) / 10);
    return {
        rank: eliminated ? 0 : rank,
        proxyAddress: `0x${(rank * 0x9e3779b1).toString(16).padStart(8, '0').slice(-8)}...${(rank * 7919).toString(16).slice(-4).padStart(4, '0')}`,
        nickname:
            MOCK_NICKNAMES[(rank - 1) % MOCK_NICKNAMES.length] +
            (rank > MOCK_NICKNAMES.length ? Math.floor((rank - 1) / MOCK_NICKNAMES.length) : ''),
        avatarUrl: '',
        currentPoints: points,
        winningPercent: Math.round((38 + random() * 44) * 10) / 10,
        pnl: Math.round(((points - INITIAL_POINTS) * 1.2 + random() * 40) * 100) / 100,
        pnlPercent,
        isEliminated: eliminated,
        pnlCurve: mockCurve(rank),
    };
}

export function mockLeaderboardPage(page: number): LeaderboardPage {
    const safePage = Math.max(1, Math.floor(page));
    const totalPages = Math.ceil(MOCK_TOTAL_COUNT / LEADERBOARD_PAGE_SIZE);
    const start = (safePage - 1) * LEADERBOARD_PAGE_SIZE + 1;
    const end = Math.min(MOCK_TOTAL_COUNT, safePage * LEADERBOARD_PAGE_SIZE);
    const items: LeaderboardEntry[] = [];
    for (let rank = start; rank <= end; rank += 1) {
        items.push(rank === MOCK_ME_RANK ? { ...entryAt(rank), nickname: 'FakerFan#2026' } : entryAt(rank));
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
            status: 'active',
            initialDeposit: 0,
            pointRatio: 0,
            currentPoints: 0,
            frozenPoints: 0,
            pnl: 0,
            pnlPercent: 0,
            winningPercent: 0,
            rank: null,
            rankGap: null,
            pnlCurve: [],
        };
    }

    return {
        joined: true,
        status: 'active',
        initialDeposit: 1000,
        pointRatio: 10,
        currentPoints: 180,
        frozenPoints: 100,
        pnl: 42.5,
        pnlPercent: 42.5,
        winningPercent: 66.7,
        rank: MOCK_ME_RANK,
        rankGap: 18,
        pnlCurve: mockCurve(MOCK_ME_RANK),
    };
}
