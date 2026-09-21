import { NotificationTab, PageRoute } from '@dimensiondev/enums';

/**
 * Parses the pre-tab `?source=` notifications URL. Only the protocol sources that
 * survive as tabs keep their destination; X/Bluesky and anything unknown fall
 * back to the All tab.
 */
export function parseOldNotification(url: URL): { source: NotificationTab } | null {
    if (url.pathname !== PageRoute.Notifications) return null;

    const raw = url.searchParams.get('source');
    if (raw === 'lens') return { source: NotificationTab.Lens };
    if (raw === 'farcaster') return { source: NotificationTab.Farcaster };
    return { source: NotificationTab.All };
}
