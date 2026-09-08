import type { UserFillsResponse } from '@nktkas/hyperliquid/api/info';
import { describe, expect, it } from 'vitest';

import { getPerpsNotificationMessage } from '#/components/Perps/getPerpsNotificationMessage.js';
import { type PerpsNotificationOrder, PerpsNotificationState } from '#/components/Perps/PerpsNotificationState.js';

function order(
    status: PerpsNotificationOrder['status'] = 'open',
    overrides: Partial<PerpsNotificationOrder['order']> = {},
): PerpsNotificationOrder {
    return {
        order: {
            coin: 'BTC',
            side: 'B',
            limitPx: '100',
            sz: '2',
            origSz: '2',
            oid: 1,
            timestamp: 1100,
            orderType: 'Limit',
            ...overrides,
        },
        status,
        statusTimestamp: 1200,
    };
}

function fill(overrides: Partial<UserFillsResponse[number]> = {}): UserFillsResponse[number] {
    return {
        coin: 'BTC',
        side: 'B',
        px: '100',
        sz: '1',
        oid: 1,
        tid: 1,
        time: 1200,
        startPosition: '0',
        dir: 'Open Long',
        closedPnl: '0',
        hash: '0x0',
        crossed: false,
        fee: '0',
        feeToken: 'USDC',
        twapId: null,
        ...overrides,
    };
}

