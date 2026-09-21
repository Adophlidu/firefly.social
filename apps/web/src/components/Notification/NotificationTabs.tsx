'use client';

import { SORTED_NOTIFICATION_TABS } from '@dimensiondev/constants/computed';
import { NotificationTab } from '@dimensiondev/enums';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { UnreachableError } from '@dimensiondev/utils/error';
import { Trans } from '@lingui/react/macro';
import type { JSX } from 'react';

import { SourceTabs } from '#/components/SourceTabs/index.js';
import { SourceTab } from '#/components/SourceTabs/SourceTab.js';
import { queryClient } from '#/configs/queryClient.js';
import { resolveNotificationUrl } from '#/helpers/resolveNotificationUrl.js';
import { captureNotificationTabClick } from '#/providers/telemetry/captureNotificationTabEvent.js';

const resolveNotificationTabName = createLookupTableResolver<NotificationTab, string | JSX.Element>(
    {
        [NotificationTab.All]: <Trans>All</Trans>,
        [NotificationTab.SystemAlerts]: <Trans>System Alerts</Trans>,
        [NotificationTab.Mentions]: <Trans>Mentions</Trans>,
        [NotificationTab.Interactions]: <Trans>Interactions</Trans>,
        [NotificationTab.Lens]: 'Lens',
        [NotificationTab.Farcaster]: 'Farcaster',
        [NotificationTab.Trading]: <Trans>Trading</Trans>,
    },
    (tab) => {
        throw new UnreachableError('tab', tab);
    },
);

interface NotificationTabsProps {
    tab: NotificationTab;
}

export function NotificationTabs({ tab }: NotificationTabsProps) {
    return (
        <SourceTabs className="!static !z-auto min-w-0 flex-1">
            {SORTED_NOTIFICATION_TABS.map((t) => (
                <SourceTab
                    key={t}
                    href={resolveNotificationUrl(t)}
                    isActive={t === tab}
                    className="whitespace-nowrap !px-2 text-base md:!h-[45px] md:!px-4 md:!py-2.5"
                    onClick={() => {
                        captureNotificationTabClick(t);
                        if (t !== tab) return;

                        queryClient.refetchQueries({ queryKey: ['notifications', t] });
                        queryClient.invalidateQueries({ queryKey: ['notifications'] });
                    }}
                >
                    {resolveNotificationTabName(t)}
                </SourceTab>
            ))}
        </SourceTabs>
    );
}
