import { describe, expect, test } from 'vitest';

import type { PerpsLeaderboard, PerpsLeaderboardTrader } from '#/helpers/perps/buildPerpsLeaderboard.js';
import { findPerpsLeaderboardRank } from '#/helpers/perps/findPerpsLeaderboardRank.js';

const performance = { pnl: 0, roi: 0, volume: 0 };

function trader(address: string, displayName?: string): PerpsLeaderboardTrader {
    return {
        address,
        displayName,
        accountValue: 0,
        performances: { day: performance, week: performance, month: performance, allTime: performance },
    };
}

function ranking(pnl: number[]) {
    return { pnl, roi: [], volume: [] };
}

const leaderboard: PerpsLeaderboard = {
    traders: [
        trader('0xaaa0000000000000000000000000000000000001', 'whale'),
        trader('0xBBB0000000000000000000000000000000000002'),
    ],
    rankings: {
        day: ranking([1, 0]),
        week: ranking([1]),
        month: ranking([]),
        allTime: ranking([]),
    },
};

describe('findPerpsLeaderboardRank', () => {
    test('takes the longest window the address is ranked in', () => {
        expect(findPerpsLeaderboardRank(leaderboard, '0xbbb0000000000000000000000000000000000002')).toEqual({
            rank: 1,
            window: 'week',
            displayName: undefined,
        });
        expect(findPerpsLeaderboardRank(leaderboard, '0xAAA0000000000000000000000000000000000001')).toEqual({
            rank: 2,
            window: 'day',
            displayName: 'whale',
        });
    });

    test('has nothing for an address off the leaderboard', () => {
        expect(findPerpsLeaderboardRank(leaderboard, '0xccc0000000000000000000000000000000000003')).toEqual({});
        expect(findPerpsLeaderboardRank(undefined, '0xccc0000000000000000000000000000000000003')).toEqual({});
    });
});
