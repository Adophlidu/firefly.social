import { describe, expect, test } from 'vitest';

import { buildPerpsLeaderboard, type HyperliquidLeaderboardRow } from '#/helpers/perps/buildPerpsLeaderboard.js';

interface Performance {
    pnl?: number;
    roi?: number;
    vlm?: number;
}

/** A leaderboard row whose four windows share the same numbers unless `windows` overrides one. */
function row(
    address: string,
    accountValue: number,
    performance: Performance = {},
    windows: Partial<Record<string, Performance>> = {},
    displayName?: string | null,
): HyperliquidLeaderboardRow {
    return {
        ethAddress: address,
        accountValue: String(accountValue),
        displayName,
        windowPerformances: ['day', 'week', 'month', 'allTime'].map((window) => {
            const { pnl = 0, roi = 0, vlm = 1 } = { ...performance, ...windows[window] };
            return [window, { pnl: String(pnl), roi: String(roi), vlm: String(vlm) }];
        }),
    };
}

function addresses(leaderboard: ReturnType<typeof buildPerpsLeaderboard>, indexes: number[]) {
    return indexes.map((index) => leaderboard.traders[index].address);
}

describe('buildPerpsLeaderboard', () => {
    test('ranks each window by PnL, return and volume, best first', () => {
        const leaderboard = buildPerpsLeaderboard([
            row('0xa', 500_000, { pnl: 10, roi: 0.3, vlm: 100 }, { day: { pnl: 99 } }),
            row('0xb', 500_000, { pnl: 30, roi: 0.1, vlm: 300 }),
            row('0xc', 500_000, { pnl: 20, roi: 0.2, vlm: 200 }),
        ]);

        expect(addresses(leaderboard, leaderboard.rankings.week.pnl)).toEqual(['0xb', '0xc', '0xa']);
        expect(addresses(leaderboard, leaderboard.rankings.week.roi)).toEqual(['0xa', '0xc', '0xb']);
        expect(addresses(leaderboard, leaderboard.rankings.week.volume)).toEqual(['0xb', '0xc', '0xa']);
        // Windows are ranked on their own numbers.
        expect(addresses(leaderboard, leaderboard.rankings.day.pnl)).toEqual(['0xa', '0xb', '0xc']);
    });

    test('keeps small accounts out of the return ranking only', () => {
        const leaderboard = buildPerpsLeaderboard([
            row('0xsmall', 99_999, { pnl: 50, roi: 9 }),
            row('0xbig', 100_000, { pnl: 10, roi: 0.1 }),
        ]);

        expect(addresses(leaderboard, leaderboard.rankings.month.roi)).toEqual(['0xbig']);
        expect(addresses(leaderboard, leaderboard.rankings.month.pnl)).toEqual(['0xsmall', '0xbig']);
    });

    test('leaves an account out of the windows it did not trade in', () => {
        const leaderboard = buildPerpsLeaderboard([
            // A spot holder: big PnL from prices moving, no contract ever traded.
            row('0xholder', 9_000_000, { pnl: 999, roi: 9, vlm: 0 }),
            // Traded this month, but not in the last day.
            row('0xtrader', 500_000, { pnl: 10, roi: 0.1, vlm: 100 }, { day: { vlm: 0 } }),
        ]);

        expect(addresses(leaderboard, leaderboard.rankings.month.pnl)).toEqual(['0xtrader']);
        expect(addresses(leaderboard, leaderboard.rankings.month.roi)).toEqual(['0xtrader']);
        expect(leaderboard.rankings.day).toEqual({ pnl: [], roi: [], volume: [] });
        expect(leaderboard.traders.map(({ address }) => address)).toEqual(['0xtrader']);
    });

    test('keeps the top 100 of a ranking and stores a trader once', () => {
        const rows = Array.from({ length: 150 }, (_, index) =>
            row(`0x${index}`, 1_000_000, { pnl: index, roi: index, vlm: index }),
        );
        const leaderboard = buildPerpsLeaderboard(rows);

        expect(leaderboard.rankings.allTime.pnl).toHaveLength(100);
        expect(addresses(leaderboard, leaderboard.rankings.allTime.pnl.slice(0, 2))).toEqual(['0x149', '0x148']);
        // The same 100 accounts lead every ranking here, so nothing else is shipped.
        expect(leaderboard.traders).toHaveLength(100);
    });

    test('rounds numbers to what the table shows and normalizes the trader', () => {
        const leaderboard = buildPerpsLeaderboard([
            row('0xABCDEF', 1234.56, { pnl: 1234.56, roi: 0.123456, vlm: 987.4 }, {}, '  Whale  '),
            row('0xdef', 1, {}, {}, null),
        ]);
        const [trader, unnamed] = leaderboard.traders;

        expect(trader).toMatchObject({ address: '0xabcdef', displayName: 'Whale', accountValue: 1235 });
        expect(trader.performances.week).toEqual({ pnl: 1235, roi: 0.1235, volume: 987 });
        expect(unnamed).not.toHaveProperty('displayName');
    });

    test('cuts an overlong display name', () => {
        const leaderboard = buildPerpsLeaderboard([row('0xa', 1, {}, {}, 'x'.repeat(80))]);
        expect(leaderboard.traders[0].displayName).toHaveLength(32);
    });

    test('drops rows with a missing window or a number that does not parse', () => {
        const missingWindow = row('0xmissing', 1);
        missingWindow.windowPerformances.pop();
        const badNumber = row('0xbad', 1);
        badNumber.windowPerformances[0][1].pnl = 'n/a';
        const leaderboard = buildPerpsLeaderboard([
            missingWindow,
            badNumber,
            { ...row('0xvalue', 1), accountValue: 'unknown' },
            row('0xok', 1),
        ]);

        expect(leaderboard.traders.map(({ address }) => address)).toEqual(['0xok']);
    });
});
