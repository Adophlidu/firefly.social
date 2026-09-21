import { SORTED_NOTIFICATION_TABS } from '@dimensiondev/constants/computed';
import { NotificationSourceType, NotificationTab as Tab, Source } from '@dimensiondev/enums';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { UnreachableError } from '@dimensiondev/utils/error';

type RenderedNotificationTab = (typeof SORTED_NOTIFICATION_TABS)[number];

/**
 * Resolves a `/notifications/:source` URL segment to a tab. Legacy protocol
 * segments and anything unknown (including the deferred `trading`) return null;
 * the caller decides between redirect and notFound.
 */
export function resolveNotificationTabFromSegment(segment: string): RenderedNotificationTab | null {
    if (segment === Tab.All) return Tab.All;
    if (segment === Tab.SystemAlerts) return Tab.SystemAlerts;
    if (segment === Tab.Mentions) return Tab.Mentions;
    if (segment === Tab.Interactions) return Tab.Interactions;
    if (segment === Tab.Lens) return Tab.Lens;
    if (segment === Tab.Farcaster) return Tab.Farcaster;
    return null;
}

/** Maps the marker source of a new notification to the tab the sidebar should open. */
export const resolveNotificationSourceTab = createLookupTableResolver<NotificationSourceType, Tab>(
    {
        [NotificationSourceType.Tips]: Tab.SystemAlerts,
        [NotificationSourceType.Schedule]: Tab.SystemAlerts,
        [NotificationSourceType.Farcaster]: Tab.Farcaster,
        [NotificationSourceType.Lens]: Tab.Lens,
        [NotificationSourceType.Bsky]: Tab.All,
        [NotificationSourceType.X]: Tab.All,
    },
    (sourceType) => {
        throw new UnreachableError('sourceType', sourceType);
    },
);

/** The social protocol behind a protocol tab, or null for behavior-based tabs. */
export function resolveNotificationSocialSource(tab: RenderedNotificationTab): Source.Lens | Source.Farcaster | null {
    if (tab === Tab.Lens) return Source.Lens;
    if (tab === Tab.Farcaster) return Source.Farcaster;
    return null;
}
