import type { UserFillsResponse } from '@nktkas/hyperliquid/api/info';
import type { OrderUpdatesEvent } from '@nktkas/hyperliquid/api/subscription';
import BigNumber from 'bignumber.js';

export type PerpsNotificationOrder = Omit<OrderUpdatesEvent[number], 'order'> & {
    order: Pick<
        OrderUpdatesEvent[number]['order'],
        'coin' | 'side' | 'limitPx' | 'sz' | 'origSz' | 'oid' | 'timestamp'
    > & { orderType?: string };
};

export interface PerpsOrderNotification {
    key: string;
    coin: string;
    status: string;
    side: 'B' | 'A';
    amount: string;
    total: string;
    averagePrice?: string;
}

export function isPerpsNotificationCoin(coin: string) {
    return !coin.startsWith('@') && !coin.includes('/');
}

export class PerpsNotificationState {
    private orders = new Map<number, PerpsNotificationOrder>();
    private fills = new Map<string, UserFillsResponse[number]>();
    private recentFills = new Set<number>();

    constructor(
        private readonly startedAt: number,
        private readonly user: string,
    ) {}

    updateOrder(update: PerpsNotificationOrder) {
        if (!isPerpsNotificationCoin(update.order.coin)) return;
        const previous = this.orders.get(update.order.oid);
        if (previous && previous.statusTimestamp > update.statusTimestamp) return;
        if (
            previous &&
            previous.statusTimestamp === update.statusTimestamp &&
            previous.status !== 'open' &&
            update.status === 'open'
        )
            return;
        this.orders.set(update.order.oid, update);
        if (this.orders.size > 2000) this.orders.delete(this.orders.keys().next().value!);
        return update.statusTimestamp >= this.startedAt || this.recentFills.has(update.order.oid)
            ? update.order.oid
            : undefined;
    }

    updateFills(fills: UserFillsResponse) {
        const changed = new Set<number>();
        for (const fill of fills) {
            if (!isPerpsNotificationCoin(fill.coin)) continue;
            const key = `${fill.coin}:${fill.oid}:${fill.tid}:${fill.time}`;
            if (this.fills.has(key)) continue;
            this.fills.set(key, fill);
            if (fill.time >= this.startedAt) {
                this.recentFills.add(fill.oid);
                changed.add(fill.oid);
            }
        }

        if (this.fills.size > 10000) {
            this.fills = new Map([...this.fills].sort((a, b) => b[1].time - a[1].time).slice(0, 10000));
        }

        while (this.recentFills.size > 2000) this.recentFills.delete(this.recentFills.values().next().value!);

        return changed;
    }

    getNotification(oid: number): PerpsOrderNotification | undefined {
        const update = this.orders.get(oid);
        if (!update || (update.statusTimestamp < this.startedAt && !this.recentFills.has(oid))) return;
        const { order, status } = update;
        // Request rejections are reported by the submitting wallet. They are not
        // account lifecycle events and have no reliable order ID in the API error response.
        if (status === 'rejected' || status.endsWith('Rejected')) return;
        const fills = [...this.fills.values()].filter((fill) => fill.oid === oid && fill.coin === order.coin);
        // Liquidations have their own account-level notification, including backstop liquidations.
        if (
            fills.some((fill) => fill.liquidation?.liquidatedUser?.toLowerCase() === this.user.toLowerCase()) ||
            status === 'liquidatedCanceled'
        )
            return;
        const filledSize = BigNumber.sum(0, ...fills.map((fill) => fill.sz));
        const total = new BigNumber(order.origSz);
        const amount = status === 'filled' ? total : total.minus(order.sz);
        let notificationStatus: string = status;
        if (status === 'open') {
            if (amount.gt(0)) {
                if (!this.recentFills.has(oid)) return;
                notificationStatus = 'partial';
            } else if (order.timestamp < this.startedAt || order.orderType !== 'Limit') {
                return;
            }
        } else if (status === 'triggered' || status === 'siblingFilledCanceled') {
            return;
        }
        const averagePrice =
            status === 'filled' && total.gt(0) && filledSize.eq(total)
                ? BigNumber.sum(0, ...fills.map((fill) => new BigNumber(fill.sz).times(fill.px)))
                      .div(total)
                      .decimalPlaces(8)
                      .toFixed()
                : undefined;
        return {
            key: `${oid}:${notificationStatus}${notificationStatus === 'partial' ? `:${amount.toFixed()}` : ''}`,
            coin: order.coin,
            status: notificationStatus,
            side: order.side,
            amount: amount.toFixed(),
            total: total.toFixed(),
            averagePrice,
        };
    }
}
