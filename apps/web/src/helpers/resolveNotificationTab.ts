import { SORTED_NOTIFICATION_TABS } from '@dimensiondev/constants/computed';
import { NotificationSourceType, NotificationTab as Tab } from '@dimensiondev/enums';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { UnreachableError } from '@dimensiondev/utils/error';

type RenderedNotificationTab = (typeof SORTED_NOTIFICATION_TABS)[number];

/**
 * Removed notification URL segments still circulating in old links, mapped to
 * the tab they redirect to. Shared by the proxy fast-path and the notifications
 * layout (the authoritative redirect for locale-prefixed URLs).
 */
export const NOTIFICATION_TAB_LEGACY_SEGMENTS: Record<string, Tab> = {
    x: Tab.All,
    bsky: Tab.All,
    twitter: Tab.All,
    'system-alerts': Tab.Firefly,
    mentions: Tab.Me,
    interactions: Tab.Reactions,
    trading: Tab.Trades,
};

/**
 * Resolves a `/notifications/:source` URL segment to a tab. Legacy tab and
 * protocol segments (redirected by the layout/proxy before rendering) and
 * anything unknown return null; the caller decides between redirect and
 * notFound.
 */
export function resolveNotificationTabFromSegment(segment: string): RenderedNotificationTab | null {
    if (segment === Tab.All) return Tab.All;
    if (segment === Tab.Me) return Tab.Me;
    if (segment === Tab.Reactions) return Tab.Reactions;
    if (segment === Tab.Firefly) return Tab.Firefly;
    if (segment === Tab.Trades) return Tab.Trades;
    if (segment === Tab.Lens) return Tab.Lens;
    if (segment === Tab.Farcaster) return Tab.Farcaster;
    return null;
}

/** Maps the marker source of a new notification to the tab the sidebar should open. */
export const resolveNotificationSourceTab = createLookupTableResolver<NotificationSourceType, Tab>(
    {
        [NotificationSourceType.Tips]: Tab.Firefly,
        [NotificationSourceType.Schedule]: Tab.Firefly,
        [NotificationSourceType.Farcaster]: Tab.Farcaster,
        [NotificationSourceType.Lens]: Tab.Lens,
        [NotificationSourceType.Bsky]: Tab.All,
        [NotificationSourceType.X]: Tab.All,
    },
    (sourceType) => {
        throw new UnreachableError('sourceType', sourceType);
    },
);
