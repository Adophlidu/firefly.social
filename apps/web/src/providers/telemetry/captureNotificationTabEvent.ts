import { NotificationTab } from '@dimensiondev/enums';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { UnreachableError } from '@dimensiondev/utils/error';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';

import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';

const resolveNotificationTabEventId = createLookupTableResolver<NotificationTab, EventId>(
    {
        [NotificationTab.All]: EventId.NOTIFICATION_ALL_TAB_CLICK,
        [NotificationTab.Me]: EventId.NOTIFICATION_ME_TAB_CLICK,
        [NotificationTab.Reactions]: EventId.NOTIFICATION_REACTIONS_TAB_CLICK,
        [NotificationTab.Firefly]: EventId.NOTIFICATION_FIREFLY_TAB_CLICK,
        [NotificationTab.Trades]: EventId.NOTIFICATION_TRADES_TAB_CLICK,
        [NotificationTab.Lens]: EventId.NOTIFICATION_LENS_TAB_CLICK,
        [NotificationTab.Farcaster]: EventId.NOTIFICATION_FARCASTER_TAB_CLICK,
    },
    (tab) => {
        throw new UnreachableError('tab', tab);
    },
);

export function captureNotificationTabClick(tab: NotificationTab) {
    return runInSafeAsync(() => {
        const eventId = resolveNotificationTabEventId(tab);
        return TelemetryProvider.captureEvent(eventId, {});
    });
}