describe('PerpsNotificationState', () => {
    it('seeds historical fills without notifying on initial history', () => {
        const state = new PerpsNotificationState(1000, '0x123');
        expect([...state.updateFills([fill({ time: 900 })])]).toEqual([]);
        state.updateOrder({ ...order('filled'), statusTimestamp: 900 });
        expect(state.getNotification(1)).toBeUndefined();
    });

    it('reports new limit orders but not market or trigger orders', () => {
        for (const orderType of ['Market', 'Stop Market', undefined]) {
            const state = new PerpsNotificationState(1000, '0x123');
            state.updateOrder(order('open', { orderType }));
            expect(state.getNotification(1)).toBeUndefined();
        }
        const state = new PerpsNotificationState(1000, '0x123');
        state.updateOrder(order());
        expect(state.getNotification(1)?.status).toBe('open');
    });

    it('reports partial fills for orders placed before the page opened', () => {
        const state = new PerpsNotificationState(1000, '0x123');
        state.updateFills([fill()]);
        state.updateOrder({ ...order('open', { timestamp: 100, sz: '1' }), statusTimestamp: 100 });
        expect(state.getNotification(1)).toMatchObject({ status: 'partial', amount: '1', total: '2' });
    });

    it('combines historical and live fills into the weighted average without double counting replays', () => {
        const state = new PerpsNotificationState(1000, '0x123');
        const historical = fill({ time: 900, sz: '0.5' });
        const live = fill({ tid: 2, sz: '1.5', px: '200' });
        state.updateFills([historical, live]);
        expect([...state.updateFills([live, historical])]).toEqual([]);
        state.updateOrder(order('filled', { sz: '0' }));
        expect(state.getNotification(1)).toMatchObject({ status: 'filled', amount: '2', averagePrice: '175' });
    });

    it('does not present an incomplete fill history as the full execution average', () => {
        const state = new PerpsNotificationState(1000, '0x123');
        state.updateFills([fill()]);
        state.updateOrder(order('filled', { sz: '0' }));
        expect(state.getNotification(1)?.averagePrice).toBeUndefined();
        expect(getPerpsNotificationMessage(state.getNotification(1)!)).toEqual({
            variant: 'success',
            message: 'Order Filled: Buy 2 BTC',
        });
    });

    it('does not let an older open update overwrite a completed order', () => {
        const state = new PerpsNotificationState(1000, '0x123');
        state.updateOrder(order('filled', { sz: '0' }));
        state.updateOrder({ ...order(), statusTimestamp: 1100 });
        expect(state.getNotification(1)?.status).toBe('filled');
    });

    it('filters spot fills and orders while retaining HIP-3 markets', () => {
        const state = new PerpsNotificationState(1000, '0x123');
        for (const coin of ['@107', 'UBTC/USDC']) {
            expect([...state.updateFills([fill({ coin })])]).toEqual([]);
            state.updateOrder(order('filled', { coin }));
            expect(state.getNotification(1)).toBeUndefined();
        }
        state.updateOrder(order('open', { coin: 'xyz:XYZ100' }));
        expect(state.getNotification(1)?.coin).toBe('xyz:XYZ100');
    });

    it('suppresses normal fills and cascading order cancellations during liquidation', () => {
        const state = new PerpsNotificationState(1000, '0x123');
        state.updateFills([fill({ liquidation: { liquidatedUser: '0x123', method: 'backstop', markPx: '100' } })]);
        state.updateOrder(order('filled'));
        expect(state.getNotification(1)).toBeUndefined();
        state.updateOrder(order('liquidatedCanceled', { oid: 2 }));
        expect(state.getNotification(2)).toBeUndefined();
    });

    it('still reports the user order filling against a different liquidated account', () => {
        const state = new PerpsNotificationState(1000, '0x123');
        state.updateFills([
            fill({ sz: '2', liquidation: { liquidatedUser: '0x456', method: 'market', markPx: '100' } }),
        ]);
        state.updateOrder(order('filled', { sz: '0' }));
        expect(state.getNotification(1)).toMatchObject({ status: 'filled', averagePrice: '100' });
    });

    it.each([
        ['canceled', 'success', 'Order canceled'],
        ['marginCanceled', 'error', 'Order failed: Insufficient margin.'],
    ] as const)('distinguishes %s', (status, variant, message) => {
        const state = new PerpsNotificationState(1000, '0x123');
        state.updateOrder(order(status));
        expect(getPerpsNotificationMessage(state.getNotification(1)!)).toEqual({ variant, message });
    });

    it.each(['rejected', 'reduceOnlyRejected', 'perpMarginRejected'] as const)(
        'leaves %s to the submitting wallet',
        (status) => {
            const state = new PerpsNotificationState(1000, '0x123');
            state.updateOrder(order(status));
            expect(state.getNotification(1)).toBeUndefined();
        },
    );

    it.each([
        ['A', '2'],
        ['B', '-2'],
    ] as const)('silences TP/SL cleanup after fully closing side %s', (side, startPosition) => {
        const state = new PerpsNotificationState(1000, '0x123');
        state.updateFills([fill({ side, startPosition, sz: '2', oid: 10 })]);
        state.updateOrder(order('reduceOnlyCanceled', { side, isTrigger: true, reduceOnly: true }));
        expect(state.getNotification(1)).toBeUndefined();
    });

    it.each([{ startPosition: '3' }, { coin: 'ETH' }, { time: 99 }, { side: 'B' as const }])(
        'retains the warning without a matching full close: %j',
        (overrides) => {
            const state = new PerpsNotificationState(1000, '0x123');
            state.updateFills([fill({ side: 'A', startPosition: '2', sz: '2', oid: 10, ...overrides })]);
            state.updateOrder(order('reduceOnlyCanceled', { side: 'A', isTrigger: true, reduceOnly: true }));
            expect(state.getNotification(1)?.status).toBe('reduceOnlyCanceled');
        },
    );

    it('retains reduce-only warnings for ordinary orders and a reopened position', () => {
        const state = new PerpsNotificationState(1000, '0x123');
        state.updateFills([fill({ side: 'A', startPosition: '2', sz: '2', oid: 10 })]);
        state.updateOrder(order('reduceOnlyCanceled', { side: 'A', reduceOnly: true }));
        expect(state.getNotification(1)?.status).toBe('reduceOnlyCanceled');
        state.updateOrder(order('reduceOnlyCanceled', { side: 'A', isTrigger: true, reduceOnly: true }));
        state.updateFills([fill({ tid: 2, startPosition: '0', oid: 11 })]);
        expect(state.getNotification(1)?.status).toBe('reduceOnlyCanceled');
    });
    it('does not order same-timestamp fills by trade ID when the position was reopened', () => {
        const state = new PerpsNotificationState(1000, '0x123');
        state.updateFills([
            fill({ side: 'A', startPosition: '2', sz: '2', oid: 10, tid: 100 }),
            fill({ side: 'B', startPosition: '0', oid: 11, tid: 1 }),
        ]);
        state.updateOrder(order('reduceOnlyCanceled', { side: 'A', isTrigger: true, reduceOnly: true }));
        expect(state.getNotification(1)?.status).toBe('reduceOnlyCanceled');
    });

    it('recognizes a full close split into several fills in the same timestamp', () => {
        const state = new PerpsNotificationState(1000, '0x123');
        state.updateFills([
            fill({ side: 'A', startPosition: '3', sz: '1', oid: 10, tid: 100 }),
            fill({ side: 'A', startPosition: '2', sz: '2', oid: 10, tid: 1 }),
        ]);
        state.updateOrder(order('reduceOnlyCanceled', { side: 'A', isTrigger: true, reduceOnly: true }));
        expect(state.getNotification(1)).toBeUndefined();
    });
});
