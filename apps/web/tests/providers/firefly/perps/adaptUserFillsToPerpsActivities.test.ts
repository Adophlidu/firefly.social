import { describe, expect, test } from 'vitest';

import {
    adaptUserFillsToPerpsActivities,
    type HyperliquidUserFill,
} from '#/providers/firefly/perps/adaptUserFillsToPerpsActivities.js';

let nextTid = 1;

function fill(overrides: Partial<HyperliquidUserFill> = {}): HyperliquidUserFill {
    return {
        coin: 'BTC',
        px: '100',
        sz: '1',
        side: 'B',
        time: 1_700_000_000_000,
        startPosition: '0',
        dir: 'Open Long',
        closedPnl: '0',
        hash: `0x${String(nextTid).padStart(64, '0')}`,
        oid: nextTid,
        crossed: true,
        fee: '0',
        ...overrides,
    };
}

describe('adaptUserFillsToPerpsActivities', () => {
    test('drops spot fills and non-timeline directions', () => {
        const activities = adaptUserFillsToPerpsActivities(
            [
                fill({ coin: '@107', dir: 'Buy' }),
                fill({ coin: 'PURR/USDC', dir: 'Sell' }),
                fill({ dir: 'Auto-Deleveraging' }),
                fill({ dir: 'Open Long' }),
            ],
            '0xAbCd',
        );

        expect(activities).toHaveLength(1);
        expect(activities[0].dir).toBe('Open Long');
    });

    test('derives Open with the executed side and the signed net size', () => {
        const [activity] = adaptUserFillsToPerpsActivities(
            [fill({ startPosition: '0', sz: '0.5', px: '65000.5', side: 'B' })],
            '0xowner',
        );

        expect(activity.action).toBe('Open');
        expect(activity.side).toBe('long');
        expect(activity.net_sz).toBe('0.5');
        expect(activity.total_sz).toBe('0.5');
        expect(activity.notional).toBe('32500.25');
        expect(activity.avg_px).toBe('65000.5');
        expect(activity.pos_before).toBe('0');
    });

    test('derives Reduced for a partial Close Short, whose side is a buy', () => {
        const [activity] = adaptUserFillsToPerpsActivities(
            [fill({ dir: 'Close Short', startPosition: '-10', sz: '2', px: '50', side: 'B' })],
            '0xowner',
        );

        expect(activity.action).toBe('Reduced');
        expect(activity.side).toBe('long');
        expect(activity.net_sz).toBe('2');
        expect(activity.pos_before).toBe('-10');
    });

    test('derives Close when the position is flat afterwards', () => {
        const [activity] = adaptUserFillsToPerpsActivities(
            [fill({ dir: 'Close Short', startPosition: '-2', sz: '2', side: 'B' })],
            '0xowner',
        );

        expect(activity.action).toBe('Close');
    });

    test('derives Flip with the sell side for Long > Short', () => {
        const [activity] = adaptUserFillsToPerpsActivities(
            [fill({ dir: 'Long > Short', startPosition: '3', sz: '5', side: 'A' })],
            '0xowner',
        );

        expect(activity.action).toBe('Flip');
        expect(activity.side).toBe('short');
        expect(activity.net_sz).toBe('-5');
    });

    test('merges fills of one hash, coin and dir like the backend aggregation', () => {
        const hash = '0x' + 'a'.repeat(64);
        const [activity] = adaptUserFillsToPerpsActivities(
            [
                fill({ hash, oid: 2, px: '110', sz: '2', time: 1_700_000_020_000, fee: '0.2', closedPnl: '5' }),
                fill({ hash, oid: 1, px: '100', sz: '2', time: 1_700_000_010_000, fee: '0.1', closedPnl: '3' }),
            ],
            '0xowner',
        );

        // One activity, weighted average price, summed economics, newest event time.
        expect(activity.tx_key).toBe(hash);
        expect(activity.avg_px).toBe('105');
        expect(activity.notional).toBe('420');
        expect(activity.fee).toBe('0.3');
        expect(activity.closed_pnl).toBe('8');
        expect(activity.fill_count).toBe(2);
        expect(activity.order_count).toBe(2);
        expect(activity.event_at).toBe(1_700_000_020);
        expect(activity.timestamp).toBe('1700000020');
    });

    test('produces the same group whatever order the endpoint returns fills in', () => {
        const hash = '0x' + 'c'.repeat(64);
        const oldestFirst = [
            fill({ hash, oid: 1, px: '100', sz: '2', time: 1_700_000_010_000, startPosition: '0' }),
            fill({ hash, oid: 2, px: '110', sz: '2', time: 1_700_000_020_000, startPosition: '2' }),
        ];
        const newestFirst = [...oldestFirst].reverse();

        const [fromOldest] = adaptUserFillsToPerpsActivities(oldestFirst, '0xowner');
        const [fromNewest] = adaptUserFillsToPerpsActivities(newestFirst, '0xowner');

        // The position math runs on the oldest fill's startPosition either way.
        expect(fromOldest).toEqual(fromNewest);
        expect(fromOldest.pos_before).toBe('0');
    });

    test('sums the buy and sell legs of a mixed group into one net size', () => {
        const hash = '0x' + 'b'.repeat(64);
        const [activity] = adaptUserFillsToPerpsActivities(
            [
                fill({ hash, dir: 'Open Long', sz: '3', side: 'B', startPosition: '0', time: 1_700_000_000_000 }),
                fill({ hash, dir: 'Open Long', sz: '1', side: 'A', startPosition: '0', time: 1_700_000_005_000 }),
            ],
            '0xowner',
        );

        expect(activity.net_sz).toBe('2');
        expect(activity.total_sz).toBe('4');
        // The position before the group is the oldest fill's start position.
        expect(activity.pos_before).toBe('0');
        expect(activity.action).toBe('Open');
    });

    test('returns newest first and marks unavailable social fields', () => {
        const activities = adaptUserFillsToPerpsActivities(
            [
                fill({ hash: '0x' + '1'.repeat(64), time: 1_700_000_000_000 }),
                fill({ hash: '0x' + '2'.repeat(64), time: 1_700_000_100_000 }),
            ],
            '0xAbCd000000000000000000000000000000000000',
        );

        expect(activities.map(({ hash }) => hash)).toEqual(['0x' + '2'.repeat(64), '0x' + '1'.repeat(64)]);
        expect(activities[0].owner).toBe('0xabcd000000000000000000000000000000000000');
        expect(activities[0].wallet).toBe('0xabcd000000000000000000000000000000000000');
        expect(activities[0].leverage_setting).toBe('');
        expect(activities[0].like_count).toBe(0);
        expect(activities[0].is_like).toBe(false);
        expect(activities[0].displayInfo).toBeUndefined();
    });
});
