import { NotificationType } from '@dimensiondev/enums';

import type { Notification } from '#/providers/types/SocialMedia.js';

/**
 * The market of a near-liquidation alert, e.g. `ETH` or `xyz:TSLA`. The rows
 * carry no structured coin, only the position link
 * (`https://…/perpetuals/ETH?accountTab=positions`).
 */
export function resolvePerpsNearLiqMarket(locationUrl: unknown): string | null {
    if (typeof locationUrl !== 'string' || !locationUrl) return null;

    try {
        const { pathname } = new URL(locationUrl, 'https://firefly.social');
        const [root, market] = pathname.split('/').filter(Boolean);
        return root === 'perpetuals' && market ? decodeURIComponent(market) : null;
    } catch {
        return null;
    }
}

/**
 * Keeps the latest near-liquidation alert of each market and drops the rest:
 * the backend writes the same alert again and again while a position stays at
 * risk. Rows whose market cannot be read are all kept, and other notification
 * types pass through untouched.
 */
export function collapsePerpsNearLiqNotifications(notifications: Notification[]): Notification[] {
    const latestByMarket = new Map<string, Notification>();
    for (const notification of notifications) {
        if (notification.type !== NotificationType.PerpsNearLiq) continue;
        const market = resolvePerpsNearLiqMarket(notification.data.location_url);
        if (!market) continue;
        const latest = latestByMarket.get(market);
        if (!latest || (notification.timestamp ?? 0) > (latest.timestamp ?? 0)) {
            latestByMarket.set(market, notification);
        }
    }

    return notifications.filter((notification) => {
        if (notification.type !== NotificationType.PerpsNearLiq) return true;
        const market = resolvePerpsNearLiqMarket(notification.data.location_url);
        return !market || latestByMarket.get(market) === notification;
    });
}
