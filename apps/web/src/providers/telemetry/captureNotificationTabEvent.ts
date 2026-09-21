import { NotificationTab } from '@dimensiondev/enums';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { UnreachableError } from '@dimensiondev/utils/error';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';

import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';

/** The deferred Trading tab is never rendered, so no event may ever fire for it. */
type ClickableNotificationTab = Exclude<NotificationTab, NotificationTab.Trading>;

const resolveNotificationTabEventId = createLookupTableResolver<ClickableNotificationTab, EventId>(
    {
        [NotificationTab.All]: EventId.NOTIFICATION_ALL_TAB_CLICK,
        [NotificationTab.SystemAlerts]: EventId.NOTIFICATION_SYSTEM_ALERTS_TAB_CLICK,
        [NotificationTab.Mentions]: EventId.NOTIFICATION_MENTIONS_TAB_CLICK,
        [NotificationTab.Interactions]: EventId.NOTIFICATION_INTERACTIONS_TAB_CLICK,
        [NotificationTab.Lens]: EventId.NOTIFICATION_LENS_TAB_CLICK,
        [NotificationTab.Farcaster]: EventId.NOTIFICATION_FARCASTER_TAB_CLICK,
    },
    (tab) => {
        throw new UnreachableError('tab', tab);
    },
);

export function captureNotificationTabClick(tab: ClickableNotificationTab) {
    return runInSafeAsync(() => {
        const eventId = resolveNotificationTabEventId(tab);
        return TelemetryProvider.captureEvent(eventId, {});
    });
}
