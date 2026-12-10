import { describe, expect, test } from 'vitest';

import type { PerpsLeaderboard, PerpsLeaderboardTrader } from '#/helpers/perps/buildPerpsLeaderboard.js';
import { buildPerpsLeaderboardRankIndex } from '#/helpers/perps/buildPerpsLeaderboardRankIndex.js';
import { findPerpsLeaderboardRank } from '#/helpers/perps/findPerpsLeaderboardRank.js';

const performance = { pnl: 0, roi: 0, volume: 0 };

function trader(address: string): PerpsLeaderboardTrader {
    return {
        address,
        accountValue: 0,
        performances: { day: performance, week: performance, month: performance, allTime: performance },
    };
}

function ranking(pnl: number[]) {
    return { pnl, roi: [], volume: [] };
}

const A = '0xaaa0000000000000000000000000000000000001';
const B = '0xBBB0000000000000000000000000000000000002';
const C = '0xccc0000000000000000000000000000000000003';

const leaderboard: PerpsLeaderboard = {
    traders: [trader(A), trader(B), trader(C)],
    rankings: {
        day: ranking([1, 0, 2]),
        week: ranking([1]),
        month: ranking([]),
        allTime: ranking([2]),
    },
};

describe('buildPerpsLeaderboardRankIndex', () => {
    test('is empty without a leaderboard', () => {
        expect(buildPerpsLeaderboardRankIndex(undefined).size).toBe(0);
    });

    test('keys by lowercase address and keeps the longest window', () => {
        const index = buildPerpsLeaderboardRankIndex(leaderboard);
        expect(index.get(C)).toBe(1);
        expect(index.get(B.toLowerCase())).toBe(1);
        expect(index.get(A)).toBe(2);
        expect(index.get(B)).toBeUndefined();
    });

    test('agrees with findPerpsLeaderboardRank for every ranked trader', () => {
        const index = buildPerpsLeaderboardRankIndex(leaderboard);
        for (const { address } of leaderboard.traders) {
            expect(index.get(address.toLowerCase())).toBe(findPerpsLeaderboardRank(leaderboard, address).rank);
        }
    });
});
